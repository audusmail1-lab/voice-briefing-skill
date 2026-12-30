# Voice Briefing — Speaker Icon Skill & Plugin for Antigravity

**Click a speaker icon under any AI reply and have your agent talk you through the research in plain English.**

When you finish a long research report, codebase audit, or dense technical breakdown, you often wish someone who actually understood it would walk you through the key points—or talk you through it while you read along so you stay focused on every line. Voice Briefing drops a sleek, clickable speaker player right beneath Antigravity replies.

![Voice Briefing inline speaker player preview](assets/preview.svg)

---

## Why not just a screen reader?

| Normal screen reader | Voice Briefing |
|---|---|
| Reads `### Summary`, raw file paths, backticks, and code blocks verbatim | Rewrites dense reports into a tight **30–60 second spoken briefing** |
| Droning wall of 900 words from top to bottom | Explains **what actually matters**, like a sharp research partner |
| Separate OS app with awkward controls | **One-click speaker bar** right inside chat (`1× / 1.25× / 1.5×`, scrub bar, collapsible `Script`) |

---

## Quick Install

**Works immediately with zero API key.** No npm packages to install.

### Option 1: Direct ZIP Download (Easiest)
Download the latest release from **[Releases](https://github.com/audusmail1-lab/voice-briefing-skill/releases/latest)**:

- **Plugin bundle (`voice-briefing-plugin-v1.0.1.zip`)** — unzip the `voice-briefing/` folder into:
  - macOS / Linux: `~/.gemini/config/plugins/voice-briefing/`
  - Windows: `%USERPROFILE%\.gemini\config\plugins\voice-briefing\`
- **Standalone skill (`voice-briefing-skill-v1.0.1.zip`)** — unzip the `voice-briefing/` folder into:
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

## Example Prompts
- *"Summarize this research report and attach a clickable voice briefing"*
- *"Audit this codebase for bugs and talk me through the findings out loud"*
- *"Explain how this algorithm works with an inline speaker icon"*

---

## Optional: Upgrade to Studio Neural Voice (Gemini 3.8 Flash TTS)

Voice Briefing works out of the box with no API key using offline/browser speech. To upgrade to natural **Gemini 3.8 Flash TTS** neural voices, add your Gemini API key:

```bash
export GEMINI_API_KEY="your-key-here"
```
or inside `~/.gemini/.env` (or `./.env.local`):
```text
GEMINI_API_KEY=your-key-here
```

### Prebuilt Gemini Voices
| Voice | Character |
|---|---|
| `Sulafat` *(default)* | Warm, clear, conversational |
| `Charon` | Informative, analytical |
| `Kore` | Firm, confident |
| `Puck` | Upbeat, energetic |
| `Aoede` | Breezy, light |
| `Fenrir` | Expressive, lively |

---

<details>
<summary><strong>How it works under the hood</strong></summary>

- **Inline embed:** Renders a compact, theme-aware HTML player directly in the Antigravity chat stream via `<agent-embed>`, automatically adapting to light and dark mode.
- **Zero-dependency 3-tier voice engine (`make_voice_briefing.mjs`):**
  1. **Gemini 3.8 Flash TTS** via `POST https://generativelanguage.googleapis.com/v1beta/interactions` — synthesizes natural speech and compresses WAV to compact AAC `.m4a` using macOS `/usr/bin/afconvert` (or `ffmpeg` on Linux/Windows when installed).
  2. **Offline local voice** — macOS `say` (`Samantha`) or Linux `espeak-ng` / `espeak`.
  3. **Browser Web Speech API** — instant fallback on macOS, Windows, and Linux with zero API keys and zero installs.
- **Key auto-detection:** Checks `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `~/.gemini/.env`, `./.env.local`, and `gemini-api` CLI's `~/.config/gemini-api/config.yaml`.
- **Requirements:** Antigravity (inline `<agent-embed>` support) and **Node.js 18+** (uses native `fetch` — zero npm packages).

</details>

---

## License
MIT © 2026 [Joel Audu](https://github.com/audusmail1-lab)
