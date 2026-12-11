<div align="center">
<img alt="logo" height="100" width="100" src="public/icons/favicon.png" />

<h2>Splayer Remix</h2>
<p>SPlayer 的社区修改版 · 保留原版功能 · 专为 Linux 优化</p>

</div>

> 更完整的介绍、注意事项与各版本说明见 [docs/INTRO.md](docs/INTRO.md)

## 文档

| 文档 | 内容 |
|---|---|
| [使用教程](docs/USER_GUIDE.md) | 安装、上手、车机模式、桌面歌词、常见问题 |
| [版本差异与选择](docs/VARIANTS.md) | 兼容版 / 完整版区别、发行版与格式选择、版本号规则 |
| [项目结构](docs/PROJECT_STRUCTURE.md) | 每个文件夹的用途 |
| [构建](docs/BUILD.md) | 环境依赖、开发、打包 deb/rpm/AppImage/Flatpak |
| [发布](docs/RELEASE.md) | 发布到 GitHub、创建 Release、搭建 apt/rpm 源 |
| [项目简介](docs/INTRO.md) | 项目定位与功能说明 |

## 这是什么

Splayer Remix 基于 [SPlayer](https://github.com/SPlayer-Dev/SPlayer) 3.1.1 修改而来，遵循 AGPL-3.0 协议。

原版很好用，但它的 Linux 包依赖一个需要较新 glibc 的原生模块，在 Ubuntu 22.04、Debian 11 这类
发行版上装完会出现本地曲库为空、没有媒体控制、桌面歌词不显示、图标变成齿轮等问题。
Remix 把这些问题逐个处理掉，同时**保留原版的全部功能**：网易云音乐 API、下载、缓存、插件、
WebSocket 控制接口都还在。

- 原版作者：[imsyy](https://github.com/imsyy)
- Remix 维护：TRA
- 与原作者没有隶属关系，本修改版独立发布

## 特点

### 本地曲库，不挑发行版

扫描逻辑用纯 JS 重写（`music-metadata` + `better-sqlite3`），不再依赖需要 `GLIBC_2.38` 的原生模块。
原生模块可用时仍然优先使用它，速度更快；不可用时自动回退，用户无感。

支持标签解析、内嵌封面缓存、分批入库、进度回调与删除同步。

### Wayland 与桌面环境适配

- 桌面歌词窗口在 Wayland 下补齐了显示与置顶逻辑，不再出现"窗口存在但不显示、歌词不滚动"
- 可执行文件名、桌面项、图标名、`StartupWMClass` 保持完全一致，从源头避免 Wayland 下图标变成齿轮
- GNOME、KDE、XFCE、Cinnamon、MATE 下都能正常显示窗口与图标

### 媒体控制

内置 MPRIS 服务（纯 JS 实现），在原生媒体集成模块不可用时自动接管：

- 顶栏日期菜单、锁屏、媒体键都能看到歌名、歌手、专辑与封面
- 支持上一首、播放/暂停、下一首
- 封面会自动下载到本地缓存，以 `file://` 提供给桌面环境（MPRIS 客户端普遍只认本地文件）

### 性能选项与低占用模式

设置里新增「性能与低占用」页面：

- 关闭界面动画
- 关闭模糊、毛玻璃与阴影
- 低占用模式：纯色背景、去掉装饰性元素，接近早期轻量播放器的观感

三个开关即时生效并自动保存，适合老机器长时间使用。

## 安装

| 格式 | 适用场景 |
| --- | --- |
| `.deb` | Debian / Ubuntu，安装后可用 `splayer-remix` 命令启动 |
| `.AppImage` | 任意发行版，赋予执行权限后直接运行 |
| `.tar.gz` | 手动解压部署 |
| `.flatpak` | Flatpak 环境 |

示例（deb）：

```bash
sudo apt install ./splayer-remix_*_amd64.deb
splayer-remix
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
