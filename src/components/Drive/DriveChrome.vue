<template>
  <div class="drive-chrome" :class="[isSti ? `wrx ${screenClass}` : 'idrive', { 'on-home': isHome }]">
    <!-- ================= iDrive ================= -->
    <template v-if="!isSti">
      <header class="mp-top">
        <button class="mp-home" title="主菜单" @click="router.push({ name: 'home' })">
          <SvgIcon name="Home" :size="19" />
        </button>
        <div class="mp-top__right">
          <span class="mp-clock">{{ clock }}</span>
          <button class="mp-full" title="全屏" @click="toggleFullscreen">
            <SvgIcon name="Expand" :size="17" />
          </button>
          <span class="mp-source">{{ sourceLabel }}</span>
          <span class="mp-signal"><i /><i /><i /><i /></span>
        </div>
      </header>

      <button
        class="mp-anchor"
        :class="{ active: hasSong }"
        :style="{ '--mp-progress': `${percent}` }"
        @click="openDetail"
      >
        <span class="mp-anchor__ring" />
        <SvgIcon :name="isPlaying ? 'Music' : 'MusicList'" :size="26" />
      </button>

      <footer class="mp-mini">
        <button class="mp-mini__open" @click="openDetail">
          <img class="mp-mini__cover" :src="cover || fallbackCover" alt="" />
          <span class="mp-mini__info">
            <b class="mp-mini__title">{{ songName }}</b>
            <span class="mp-mini__artist">{{ artistText || "未知艺术家" }}</span>
          </span>
        </button>
        <div class="mp-mini__volume">
          <button class="mp-mini__mute" @click="toggleMute">
            <SvgIcon :name="statusStore.playVolumeMute ? 'Disconnect' : 'Music'" :size="16" />
          </button>
          <n-slider
            :value="Math.round(Number(statusStore.playVolume ?? 0.5) * 100)"
            :min="0"
            :max="100"
            :step="1"
            :tooltip="false"
            :keyboard="false"
            class="mp-mini__slider"
            @update:value="(v: number) => changeVolume2(v)"
          />
        </div>
        <div class="mp-mini__controls">
          <button @click="player.nextOrPrev('prev')">
            <SvgIcon name="PlayNext" :size="18" class="flip" />
          </button>
          <button class="mp-mini__play" @click="player.playOrPause()">
            <SvgIcon :name="isPlaying ? 'Pause' : 'Play'" :size="20" />
          </button>
          <button @click="player.nextOrPrev('next')">
            <SvgIcon name="PlayNext" :size="18" />
          </button>
        </div>
        <div class="mp-mini__progress">
          <i :style="{ width: `${percent}%` }" />
        </div>
      </footer>
    </template>

    <!-- ================= WRX ================= -->
    <div v-else class="wrx-shell">
      <!-- 状态栏 -->
      <header class="wrx-status">
        <div class="out-temp">
          <span class="label">OUT TEMP</span>
          <b class="value">25<small>°C</small></b>
        </div>

        <div class="clock">
          {{ clock }}
          <small class="meridiem">{{ meridiem }}</small>
        </div>

        <div class="signals">
          <button class="wrx-search-btn" title="搜索" @click="toggleStiSearch">
            <SvgIcon name="Menu" :size="16" />
          </button>
          <button class="wrx-search-btn" title="全屏" @click="toggleFullscreen">
            <SvgIcon name="Expand" :size="16" />
          </button>
          <span class="sig"><i /><i /><i /></span>
        </div>
      </header>

      <!-- 搜索栏 -->
      <div v-if="stiSearchOpen" class="wrx-search">
        <input
          ref="stiSearchInputRef"
          v-model="keyword"
          class="search-input"
          placeholder="搜索音乐 / 歌手 / 专辑"
          @keydown.enter="handleSearch"
        />
      </div>

      <!-- 正在播放条 / 车辆信息栏 -->
      <div v-if="hasSong && !stiSearchOpen" class="wrx-nowbar" @click="openDetail">
        <img class="now-cover" :src="cover || fallbackCover" alt="cover" />
        <div class="now-meta">
          <span class="now-source">Media</span>
          <span class="now-title">{{ songName }}</span>
          <span class="now-artist">{{ artistText }}</span>
        </div>
        <span class="now-chev">›</span>
      </div>

      <div v-else-if="!stiSearchOpen" class="wrx-stats">
        <button class="chev" @click="back">‹</button>

        <div class="stat">
          <span class="stat-label">Accel</span>
          <span class="stat-value">0<small>%</small></span>
        </div>
        <div class="stat">
          <span class="stat-label">Fuel Cons.</span>
          <span class="stat-value">—</span>
        </div>
        <div class="stat">
          <span class="stat-label">Angle</span>
          <span class="stat-value">0<small>°</small></span>
        </div>

        <button class="chev" @click="openDetail">›</button>
      </div>

      <!-- 底部：页码 + 功能图标 + 空调条 -->
      <footer class="wrx-bottom">
        <div class="dots"><i /><i /></div>

        <div class="wrx-icons">
          <button class="round" @click="statusStore.playListShow = true"><SvgIcon name="PlayList" :size="20" /></button>
          <button class="round" @click="go('local')"><SvgIcon name="Music" :size="20" /></button>
          <button class="round round--home" @click="go('home')"><SvgIcon name="Home" :size="22" /></button>
          <button class="round" @click="go('discover')"><SvgIcon name="Discover" :size="20" /></button>
          <button class="round" @click="go('like')"><SvgIcon name="HeartBit" :size="20" /></button>
        </div>

        <div class="wrx-climate">
          <div class="climate-top">
            <button class="metal-key arrow-key" @click="player.nextOrPrev('prev')">
              <SvgIcon name="PlayNext" :size="16" class="flip" />
            </button>

            <button class="metal-key info-key" @click="player.playOrPause()">
              <span class="vol-num">{{ volumeNumber }}</span>
              <span class="vol-tags">
                <i class="tag">SQ</i>
                <i class="tag">{{ playModeLabel }}</i>
              </span>
            </button>

            <button class="metal-key arrow-key" @click="player.nextOrPrev('next')">
              <SvgIcon name="PlayNext" :size="16" />
            </button>
          </div>

          <div class="climate-bottom">
            <button class="metal-key mute-key" @click="toggleMute">静音</button>
            <button class="metal-key step-key" @click="changeVolume(-0.05)">−</button>

            <span class="metal-key vol-bars">
              <i v-for="n in 10" :key="n" :class="{ lit: volumeLevel >= n }" />
            </span>

            <button class="metal-key step-key" @click="changeVolume(0.05)">+</button>
            <button class="metal-key max-key" @click="changeVolume(1)">最大</button>
          </div>
        </div>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useMusicStore, useSettingStore, useStatusStore } from "@/stores";
