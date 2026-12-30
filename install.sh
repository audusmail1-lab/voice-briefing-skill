#!/usr/bin/env bash
set -euo pipefail

REPO_URL="https://github.com/audusmail1-lab/voice-briefing-skill"
TARBALL_URL="${REPO_URL}/archive/refs/heads/main.tar.gz"
MODE="plugin"
WORKSPACE_DIR=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skill)
      MODE="skill"
      shift
      ;;
    --plugin)
      MODE="plugin"
      shift
      ;;
    --workspace)
      MODE="workspace"
      WORKSPACE_DIR="${2:-}"
      if [[ -z "$WORKSPACE_DIR" ]]; then
        echo "Error: --workspace requires a directory path" >&2
        exit 1
      fi
      shift 2
      ;;
    -h|--help)
      cat << 'EOF'
Install Voice Briefing for Antigravity

Usage:
  install.sh                    Install as global plugin (~/.gemini/config/plugins/voice-briefing)
  install.sh --plugin           Install as global plugin (~/.gemini/config/plugins/voice-briefing)
  install.sh --skill            Install as standalone global skill (~/.gemini/config/skills/voice-briefing)
  install.sh --workspace <dir>  Install into a project (<dir>/.agents/skills/voice-briefing)
EOF
      exit 0
      ;;
    *)
      echo "Unknown option: $1 (try --help)" >&2
      exit 1
      ;;
  esac
done

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "Downloading Voice Briefing from ${REPO_URL}..."
curl -fsSL "$TARBALL_URL" -o "${TMP_DIR}/voice-briefing.tar.gz"
tar -xzf "${TMP_DIR}/voice-briefing.tar.gz" -C "$TMP_DIR"
SRC_DIR="$(find "$TMP_DIR" -maxdepth 1 -type d -name 'voice-briefing-skill-*' | head -n 1)"

if [[ -z "$SRC_DIR" || ! -d "$SRC_DIR/skills/voice-briefing" ]]; then
  echo "Error: downloaded archive did not contain skills/voice-briefing" >&2
  exit 1
fi

if [[ "$MODE" == "plugin" ]]; then
  DEST="${HOME}/.gemini/config/plugins/voice-briefing"
  rm -rf "$DEST"
  mkdir -p "$DEST"
  cp -R "$SRC_DIR/plugin.json" "$SRC_DIR/README.md" "$SRC_DIR/LICENSE" "$SRC_DIR/assets" "$SRC_DIR/skills" "$DEST/"
  echo "Installed Voice Briefing plugin to: ${DEST}"
  echo "Manage it in Antigravity Customizations (or start a new turn and ask for a voice briefing)."
elif [[ "$MODE" == "skill" ]]; then
  DEST="${HOME}/.gemini/config/skills/voice-briefing"
  rm -rf "$DEST"
  mkdir -p "$DEST"
  cp -R "$SRC_DIR/skills/voice-briefing/." "$DEST/"
  echo "Installed Voice Briefing skill to: ${DEST}"
else
  DEST="${WORKSPACE_DIR}/.agents/skills/voice-briefing"
  rm -rf "$DEST"
  mkdir -p "$DEST"
  cp -R "$SRC_DIR/skills/voice-briefing/." "$DEST/"
  echo "Installed Voice Briefing workspace skill to: ${DEST}"
fi

if [[ -n "${GEMINI_API_KEY:-}" ]]; then
  echo "Studio neural voice ready (GEMINI_API_KEY detected)."
else
  echo "Works immediately with offline/browser speech! For studio neural voices, set GEMINI_API_KEY (or add it to ~/.gemini/.env)."
fi
