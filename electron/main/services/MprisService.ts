import { app } from "electron";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import dbus, { type BusInterface } from "dbus-next";
import type { MetadataParam, PlaybackStatus, SystemMediaEvent, TimelinePayload } from "@emi";

const { Interface, ACCESS_READ } = dbus.interface;
const { Variant } = dbus;

/** MPRIS 服务名与对象路径 */
const BUS_NAME = "org.mpris.MediaPlayer2.splayer_remix";
const OBJECT_PATH = "/org/mpris/MediaPlayer2";

/** 播放状态，MPRIS 额外支持 Stopped */
type MprisStatus = PlaybackStatus | "Stopped";

/**
 * Linux 媒体控制服务
 *
 * 官方实现依赖 native/external-media-integration，这个原生模块在部分发行版上
 * 无法加载（需要较新的 glibc）。这里用纯 JS 的 dbus-next 实现一份 MPRIS 服务，
 * 让顶栏、锁屏、媒体键在没有原生模块时也能控制播放。
 */
class MprisService {
  private bus: BusInterface | null = null;
  private iface: InstanceType<typeof Interface> | null = null;
  private dispatch: ((event: SystemMediaEvent) => void) | null = null;
  private started = false;

  private status: MprisStatus = "Stopped";
  private title = "";
  private artist = "";
  private album = "";
  private durationMs = 0;
  private positionMs = 0;
  private positionAt = 0;
  private artUrl = "";
  private trackKey = "";
  private rate = 1;
  private volume = 1;
  private shuffle = false;
  private repeatMode: "None" | "Track" | "List" = "None";

  /** 当前音轨的 MPRIS 对象路径 */
  private get trackPath(): string {
    return `/org/splayer_remix/track/${this.trackKey || "unknown"}`;
  }

  /** 当前播放位置（含播放中的时间补偿） */
  private get livePositionMs(): number {
    if (this.status !== "Playing") return this.positionMs;
    const elapsed = Date.now() - this.positionAt;
    return Math.min(this.positionMs + elapsed, this.durationMs || this.positionMs + elapsed);
  }

  /**
   * 初始化并注册 MPRIS
   * @param dispatch 把媒体键事件回传给渲染进程
   */
  public async init(dispatch: (event: SystemMediaEvent) => void) {
    if (this.started) return;
    this.dispatch = dispatch;

    try {
      this.bus = dbus.sessionBus();
      const root = new RootInterface();
      this.iface = new PlayerInterface(this);
      this.bus.export(OBJECT_PATH, root);
      this.bus.export(OBJECT_PATH, this.iface);

      const reply = await this.bus.requestName(BUS_NAME, 4 /* DO_NOT_QUEUE */);
      // 1 = PRIMARY_OWNER
      if (reply !== 1) {
        console.warn("[Mpris] 无法获取 D-Bus 名称，媒体控制不可用:", reply);
        return;
      }

      this.started = true;
      console.log("[Mpris] 已注册", BUS_NAME);
    } catch (error) {
      console.error("[Mpris] 初始化失败:", error);
    }
  }

  /** 更新歌曲元数据 */
  public updateMetadata(payload: MetadataParam) {
    if (!this.started) return;

    const nextKey = payload.ncmId
      ? `NCM-${payload.ncmId}`
      : createHash("sha1")
          .update(`${payload.songName ?? ""}|${payload.authorName ?? ""}`)
          .digest("hex")
          .slice(0, 12);
    const changedTrack = nextKey !== this.trackKey;

    this.trackKey = nextKey;
    this.title = payload.songName ?? "";
    this.artist = payload.authorName ?? "";
    this.album = payload.albumName ?? "";
    if (typeof payload.duration === "number" && payload.duration > 0) {
      this.durationMs = payload.duration;
    }
    if (changedTrack) {
      this.positionMs = 0;
      this.positionAt = Date.now();
    }

    void this.resolveCover(payload);
    this.emit(["Metadata"]);
  }

  /** 更新播放状态 */
  public updatePlayState(payload: { status: PlaybackStatus }) {
    if (!this.started) return;

    this.status = payload.status;
    this.positionMs = this.livePositionMs;
    this.positionAt = Date.now();
    this.emit(["PlaybackStatus"]);
  }