import { usePlayerController } from "@/core/player/PlayerController";

const router = useRouter();
const settingStore = useSettingStore();
const statusStore = useStatusStore();
const musicStore = useMusicStore();
const player = usePlayerController();

const route = useRoute();
const isHome = computed(() => route.name === "home");
const isSti = computed(() => settingStore.driveStyle === "sti");
const screenClass = computed(() => (settingStore.driveScreen === "narrow" ? "narrow" : "wide"));
const isPlaying = computed(() => statusStore.playStatus === true);
const percent = computed(() => {
  const total = Number(statusStore.duration ?? 0) * 1000;
  const cur = Number(statusStore.currentTime ?? 0);
  return total > 0 ? Math.min(100, (cur / total) * 100) : 0;
});
const sourceLabel = computed(() => (musicStore.playSong?.path ? "USB" : "在线"));
const hasSong = computed(() => musicStore.isHasPlayer);
const cover = computed(() => musicStore.songCover);
const fallbackCover = "/images/song.jpg?asset";
const songName = computed(() => musicStore.playSong?.name || "未在播放");
const artistText = computed(() => {
  const artists = (musicStore.playSong as { artists?: unknown })?.artists;
  if (Array.isArray(artists)) {
    return artists.map((item) => (typeof item === "string" ? item : item?.name ?? "")).join(" / ");
  }
  return typeof artists === "string" ? artists : "";
});



const keyword = ref("");
const stiSearchInputRef = ref<HTMLInputElement | null>(null);
const stiSearchOpen = ref(false);

const toggleStiSearch = () => {
  stiSearchOpen.value = !stiSearchOpen.value;
  if (stiSearchOpen.value) requestAnimationFrame(() => stiSearchInputRef.value?.focus());
};
const handleSearch = () => {
  if (!keyword.value.trim()) return;
  router.push({ name: "search", query: { keyword: keyword.value.trim() } });
};
const go = (name: string) => router.push({ name });
const back = () => router.back();

