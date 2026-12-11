<template>
  <div :class="['drive-home', { sti: isSti, mpower: isMpower }]">
    <template v-if="isMpower">
      <div class="mp-home">
        <div class="mp-tiles">
          <button
            v-for="(tile, index) in mpTiles"
            :key="tile.key"
            class="mp-tile"
            :class="{ active: index === mpActive }"
            @mouseenter="mpActive = index"
            @click="runMpTile(tile)"
          >
            <div class="mp-tile__head">
              <SvgIcon class="mp-tile__icon" :name="tile.icon" :size="15" />
              <span class="mp-tile__label">{{ tile.label }}</span>
            </div>
            <div class="mp-tile__body" :class="`body-${tile.key}`">
              <template v-if="tile.key === 'playing'">
                <img class="mp-tile__cover" :src="cover" alt="" />
                <div class="mp-tile__meta">
                  <b>{{ tile.value }}</b>
                  <span>{{ tile.sub }}</span>
                  <i class="mp-tile__line"><em :style="{ width: `${tile.progress}%` }" /></i>
                </div>
              </template>
              <template v-else-if="tile.key === 'playlists'">
                <div class="mp-tile__mosaic">
                  <img
                    v-for="(item, i) in tile.covers || []"
                    :key="i"
                    :src="item"
                    alt=""
                  />
                </div>
              </template>
              <template v-else>
                <b class="mp-tile__value">{{ tile.value }}</b>
                <span class="mp-tile__sub">{{ tile.sub }}</span>
              </template>
            </div>
            <span class="mp-tile__highlight" />
          </button>
        </div>
      </div>
    </template>

    <template v-else>
    <!-- 正在播放 -->
    <section v-if="!isSti" class="hero" @click="openDetail">
      <n-image :src="cover" class="hero-cover" preview-disabled />
      <div class="hero-info">
        <span class="hero-label">NOW PLAYING</span>
        <h2 class="hero-title">{{ songName }}</h2>
        <p class="hero-artist">{{ artistText }}</p>
        <div class="hero-track"><i :style="{ width: percent }" /></div>
        <span class="hero-time">{{ currentText }} / {{ durationText }}</span>
      </div>
    </section>

    <!-- 应用磁贴 -->
    <section class="tiles">
      <template v-for="tile in tiles" :key="tile.key">
        <RouterLink v-if="tile.name" :to="{ name: tile.name }" class="tile">
          <span class="tile-glass">
            <SvgIcon
              v-if="tile.plain"
              class="plain-icon"
              :name="tile.icon"
              :size="isSti ? 46 : 34"
            />
            <span
              v-else
              class="tile-icon"
              :class="isSti ? `tile-icon--${tile.tone}` : 'tile-icon--line'"
            >
              <SvgIcon :name="tile.icon" :size="isSti ? 30 : 34" />
            </span>
          </span>
          <span class="tile-label">{{ tile.label }}</span>
        </RouterLink>

        <button v-else class="tile" @click="tile.action">
          <span class="tile-glass">
            <SvgIcon
              v-if="tile.plain"
              class="plain-icon"
              :name="tile.icon"
              :size="isSti ? 46 : 34"
            />
            <span
              v-else
              class="tile-icon"
              :class="isSti ? `tile-icon--${tile.tone}` : 'tile-icon--line'"
            >
              <SvgIcon :name="tile.icon" :size="isSti ? 30 : 34" />
            </span>
          </span>
          <span class="tile-label">{{ tile.label }}</span>
        </button>
      </template>
    </section>

    </template>

    <div v-if="blackout" class="drive-blackout" @click="blackout = false">
      <span>轻触唤醒</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useDataStore, useLocalStore, useMusicStore, useSettingStore, useStatusStore } from "@/stores";
import { useRouter } from "vue-router";
import { openSetting } from "@/utils/modal";

const musicStore = useMusicStore();
const statusStore = useStatusStore();
const settingStore = useSettingStore();
const blackout = ref(false);
const isSti = computed(() => settingStore.driveStyle === "sti");
const isMpower = computed(() => !isSti.value);
const dataStore = useDataStore();
const localStore = useLocalStore();
const router = useRouter();
const mpActive = ref(0);

