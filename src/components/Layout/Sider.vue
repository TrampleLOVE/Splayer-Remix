<!-- 侧边栏 -->
<template>
  <div class="sider-all">
    <!-- Logo -->
    <div :class="['logo', { collapsed: statusStore.menuCollapsed }]" @click="router.push('/')">
      <Logo />
      <div class="logo-wordmark"><span class="logo-name">Splayer</span><span class="logo-remix">Remix</span></div>
    </div>
    <n-scrollbar
      :style="{
        maxHeight: `calc(100vh - ${musicStore.isHasPlayer && statusStore.showPlayBar ? 150 : 70}px)`,
      }"
    >
      <Menu />
    </n-scrollbar>
  </div>
</template>

<script setup lang="ts">
import { useStatusStore, useMusicStore } from "@/stores";

const router = useRouter();
const musicStore = useMusicStore();
const statusStore = useStatusStore();
</script>

<style lang="scss" scoped>
.sider-all {
  display: flex;
  flex-direction: column;
  .logo {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 70px;
    padding: 0 1rem;
    transition: transform 0.3s;
    cursor: pointer;

    .logo-wordmark {
      display: inline-flex;
      align-items: baseline;
      margin-left: 10px;
      white-space: nowrap;
      overflow: hidden;
      font-family: system-ui, "Noto Sans", "Noto Sans CJK SC", sans-serif;
      transition:
        width 0.3s,
        opacity 0.3s,
        margin 0.3s;

      .logo-name {
        font-family: system-ui, "Noto Sans", "Noto Sans CJK SC", sans-serif;
        font-size: 21px;
        font-weight: 400;
        letter-spacing: 1px;
        line-height: 1;
      }

      .logo-remix {
        margin-left: 6px;
        font-family: system-ui, "Noto Sans", "Noto Sans CJK SC", sans-serif;
        font-size: 13px;
        font-weight: 400;
        letter-spacing: 1.4px;
        opacity: 0.85;
        color: #1f9d6b;
      }
    }

    &.collapsed {
      .logo-wordmark {
        width: 0;
        opacity: 0;
        margin-left: 0;
      }
    }

    &:hover {
      transform: scale(1.05);
    }

    &:active {
      transform: scale(1);
    }
  }
}
</style>