const clock = ref("");
const meridiem = ref("");
const pad = (v: number) => String(v).padStart(2, "0");
const updateClock = () => {
  const now = new Date();
  const hours = now.getHours();
  clock.value = `${pad(hours % 12 || 12)}:${pad(now.getMinutes())}`;
  meridiem.value = hours < 12 ? "AM" : "PM";
};

let timer: number | undefined;
onMounted(() => {
  updateClock();
  timer = window.setInterval(updateClock, 20000);
});
onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer);
});

const dragging = ref(false);
const sliderValue = ref(0);

watch(
  () => statusStore.currentTime,
  (value) => {
    if (!dragging.value) sliderValue.value = Number(value ?? 0);
  },
  { immediate: true },
);


const volumeLevel = computed(() => Math.round(Number(statusStore.playVolume ?? 0.5) * 10));
const volumeNumber = computed(() => Math.round(Number(statusStore.playVolume ?? 0.5) * 100));
const playModeLabel = computed(() => {
  if (String(statusStore.shuffleMode) !== "off") return "随机";
  const repeat = String(statusStore.repeatMode);
  if (repeat === "one") return "单曲";
  if (repeat === "list") return "循环";
  return "顺序";
});
const changeVolume2 = (value: number) => {
  player.setVolume(Math.min(1, Math.max(0, value / 100)));
};
const toggleMute = () => {
  const current = Number(statusStore.playVolume ?? 0.5);
  if (current > 0) {
    statusStore.playVolumeMute = current;
    player.setVolume(0);
  } else {
    player.setVolume(Number(statusStore.playVolumeMute ?? 0.5) || 0.5);
  }
};
const changeVolume = (delta: number) => {
  player.setVolume(Math.min(1, Math.max(0, Number(statusStore.playVolume ?? 0.5) + delta)));
};

const openDetail = () => {
  statusStore.showFullPlayer = true;
};

const toggleFullscreen = () => {
  window.electron?.ipcRenderer?.send("win-fullscreen");
  document.documentElement.classList.toggle("drive-fullscreen");
};
</script>

<style scoped lang="scss">
.drive-chrome {
  position: fixed;
  inset: 0;
  z-index: 45;
  pointer-events: none;
  font-family: "Noto Sans", "DejaVu Sans", system-ui, sans-serif;
}

// ================= iDrive =================
.status {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: clamp(40px, 5.2vh, 58px);
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 0 20px;
  color: var(--drv-text);
  background-color: var(--drv-bar);
  border-bottom: 1px solid var(--drv-line);
  pointer-events: auto;

  .menu {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 4px;
  }

  .search {
    flex: 1;
    max-width: 460px;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 34px;
    padding: 0 14px;
    border-radius: 17px;
    background-color: var(--drv-field);
    border: 1px solid var(--drv-line);
    color: var(--drv-dim);

    .search-input {
      flex: 1;
      min-width: 0;
      border: none;
      outline: none;
      background: transparent;
      color: var(--drv-text);
      font-size: 13px;

      &::placeholder {
        color: var(--drv-dim);
      }
    }
  }

  .status-right {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 14px;

    .clock {
      font-size: 16px;
      letter-spacing: 2px;
      font-variant-numeric: tabular-nums;
    }
  }

  .icon-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border: none;
    border-radius: 15px;
    background: transparent;
    color: var(--drv-text);
    cursor: pointer;

    &:hover {
      background-color: var(--drv-field);
    }
  }
}

.rail {
  position: absolute;
  top: clamp(40px, 5.2vh, 58px);
  bottom: clamp(104px, 14vh, 132px);
  left: 0;
  width: clamp(92px, 9.5vw, 132px);
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 8px;
  background-color: var(--drv-rail);
  border-right: 1px solid var(--drv-line);
  pointer-events: auto;
}

.rail-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 4px;
  border: none;
  border-radius: var(--drv-radius-sm);
  background: transparent;
  color: var(--drv-dim);
  text-decoration: none;
  cursor: pointer;
  font: inherit;

  &:hover {
    color: var(--drv-text);
    background-color: var(--drv-field);
  }

  &.router-link-active {
    color: #ffffff;
    background-image: var(--drv-accent-gradient);
  }

  .rail-label {
    font-size: 9px;
    letter-spacing: 1px;
    text-align: center;
  }
}

.dock {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  min-height: clamp(104px, 14vh, 132px);
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  padding: 8px 20px 10px;
  background-color: var(--drv-bar);
  border-top: 1px solid var(--drv-line);
  pointer-events: auto;
}

