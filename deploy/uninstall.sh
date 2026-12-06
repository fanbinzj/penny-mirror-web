#!/bin/sh
# Stops the website and removes what deploy/deploy.sh installed: the LaunchAgent and
# ~/Library/Application Support/penny-mirror-web (web issue #4). The log stays.
set -u
label=com.quant.pennymirror.web

if launchctl bootout "gui/$(id -u)/$label" 2>/dev/null; then
    echo "Stopped $label."
else
    echo "$label was not loaded."
fi
rm -f "$HOME/Library/LaunchAgents/$label.plist"
rm -rf "$HOME/Library/Application Support/penny-mirror-web"
echo "Removed. The log stays at $HOME/Library/Logs/penny-mirror/web.log."