const qualityLabel = computed(() => {
  const map: Record<string, string> = {
    l: "128k",
    m: "192k",
    h: "320k",
    sq: "SQ",
    hr: "Hi-Res",
    je: "沉浸环绕声",
    sk: "超清母带",
    db: "杜比全景声",
    jm: "鲸云臻音",
  };
  return map[String(settingStore.songLevel ?? "h")] ?? String(settingStore.songLevel ?? "320k");
});

type MpTile = {
  key: string;
  label: string;
  icon: string;
  value: string;
  sub: string;
  progress?: number;
  covers?: string[];
  action: () => void;
};

const mpTiles = computed<MpTile[]>(() => {
  const recent = (dataStore.searchHistory ?? []).slice(-3).reverse();
  const playlists = dataStore.userLikeData?.playlists ?? [];
  const local = localStore.localSongs ?? [];
  const total = Number(statusStore.duration ?? 0) * 1000;
  const progress = total > 0 ? Math.min(100, (Number(statusStore.currentTime ?? 0) / total) * 100) : 0;
  return [
    {
      key: "search",
      label: "搜索",
      icon: "Search",
      value: recent[0] ?? "搜索音乐",
      sub: recent.length ? `最近：${recent.slice(0, 2).join(" / ")}` : "输入关键词",
      action: () => router.push({ name: "search", query: { keyword: recent[0] ?? "" } }),
    },
    {
      key: "online",
      label: "在线音乐",
      icon: "Discover",
      value: "发现音乐",
      sub: `音源 ${qualityLabel.value} · 热门推荐`,
      action: () => router.push({ name: "discover" }),
    },
    {
      key: "playing",
      label: "正在播放",
      icon: "Music",
      value: songName.value,
      sub: artistText.value || "未知艺术家",
      progress,
      action: () => openDetail(),
    },
    {
      key: "playlists",
      label: "我的歌单",
      icon: "HeartBit",
      value: playlists.length ? `${playlists.length} 个歌单` : "还没有歌单",
      sub: playlists[0]?.name ?? "收藏的歌单会显示在这里",
      covers: playlists.slice(0, 4).map((item) => item.cover ?? ""),
      action: () => router.push({ name: "like" }),
    },
    {
      key: "local",
      label: "本地音乐",
      icon: "Folder",
      value: `${local.length} 首本地歌曲`,
      sub: local[0]?.name ?? "扫描本地音乐文件夹",
      action: () => router.push({ name: "local" }),
    },
    {
      key: "podcast",
      label: "播客",
      icon: "Radio",
      value: "播客电台",
      sub: "热门播客与节目",
      action: () => router.push({ name: "radio-hot" }),
    },
    {
      key: "download",
      label: "下载",
      icon: "Download",
      value: "下载管理",
      sub: "已下载与缓存歌曲",
      action: () => router.push({ name: "download" }),
    },
    {
      key: "settings",
      label: "设置",
      icon: "SettingsLine",
      value: "系统设置",
      sub: `当前音质：${qualityLabel.value}`,
      action: () => openSetting("appearance"),
    },
    {
      key: "quit",
      label: "关闭应用",
      icon: "Power",
      value: "退出",
      sub: "关闭播放器",
      action: () => {
        window.electron?.ipcRenderer?.send("quit-app");
      },
    },
  ];
});

const runMpTile = (tile: { action: () => void }) => tile.action();

const cover = computed(() => musicStore.songCover);
const songName = computed(() => musicStore.playSong?.name || "未在播放");

const artistText = computed(() => {
  const artists = (musicStore.playSong as { artists?: unknown })?.artists;
  if (Array.isArray(artists)) {
    return (
      artists.map((item) => (typeof item === "string" ? item : item?.name ?? "")).join(" / ") ||
      "Splayer Remix"
    );
  }
  return typeof artists === "string" && artists ? artists : "Splayer Remix";
});

const percent = computed(() => {
  const duration = Number(statusStore.duration ?? 0);
  const current = Number(statusStore.currentTime ?? 0);
  if (!duration) return "0%";
  return `${Math.min(100, (current / duration) * 100)}%`;
});

const pad = (v: number) => String(v).padStart(2, "0");
const formatTime = (ms: number) => {
  if (!ms || ms < 0) return "0:00";
  return `${Math.floor(ms / 60000)}:${pad(Math.floor((ms % 60000) / 1000))}`;
};

const currentText = computed(() => formatTime(Number(statusStore.currentTime ?? 0)));
const durationText = computed(() => formatTime(Number(statusStore.duration ?? 0)));

const openDetail = () => {
  statusStore.showFullPlayer = true;
};

