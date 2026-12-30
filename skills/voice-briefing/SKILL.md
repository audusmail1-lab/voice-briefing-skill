---
name: voice-briefing
description: >-
  Attach a compact, one-click inline Speaker Icon audio player to chat replies
  so the user can click play and hear a natural spoken explanation of research
  findings, deep audits, or complex explanations. Use whenever delivering
  research reports, forensic audits, technical deep dives, multi-step analysis,
  or whenever the user asks the agent to explain out loud or talk back.
---

# Voice Briefing (Clickable Speaker Icon)

Adds a sleek, one-click inline Speaker Icon widget (`<agent-embed>`) at the end
of a chat response using a zero-dependency 3-tier voice pipeline:

1. **Tier 1 (Default — Studio Neural Voice):** Gemini 3.8 Flash TTS
   (`v1beta/interactions`) when `GEMINI_API_KEY` is configured, compressed to
   compact AAC `.m4a` via macOS `afconvert` or `ffmpeg` (falls back to WAV).
2. **Tier 2 (Offline Local Fallback):** macOS `say` (`Samantha`) or Linux
   `espeak-ng`/`espeak`.
3. **Tier 3 (Instant Browser Fallback):** `window.speechSynthesis` built right
   into the HTML widget (works on macOS, Windows, and Linux with zero setup).

## Workflow

1. **Write a crisp spoken script (60–160 words / ~20–60 seconds).**
   - Speak naturally like a sharp research partner explaining the headline,
     key findings, and next step.
   - Avoid Markdown syntax, raw file paths, commit hashes, or literal symbols.
     Say "profit factor one point seven two", "greater than or equal to", and
     "twenty-five percent" instead of `PF 1.72`, `>=`, or `25%`.
   - Save the script to a temp text file inside `<appDataDir>/brain/<conversation-id>/scratch/voice_script.txt`.

2. **Create the HTML artifact from the template.**
   - Copy the structure of
     [speaker_widget_template.html](./resources/speaker_widget_template.html)
     and write a new artifact in `<appDataDir>/brain/<conversation-id>/` using
     `write_file` with:
     - `ArtifactMetadata`: `{ UserFacing: true, RequestFeedback: false, Summary: "Inline spoken briefing widget for this response." }`
     - Replace `__TITLE__` with a short title (e.g., `Listen: Research Summary`).
     - Replace `__SPOKEN_SCRIPT_JSON__` with a valid JSON string literal of the
       spoken script (`JSON.stringify(script)`).
     - Leave `__AUDIO_DATA_URI__` and `__ENGINE_LABEL__` intact for the helper
       script.

3. **Synthesize and inject audio.**
   - Run [make_voice_briefing.mjs](./scripts/make_voice_briefing.mjs) from the
     same directory as this `SKILL.md`:
     ```sh
     node "<skill_dir>/scripts/make_voice_briefing.mjs" \
       --text-file "<scratch>/voice_script.txt" \
       --inject-html "<artifact_dir>/voice_briefing_<slug>.html" \
       --voice Sulafat
     ```
   - Try sandboxed first; if Tier 1 Gemini TTS is blocked by sandbox network
     policy, re-run with `BypassSandbox: true` (same `toolSummary`) to use the
     neural Gemini voice. Pass `--local-only` for instant offline synthesis.
   - Prebuilt Gemini voices: `Sulafat` (warm, default), `Charon` (informative),
     `Kore` (firm), `Puck` (upbeat), `Aoede` (breezy), `Fenrir` (energetic).

4. **Verify output before replying.**
   - Confirm stdout JSON reports `"ok": true` and check `"engine"` and `"bytes"`.
   - Confirm the target HTML no longer contains `__AUDIO_DATA_URI__` or
     `__ENGINE_LABEL__`.

5. **Embed inline at the bottom of your reply.**
   ```html
   <agent-embed src="file:///<artifact_dir>/voice_briefing_<slug>.html"></agent-embed>
   ```
   - Do not set a `height` attribute on `<agent-embed>`.
   - Keep the widget compact (`~72px` collapsed) with no outer card wrapper.
