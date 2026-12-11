#!/bin/sh
# 提供小写命令入口，方便在终端直接运行 splayer-remix
set -e

for bin in "/opt/Splayer Remix/splayer-remix" "/opt/splayer-remix/splayer-remix"; do
  if [ -x "$bin" ]; then
    mkdir -p /usr/bin
    ln -sf "$bin" /usr/bin/splayer-remix
    break
  fi
done

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database -q /usr/share/applications || true
fi

if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true
fi

exit 0
