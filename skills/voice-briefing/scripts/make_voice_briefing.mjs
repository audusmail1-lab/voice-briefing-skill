#!/usr/bin/env node
/**
 * Zero-dependency Voice Briefing generator for Antigravity inline Speaker widgets.
 * Works across macOS, Linux, and Windows with a 3-tier fallback pipeline:
 *   1. Gemini 3.8 Flash TTS (v1beta/interactions) -> AAC .m4a (afconvert/ffmpeg) or WAV
 *   2. Local offline TTS (macOS `say` / Linux `espeak-ng` or `espeak`)
 *   3. Empty data URI -> built-in browser window.speechSynthesis inside the widget
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function parseArgs(argv) {
  const args = {
    text: '',
    textFile: '',
    injectHtml: '',
    voice: 'Sulafat',
    style: 'warm, clear, conversational research partner explaining findings naturally',
    apiKey: '',
    localOnly: false,
    localVoice: 'Samantha',
    localRate: '182',
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--text' && argv[i + 1]) args.text = argv[++i];
    else if (a === '--text-file' && argv[i + 1]) args.textFile = argv[++i];
    else if (a === '--inject-html' && argv[i + 1]) args.injectHtml = argv[++i];
    else if (a === '--voice' && argv[i + 1]) args.voice = argv[++i];
    else if (a === '--style' && argv[i + 1]) args.style = argv[++i];
    else if (a === '--api-key' && argv[i + 1]) args.apiKey = argv[++i];
    else if (a === '--local-voice' && argv[i + 1]) args.localVoice = argv[++i];
    else if (a === '--local-rate' && argv[i + 1]) args.localRate = argv[++i];
    else if (a === '--local-only') args.localOnly = true;
  }
  return args;
}

function cleanSpokenText(raw) {
  return String(raw || '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function readEnvKey(filePath) {
  if (!fs.existsSync(filePath)) return '';
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\s*(?:GEMINI_API_KEY|GOOGLE_API_KEY)\s*=\s*(.+?)\s*$/);
    if (m && m[1]) return m[1].replace(/^['"]|['"]$/g, '');
  }
  return '';
}

function resolveGeminiKey(cliKey) {
  if (cliKey && cliKey.trim()) return cliKey.trim();
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return process.env.GEMINI_API_KEY.trim();
  }
  if (process.env.GOOGLE_API_KEY && process.env.GOOGLE_API_KEY.trim()) {
    return process.env.GOOGLE_API_KEY.trim();
  }
  const home = os.homedir();
  const yamlPath = path.join(home, '.config', 'gemini-api', 'config.yaml');
  if (fs.existsSync(yamlPath)) {
    const txt = fs.readFileSync(yamlPath, 'utf8');
    const m = txt.match(/^\s*api_key\s*:\s*(.+?)\s*$/m);
    if (m && m[1]) return m[1].replace(/^['"]|['"]$/g, '');
  }
  for (const candidate of [
    path.join(home, '.gemini', '.env'),
    path.join(process.cwd(), '.env.local'),
    path.join(process.cwd(), '.env'),
  ]) {
    const found = readEnvKey(candidate);
    if (found) return found;
  }
  return '';
}

function compressAudio(inputPath, tmpDir) {
  const m4aPath = path.join(tmpDir, 'compressed.m4a');
  if (process.platform === 'darwin' && fs.existsSync('/usr/bin/afconvert')) {
    try {
      execFileSync('/usr/bin/afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '48000', inputPath, m4aPath], {
        stdio: 'ignore',
      });
      if (fs.existsSync(m4aPath) && fs.statSync(m4aPath).size > 256) {
        return { data: fs.readFileSync(m4aPath), mime: 'audio/mp4' };
      }
    } catch {
      // fall through
    }
  }
  try {
    execFileSync('ffmpeg', ['-y', '-i', inputPath, '-c:a', 'aac', '-b:a', '48k', '-movflags', '+faststart', m4aPath], {
      stdio: 'ignore',
    });
    if (fs.existsSync(m4aPath) && fs.statSync(m4aPath).size > 256) {
      return { data: fs.readFileSync(m4aPath), mime: 'audio/mp4' };
    }
  } catch {
    // ffmpeg optional
  }
  return null;
}

function extractAudioBase64(json) {
  if (json?.output_audio?.data) return json.output_audio.data;
  const steps = Array.isArray(json?.steps) ? json.steps : [];
  let last = '';
  for (const step of steps) {
    if (step?.type !== 'model_output' && !Array.isArray(step?.content)) continue;
    for (const c of step.content || []) {
      if (c?.type === 'audio' && typeof c?.data === 'string' && c.data.length > 0) {
        last = c.data;
      }
    }
  }
  return last;
}

async function synthesizeGemini(text, voice, style, cliKey, tmpDir) {
  const key = resolveGeminiKey(cliKey);
  if (!key) throw new Error('No GEMINI_API_KEY configured');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35_000);
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'x-goog-api-key': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gemini-3.8-flash-tts',
        input: [
          {
            type: 'user_input',
            content: [
              {
                type: 'text',
                text,
                annotations: [{ type: 'speech_metadata', style }],
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice }],
        },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errTxt = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Gemini TTS HTTP ${res.status}: ${errTxt}`);
    }
    const json = await res.json();
    const b64 = extractAudioBase64(json);
    if (!b64) throw new Error('Gemini TTS returned no audio payload');

    const wavPath = path.join(tmpDir, 'gemini.wav');
    fs.writeFileSync(wavPath, Buffer.from(b64, 'base64'));
    const compressed = compressAudio(wavPath, tmpDir);
    if (compressed) {
      return {
        dataUri: `data:${compressed.mime};base64,${compressed.data.toString('base64')}`,
        bytes: compressed.data.length,
        engine: `Gemini Voice (${voice})`,
      };
    }
    const wavBuf = fs.readFileSync(wavPath);
    return {
      dataUri: `data:audio/wav;base64,${wavBuf.toString('base64')}`,
      bytes: wavBuf.length,
      engine: `Gemini Voice (${voice})`,
    };
  } finally {
    clearTimeout(timer);
  }
}

function synthesizeLocalTts(text, localVoice, localRate, tmpDir) {
  if (process.platform === 'darwin' && fs.existsSync('/usr/bin/say')) {
    const txtPath = path.join(tmpDir, 'script.txt');
    const aiffPath = path.join(tmpDir, 'say.aiff');
    fs.writeFileSync(txtPath, text, 'utf8');
    execFileSync('/usr/bin/say', ['-v', localVoice, '-r', String(localRate), '-o', aiffPath, '-f', txtPath], {
      stdio: 'ignore',
    });
    const compressed = compressAudio(aiffPath, tmpDir);
    if (compressed) {
      return {
        dataUri: `data:${compressed.mime};base64,${compressed.data.toString('base64')}`,
        bytes: compressed.data.length,
        engine: `macOS Voice (${localVoice})`,
      };
    }
    throw new Error('Could not compress macOS say audio');
  }

  if (process.platform === 'linux') {
    const wavPath = path.join(tmpDir, 'espeak.wav');
    for (const bin of ['espeak-ng', 'espeak']) {
      try {
        execFileSync(bin, ['-w', wavPath, text], { stdio: 'ignore' });
        if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 256) {
          const compressed = compressAudio(wavPath, tmpDir);
          if (compressed) {
            return {
              dataUri: `data:${compressed.mime};base64,${compressed.data.toString('base64')}`,
              bytes: compressed.data.length,
              engine: `Local Voice (${bin})`,
            };
          }
          const wavBuf = fs.readFileSync(wavPath);
          return {
            dataUri: `data:audio/wav;base64,${wavBuf.toString('base64')}`,
            bytes: wavBuf.length,
            engine: `Local Voice (${bin})`,
          };
        }
      } catch {
        // try next binary
      }
    }
  }

  throw new Error('No local offline TTS binary available; falling back to browser speech');
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function main() {
  const args = parseArgs(process.argv);
  let rawText = args.text;
  if (!rawText && args.textFile) {
    rawText = fs.readFileSync(args.textFile, 'utf8');
  }
  const spokenText = cleanSpokenText(rawText);
  if (!spokenText) {
    console.error(JSON.stringify({ ok: false, error: 'Provide --text or --text-file' }));
    process.exit(2);
  }
  if (!args.injectHtml) {
    console.error(JSON.stringify({ ok: false, error: 'Provide --inject-html <artifact.html>' }));
    process.exit(2);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-'));
  let result = { dataUri: '', bytes: 0, engine: 'Browser Speech' };
  let warning = null;

  try {
    if (!args.localOnly) {
      try {
        result = await synthesizeGemini(spokenText, args.voice, args.style, args.apiKey, tmpDir);
      } catch (err) {
        warning = err instanceof Error ? err.message : String(err);
      }
    }
    if (!result.dataUri) {
      try {
        result = synthesizeLocalTts(spokenText, args.localVoice, args.localRate, tmpDir);
      } catch (err) {
        const w2 = err instanceof Error ? err.message : String(err);
        warning = warning ? `${warning}; ${w2}` : w2;
      }
    }

    let html = fs.readFileSync(args.injectHtml, 'utf8');
    if (!html.includes('__AUDIO_DATA_URI__')) {
      throw new Error('Target HTML is missing __AUDIO_DATA_URI__ placeholder');
    }
    html = html
      .replaceAll('__AUDIO_DATA_URI__', result.dataUri)
      .replaceAll('__ENGINE_LABEL__', escapeHtml(result.engine));
    fs.writeFileSync(args.injectHtml, html, 'utf8');

    console.log(
      JSON.stringify({
        ok: true,
        engine: result.engine,
        bytes: result.bytes,
        htmlPath: path.resolve(args.injectHtml),
        ...(warning ? { fallbackReason: warning } : {}),
      })
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }));
  process.exit(1);
});