  /** 更新进度 */
  public updateTimeline(payload: TimelinePayload) {
    if (!this.started) return;

    if (typeof payload.totalTime === "number" && payload.totalTime > 0) {
      this.durationMs = payload.totalTime;
    }
    if (typeof payload.currentTime === "number") {
      this.positionMs = payload.currentTime;
      this.positionAt = Date.now();
    }
  }

  /** 更新播放速率 */
  public updatePlaybackRate(rate: number) {
    this.rate = rate || 1;
    this.emit(["Rate"]);
  }

  /** 更新音量 */
  public updateVolume(volume: number) {
    this.volume = volume ?? 1;
    this.emit(["Volume"]);
  }

  /** 更新播放模式 */
  public updatePlayMode(payload: { isShuffling: boolean; repeatMode: "None" | "Track" | "List" }) {
    this.shuffle = payload.isShuffling;
    this.repeatMode = payload.repeatMode;
    this.emit(["Shuffle", "LoopStatus"]);
  }

  /** 释放资源 */
  public destroy() {
    try {
      this.bus?.disconnect();
    } catch {
      // 忽略
    }
    this.started = false;
  }

  // ---------- 供 MPRIS 接口读取 ----------
  public getStatus(): MprisStatus {
    return this.status;
  }
  public getPositionMs(): number {
    return this.livePositionMs;
  }
  public getDurationMs(): number {
    return this.durationMs;
  }
  public getRate(): number {
    return this.rate;
  }
  public getVolume(): number {
    return this.volume;
  }
  public getShuffle(): boolean {
    return this.shuffle;
  }
  public getRepeatMode(): string {
    return this.repeatMode;
  }
  public getTrackPath(): string {
    return this.trackPath;
  }
  public getArtUrl(): string {
    return this.artUrl;
  }
  public getMetadata() {
    return {
      "mpris:trackid": new Variant("o", this.trackPath),
      "mpris:length": new Variant("x", Math.round(this.durationMs * 1000)),
      ...(this.artUrl ? { "mpris:artUrl": new Variant("s", this.artUrl) } : {}),
      "xesam:title": new Variant("s", this.title || "Splayer Remix"),
      "xesam:artist": new Variant("as", this.artist ? [this.artist] : [""]),
      "xesam:album": new Variant("s", this.album || ""),
    };
  }

  /** 发送给渲染进程 */
  public send(event: SystemMediaEvent) {
    this.dispatch?.(event);
  }

  /** 广播属性变化 */
  private emit(names: string[]) {
    if (!this.iface) return;
    try {
      const changed: Record<string, unknown> = {};
      for (const name of names) {
        changed[name] = (this.iface as unknown as Record<string, unknown>)[name];
      }
      Interface.emitPropertiesChanged(this.iface, changed);
    } catch (error) {
      console.warn("[Mpris] 广播属性失败:", error);
    }
  }

  /** 把封面转成本地文件，MPRIS 客户端普遍只认 file:// */
  private async resolveCover(payload: MetadataParam) {
    const coverDir = join(app.getPath("userData"), "mpris-covers");
    const key = createHash("sha1").update(this.trackKey).digest("hex").slice(0, 16);

    try {
      if (payload.coverData && payload.coverData.length > 0) {
        await mkdir(coverDir, { recursive: true });
        const file = join(coverDir, `${key}.jpg`);
        await writeFile(file, payload.coverData);
        this.artUrl = `file://${file}`;
        this.emit(["Metadata"]);
        return;
      }

      const url = payload.originalCoverUrl;
      if (url && /^https?:\/\//.test(url)) {
        await mkdir(coverDir, { recursive: true });
        const file = join(coverDir, `${key}.jpg`);
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (res.ok) {
          await writeFile(file, Buffer.from(await res.arrayBuffer()));
          this.artUrl = `file://${file}`;
          this.emit(["Metadata"]);
        }
      }
    } catch (error) {
      // 封面失败不影响播放控制
      console.warn("[Mpris] 封面处理失败:", error);
    }
  }
}

