#!/bin/sh
# Re-sync the Warm Leche walk-around into warmleche/app/.
# Usage: warmleche/sync.sh "/path/to/exported/1 Playable site"
# Default source is the export folder on the Desktop. Files removed upstream are removed here too.
SRC="${1:-$HOME/Desktop/Warm Leche walk-around/1 Playable site}"
DEST="$(cd "$(dirname "$0")" && pwd)/app"
[ -f "$SRC/index.html" ] || { echo "No index.html in: $SRC"; exit 1; }
mkdir -p "$DEST"
rsync -a --delete "$SRC"/ "$DEST"/ && echo "Synced $SRC -> $DEST"
