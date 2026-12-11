# 打包说明

所有打包配置都在仓库根目录的 `electron-builder.config.ts` 里，产物输出到 `dist/`。

## 已在本机验证的格式

```bash
# compat 变体：不含原生模块，体积小
SKIP_NATIVE_BUILD=true pnpm build
REMIX_COMPAT=1 pnpm exec electron-builder --linux deb AppImage tar.gz --config electron-builder.config.ts

# full 变体：包含 native/*.node，需要先编译原生模块
SKIP_NATIVE_BUILD=true pnpm build
pnpm exec electron-builder --linux deb AppImage tar.gz --config electron-builder.config.ts
```

`REMIX_COMPAT=1` 会跳过 `extraResources` 里的原生模块，两者其余行为一致。

| 产物 | 说明 |
| --- | --- |
| `splayer-remix-<版本>-amd64.deb` | 安装后提供 `splayer-remix` 命令、桌面项与图标 |
| `splayer-remix-<版本>-x86_64.AppImage` | 单文件运行，无需安装 |
| `splayer-remix-<版本>-x64.tar.gz` | 手动解压部署 |

## 需要额外工具链的格式

### rpm

electron-builder 的 rpm 目标需要 `rpmbuild`：

```bash
sudo apt install rpm
pnpm exec electron-builder --linux rpm --config electron-builder.config.ts
```

如果不希望在本机安装，可以交给 GitHub Actions（`.github/workflows/build-linux.yml` 已在
`ubuntu-22.04` 上安装了对应工具链，构建后上传 deb / rpm / AppImage / tar.gz）。

也可以在**不修改系统**的前提下打包：用 `apt-get download rpm rpm-common` 把两个 deb 解包到
临时目录，把 `rpmbuild`/`rpm` 包成 wrapper 放进 PATH，并把 `RPM_CONFIGDIR` 指向解包出来的
`usr/lib/rpm` 即可。本仓库的 rpm 产物就是这样生成的。

### Flatpak

需要 `flatpak`、`flatpak-builder` 与 Electron 基础运行时：

```bash
sudo apt install flatpak flatpak-builder
flatpak remote-add --user --if-not-exists flathub https://flathub.org/repo/flathub.flatpakrepo
flatpak install --user flathub org.electronjs.Electron2.BaseApp//24.08

SKIP_NATIVE_BUILD=true pnpm build
pnpm exec electron-builder --linux dir --config electron-builder.config.ts
packaging/flatpak/build.sh dist
```

脚本会生成 `dist/splayer-remix.flatpak`。

### 没有 flatpak-builder 时的替代做法

只要系统里有 `flatpak` 客户端（不需要 root），也可以用 `build-finish` + `build-export` + `build-bundle`
手工导出，本仓库的 flatpak 产物就是这样生成的：

```bash
# 1. 准备应用树 app/files（应用本体 + bin 启动脚本 + desktop + 图标）与 app/metadata
# 2. 收尾并导出
flatpak build-finish app --command=splayer-remix
flatpak build-export repo app
flatpak build-bundle repo splayer-remix.flatpak io.github.tra.splayer_remix
```

`metadata` 里需要写明 `runtime=org.electronjs.Electron2.BaseApp/x86_64/24.08`，
运行端安装对应运行时即可。

## 降低 glibc 下限（20.04）

当前产物在 Ubuntu 22.04 上构建，依赖 glibc 2.34（`better-sqlite3` 与原生模块的下限）。
如果希望支持 Ubuntu 20.04（glibc 2.31），需要在 20.04 容器里构建：

```bash
docker run --rm -v "$PWD":/src -w /src ubuntu:20.04 bash -lc '
  apt-get update && apt-get install -y ca-certificates curl git xz-utils file build-essential python3 &&
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt-get install -y nodejs &&
  corepack enable && corepack prepare pnpm@10 --activate &&
  SKIP_NATIVE_BUILD=true pnpm install && SKIP_NATIVE_BUILD=true pnpm build &&
  pnpm exec electron-builder --linux deb AppImage tar.gz --config electron-builder.config.ts
'
```

更老的发行版（18.04）不支持：Node.js 20 要求 glibc 2.28，而 18.04 只有 2.27。

## 关于原生模块

`SKIP_NATIVE_BUILD=true` 会跳过 `native/` 下的 Rust 模块。这样做的好处是产物不依赖
较新的 glibc，能在 Ubuntu 18.04 / Debian 10 及以上运行；代价是"下载"等依赖原生模块的
功能会走纯 JS 回退或不可用。

如果需要完整原生能力，可以去掉该变量（需要 Rust 工具链），但产物只能在编译环境的
glibc 版本及以上运行。
