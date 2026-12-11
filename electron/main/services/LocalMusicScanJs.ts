import { existsSync } from "node:fs";
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { basename, extname, join, sep } from "node:path";
import { parseFile, type IAudioMetadata } from "music-metadata";
import type { LocalMusicDB, MusicTrack } from "../database/LocalMusicDB";

/** 扫描器只需要曲库的这几个方法，SQLite 与 JSON 实现都满足 */
export type MusicStore = Pick<LocalMusicDB, "addTracks" | "getAllPaths" | "deleteTracks">;
import { processLog } from "../logger";

/**
 * 纯 JS 实现的本地曲库扫描
 *
 * 官方包里的 native/tools 需要较新的 glibc，在 Ubuntu 22.04、Debian 11 这类
 * 发行版上会加载失败，导致本地曲库永远是空的。这里用应用自带的 music-metadata
 * 与 better-sqlite3 重写了一份同等能力的扫描逻辑，作为原生模块不可用时的回退。
 */

/** 参与扫描的音频扩展名（不含 mp4 / mkv 这类视频容器） */
const AUDIO_EXTS = new Set([
  ".mp3",
  ".flac",
  ".wav",
  ".ogg",
  ".oga",
  ".opus",
  ".m4a",
  ".aac",
  ".ape",
  ".wma",
  ".aiff",
  ".aif",
  ".dsf",
  ".dff",
  ".wv",
  ".mpc",
  ".alac",
]);

/** 进度回调 */
export type ScanProgressCallback = (current: number, total: number) => void;
/** 批量回调 */
export type ScanTracksCallback = (tracks: MusicTrack[]) => void;

/**
 * 递归收集目录下的音频文件
 * @param dirPath 目录路径
 * @param out 结果数组
 */
const walkAudioFiles = async (dirPath: string, out: string[]) => {
  let entries;
  try {
    entries = await readdir(dirPath, { withFileTypes: true });
  } catch (error) {
    processLog.warn(`[LocalMusicScan] 无法读取目录: ${dirPath}`, error);
    return;
  }

  for (const entry of entries) {
    const name = entry.name;
    // 跳过隐藏文件与 macOS 的 ._ 资源派生文件
    if (!name || name.startsWith(".")) continue;

    const fullPath = join(dirPath, name);
    if (entry.isDirectory()) {
      await walkAudioFiles(fullPath, out);
    } else if (entry.isFile() && AUDIO_EXTS.has(extname(name).toLowerCase())) {
      out.push(fullPath);
    }
  }
};

/**
 * 由路径生成稳定的 id，保证多次扫描结果一致
 * @param text 文件路径
 */
const stableId = (text: string): string => {
  // FNV-1a + djb2 组合，避免单哈希碰撞
  let a = 2166136261 >>> 0;
  let b = 5381 >>> 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 16777619) >>> 0;
    b = (Math.imul(b, 33) + code) >>> 0;
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(16, "0").slice(-8);
};

/**
 * 解析单个音频文件
 * @param filePath 文件路径
 * @param coverDir 封面缓存目录
 */
const readTrack = async (filePath: string, coverDir: string): Promise<MusicTrack> => {
  const statInfo = await stat(filePath);
  const ext = extname(filePath);
  const baseName = basename(filePath, ext);

  let meta: IAudioMetadata | null = null;
  try {
    meta = await parseFile(filePath, { duration: true });
  } catch (error) {
    // 标签损坏时回退到文件名，不影响入库
    processLog.warn(`[LocalMusicScan] 标签解析失败，使用文件名: ${filePath}`, error);
  }

  const common = meta?.common;
  const format = meta?.format;
  const id = stableId(filePath);

  // 内嵌封面写入缓存目录，数据库只保存文件名
  let cover = "";
  const picture = common?.picture?.[0];
  if (picture?.data && picture.data.length > 0) {
    const mime = String(picture.format ?? "");
    let picExt = ".jpg";
    if (mime.includes("png")) picExt = ".png";
    else if (mime.includes("webp")) picExt = ".webp";
    else if (mime.includes("gif")) picExt = ".gif";

    const coverName = `${id}${picExt}`;
    const coverPath = join(coverDir, coverName);
    if (!existsSync(coverPath)) {
      try {
        await mkdir(coverDir, { recursive: true });
        await writeFile(coverPath, picture.data);
      } catch (error) {
        processLog.warn(`[LocalMusicScan] 封面写入失败: ${filePath}`, error);
      }
    }
    cover = coverName;
  }

  const rawTitle = common?.title;
  const title = typeof rawTitle === "string" && rawTitle.trim() ? rawTitle.trim() : baseName;
  const artist = common?.artist || common?.albumartist || "";

  return {
    id,
    path: filePath,
    title,
    artist: String(artist),
    album: String(common?.album ?? ""),
    duration: Number(format?.duration) || 0,
    cover,
    mtime: statInfo.mtimeMs,
    size: statInfo.size,
    // music-metadata 输出 bps，界面按 kbps 展示
    bitrate: format?.bitrate ? Math.round(format.bitrate / 1000) : 0,
    track_number: common?.track?.no ?? undefined,
  };
};

/**
 * 扫描若干目录并写入曲库
 * @param db 曲库实例
 * @param dirPaths 扫描目录
 * @param coverDir 封面缓存目录
 * @param ignoreDelete 是否跳过删除同步
 * @param onProgress 进度回调
 * @param onTracksBatch 批量回调
 */
export const scanMusicLibraryJs = async (
  db: MusicStore,
  dirPaths: string[],
  coverDir: string,
  ignoreDelete: boolean,
  onProgress?: ScanProgressCallback,
  onTracksBatch?: ScanTracksCallback,
) => {
  const files: string[] = [];
  for (const dirPath of dirPaths) {
    await walkAudioFiles(dirPath, files);
  }

  const total = files.length;
  const seen = new Set<string>();
  let batch: MusicTrack[] = [];

  const flush = () => {
    if (batch.length === 0) return;

    try {
      db.addTracks(batch);
    } catch (error) {
      processLog.error("[LocalMusicScan] 写入曲库失败:", error);
    }

    try {
      onTracksBatch?.(batch);
    } catch {
      // 渲染层回调异常不应中断扫描
    }

    batch = [];
  };

  let done = 0;
  for (const filePath of files) {
    try {
      const track = await readTrack(filePath, coverDir);
      seen.add(track.path);
      batch.push(track);
      if (batch.length >= 40) flush();
    } catch (error) {
      processLog.error(`[LocalMusicScan] 解析失败: ${filePath}`, error);
    }

    done += 1;
    if (done === total || done % 5 === 0) {
      try {
        onProgress?.(done, total);
      } catch {
        // 进度回调异常忽略
      }
    }
  }
  flush();

  // 删除同步：只清理扫描目录范围内、文件已经不存在的记录
  if (!ignoreDelete) {
    const prefixes = dirPaths.map((dir) => (dir.endsWith(sep) ? dir : dir + sep));
    const deleted = db
      .getAllPaths()
      .filter((path) => prefixes.some((prefix) => path.startsWith(prefix)) && !seen.has(path));

    if (deleted.length > 0) {
      try {
        db.deleteTracks(deleted);
      } catch (error) {
        processLog.error("[LocalMusicScan] 清理失效记录失败:", error);
      }
    }
  }
};

export default scanMusicLibraryJs;
