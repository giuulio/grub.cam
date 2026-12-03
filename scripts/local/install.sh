#!/bin/zsh
# Installs (or, with --remove, removes) the Mac's scheduled Lucy Cavendish run: a launchd job daily at 09:15, and Sundays at 18:00 too
# so the coming week is read before Monday's breakfast.
# Log: ~/Library/Logs/grub-lucy.log. Run it now with: launchctl kickstart gui/$(id -u)/cam.grub.lucy
set -eu
LABEL=cam.grub.lucy
PLIST=~/Library/LaunchAgents/$LABEL.plist
launchctl bootout gui/$(id -u) "$PLIST" 2>/dev/null || true
if [[ "${1:-}" == --remove ]]; then rm -f "$PLIST"; echo "removed $LABEL"; exit 0; fi
REPO="${0:A:h:h:h}"
NODE_DIR="$(dirname "$(command -v node)")"
cat > "$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array><string>/bin/zsh</string><string>$REPO/scripts/local/lucy.sh</string></array>
  <key>EnvironmentVariables</key><dict><key>GRUB_NODE_DIR</key><string>$NODE_DIR</string></dict>
  <key>StartCalendarInterval</key><array>
    <dict><key>Hour</key><integer>9</integer><key>Minute</key><integer>15</integer></dict>
    <dict><key>Weekday</key><integer>0</integer><key>Hour</key><integer>18</integer><key>Minute</key><integer>0</integer></dict>
  </array>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/grub-lucy.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/grub-lucy.log</string>
</dict></plist>
PLIST
launchctl bootstrap gui/$(id -u) "$PLIST"
echo "installed $LABEL: daily 09:15, Sundays also 18:00, node from $NODE_DIR, log ~/Library/Logs/grub-lucy.log"
