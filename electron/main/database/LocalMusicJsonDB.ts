import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { processLog } from "../logger";
import type { MusicTrack } from "./LocalMusicDB";

/** 分析缓存条目 */
interface AnalysisEntry {
  data: string;
  mtime: number;
  size: number;
}

/** JSON 曲库文件结构 */
interface JsonStoreData {
  version: number;
  tracks: Record<string, MusicTrack>;
  analysis: Record<string, AnalysisEntry>;
}

/**
 * 纯 JS 的曲库实现
 *
 * better-sqlite3 是原生模块，需要 glibc 2.34，在老发行版上加载不了。
 * 这里用 JSON 文件保存曲库，接口与 LocalMusicDB 保持一致，
 * 由 LocalMusicService 在原生模块不可用时自动选用。
 */
export class LocalMusicJsonDB {
  private filePath: string;
  private tracks = new Map<string, MusicTrack>();
  private analysis = new Map<string, AnalysisEntry>();
  private dirty = false;
  private flushTimer: NodeJS.Timeout | null = null;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  /** 初始化：读取已有的 JSON 曲库 */
  public init() {
    if (!existsSync(this.filePath)) return;

    try {
      const raw = readFileSync(this.filePath, "utf-8");
      const data = JSON.parse(raw) as Partial<JsonStoreData>;

      for (const [path, track] of Object.entries(data.tracks ?? {})) {
        this.tracks.set(path, track);
      }
      for (const [path, entry] of Object.entries(data.analysis ?? {})) {
        this.analysis.set(path, entry);
      }

      processLog.info(`[JsonDB] 已加载曲库: ${this.tracks.size} 首`);
    } catch (error) {
      processLog.error("[JsonDB] 曲库文件读取失败:", error);
    }
  }

  /** 兼容 SQLite 版本的迁移入口：JSON 后端本身就用 JSON，无需迁移 */
  public async migrateFromJsonIfNeeded(jsonPath: string) {
    if (this.tracks.size > 0 || jsonPath === this.filePath || !existsSync(jsonPath)) return;

    try {
      const data = JSON.parse(readFileSync(jsonPath, "utf-8")) as Partial<JsonStoreData>;
      for (const [path, track] of Object.entries(data.tracks ?? {})) {
        this.tracks.set(path, track);
      }
      this.markDirty();
    } catch (error) {
      processLog.error("[JsonDB] 旧版曲库迁移失败:", error);
    }
  }

  public getTrack(path: string): MusicTrack | undefined {
    return this.tracks.get(path);
  }

  public addTracks(tracks: MusicTrack[]) {
    if (tracks.length === 0) return;
    for (const track of tracks) {
      this.tracks.set(track.path, track);
    }
    this.markDirty();
  }

  public deleteTracks(paths: string[]) {
    if (paths.length === 0) return;
    for (const path of paths) {
      this.tracks.delete(path);
      this.analysis.delete(path);
    }
    this.markDirty();
  }

  public clearTracks() {
    this.tracks.clear();
    this.analysis.clear();
    this.markDirty();
  }

  public getAllPaths(): string[] {
    return [...this.tracks.keys()];
  }

  public getAllTracks(): MusicTrack[] {
    return [...this.tracks.values()];
  }

  public getTracksInPath(dirPath: string): MusicTrack[] {
    const prefix = dirPath.endsWith("/") ? dirPath : `${dirPath}/`;
    return [...this.tracks.values()].filter((track) => track.path.startsWith(prefix));
  }

  public getAnalysis(path: string): AnalysisEntry | undefined {
    return this.analysis.get(path);
  }

  public saveAnalysis(path: string, data: string, mtime: number, size: number) {
    this.analysis.set(path, { data, mtime, size });
    this.markDirty();
  }

  public close() {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.flush();
  }

  /** 标记有改动，延迟落盘，避免扫描时频繁写大文件 */
  private markDirty() {
    this.dirty = true;
    if (this.flushTimer) return;

    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.flush();
    }, 400);
  }

  /** 原子写入 JSON 文件 */
  private flush() {
    if (!this.dirty) return;

    try {
      const data: JsonStoreData = {
        version: 2,
        tracks: Object.fromEntries(this.tracks),
        analysis: Object.fromEntries(this.analysis),
      };
      mkdirSync(dirname(this.filePath), { recursive: true });
      const tmpPath = `${this.filePath}.tmp`;
      writeFileSync(tmpPath, JSON.stringify(data), "utf-8");
      renameSync(tmpPath, this.filePath);
      this.dirty = false;
    } catch (error) {
      processLog.error("[JsonDB] 曲库写入失败:", error);
    }
  }
}

export default LocalMusicJsonDB;
