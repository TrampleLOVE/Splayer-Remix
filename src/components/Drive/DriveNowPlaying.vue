<template>
  <div class="drive-np" :class="[`style-${style}`, { 'lyrics-only': lyricsOnly }]" @click.self="close">
    <button class="close" title="退出" @click="close">
      <SvgIcon name="Down" :size="20" />
    </button>

    <div v-if="isMpower" class="np-mp2">
      <div class="np-mp2__bg" :style="{ backgroundImage: `url(${cover || fallback})` }" />

      <header class="np-mp2__top">
        <span class="np-mp2__clock">{{ clockText }}</span>
        <button class="np-mp2__home" title="主菜单" @click="goHome">
          <SvgIcon name="Home" :size="18" />
        </button>
        <button class="np-mp2__back" @click="close">
          <SvgIcon name="ExitToApp" :size="18" />
        </button>
      </header>

      <aside class="np-mp2__list">
        <div class="np-mp2__tabs">
          <button class="active">音乐列表</button>
          <button @click="cyclePlayMode">{{ playModeText }}</button>
        </div>
        <div class="np-mp2__scroll">
          <button
            v-for="(song, index) in queue"
            :key="`${song.id}-${index}`"
            class="np-mp2__row"
            :class="{ active: song.id === musicStore.playSong?.id }"
            @click="playAt(song)"
          >
            <span class="num">{{ index + 1 }}.</span>
            <span class="name">{{ song.name }}</span>
          </button>
          <p v-if="!queue.length" class="lyric-empty">播放列表为空</p>
        </div>
      </aside>

      <section class="np-mp2__cover">
        <img :src="cover || fallback" alt="cover" />
        <button class="np-mp2__like" :class="{ liked: isLiked }" @click="collect">
          <SvgIcon :name="isLiked ? 'Favorite' : 'FavoriteBorder'" :size="30" />
        </button>
      </section>

      <section class="np-mp2__side">
        <h1 class="np-mp2__title">{{ songName }}</h1>
        <p class="np-mp2__artist">{{ artistText }}</p>
        <div ref="lyricBox" class="np-mp2__lyrics">
          <p v-if="!lyrics.length" class="lyric-empty">暂无歌词</p>
          <p
            v-for="(line, index) in lyrics"
            :key="`mp2-${index}-${line.time}`"
            :class="['lyric-line', { active: index === activeIndex }]"
          >
            <span class="line-text">{{ line.text }}</span>
            <span v-if="line.translated" class="line-trans">{{ line.translated }}</span>
          </p>
        </div>
      </section>

      <footer class="np-mp2__bar">
        <div class="np-mp2__progress">
          <span>{{ currentText }}</span>
          <n-slider
            v-model:value="sliderValue"
            :step="0.01"
            :min="0"
            :max="duration || 1"
            :tooltip="false"
            :keyboard="false"
            @update:value="onSeek"
            @dragstart="dragging = true"
            @dragend="dragging = false"
          />
          <span>{{ durationText }}</span>
        </div>
        <div class="np-mp2__controls">
          <button @click="cyclePlayMode">
            <SvgIcon :name="playModeIcon" :size="20" />
          </button>
          <button class="np-tri" @click="player.nextOrPrev('prev')">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M17 4 L6 12 L17 20 Z" fill="currentColor" />
            </svg>
          </button>
          <button class="np-mp2__play" @click="player.playOrPause()">
            <svg v-if="isPlaying" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" />
              <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" />
            </svg>
            <svg v-else viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M7 4 L20 12 L7 20 Z" fill="currentColor" />
            </svg>
          </button>
          <button class="np-tri" @click="player.nextOrPrev('next')">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M7 4 L18 12 L7 20 Z" fill="currentColor" />
            </svg>
          </button>
          <button :class="{ active: isLiked }" @click="collect">
            <SvgIcon :name="isLiked ? 'Favorite' : 'FavoriteBorder'" :size="20" />
          </button>
        </div>
        <button class="np-mp2__exit" @click="close">退出详情</button>
      </footer>
    </div>

    <div v-else class="np-body">
      <div v-if="!lyricsOnly" class="np-cover">
        <img :src="cover || fallback" alt="cover" />
      </div>

      <div class="np-info">
        <span class="np-label">NOW PLAYING</span>
        <h1 class="np-title">{{ songName }}</h1>
        <p class="np-artist">{{ artistText }}</p>
        <p class="np-album">{{ albumText }}</p>

        <div class="np-progress">
          <span class="time">{{ currentText }}</span>
          <n-slider
            v-model:value="sliderValue"
            :step="0.01"
            :min="0"
            :max="duration || 1"
            :tooltip="false"
            :keyboard="false"
            @update:value="onSeek"
            @dragstart="dragging = true"
            @dragend="dragging = false"
          />
          <span class="time">{{ durationText }}</span>
        </div>

        <div class="np-controls">
          <button class="ctrl" @click="player.nextOrPrev('prev')">
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
              <path d="M17 4 L6 12 L17 20 Z" fill="currentColor" />
            </svg>
          </button>
          <button class="ctrl ctrl--main" @click="player.playOrPause()">
            <svg v-if="isPlaying" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
              <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" />
              <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" />
            </svg>
            <svg v-else viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
              <path d="M7 4 L20 12 L7 20 Z" fill="currentColor" />
            </svg>
          </button>
          <button class="ctrl" @click="player.nextOrPrev('next')">
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
              <path d="M7 4 L18 12 L7 20 Z" fill="currentColor" />
            </svg>
          </button>
        </div>

        <div ref="lyricBox" class="np-lyrics">
          <p v-if="!lyrics.length" class="lyric-empty">暂无歌词</p>
          <p
            v-for="(line, index) in lyrics"
            :key="`${index}-${line.time}`"
            :class="['lyric-line', { active: index === activeIndex }]"
          >
            <span class="line-text">{{ line.text }}</span>
            <span v-if="line.translated" class="line-trans">{{ line.translated }}</span>
          </p>
        </div>

        <div class="np-tools">
          <button class="tool" :class="{ active: isLiked }" @click="collect">
            <SvgIcon name="HeartBit" :size="18" />
          </button>
          <button class="tool" @click="addToPlaylist">
            <SvgIcon name="PlaylistAdd" :size="18" />
          </button>
          <button class="tool" :class="{ active: lyricsOnly }" @click="lyricsOnly = !lyricsOnly">
            <SvgIcon name="MusicList" :size="18" />
          </button>
          <button class="tool" @click="cyclePlayMode">
            <SvgIcon :name="playModeIcon" :size="18" />
          </button>
          <button class="tool" @click="cycleQuality">
            <SvgIcon name="Music" :size="18" />
          </button>
          <button class="tool" @click="openEqualizer">
            <SvgIcon name="Eq" :size="18" />
          </button>
          <button class="tool" :class="{ active: statusStore.abLoop.enable }" @click="openABLoop">
            <SvgIcon name="RepeatSong" :size="18" />
          </button>
          <button class="tool" @click="openAutoClose">
            <SvgIcon name="SortClockDown" :size="18" />
          </button>
          <button class="tool" @click="openChangeRate">
            <SvgIcon name="PlayRate" :size="18" />
          </button>
          <button class="tool" @click="statusStore.playListShow = true">
            <SvgIcon name="PlayList" :size="18" />
          </button>
        </div>

        <div class="np-volume">
          <SvgIcon name="VolumeUp" :size="18" />
          <n-slider
            v-model:value="volumeValue"
            :step="0.01"
            :min="0"
            :max="1"
            :tooltip="false"
            :keyboard="false"
            @update:value="onVolume"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SongType } from "@/types/main";
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useDataStore, useMusicStore, useSettingStore, useStatusStore } from "@/stores";
import { openABLoop, openAutoClose, openChangeRate, openEqualizer, openPlaylistAdd } from "@/utils/modal";
import { toLikeSong } from "@/utils/auth";
import { usePlayerController } from "@/core/player/PlayerController";