.progress {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--drv-dim);
  font-size: 12px;
  font-variant-numeric: tabular-nums;

  :deep(.n-slider) {
    flex: 1;
  }

  :deep(.n-slider-rail) {
    background-color: var(--drv-field);
  }

  :deep(.n-slider-rail__fill) {
    background-color: var(--drv-accent);
  }

  :deep(.n-slider-handle) {
    background-color: var(--drv-accent);
  }
}

.climate {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.temp {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--drv-text);

  span {
    min-width: 64px;
    text-align: center;
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }

  .auto {
    font-size: 10px;
    letter-spacing: 1px;
    color: var(--drv-dim);
  }
}

.temp-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid var(--drv-line);
  background-color: var(--drv-field);
  color: var(--drv-text);
  font-size: 15px;
  cursor: pointer;

  &:hover {
    border-color: var(--drv-accent);
    color: var(--drv-accent);
  }
}

.functions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.fn {
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  border-radius: 50%;
  background: transparent;
  color: var(--drv-text);
  cursor: pointer;

  &:hover {
    border-color: var(--drv-accent);
    color: var(--drv-accent);
  }

  .flip {
    transform: rotate(180deg);
  }
}

// ================= WRX =================
.wrx-shell {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  height: calc(100dvh - 16px);
  aspect-ratio: 3 / 4;
  max-width: 100vw;
  pointer-events: none;
  color: #ffffff;
  background: transparent;
}

.wrx.wide .wrx-shell {
  width: 100vw;
  height: 100dvh;
  aspect-ratio: auto;
  transform: none;
  top: 0;
  left: 0;
}

.wrx-status {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  pointer-events: auto;

  .out-temp {
    display: flex;
    flex-direction: column;
    line-height: 1.1;

    .label {
      font-size: 9px;
      letter-spacing: 1px;
      color: rgba(255, 255, 255, 0.6);
    }

    .value {
      font-size: 18px;
      font-weight: 600;

      small {
        font-size: 11px;
        font-weight: 400;
      }
    }
  }

  .clock {
    font-size: 30px;

    .meridiem {
      margin-left: 6px;
      font-size: 11px;
      font-weight: 400;
      color: rgba(255, 255, 255, 0.7);
    }

    font-weight: 500;
    letter-spacing: 1px;
    font-variant-numeric: tabular-nums;
  }

  .signals {
    display: flex;
    align-items: center;
    gap: 10px;

    .wrx-search-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      border: none;
      border-radius: 13px;
      background: transparent;
      color: #ffffff;
      cursor: pointer;
    }

    .sig {
      display: inline-flex;
      align-items: flex-end;
      gap: 2px;

      i {
        width: 2px;
        background-color: #ffffff;
        border-radius: 1px;

        &:nth-child(1) {
          height: 5px;
        }
        &:nth-child(2) {
          height: 8px;
        }
        &:nth-child(3) {
          height: 11px;
        }
      }
    }
  }
}

.wrx-nowbar {
  position: absolute;
  top: 56px;
  left: 0;
  right: 0;
  height: 56px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  cursor: pointer;
  pointer-events: auto;
  background-color: rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(8px);

  .now-cover {
    width: 40px;
    height: 40px;
    border-radius: 6px;
    object-fit: cover;
    flex: none;
    border: 1px solid rgba(255, 255, 255, 0.25);
  }

  .now-meta {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    line-height: 1.25;

    .now-source {
      font-size: 10px;
      color: rgba(255, 255, 255, 0.6);
      letter-spacing: 0.5px;
    }

    .now-title {
      font-size: 14px;
      color: #ffffff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .now-artist {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.65);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  .now-chev {
    font-size: 22px;
    color: rgba(255, 255, 255, 0.7);
  }

  // 子菜单：等粗白线；主界面：极淡中间亮
  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    background-color: rgba(255, 255, 255, 0.72);
  }
}

.on-home .wrx-nowbar::after {
  height: 1px;
  background-color: transparent;
  background-image: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.12) 50%,
    transparent
  );
}

.wrx-stats {
  position: absolute;
  top: 56px;
  left: 0;
  right: 0;
  height: 50px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 0 6px 8px;
  pointer-events: auto;

  .chev {
    width: 26px;
    height: 26px;
    border: none;
    background: transparent;
    color: #ffffff;
    font-size: 22px;
    line-height: 1;
    cursor: pointer;
    align-self: center;
  }

  .stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;

    .stat-label {
      font-size: 10px;
      color: rgba(255, 255, 255, 0.75);
    }

    .stat-value {
      font-size: 19px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;

      small {
        font-size: 11px;
        font-weight: 400;
        margin-left: 2px;
      }
    }
  }
}

