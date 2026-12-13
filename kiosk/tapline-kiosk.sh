#!/bin/bash
# Launch Tapline full-screen on the Pi's touchscreen.
# Usage: ./tapline-kiosk.sh [url]
URL="${1:-http://localhost:5000/?ui=tapline&kiosk=1}"

# X11 only (harmless on Wayland, where these tools are absent/ignored)
command -v xset >/dev/null && { xset s off; xset -dpms; xset s noblank; }
command -v unclutter >/dev/null && unclutter -idle 0.1 -root &

BROWSER=$(command -v chromium-browser || command -v chromium)
exec "$BROWSER" --kiosk --noerrdialogs --disable-infobars --disable-pinch \
    --overscroll-history-navigation=0 --check-for-update-interval=31536000 \
    --user-data-dir=/tmp/tapline-chromium "$URL"