const settingStore = useSettingStore();
const statusStore = useStatusStore();
const musicStore = useMusicStore();
const player = usePlayerController();

const style = computed(() => settingStore.driveStyle);
const isPlaying = computed(() => statusStore.playStatus === true);
const cover = computed(() => musicStore.songCover);
const fallback = "/images/song.jpg?asset";
const songName = computed(() => musicStore.playSong?.name || "未在播放");

const artistText = computed(() => {
  const artists = (musicStore.playSong as { artists?: unknown })?.artists;
  if (Array.isArray(artists)) {
    return artists.map((item) => (typeof item === "string" ? item : item?.name ?? "")).join(" / ");
  }
  return typeof artists === "string" ? artists : "";
});

const albumText = computed(() => {
  const album = (musicStore.playSong as { album?: unknown })?.album;
  return typeof album === "string" ? album : (album as { name?: string })?.name || "";
});

const duration = computed(() => Number(statusStore.duration ?? 0));
const dragging = ref(false);
const sliderValue = ref(0);
const volumeValue = ref(Number(statusStore.playVolume ?? 0.5));

watch(
  () => statusStore.currentTime,
  (value) => {
    if (!dragging.value) sliderValue.value = Number(value ?? 0);
  },
  { immediate: true },
);

watch(
  () => statusStore.playVolume,
  (value) => {
    volumeValue.value = Number(value ?? 0.5);
  },
);