/** org.mpris.MediaPlayer2 */
class RootInterface extends Interface {
  constructor() {
    super("org.mpris.MediaPlayer2");
  }
  get Identity() {
    return "Splayer Remix";
  }
  get DesktopEntry() {
    return "splayer-remix";
  }
  get CanQuit() {
    return false;
  }
  get CanRaise() {
    return false;
  }
  get HasTrackList() {
    return false;
  }
  get SupportedUriSchemes() {
    return [] as string[];
  }
  get SupportedMimeTypes() {
    return [] as string[];
  }
}
RootInterface.configureMembers({
  properties: {
    Identity: { signature: "s", access: ACCESS_READ },
    DesktopEntry: { signature: "s", access: ACCESS_READ },
    CanQuit: { signature: "b", access: ACCESS_READ },
    CanRaise: { signature: "b", access: ACCESS_READ },
    HasTrackList: { signature: "b", access: ACCESS_READ },
    SupportedUriSchemes: { signature: "as", access: ACCESS_READ },
    SupportedMimeTypes: { signature: "as", access: ACCESS_READ },
  },
});

/** org.mpris.MediaPlayer2.Player */
class PlayerInterface extends Interface {
  private service: MprisService;

  constructor(service: MprisService) {
    super("org.mpris.MediaPlayer2.Player");
    this.service = service;
  }

  get PlaybackStatus() {
    return this.service.getStatus();
  }
  get LoopStatus() {
    return this.service.getRepeatMode();
  }
  get Rate() {
    return this.service.getRate();
  }
  get Shuffle() {
    return this.service.getShuffle();
  }
  get Metadata() {
    return this.service.getMetadata();
  }
  get Volume() {
    return this.service.getVolume();
  }
  get Position() {
    return Math.round(this.service.getPositionMs() * 1000);
  }
  get MinimumRate() {
    return 0.5;
  }
  get MaximumRate() {
    return 2;
  }
  get CanGoNext() {
    return true;
  }
  get CanGoPrevious() {
    return true;
  }
  get CanPlay() {
    return true;
  }
  get CanPause() {
    return true;
  }
  get CanSeek() {
    return true;
  }
  get CanControl() {
    return true;
  }

  Next() {
    this.service.send({ type: "NextSong" });
  }
  Previous() {
    this.service.send({ type: "PreviousSong" });
  }
  Pause() {
    this.service.send({ type: "Pause" });
  }
  Play() {
    this.service.send({ type: "Play" });
  }
  PlayPause() {
    this.service.send({ type: this.service.getStatus() === "Playing" ? "Pause" : "Play" });
  }
  Stop() {
    this.service.send({ type: "Stop" });
  }
  Seek(offsetUs: number) {
    this.service.send({ type: "Seek", positionMs: this.service.getPositionMs() + offsetUs / 1000 });
  }
  SetPosition(_trackId: string, positionUs: number) {
    this.service.send({ type: "Seek", positionMs: positionUs / 1000 });
  }
}
PlayerInterface.configureMembers({
  properties: {
    PlaybackStatus: { signature: "s", access: ACCESS_READ },
    LoopStatus: { signature: "s", access: ACCESS_READ },
    Rate: { signature: "d", access: ACCESS_READ },
    Shuffle: { signature: "b", access: ACCESS_READ },
    Metadata: { signature: "a{sv}", access: ACCESS_READ },
    Volume: { signature: "d", access: ACCESS_READ },
    Position: { signature: "x", access: ACCESS_READ },
    MinimumRate: { signature: "d", access: ACCESS_READ },
    MaximumRate: { signature: "d", access: ACCESS_READ },
    CanGoNext: { signature: "b", access: ACCESS_READ },
    CanGoPrevious: { signature: "b", access: ACCESS_READ },
    CanPlay: { signature: "b", access: ACCESS_READ },
    CanPause: { signature: "b", access: ACCESS_READ },
    CanSeek: { signature: "b", access: ACCESS_READ },
    CanControl: { signature: "b", access: ACCESS_READ },
  },
  methods: {
    Next: { inSignature: "", outSignature: "" },
    Previous: { inSignature: "", outSignature: "" },
    Pause: { inSignature: "", outSignature: "" },
    PlayPause: { inSignature: "", outSignature: "" },
    Stop: { inSignature: "", outSignature: "" },
    Play: { inSignature: "", outSignature: "" },
    Seek: { inSignature: "x", outSignature: "" },
    SetPosition: { inSignature: "ox", outSignature: "" },
  },
  signals: {
    Seeked: { signature: "x" },
  },
});

export const mprisService = new MprisService();
export default mprisService;
