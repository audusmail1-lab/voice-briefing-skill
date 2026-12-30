# Voice Briefing — Clickable Speaker Icon Skill & Plugin for Antigravity

Turn any Antigravity research report, deep audit, or complex explanation into a sleek, **one-click inline Speaker Icon** audio player right beneath the message.

Just click the speaker icon and your agent talks you through what the findings actually say — in plain English.

---

## Features

- **Compact inline player** embedded right in the chat stream (`<agent-embed>`), automatically themed for light and dark mode.
- **Speaker / animated soundwave button**, scrubbable progress bar, **`1× / 1.25× / 1.5×`** speed toggle, and collapsible **Script** transcript.
- **Zero-dependency 3-tier voice engine:**
  1. **Gemini 3.8 Flash TTS** (`Sulafat`, `Charon`, `Kore`, `Puck`, `Aoede`, `Fenrir`) — studio-grade neural voice compressed to compact AAC `.m4a` (when `GEMINI_API_KEY` is set).
  2. **Offline local voice** — macOS `say` (`Samantha`) or Linux `espeak-ng`/`espeak`.
  3. **Browser Web Speech API** — works out of the box on macOS, Windows, and Linux with **no API key and no installs**.

---

## Quick Install

### Option 1: Direct ZIP Download (Easiest)
Download the latest release from **[Releases](https://github.com/audusmail1-lab/voice-briefing-skill/releases/latest)**:

- **Plugin bundle (`voice-briefing-plugin-v1.0.0.zip`)** — unzip the `voice-briefing/` folder into:
  - macOS / Linux: `~/.gemini/config/plugins/voice-briefing/`
  - Windows: `%USERPROFILE%\.gemini\config\plugins\voice-briefing\`
- **Standalone skill (`voice-briefing-skill-v1.0.0.zip`)** — unzip the `voice-briefing/` folder into:
  - macOS / Linux: `~/.gemini/config/skills/voice-briefing/`
  - Windows: `%USERPROFILE%\.gemini\config\skills\voice-briefing\`
  - Or per-project: `<your-repo>/.agents/skills/voice-briefing/`

### Option 2: One-Line Installer

**macOS / Linux (plugin):**
```bash
curl -fsSL https://raw.githubusercontent.com/audusmail1-lab/voice-briefing-skill/main/install.sh | bash
```

**macOS / Linux (standalone skill only):**
```bash
curl -fsSL https://raw.githubusercontent.com/audusmail1-lab/voice-briefing-skill/main/install.sh | bash -s -- --skill
```

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/audusmail1-lab/voice-briefing-skill/main/install.ps1 | iex
```

---

## Optional: Studio Neural Voice (Gemini 3.8 Flash TTS)

Voice Briefing works immediately without any key using offline/browser speech. To upgrade to **Gemini 3.8 Flash TTS** neural voices, add your Gemini API key in any of these places:

```bash
export GEMINI_API_KEY="your-key-here"
```
or inside `~/.gemini/.env` (or `./.env.local`):
```text
GEMINI_API_KEY=your-key-here
```

*(Note: `make_voice_briefing.mjs` also auto-detects `gemini-api` CLI's `~/.config/gemini-api/config.yaml` and `GOOGLE_API_KEY`.)*

### Available Prebuilt Gemini Voices
| Voice | Character |
|---|---|
| `Sulafat` *(default)* | Warm, clear, conversational |
| `Charon` | Informative, analytical |
| `Kore` | Firm, confident |
| `Puck` | Upbeat, energetic |
| `Aoede` | Breezy, light |
| `Fenrir` | Expressive, lively |

---

## Example Prompts
- *"Summarize this research report and attach a clickable voice briefing"*
- *"Audit this codebase for bugs and talk me through the findings out loud"*
- *"Explain how this algorithm works with an inline speaker icon"*

---

## Requirements
- **Antigravity** (supports inline `<agent-embed>` widgets)
- **Node.js 18+** (uses native `fetch` — zero npm packages required)
- Optional: `ffmpeg` on Linux/Windows to compress Gemini WAV output to smaller AAC `.m4a` (macOS uses built-in `/usr/bin/afconvert` automatically)

## License
MIT © 2026 [Joel Audu](https://github.com/audusmail1-lab)
