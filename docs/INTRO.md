# Splayer Remix 简介与说明

## 这是什么

Splayer Remix 是 SPlayer 的社区修改版，遵循 AGPL-3.0 协议，基于上游 3.1.1 版本。

原版是一个完成度很高的本地 + 在线音乐播放器，但它的 Linux 发行包依赖一个需要较新 glibc 的原生模块，在 Ubuntu 22.04、Debian 11 这类系统上装完会出现：本地曲库空白、没有系统媒体控制、Wayland下桌面歌词不显示、包名错误导致任务栏图标变成齿轮。Remix 的主要工作就是把这些 Linux 适配问题处理掉，同时保持原版的功能与美术风格不变。
特点1 更好的兼容性, 可以运行在老内核的Linux发行版上
特点2 不砍掉Splayer原版的网易云音乐API, Wayland下的桌面歌词适配, 修复 Wayland 下窗口不映射、歌词不滚动, 齿轮图标修复, 适配绝大多数桌面环境
特点3 通知栏显示歌名 + 歌手 + 封面，带 ⏮ ⏯ ⏭
特点4 在老机器和低配机器上可以流畅运行
- 原版作者：imsyy
- Remix 维护：TRA
- 与原作者没有隶属关系，本项目独立发布

## 功能特点

### 本地曲库

- 纯 JS 扫描实现，不依赖需要 GLIBC 2.38 的原生模块
- 原生模块可用时优先使用（更快），不可用时自动回退，用户无感知
- 支持标签解析、内嵌封面缓存、增量入库、删除同步

### Linux 桌面适配

- 桌面歌词窗口：修复 Wayland 下"窗口不显示、歌词不滚动"的问题
- 窗口标识统一：可执行文件名、桌面项、图标名、`StartupWMClass` 完全一致，
  避免 GNOME / KDE 下图标显示成齿轮
- 系统媒体控制：内置纯 JS 的 MPRIS 服务，顶栏、锁屏、媒体键都能控制播放
- 切歌桌面通知：走 freedesktop 通知协议，GNOME、KDE、XFCE、Cinnamon、MATE 通用

### 三种界面模式

| 模式 | 说明 |
| --- | --- |
| 标准 | 原版界面与美术风格 |
| 低占用 | 精简界面，关闭动画、模糊、频谱与大背景，适合老机器 |
| iDrive | 拟物风格的车机中控界面，提供 Mpower 与 STI 两种风格 |

三个模式互不影响，随时可在「外观设置」里切换；iDrive 模式还可选择 Mpower / STI 两种风格。

### 其它

- 薄荷绿强调色（主题色、歌词色、图标）与原版的樱桃粉区分
- 切歌通知、桌面歌词、媒体控制都可在设置里单独开关
- 本地音乐页的分类标签（单曲 / 歌手 / 专辑 / 歌单 / 文件夹）带图标

## 版本对比

| 版本 | 原生模块 | 下载功能 | 媒体控制 | 体积 |
| --- | --- | --- | --- | --- |
| `compat` | 不含 | 不可用（会明确提示） | 内置纯 JS MPRIS | 较小 |
| `full` | 含 | 可用 | 原生 MPRIS | 较大 |

两种版本功能一致，区别只在原生模块。`full` 版本需要 glibc 2.34（Ubuntu 22.04 / Debian 12 及以上）。

## 系统要求

| 组件 | 需要 glibc |
| --- | --- |
| Electron 41 本体 | 2.25 |
| `better-sqlite3`（compat 可选） | 2.34 |
| 原生模块（仅 full） | 2.34 |

- **full**：Ubuntu 22.04 / Debian 12 及以上
- **compat**：better-sqlite3 加载失败时自动使用 JSON 曲库，下限接近 Electron 本体要求

## 注意事项

1. **字体**：界面使用系统字体，不内置第三方商业字体。
2. **网易云 API**：在线播放依赖网易云音乐接口，需要登录且受地区与账号权限限制；
   第三方接口可能随时变更或失效，这属于上游行为。
3. **原生模块**：`full` 版本的下载功能依赖 `native/tools`，该模块在较老的 glibc 上无法加载，
   此时下载会给出明确提示而不会崩溃。
4. **桌面歌词置顶**：Wayland 下窗口置顶由合成器决定，部分桌面环境可能不允许歌词始终置顶。
5. **AGPL-3.0**：本软件为 AGPL-3.0 开源软件，修改与再分发需保留原作者版权声明并提供源代码。
6. **与 SPlayer 共存**：包名、appId、配置目录、桌面项均独立，可与原版同时安装。

## 安装

```bash
# Debian / Ubuntu
sudo apt install ./splayer-remix-<版本>-amd64.deb

# Fedora / openSUSE
sudo dnf install ./splayer-remix-<版本>-x86_64.rpm

# 任意发行版（AppImage）
chmod +x splayer-remix-<版本>-x86_64.AppImage
./splayer-remix-<版本>-x86_64.AppImage

# Flatpak
flatpak install flathub org.electronjs.Electron2.BaseApp//24.08
flatpak install ./splayer-remix-<版本>-full-x86_64.flatpak
```

安装后可在终端用 `splayer-remix` 启动，或从应用菜单打开。

## 卸载

```bash
sudo apt remove splayer-remix
# 配置文件位于 ~/.config/Splayer Remix，如需彻底清理可手动删除
```

## 兼容性

| 组件 | 需要 glibc |
| --- | --- |
| Electron 41 本体 | 2.25 |
| `better-sqlite3`（本地曲库） | 2.34 |
| `native/tools`、`native/external-media-integration` | 2.34 |

`full` 变体由 `better-sqlite3` 与原生模块决定下限：**Ubuntu 22.04 / Debian 12 及以上**（glibc 2.34）。
`compat` 变体在 better-sqlite3 加载失败时会自动切换到纯 JS 的 JSON 曲库（`LocalMusicJsonDB`），
下限回到 Electron 本体（glibc 2.25）。
在 Ubuntu 20.04 容器里构建可以把下限降到 20.04（glibc 2.31），但 Node.js 20 要求 glibc 2.28，
所以 18.04 无法作为构建环境，也不在支持范围内。

### 两个构建变体

| 变体 | 原生模块 | 下载 | 媒体控制 |
| --- | --- | --- | --- |
| `compat`（默认） | 不含 | 不可用（会明确提示） | 内置纯 JS MPRIS |
| `full` | 含 | 可用 | 原生 MPRIS（`mpris-server`） |

compat 变体体积更小，除了下载之外功能完整；full 变体保留全部原版能力。

## 构建

需要 Node.js 20+ 与 pnpm 10+。

```bash
pnpm install
SKIP_NATIVE_BUILD=true pnpm build
pnpm exec electron-builder --linux deb rpm AppImage tar.gz --config electron-builder.config.ts
```

不编译原生模块（`SKIP_NATIVE_BUILD=true`）可以让产物在更老的发行版上运行。
Flatpak 的构建见 `packaging/flatpak/build.sh`。

## 致谢

- [SPlayer](https://github.com/SPlayer-Dev/SPlayer) —— 原版，作者 imsyy
- 原版使用到的开源项目（Vue、Naive UI、Electron、music-metadata、better-sqlite3 等）

## 许可

[AGPL-3.0](LICENSE)。修改与分发请同样遵守 AGPL-3.0，并保留原作者版权声明。
