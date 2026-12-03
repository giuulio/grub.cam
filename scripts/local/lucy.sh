#!/bin/zsh
# Lucy Cavendish's Canva menu, read from this Mac: Canva puts a bot check in front of GitHub's runners, not in front of
# a home connection. launchd starts this daily at 09:15 and Sundays at 18:00 (scripts/local/install.sh); a run missed while the Mac slept
# runs when it wakes. Each page is read by the model only when its text changed, so most runs cost nothing.
# Source health on GitHub says when this last worked, and flags it after two days without.
set -eu
cd "${0:A:h}/../.."
export PATH="${GRUB_NODE_DIR:?}:/usr/bin:/bin:/usr/sbin:/sbin"
set -a; . ./.env; set +a
echo "── $(date '+%Y-%m-%d %H:%M')"
npm run -s ingest -- --only lucy-cavendish
