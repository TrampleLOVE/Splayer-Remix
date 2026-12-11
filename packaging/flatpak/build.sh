#!/bin/sh
# 构建 Flatpak 包
#
# 依赖：
#   flatpak、flatpak-builder，以及 org.electronjs.Electron2.BaseApp 运行时：
#   flatpak install --user flathub org.electronjs.Electron2.BaseApp//24.08
#
# 用法：
#   packaging/flatpak/build.sh [输出目录]
#
# 需要先执行 `pnpm build` 与 `electron-builder --linux dir` 生成 dist/linux-unpacked

set -e

ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
UNPACKED="$ROOT_DIR/dist/linux-unpacked"
WORK_DIR="$ROOT_DIR/build-flatpak"
OUT_DIR=${1:-"$ROOT_DIR/dist"}

if [ ! -d "$UNPACKED" ]; then
  echo "找不到 $UNPACKED，请先执行打包（electron-builder --linux dir）"
  exit 1
fi

command -v flatpak-builder >/dev/null 2>&1 || {
  echo "缺少 flatpak-builder，请先安装：sudo apt install flatpak flatpak-builder"
  exit 1
}

# flatpak-builder 会把 --force-clean 作用在构建目录上，所以源码目录和构建目录必须分开
rm -rf "$WORK_DIR"
mkdir -p "$WORK_DIR/src" "$WORK_DIR/build" "$OUT_DIR"

# 应用主体
cp -r "$UNPACKED" "$WORK_DIR/src/splayer-remix"

# 启动脚本、桌面项与图标
cp "$ROOT_DIR/packaging/flatpak/splayer-remix.sh" "$WORK_DIR/src/"
cp "$ROOT_DIR/packaging/flatpak/io.github.tra.splayer_remix.desktop" "$WORK_DIR/src/"
cp "$ROOT_DIR/build/icon.png" "$WORK_DIR/src/icon.png"

# manifest 里的相对路径相对于 manifest 所在目录解析，所以拷进工作目录
cp "$ROOT_DIR/packaging/flatpak/io.github.tra.splayer_remix.yml" "$WORK_DIR/"

cd "$WORK_DIR"
flatpak-builder \
  --force-clean \
  --user \
  --state-dir=state \
  --repo=repo \
  --install-deps-from=flathub \
  build \
  io.github.tra.splayer_remix.yml

flatpak build-bundle repo "$OUT_DIR/splayer-remix.flatpak" io.github.tra.splayer_remix
echo "已生成 $OUT_DIR/splayer-remix.flatpak"