const tiles: Array<{
  key: string;
  name?: string;
  label: string;
  icon: string;
  tone: string;
  plain?: boolean;
  action?: () => void;
}> = [
  { key: "discover", name: "discover", label: "发现", icon: "Discover", tone: "pink" },
  { key: "podcast", name: "radio-hot", label: "播客", icon: "Radio", tone: "purple" },
  { key: "media", name: "local", label: "媒体", icon: "Music", tone: "red" },
  { key: "like", name: "like", label: "收藏", icon: "PlayList", tone: "green" },
  { key: "download", name: "download", label: "下载", icon: "Download", tone: "orange" },
  { key: "mylike", name: "like-songs", label: "MyLike", icon: "HeartBit", tone: "navy" },
  {
    key: "settings",
    label: "设置",
    icon: "SettingsLine",
    tone: "slate",
    action: () => openSetting("appearance"),
  },
  {
    key: "about",
    label: "关于",
    icon: "Info",
    tone: "blue",
    action: () => openSetting("about"),
  },
  {
    key: "display-off",
    label: "关闭应用",
    icon: "Power",
    tone: "dark",
    plain: true,
    action: () => {
      window.electron?.ipcRenderer?.send("quit-app");
    },
  },
];
</script>

<style scoped lang="scss">
.drive-home {
  display: flex;
  flex-direction: column;
  gap: clamp(12px, 1.6vh, 20px);
  padding: clamp(10px, 1.4vh, 18px) 0;
}

.hero {
  display: flex;
  align-items: center;
  gap: clamp(14px, 1.6vw, 22px);
  padding: clamp(14px, 1.8vh, 22px) clamp(16px, 1.8vw, 26px);
  border-radius: var(--drv-radius);
  cursor: pointer;
  background: var(--drv-panel);
  border: 1px solid var(--drv-line);
  box-shadow: var(--drv-shadow);

  .hero-cover {
    width: clamp(96px, 12vh, 132px);
    height: clamp(96px, 12vh, 132px);
    border-radius: var(--drv-radius-sm);
    overflow: hidden;
    flex: none;
  }

  .hero-info {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
    flex: 1;

    .hero-label {
      font-size: 10px;
      letter-spacing: 3px;
      color: var(--drv-accent);
    }

    .hero-title {
      margin: 0;
      font-size: clamp(18px, 2.2vw, 26px);
      color: var(--drv-text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .hero-artist {
      margin: 0;
      font-size: 13px;
      color: var(--drv-dim);
    }

    .hero-track {
      position: relative;
      height: 4px;
      margin-top: 8px;
      border-radius: 2px;
      background-color: var(--drv-field);
      overflow: hidden;

      i {
        position: absolute;
        inset: 0 auto 0 0;
        display: block;
        background-image: var(--drv-accent-gradient);
      }
    }

    .hero-time {
      font-size: 11px;
      color: var(--drv-dim);
      font-variant-numeric: tabular-nums;
    }
  }
}

.tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(10px, 1.2vw, 16px);
}

@media (min-width: 1100px) {
  .drive-home:not(.sti) .tiles {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}

.drive-home.sti .tiles {
  grid-template-columns: repeat(3, clamp(90px, 15.6vh, 196px));
  justify-content: center;
  gap: clamp(14px, 2.2vw, 30px);
  padding-top: clamp(6px, 1vh, 12px);
}

.drive-home.sti .tile {
  width: clamp(88px, 15.4vh, 192px);
  padding: 0;
  background: transparent;
  border: none;
  box-shadow: none;
}

.drive-home.sti .tile {
  position: relative;
  width: clamp(88px, 15vh, 188px);
  height: clamp(88px, 15vh, 188px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  border-radius: 24px;
  overflow: hidden;
  background-color: rgba(3, 4, 6, 0.86);
  backdrop-filter: blur(10px) saturate(160%);
  -webkit-backdrop-filter: blur(10px) saturate(160%);
  border: 1px solid rgba(118, 126, 136, 0.5);

  // 右、下边亮（下边最亮）；左、上边是细线
  box-shadow:
    inset 0 -3px 0 rgba(255, 255, 255, 0.58),
    inset -2px 0 0 rgba(255, 255, 255, 0.4),
    inset 0 1px 0 rgba(0, 0, 0, 0.45),
    inset 1px 0 0 rgba(0, 0, 0, 0.32),
    0 8px 16px -10px rgba(0, 0, 0, 0.95);

  // 左上面反光，右下不反光
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background-image: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.22) 0%,
      rgba(255, 255, 255, 0.07) 22%,
      rgba(255, 255, 255, 0.02) 36%,
      transparent 46%
    );
  }

  // 圆角上的亮边：左下与右下（右上已有弱高光）
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    padding: 2px;
    background-image: conic-gradient(
      from 0deg,
      transparent 0deg,
      rgba(255, 255, 255, 0.3) 40deg,
      transparent 58deg,
      transparent 108deg,
      rgba(255, 255, 255, 0.85) 128deg,
      rgba(255, 255, 255, 0.85) 142deg,
      transparent 162deg,
      transparent 196deg,
      rgba(255, 255, 255, 0.85) 218deg,
      rgba(255, 255, 255, 0.85) 232deg,
      transparent 252deg
    );
    -webkit-mask:
      linear-gradient(#000 0 0) content-box,
      linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
  }
}

