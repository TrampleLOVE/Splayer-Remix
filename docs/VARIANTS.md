# 版本差异与发行版选择

## 1. 两类构建：兼容版 vs 完整版

同一个版本号会产出两套安装包，功能完全一致，差别只在**原生模块**。

| 项目 | 兼容版 | 完整版 |
|---|---|---|
| 目录 | `dist/` | `dist-full/` |
| 文件名 | `splayer-remix-<ver>-amd64.deb` | `splayer-remix-<ver>-full-amd64.deb` |
| 原生 `.node` 模块 | 不含 | 含（媒体控制、任务栏歌词、工具） |
| 本地曲库 | 纯 JS 扫描 | 原生优先，失败自动回退纯 JS |
| 系统媒体控制（MPRIS） | 纯 JS 实现 | 原生 + 纯 JS 回退 |
| 任务栏歌词 | 纯 JS 渲染 | 原生窗口 |
| glibc 要求 | 低，Ubuntu 20.04 / Debian 10 可跑 | 较高，建议 Ubuntu 22.04+/Debian 12+ |
| 性能 | 正常 | 略好（扫描更快、媒体控制更稳） |
| 适用 | 老发行版、容器、不确定环境 | 新系统、追求最佳体验 |

> 两者**功能没有删减**，只是实现方式不同。不确定就用兼容版。

## 2. 如何按发行版选择安装包

| 发行版 | 推荐格式 | 说明 |
|---|---|---|
| Ubuntu 20.04 / 22.04 / 24.04 | `.deb` | 兼容版优先；22.04+ 也可用完整版 |
| Debian 10 / 11 / 12 | `.deb` | Debian 10/11 建议兼容版 |
| Linux Mint / Pop!_OS / elementary | `.deb` | 跟随其 Ubuntu 基底 |
| Deepin / UOS | `.deb` | 建议兼容版 |
| Fedora / RHEL / openSUSE | `.rpm` | 完整版通常可用 |
| Arch / Manjaro / EndeavourOS | `.AppImage` 或 `.tar.gz` | 也可自行写 PKGBUILD |
| 任意发行版（不想装依赖） | `.AppImage` | 需要 FUSE；没有 FUSE 用 `--appimage-extract` |
| 沙箱 / 原子发行版（Silverblue、Kinoite） | `.flatpak` | 完整版构建 |
| 无桌面环境 / 服务器 | `.tar.gz` | 手动解压运行 |

### 格式说明

- **deb**：`sudo apt install ./xxx.deb`，会自动装依赖
- **rpm**：`sudo dnf install ./xxx.rpm` 或 `sudo rpm -ivh`
- **AppImage**：`chmod +x` 后直接运行
- **tar.gz**：解压即用，适合排查问题或制作自己的包
- **flatpak**：`flatpak install ./xxx.flatpak`，沙箱运行

## 3. 版本号怎么读

```
3.1.1-remix.76-full-amd64.deb
│     │       │    │
│     │       │    └── 架构（amd64 / x86_64）
│     │       └────── 是否完整版（full = 含原生模块）
│     └────────────── 本仓库修订号，每次发布递增
└──────────────────── 上游 SPlayer 基础版本
```

- 修订号越大越新，例如 `remix.76` 比 `remix.70` 新
- 想升级：下载同格式、同变体的新版本号覆盖安装即可
- **不要混用**：兼容版与完整版之间来回覆盖安装也可以，配置会保留

## 4. 如何选择（决策流程）

1. 系统是 Ubuntu 20.04、Debian 10/11、Deepin 等老系统？
   → **兼容版 deb**
2. 系统较新（Ubuntu 22.04+、Debian 12+、Fedora 39+）？
   → **完整版 deb/rpm**
3. 不想折腾依赖、跨发行版？
   → **AppImage**（完整版或兼容版均可）
4. 用 Silverblue / Kinoite 等不可变系统？
   → **Flatpak**
5. 装完打不开或本地曲库为空？
   → 换**兼容版**再试（最常见的原因是原生模块与 glibc 不匹配）

## 5. 与原版 SPlayer 的差异

| 项目 | 原版 3.1.1 | Splayer Remix |
|---|---|---|
| Linux 老发行版 | 依赖 GLIBC 2.38，Ubuntu 22.04 下本地库为空 | 纯 JS 回退，20.04 起可用 |
| 系统媒体控制 | 依赖原生模块 | 纯 JS MPRIS + 原生双实现 |
| 桌面歌词 | Wayland 下不显示 | 修复显示/置顶/滚动 |
| 任务栏歌词 | 依赖原生模块 | 纯 JS 回退 |
| 车机模式 | 无 | STI（斯巴鲁 WRX）/ Mpower（宝马 iDrive） |
| 低占用模式 | 无 | 有（关闭动画/模糊/特效） |
| 桌面歌词置顶 | 无 | 可永远置顶 + 鼠标穿透 |
| 功能 | 完整 | **完全保留**，无删减 |

协议：AGPL-3.0，与上游一致。
