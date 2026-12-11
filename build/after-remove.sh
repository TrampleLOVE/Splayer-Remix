#!/bin/sh
rm -f /usr/bin/splayer-remix

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database -q /usr/share/applications || true
fi

exit 0