.wrx-search {
  position: absolute;
  top: 56px;
  left: 0;
  right: 0;
  height: 52px;
  display: flex;
  align-items: center;
  padding: 0 14px;
  pointer-events: auto;

  .search-input {
    width: 100%;
    height: 36px;
    padding: 0 14px;
    border-radius: 18px;
    border: 1px solid rgba(255, 255, 255, 0.3);
    background-color: rgba(255, 255, 255, 0.08);
    color: #ffffff;
    font-size: 13px;
    outline: none;

    &::placeholder {
      color: rgba(255, 255, 255, 0.5);
    }
  }
}

.wrx-bottom {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 158px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  pointer-events: auto;
  background: transparent;
}



.dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  padding: 4px 0 6px;

  i {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background-color: rgba(255, 255, 255, 0.5);

    &:first-child {
      background-color: #ffffff;
    }
  }
}

.wrx-icons {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px 6px;

  .round {
    position: relative;
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 50%;
    background-color: rgba(10, 12, 16, 0.5);
    color: #ffffff;
    cursor: pointer;

    // 左上细线、右下粗线
    box-shadow:
      inset 0 -2.5px 0 rgba(255, 255, 255, 0.5),
      inset -1.8px 0 0 rgba(255, 255, 255, 0.34),
      inset 0 1px 0 rgba(0, 0, 0, 0.45),
      inset 1px 0 0 rgba(0, 0, 0, 0.28);

    // 左上与右下的亮边，贴合边缘线
    &::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      pointer-events: none;
      padding: 1.5px;
      background-image: conic-gradient(
        from 0deg,
        transparent 0deg,
        transparent 52deg,
        rgba(255, 255, 255, 0.5) 66deg,
        transparent 84deg,
        transparent 204deg,
        rgba(255, 255, 255, 0.62) 226deg,
        transparent 248deg
      );
      -webkit-mask:
        linear-gradient(#000 0 0) content-box,
        linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
    }
  }

  .round--home {
    width: 104px;
    height: 44px;
    border-radius: 22px;
  }
}

.wrx-climate {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px 10px 10px;
}

.climate-top,
.climate-bottom {
  display: flex;
  align-items: stretch;
  gap: 4px;
  width: 100%;
}

.climate-top {
  height: 46px;
}

.climate-bottom {
  height: 40px;
}

.metal-key {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 5px 10px;
  border-radius: 3px;
  border: 1px solid #34383d;
  background-image: linear-gradient(180deg, #33373c 0%, #26292d 46%, #1b1e21 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    inset 0 -2px 0 rgba(0, 0, 0, 0.55);
  color: #d7dce1;
  font-size: 10px;
  letter-spacing: 0.5px;
  cursor: pointer;
}

.arrow-key {
  width: 96px;
  flex: none;
}

.info-key {
  flex: 1;
  gap: 10px;
  padding: 3px 12px;
  background: transparent !important;
  border: 2px solid rgba(255, 255, 255, 0.72) !important;
  box-shadow: none !important;

  .vol-num {
    font-size: 22px;
    font-weight: 600;
    letter-spacing: 1px;
    font-variant-numeric: tabular-nums;
    color: #eef2f6;
  }

  .vol-tags {
    display: inline-flex;
    align-items: center;
    gap: 6px;

    .tag {
      padding: 1px 5px;
      font-size: 8px;
      border: 1px solid #4a5057;
      border-radius: 2px;
      color: #aeb6be;
      font-style: normal;
    }
  }
}

.mute-key {
  width: 96px;
  flex: none;
  font-size: 9px;
}

.step-key {
  width: 80px;
  flex: none;
  font-size: 14px;
}

.max-key {
  width: 96px;
  flex: none;
  font-size: 9px;
}

.vol-bars {
  flex: 1;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  gap: 2px;
  cursor: default;
  padding: 4px 8px;
  height: 30px;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  // 整条一起裁成右斜梯形，坡度很缓，没有锯齿
  clip-path: polygon(6% 100%, 6% 52%, 100% 8%, 100% 100%);

  i {
    flex: 1;
    height: 100%;
    background-color: rgba(255, 255, 255, 0.16);

    &.lit {
      background-color: rgba(255, 255, 255, 0.88);
    }
  }
}

.onoff-key {
  width: 78px;
  flex: none;
  font-size: 9px;

  .led {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: #2f6b3a;
  }
}

</style>
