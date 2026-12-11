import { useSettingStore } from "@/stores";
import { watch } from "vue";

/** 关闭动画 */
const CLASS_NO_ANIM = "perf-no-anim";
/** 关闭模糊、阴影 */
const CLASS_NO_EFFECTS = "perf-no-effects";
/** 低占用模式 */
const CLASS_LITE = "perf-lite";
/** 低占用模式下的深色配色 */
const CLASS_LITE_DARK = "perf-lite-dark";
/** 当前为深色主题（全局标记） */
const CLASS_THEME_DARK = "theme-dark";
/** 车机（iDrive）模式 */
const CLASS_DRIVE = "perf-drive";
/** 车机风格 */
const CLASS_DRIVE_MPOWER = "drive-mpower";
const CLASS_DRIVE_STI = "drive-sti";
const CLASS_DRIVE_NARROW = "drive-narrow";
const CLASS_DRIVE_WIDE = "drive-wide";

/** 当前是否处于深色主题（与 Naive UI 的判断保持一致） */
const isDarkTheme = () => {
  const settingStore = useSettingStore();
  if (settingStore.themeMode === "dark") return true;
  if (settingStore.themeMode === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

/**
 * 把性能开关映射到根元素 class，具体的样式规则在 style/performance.scss 里
 */
const apply = () => {
  const settingStore = useSettingStore();
  const root = document.documentElement;

  root.classList.toggle(CLASS_NO_ANIM, settingStore.disableAnimations || settingStore.liteMode);
  root.classList.toggle(CLASS_NO_EFFECTS, settingStore.disableEffects || settingStore.liteMode);
  root.classList.toggle(CLASS_LITE, settingStore.liteMode);
  root.classList.toggle(CLASS_THEME_DARK, isDarkTheme());
  root.classList.toggle(CLASS_DRIVE, settingStore.driveMode);
  root.classList.toggle(
    CLASS_DRIVE_MPOWER,
    settingStore.driveMode && settingStore.driveStyle === "mpower",
  );
  root.classList.toggle(CLASS_DRIVE_STI, settingStore.driveMode && settingStore.driveStyle === "sti");

  // 背景自定义（车机 / 低占用互不影响）
  const fitMap: Record<string, string> = {
    cover: "cover",
    contain: "contain",
    fill: "100% 100%",
    tile: "auto",
    center: "auto",
  };
  const applyBg = (prefix: string, image: string, color: string, fit: string) => {
    const url = image.trim();
    root.style.setProperty(`--remix-${prefix}-bg`, url ? `url("${url}")` : "none");
    root.style.setProperty(`--remix-${prefix}-color`, color.trim() || "#04070c");
    root.style.setProperty(`--remix-${prefix}-size`, fitMap[fit] ?? "cover");
    root.style.setProperty(`--remix-${prefix}-repeat`, fit === "tile" ? "repeat" : "no-repeat");
  };
  applyBg("drive", settingStore.driveBgImage, settingStore.driveBgColor, settingStore.driveBgFit);
  applyBg("drive-wide", settingStore.driveBgWideImage, settingStore.driveBgColor, settingStore.driveBgWideFit);
  const narrowFull = settingStore.driveBgNarrowFull.trim();
  root.style.setProperty("--remix-drive-narrowfull-bg", narrowFull ? `url("${narrowFull}")` : "none");
  root.style.setProperty("--remix-drive-narrowfull-size", fitMap[settingStore.driveBgNarrowFullFit] ?? "cover");
  root.style.setProperty("--remix-drive-narrowfull-repeat", settingStore.driveBgNarrowFullFit === "tile" ? "repeat" : "no-repeat");
  applyBg("lite", settingStore.liteBgImage, settingStore.liteBgColor, settingStore.liteBgFit);

  root.style.setProperty("--remix-drive-font", settingStore.driveFont.trim() || "inherit");
  root.style.setProperty("--remix-lite-font", settingStore.liteFont.trim() || "inherit");
  root.classList.toggle(CLASS_DRIVE_NARROW, settingStore.driveMode && settingStore.driveScreen === "narrow");
  root.classList.toggle(CLASS_DRIVE_WIDE, settingStore.driveMode && settingStore.driveScreen === "wide");
  root.classList.toggle(CLASS_LITE_DARK, settingStore.liteMode && isDarkTheme());
};

/**
 * 初始化性能设置：先应用一次，之后跟随设置变化
 */
export const initPerformance = () => {
  const settingStore = useSettingStore();

  apply();
  watch(
    () => [
      settingStore.disableAnimations,
      settingStore.disableEffects,
      settingStore.liteMode,
      settingStore.driveMode,
      settingStore.driveStyle,
      settingStore.driveScreen,
      settingStore.driveBgImage,
      settingStore.driveBgColor,
      settingStore.driveBgFit,
      settingStore.liteBgImage,
      settingStore.liteBgColor,
      settingStore.liteBgFit,
      settingStore.driveFont,
      settingStore.liteFont,
      settingStore.driveBgWideImage,
      settingStore.driveBgWideFit,
      settingStore.driveBgNarrowFull,
      settingStore.driveBgNarrowFullFit,
    ],
    apply,
  );
  // 低占用模式下需要跟随明暗主题切换配色
  watch(() => settingStore.themeMode, apply);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply);
};
