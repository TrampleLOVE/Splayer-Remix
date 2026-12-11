import { useSettingStore, useStatusStore } from "@/stores";

/** 旧版樱桃粉主题色 */
const LEGACY_PINK = ["#fe7971", "#f55e55", "#fc7971", "#ff7971"];

/** 新版薄荷绿主题色 */
const MINT = "#54f5b6";

/**
 * 主题色迁移
 *
 * 早期版本默认使用樱桃粉（#fe7971），设置会持久化在 localStorage 里，
 * 直接改默认值对已经运行过的用户不生效。这里在启动时把遗留的粉色设置迁移到薄荷绿。
 */
export const migrateLegacyThemeColor = () => {
  const settingStore = useSettingStore();
  const statusStore = useStatusStore();

  try {
    const custom = String(settingStore.themeCustomColor ?? "").toLowerCase();
    if (settingStore.themeColorType === "custom" && LEGACY_PINK.includes(custom)) {
      settingStore.themeCustomColor = MINT;
    }

    const background = statusStore.backgroundConfig;
    if (background && typeof background.customColor === "string") {
      if (LEGACY_PINK.includes(background.customColor.toLowerCase())) {
        background.customColor = MINT;
      }
    }
  } catch {
    // 迁移失败时保持原样，不影响启动
  }
};
