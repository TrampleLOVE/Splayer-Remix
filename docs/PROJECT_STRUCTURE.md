# 项目结构说明

本文说明仓库里每个目录/文件的用途，方便二次开发与排查问题。

```
splayer-remix/
├── src/                 # 渲染进程（Vue 3）源码
├── electron/            # 主进程 / 预加载 / 内置服务
├── native/              # 可选的原生模块（Rust / Node-API）
├── public/              # 静态资源（图标、字体、wasm、内置图片）
├── build/               # 打包用的安装脚本与图标（electron-builder 引用）
├── packaging/           # Flatpak 等额外打包配置
├── scripts/             # 构建/发布辅助脚本
├── docs/                # 文档
├── screenshots/         # 商店/README 用的界面截图
└── web/ windows/        # 平台相关的辅助文件
```

## 1. `src/` — 渲染进程

| 目录/文件 | 用途 |
|---|---|
| `src/main.ts` | 渲染进程入口，挂载 Vue、Pinia、路由 |
| `src/App.vue` | 根组件 |
| `src/router/` | 路由表（发现、本地、歌单、搜索、设置等） |
| `src/views/` | 页面级组件（Discover / Local / List / Radio / Drive …） |
| `src/components/` | 通用组件，按功能分子目录（Player、List、Card、Modal、Setting…） |
| `src/stores/` | Pinia 状态：`data`（列表/播放队列）、`music`（当前歌曲）、`status`（播放状态）、`setting`（设置）、`local`（本地曲库） |
| `src/core/` | 播放器内核：音频引擎、播放控制器、ffmpeg 解码 |
| `src/api/` | 网易云等接口封装 |
| `src/utils/` | 工具函数（主题色、性能模式、通知、文件、格式化…） |
| `src/composables/` | 组合式函数（列表滚动、菜单、搜索等） |
| `src/style/` | 全局 SCSS：`main.scss`（基础样式）、`drive.scss`（车机模式）、`performance.scss`（低占用模式）、`animate.scss` |
| `src/assets/` | 会被 Vite 处理并打入包内的资源：图标 SVG、字体（含 BankGothic）、默认歌词配置 |
| `src/types/` | TypeScript 类型定义 |

### 车机模式相关（STI / Mpower）

- `src/views/Drive/DriveHomeView.vue`：车机主界面（STI 九宫格 / Mpower 横向磁贴）
- `src/components/Drive/DriveChrome.vue`：车机上下栏（STI 状态栏、气候栏；Mpower 顶栏、圆形控制器、迷你播放条）
- `src/components/Drive/DriveNowPlaying.vue`：音乐详情页（STI 单列 / Mpower 三栏）
- `src/style/drive.scss`：车机模式全部样式与壁纸变量

## 2. `electron/` — 主进程

| 目录/文件 | 用途 |
|---|---|
| `electron/main/index.ts` | 主进程入口：单例、窗口、服务初始化 |
| `electron/main/windows/` | 各类窗口工厂：主窗口、桌面歌词、任务栏歌词、设置窗口 |
| `electron/main/ipc/` | IPC 处理器（播放、窗口、歌词、媒体、文件、通知…） |
| `electron/main/services/` | 主进程服务：本地曲库、MPV、MPRIS、缓存、WebSocket |
| `electron/main/store/` | 主进程持久化（electron-store） |
| `electron/main/utils/` | 原生模块加载、协议、开机自启等工具 |
| `electron/server/` | 内置 HTTP 服务：网易云 API 代理、解锁代理、QQ 音乐、控制接口 |
| `electron/preload/` | 预加载脚本，暴露 `window.electron` |
| `electron/config.ts` | 窗口尺寸、URL 等配置 |

## 3. `native/` — 原生模块（仅完整版打包）

- `external-media-integration`：系统媒体控制（MPRIS）原生实现
- `taskbar-lyric`：任务栏歌词
- `tools`：杂项原生命令
- `ferrous-opencc-wasm`：简繁转换（wasm）

这些 `.node` 文件只在**完整版**里分发；兼容版会自动回退到纯 JS 实现。

## 4. `public/` — 静态资源

图标、默认封面、`wasm/ffmpeg.wasm`、内置音效等。不会被打包器改写，直接复制。

## 5. `build/` 与 `packaging/`

- `build/`：electron-builder 用的安装前后脚本、`.deb` 图标（16–512）、`icon.png`
- `packaging/flatpak/`：Flatpak 的 desktop 文件与说明
- `packaging/README.md`：Flatpak 打包步骤

## 6. `docs/` — 文档

- `INTRO.md`：项目定位与功能说明
- `PROJECT_STRUCTURE.md`：本文件
- `BUILD.md`：构建与本地打包
- `RELEASE.md`：发布到 GitHub 与构建软件源
- `VARIANTS.md`：版本差异与发行版选择
- `USER_GUIDE.md`：面向用户的使用教程
- `api.md` / `socket.md` / `streaming.md` / `native.md`：接口与扩展文档

## 7. `scripts/`

构建辅助脚本（例如批量打包、版本号处理）。具体以脚本内注释为准。

## 8. 会被忽略、不提交的目录

`.gitignore` 已排除：`node_modules/`、`out/`、`dist/`、`dist-full/`、`target/`、`*.log`、`.env` 等。
发布产物只留在本地 `dist/` 与 `dist-full/`，不要提交进仓库。
