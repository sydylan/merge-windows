#!/bin/sh
# Renders the Chrome Web Store images in store/ from the HTML in store/src/.
set -e
cd "$(dirname "$0")"
CHROME="${CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
ud=$(mktemp -d)
shot() { # name width height
  "$CHROME" --headless --user-data-dir="$ud" --use-mock-keychain --hide-scrollbars \
    --default-background-color=00000000 --force-device-scale-factor=1 \
    --window-size="$2,$3" --screenshot="$PWD/$1.png" "file://$PWD/src/$1.html" >/dev/null 2>&1
  echo "store/$1.png  ${2}x$3"
}
shot icon-store 128 128
shot screenshot-1 1280 800
shot screenshot-2 1280 800
shot promo-small 440 280
rm -rf "$ud"