const onSeek = (value: number) => player.setSeek(value);
const onVolume = (value: number) => player.setVolume(value);

const pad = (v: number) => String(v).padStart(2, "0");
const formatTime = (ms: number) => {
  if (!ms || ms < 0) return "0:00";
  return `${Math.floor(ms / 60000)}:${pad(Math.floor((ms % 60000) / 1000))}`;
};

const currentText = computed(() => formatTime(Number(statusStore.currentTime ?? 0)));
const durationText = computed(() => formatTime(duration.value));

/** 歌词行 */
const lyrics = computed(() => {
  const raw = (musicStore.songLyric?.lrcData ?? []) as Array<{
    startTime?: number;
    words?: Array<{ word?: string }>;
  }>;
  return raw
    .map((line) => ({
      time: Number(line.startTime ?? 0),
      text: (line.words ?? []).map((word) => word.word ?? "").join(""),
      translated: String((line as { translatedLyric?: string }).translatedLyric ?? "").trim(),
    }))
    .filter((line) => line.text.trim().length > 0);
});

const activeIndex = computed(() => {
  const time = Number(statusStore.currentTime ?? 0);
  let index = -1;
  for (let i = 0; i < lyrics.value.length; i += 1) {
    if (lyrics.value[i].time <= time) index = i;
    else break;
  }
  return index;
});

const lyricBox = ref<HTMLElement | null>(null);

const scrollToActive = async (smooth = true) => {
  await nextTick();
  const box = lyricBox.value;
  if (!box) return;
  const active = box.querySelector<HTMLElement>(".lyric-line.active");
  if (!active) return;

  const boxRect = box.getBoundingClientRect();
  const activeRect = active.getBoundingClientRect();
  const offset = activeRect.top - boxRect.top;

  box.scrollTo({
    top: box.scrollTop + offset - box.clientHeight / 2 + activeRect.height / 2,
    behavior: smooth ? "smooth" : "auto",
  });
};

watch(activeIndex, () => scrollToActive(true), { flush: "post" });
watch(
  () => musicStore.playSong?.id,
  () => scrollToActive(false),
  { flush: "post" },
);
onMounted(() => scrollToActive(false));

const playModeIcon = computed(() => {
  if (String(statusStore.shuffleMode) !== "off") return "Shuffle";
  const repeat = String(statusStore.repeatMode);
  if (repeat === "one") return "RepeatOne";
  if (repeat === "list") return "Repeat";
  return "PlayNext";
});



const cyclePlayMode = () => {
  const shuffleOn = String(statusStore.shuffleMode) !== "off";
  const repeat = String(statusStore.repeatMode);
  if (!shuffleOn && repeat === "off") {
    player.toggleShuffle("on");
  } else if (shuffleOn) {
    player.toggleShuffle("off");
    player.toggleRepeat("list");
  } else if (repeat === "list") {
    player.toggleRepeat("one");
  } else {
    player.toggleRepeat("off");
  }
};

const qualityLevels = ["standard", "higher", "exhigh", "lossless"];
const qualityText = computed(() => {
  const level = String(settingStore.songLevel ?? "exhigh");
  const map: Record<string, string> = {
    standard: "标准",
    higher: "较高",
    exhigh: "极高",
    lossless: "无损",
  };
  return map[level] ?? "极高";
});

const cycleQuality = () => {
  const index = qualityLevels.indexOf(String(settingStore.songLevel));
  settingStore.songLevel = qualityLevels[(index + 1) % qualityLevels.length] as typeof settingStore.songLevel;
  window.$message?.success(`音质：${qualityText.value}`);
};





const lyricsOnly = ref(false);
const clockText = computed(() => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
});
const isMpower = computed(() => settingStore.driveStyle !== "sti");
const playModeText = computed(() => (statusStore.shuffleMode === "on" ? "随机播放" : "顺序播放"));
const queue = computed(() => dataStore.playList ?? []);
const playAt = (song: SongType) => {
  musicStore.playSong = song;
  player.playSong({ song, autoPlay: true, seek: 0 });
};
const dataStore = useDataStore();
const isLiked = computed(() => dataStore.isLikeSong(musicStore.playSong?.id ?? 0));
const collect = () => {
  if (musicStore.playSong?.id) toLikeSong(musicStore.playSong, !isLiked.value);
};
const addToPlaylist = () => {
  if (!musicStore.playSong?.id) return;
  openPlaylistAdd([musicStore.playSong], !!musicStore.playSong.path);
};

