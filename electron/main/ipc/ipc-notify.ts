import { ipcMain, Notification } from "electron";
import { spawn } from "node:child_process";
import { processLog } from "../logger";
import mainWindow from "../windows/main-window";

/**
 * 桌面通知
 *
 * Electron 的 Notification 在 Linux 上走 freedesktop 通知协议，
 * GNOME、KDE、XFCE、Cinnamon、MATE 只要装了通知服务就能收到。
 * 极少数没有通知服务的环境里再退回 notify-send。
 */
const showDesktopNotification = (title: string, body: string) => {
  const safeTitle = title || "Splayer Remix";

  try {
    if (Notification.isSupported()) {
      const notification = new Notification({
        title: safeTitle,
        body,
        silent: true,
        urgency: "low",
      });

      notification.on("click", () => {
        const win = mainWindow.getWin();
        if (win && !win.isDestroyed()) {
          if (win.isMinimized()) win.restore();
          win.show();
          win.focus();
        }
      });

      notification.show();
      return;
    }
  } catch (error) {
    processLog.warn("[Notify] 系统通知不可用，尝试 notify-send:", error);
  }

  try {
    spawn("notify-send", ["-a", "Splayer Remix", "-u", "low", safeTitle, body], {
      stdio: "ignore",
    }).unref();
  } catch (error) {
    processLog.warn("[Notify] notify-send 调用失败:", error);
  }
};

/** 初始化通知相关 IPC */
const initNotifyIpc = () => {
  ipcMain.on("notify-song", (_, payload: { title?: string; artist?: string; album?: string }) => {
    const title = payload?.title?.trim() || "Splayer Remix";
    const parts = [payload?.artist?.trim(), payload?.album?.trim()].filter(Boolean);
    showDesktopNotification(title, parts.join(" · ") || "正在播放");
  });
};

export { showDesktopNotification };
export default initNotifyIpc;
