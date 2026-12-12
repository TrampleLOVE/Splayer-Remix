<div align="center">
<img alt="logo" height="100" width="100" src="public/icons/favicon.png" />

<h2>Splayer Remix</h2>
<p>SPlayer 的社区修改版，保留原版全部功能，改进 Linux 兼容性</p>

<p>
  <a href="https://github.com/TrampleLOVE/Splayer-Remix/releases/latest">
    <img alt="最新版本" src="https://img.shields.io/github/v/release/TrampleLOVE/Splayer-Remix?label=release&style=flat-square">
  </a>
  <img alt="协议" src="https://img.shields.io/badge/license-AGPL--3.0-blue?style=flat-square">
  <img alt="平台" src="https://img.shields.io/badge/platform-Linux-lightgrey?style=flat-square">
</p>

</div>

## 这是什么

Splayer Remix 基于 [SPlayer](https://github.com/SPlayer-Dev/SPlayer) 3.1.1 修改，遵循 AGPL-3.0。

原版在 Linux 上有个老问题：它的安装包依赖一个需要较新 glibc 的原生模块，在 Ubuntu 22.04、
Debian 11 这类系统上装完会遇到本地曲库空白、系统媒体控制失效、桌面歌词不显示、任务栏图标变成
齿轮。这个修改版把这些适配问题逐个补上了，同时还加了两套车机风格的界面和低占用模式。

网易云的搜索、歌单、排行榜、播客、评论，本地音乐扫描，下载与缓存，音效与均衡器，桌面歌词，
WebSocket 控制接口和插件系统都保留着，没有删减。默认外观也仍然是原版的界面和配色。

- 原版作者：[imsyy](https://github.com/imsyy)
- Remix 维护：TRA
- 与原作者没有隶属关系，独立发布

## 下载

同一个版本有两种构建，功能一致，区别只在是否带原生模块：

- **compat**：不带原生模块，本地曲库和媒体控制使用纯 JS 实现。老系统（Ubuntu 20.04、Debian 11）
  用这个，除了下载之外功能完整。
- **full**：带原生模块，扫描更快、下载可用，适合 Ubuntu 22.04 / Debian 12 及以上的新系统。

发行包格式：

| 格式 | 适用 |
| --- | --- |
| `.deb` | Debian、Ubuntu、Mint、Pop!_OS、Deepin |
| `.rpm` | Fedora、openSUSE |
| `.AppImage` | 任意发行版，加执行权限直接运行 |
| `.tar.gz` | 手动解压部署 |
| `.flatpak` | Flatpak 环境 / 不可变系统 |

安装示例：

```bash
# Debian / Ubuntu
sudo apt install ./splayer-remix-3.1.1-remix.76-amd64.deb

# Fedora
sudo dnf install ./splayer-remix-3.1.1-remix.76-x86_64.rpm

# AppImage
chmod +x splayer-remix-3.1.1-remix.76-x86_64.AppImage
./splayer-remix-3.1.1-remix.76-x86_64.AppImage
```

装好后可以在应用菜单里找到「Splayer Remix」，也可以在终端执行 `splayer-remix`。

## 文档

- [项目简介](docs/INTRO.md)：为什么做这个版本、具体改了什么
- [使用教程](docs/USER_GUIDE.md)：安装、上手、车机模式、桌面歌词、常见问题
- [版本与下载选择](docs/VARIANTS.md)：compat / full 的区别，按发行版选包
- [上游文档](docs/index.md)：接口、Socket、串流、原生模块等

## 许可

[AGPL-3.0](LICENSE)。修改和再分发请保留原作者版权声明，并提供源代码。

## 致谢

- [SPlayer](https://github.com/SPlayer-Dev/SPlayer)，原版作者 imsyy
- Vue、Naive UI、Electron、music-metadata、better-sqlite3 等开源项目
