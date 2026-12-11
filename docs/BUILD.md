# 构建与本地打包

## 1. 环境要求

| 依赖 | 版本 | 说明 |
|---|---|---|
| Node.js | ≥ 20（推荐 22） | 构建与运行主进程 |
| pnpm | 10.x | 仓库使用 `pnpm-lock.yaml` |
| Python | 3.x | `better-sqlite3` 等原生模块编译 |
| build-essential | 任意 | gcc/g++/make |
| rpm 工具 | 任意 | 打 `.rpm` 时需要 `rpmbuild` |
| flatpak-builder | 可选 | 打 Flatpak 时需要 |

Ubuntu / Debian 安装示例：

```bash
sudo apt install build-essential python3 rpm
corepack enable && corepack prepare pnpm@10 --activate
```

Fedora：

```bash
sudo dnf install gcc-c++ make python3 rpm-build
```

## 2. 安装依赖

```bash
cd source
pnpm install
```

> 原生模块（`better-sqlite3`、`sharp`）会走 `electron-rebuild`。
> 如果只想构建**兼容版**、不编译原生模块，可以：
> `pnpm install --ignore-scripts`（兼容版不需要 `.node`）。

## 3. 开发模式

```bash
pnpm dev
```

会同时启动主进程、渲染进程与内置 API 服务。

## 4. 类型检查与代码检查

```bash
pnpm typecheck     # 主进程 + 渲染进程
pnpm lint          # ESLint
```

## 5. 编译（不打包安装包）

```bash
pnpm exec electron-vite build
```

产物在 `out/`：

- `out/main/`：主进程
- `out/preload/`：预加载
- `out/renderer/`：渲染进程（Vue）

## 6. 打包 Linux 安装包

### 6.1 兼容版（不含原生模块，推荐给老发行版）

```bash
REMIX_COMPAT=1 pnpm exec electron-builder --linux deb rpm AppImage tar.gz \
  --config electron-builder.config.ts \
  --config.electronDist="$PWD/node_modules/electron/dist"
```

输出到 `dist/`：

```
dist/splayer-remix-<版本>-amd64.deb
dist/splayer-remix-<版本>-x86_64.rpm
dist/splayer-remix-<版本>-x86_64.AppImage
dist/splayer-remix-<版本>-x64.tar.gz
```

### 6.2 完整版（含原生模块）

```bash
pnpm exec electron-builder --linux deb rpm AppImage tar.gz \
  --config electron-builder.config.ts \
  --config.electronDist="$PWD/node_modules/electron/dist" \
  --config.directories.output=dist-full
```

输出到 `dist-full/`，文件名为 `splayer-remix-<版本>-full-<arch>.<ext>`。

> 打包后记得把文件名里的 `-full-` 补上（如果脚本没有自动重命名）：
> `splayer-remix-3.1.1-remix.76-amd64.deb` → `splayer-remix-3.1.1-remix.76-full-amd64.deb`

### 6.3 常见问题

- **下载 Electron 慢**：设置镜像
  ```bash
  export ELECTRON_BUILDER_BINARIES_MIRROR="https://npmmirror.com/mirrors/electron-builder-binaries/"
  ```
- **缺少 `rpmbuild`**：`.rpm` 会失败，安装 `rpm` 包或只打 deb/AppImage。
- **fpm 权限问题**：electron-builder 会在临时目录调用 `fpm`，确保 `/tmp` 可写。

## 7. Flatpak（可选）

```bash
cd /tmp && rm -rf flatpak-build && mkdir -p flatpak-build/app/files/{splayer-remix,bin,share/applications,share/icons/hicolor/512x512/apps}
cd flatpak-build
cp -r <项目>/dist-full/linux-unpacked/. app/files/splayer-remix/
cp <项目>/packaging/flatpak/io.github.tra.splayer_remix.desktop app/files/share/applications/
cp <项目>/build/icon.png app/files/share/icons/hicolor/512x512/apps/io.github.tra.splayer_remix.png
printf '#!/bin/sh\nexec zypak-wrapper.sh /app/splayer-remix/splayer-remix "$@"\n' > app/files/bin/splayer-remix
chmod +x app/files/bin/splayer-remix
printf '[Application]\nname=io.github.tra.splayer_remix\nruntime=org.electronjs.Electron2.BaseApp/x86_64/24.08\nsdk=org.freedesktop.Sdk/x86_64/24.08\ncommand=splayer-remix\n' > app/metadata
flatpak build-finish app --command=splayer-remix
flatpak build-export repo app
flatpak build-bundle repo splayer-remix.flatpak io.github.tra.splayer_remix
```

需要预先安装：

```bash
flatpak install flathub org.electronjs.Electron2.BaseApp//24.08
flatpak install flathub org.freedesktop.Sdk//24.08
```

## 8. 版本号

版本号写在 `package.json` 的 `version` 字段，格式：

```
3.1.1-remix.<N>
```

- `3.1.1`：跟随上游 SPlayer 的基础版本
- `remix.<N>`：本仓库的修订号，每次发布 +1

发版前修改：

```bash
cd source
node -e "const f='package.json';const p=require('./'+f);p.version='3.1.1-remix.77';require('fs').writeFileSync(f, JSON.stringify(p,null,2)+'\n')"
```

然后重新执行第 6 节的打包命令。