const router = useRouter();
const goHome = () => {
  close();
  router.push({ name: "home" });
};

const close = () => {
  statusStore.showFullPlayer = false;
};
</script>

<style scoped lang="scss">
.drive-np {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--drv-bg);
  background-image: var(--drv-bg-image);
  color: var(--drv-text);

  .close {
    position: absolute;
    top: 22px;
    right: 26px;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--drv-line);
    border-radius: 50%;
    background: transparent;
    color: var(--drv-text);
    cursor: pointer;

    &:hover {
      background-color: var(--drv-field);
    }
  }
}

.np-body {
  display: flex;
  align-items: center;
  gap: clamp(24px, 4vw, 64px);
  width: min(1100px, 88vw);
}

.np-cover {
  width: clamp(220px, 34vh, 420px);
  height: clamp(220px, 34vh, 420px);
  flex: none;
  border-radius: var(--drv-radius);
  overflow: hidden;
  border: 1px solid var(--drv-line);
  box-shadow: var(--drv-shadow);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
}

.np-info {
  flex: 1;
  min-width: 0;

  .np-label {
    font-size: 11px;
    letter-spacing: 3px;
    color: var(--drv-accent);
  }

  .np-title {
    margin: 8px 0 4px;
    font-size: clamp(26px, 3.4vw, 44px);
    font-weight: 600;
    line-height: 1.15;
    color: var(--drv-text);
  }

  .np-artist {
    margin: 0;
    font-size: clamp(14px, 1.4vw, 18px);
    color: var(--drv-dim);
  }

  .np-album {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--drv-dim);
    opacity: 0.8;
  }
}

.np-progress {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: clamp(18px, 3vh, 32px);
  color: var(--drv-dim);
  font-size: 13px;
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

.np-controls {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: clamp(18px, 3vh, 30px);

  .ctrl {
    width: 56px;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--drv-line);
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

  .ctrl--main {
    width: 72px;
    height: 72px;
    border: none;
    background-image: var(--drv-accent-gradient);
    color: #ffffff;
  }
}

.np-lyrics {
  margin-top: clamp(12px, 1.8vh, 20px);
  max-height: clamp(140px, 26vh, 240px);

  .lyrics-only & {
    max-height: 62vh;
  }
  overflow-y: auto;
  scrollbar-width: none;
  padding-right: 6px;

  &::-webkit-scrollbar {
    display: none;
  }

  .lyric-line {
    margin: 0;
    padding: 4px 0;
    font-size: 14px;
    line-height: 1.5;
    color: rgba(255, 255, 255, 0.35);
    transition: color 0.2s;

    .line-text,
    .line-trans {
      display: block;
    }

    .line-trans {
      font-size: 12px;
      opacity: 0.8;
    }

    &.active {
      color: var(--drv-accent);
      font-size: 16px;
      font-weight: 600;

      .line-trans {
        font-size: 13px;
      }
    }
  }

  .lyric-empty {
    margin: 0;
    font-size: 13px;
    color: var(--drv-dim);
  }
}

.np-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: clamp(14px, 2.2vh, 24px);

  .tool {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 34px;
    padding: 0;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background-color: rgba(255, 255, 255, 0.05);
    color: var(--drv-text);
    font-size: 12px;
    cursor: pointer;

    &:hover {
      border-color: var(--drv-accent);
    }

    &.active {
      border-color: var(--drv-accent);
      color: var(--drv-accent);
    }
  }
}

.np-volume {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: clamp(16px, 2.4vh, 26px);
  color: var(--drv-dim);

  :deep(.n-slider) {
    flex: 1;
    max-width: 240px;
  }

  :deep(.n-slider-rail) {
    background-color: var(--drv-field);
  }

  :deep(.n-slider-rail__fill) {
    background-color: var(--drv-accent);
  }
}

// 品牌材质
.style-mpower {
  .np-cover {
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.25),
      0 30px 60px -30px #000;
  }
}

.style-sti {
  .np-cover {
    border-color: rgba(255, 255, 255, 0.3);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.4),
      0 30px 60px -30px #000;
  }

  .np-info .np-title {
    text-shadow: 0 2px 18px rgba(0, 0, 0, 0.5);
  }
}
</style>
