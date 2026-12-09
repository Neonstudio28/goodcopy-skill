#!/usr/bin/env bash
# Install the copywise skill into an agent's skill folder.
# Usage:
#   ./install.sh claude        -> ~/.claude/skills/copywise
#   ./install.sh agents        -> ~/.agents/skills/copywise
#   ./install.sh <dest-dir>    -> <dest-dir>/copywise
set -euo pipefail
SRC="$(cd "$(dirname "$0")/skills/copywise" && pwd)"
case "${1:-}" in
  claude) DEST="$HOME/.claude/skills/copywise" ;;
  agents) DEST="$HOME/.agents/skills/copywise" ;;
  "") echo "usage: $0 claude|agents|<dest-dir>" >&2; exit 2 ;;
  *)  DEST="$1/copywise" ;;
esac
if [ -e "$DEST" ]; then echo "already exists: $DEST (remove it first, or link manually)" >&2; exit 1; fi
mkdir -p "$(dirname "$DEST")"
cp -R "$SRC" "$DEST"
rm -rf "$DEST/copywise-workspace" "$DEST/evals/results" 2>/dev/null || true
echo "installed: $DEST"
echo "start a new agent session so the skill is loaded."