.drive-home.sti .tile-glass {
  display: contents;
}

.drive-home.sti .tile-icon {
  position: relative;
  z-index: 1;
  flex: none;
  width: clamp(50px, 9.4vh, 118px);
  height: clamp(50px, 9.4vh, 118px);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;

  :deep(svg) {
    position: relative;
    z-index: 1;
  }
}

.drive-home.sti .plain-icon {
  position: relative;
  z-index: 1;
  color: #ffffff;
  width: auto;
  height: auto;
}

.drive-home.sti .tile-label {
  position: relative;
  z-index: 1;
  font-size: 13px;
  color: #ffffff;
  letter-spacing: 0.3px;
}

.tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: clamp(16px, 2vh, 24px) 10px;
  border-radius: var(--drv-radius);
  background: var(--drv-panel);
  border: 1px solid var(--drv-line);
  color: var(--drv-text);
  text-decoration: none;
  cursor: pointer;
  font: inherit;

  &:hover {
    border-color: var(--drv-accent);
  }

  .tile-label {
    font-size: 12px;
    letter-spacing: 0.5px;
    color: var(--drv-text);
    opacity: 0.9;
  }
}

.tile-icon {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  color: #ffffff;

  &--blue {
    background-image:
      linear-gradient(165deg, rgba(255, 255, 255, 0.35), transparent 46%),
      linear-gradient(135deg, #4a7fc4, #2a5a91);
  }
  &--red {
    background-image:
      linear-gradient(165deg, rgba(255, 255, 255, 0.35), transparent 46%),
      linear-gradient(135deg, #c96a5e, #9a3a2e);
  }
  &--green {
    background-image:
      linear-gradient(165deg, rgba(255, 255, 255, 0.35), transparent 46%),
      linear-gradient(135deg, #5aa86e, #2f7a48);
  }
  &--violet {
    background-image:
      linear-gradient(165deg, rgba(255, 255, 255, 0.35), transparent 46%),
      linear-gradient(135deg, #8a6fbf, #5a3f96);
  }
  &--slate {
    background-image:
      linear-gradient(165deg, rgba(255, 255, 255, 0.35), transparent 46%),
      linear-gradient(135deg, #9aa0a6, #5f666d);
  }
  &--teal {
    background-image:
      linear-gradient(135deg, #59b3a6, #2f7a72);
  }
  &--purple {
    background-image:
      linear-gradient(135deg, #7a5cb8, #4a2f86);
  }
  &--blue {
    background-image:
      linear-gradient(135deg, #4f8fd0, #2a5f9e);
  }
  &--orange {
    background-image:
      linear-gradient(135deg, #e09a4a, #b06a1e);
  }
  &--pink {
    background-image: linear-gradient(135deg, #ef9a94, #cf7a74);
  }
  &--navy {
    background-image: linear-gradient(135deg, #2f5f9e, #1a3a66);
  }
  &--dark {
    background-image:
      linear-gradient(165deg, rgba(255, 255, 255, 0.10), transparent 46%),
      linear-gradient(135deg, #3c4249, #23272c);
  }
  &--line {
    background-image: none;
    background-color: transparent;
    border: 1px solid var(--drv-line);
    color: var(--drv-text);
  }
}
</style>

<style lang="scss">
.drive-blackout {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #000;
  color: rgba(255, 255, 255, 0.35);
  font-size: 12px;
  letter-spacing: 2px;
  cursor: pointer;
}
</style>
