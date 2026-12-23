/* ═══════════════════════════════════════════════════════════════════════════
   CaptionCraft AI v3 — Secure Express Backend Server
   • Serves production Vite build from dist/
   • Keeps API keys exclusively in server .env
   • Extracts 16kHz mono speech audio via FFmpeg (when installed)
   • Multilingual STT & language detection: Groq Whisper v3 / Gemini 2.5 Flash
   • Natural meaning-preserving caption translation
   • H.264 MP4 burn-in export at 720p / 1080p / 4K with libass Unicode shaping
   ═══════════════════════════════════════════════════════════════════════════ */

import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const UPLOAD_DIR = path.join(os.tmpdir(), 'captioncraft-v3-uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '12mb' }));

const upload = multer({
  dest: UPLOAD_DIR,
  limits: { fileSize: 600 * 1024 * 1024 },
});

let ffmpegAvailable = false;
function checkFfmpeg() {
  return new Promise(resolve => {
    execFile('ffmpeg', ['-version'], { timeout: 3000 }, err => {
      ffmpegAvailable = !err;
      resolve(ffmpegAvailable);
    });
  });
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    execFile('ffmpeg', args, { maxBuffer: 32 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      resolve({ stdout, stderr });
    });
  });
}

function safeUnlink(filePath) {
  if (!filePath) return;
  fs.unlink(filePath, () => {});
}

// ─── Health Probe (never exposes secret values) ───
app.get('/api/health', async (_req, res) => {
  await checkFfmpeg();
  res.json({
    ok: true,
    version: '3.0.0',
    ffmpeg: ffmpegAvailable,
    providers: {
      groq: Boolean(process.env.GROQ_API_KEY),
      gemini: Boolean(process.env.GEMINI_API_KEY),
    },
  });
});

// ─── POST /api/transcribe ───
app.post('/api/transcribe', upload.single('file'), async (req, res) => {
  const inputPath = req.file?.path;
  let wavPath = null;
  try {
    if (!inputPath) return res.status(400).json({ error: 'No media file uploaded.' });
    const provider = String(req.body.provider || 'groq').toLowerCase();

    let audioPath = inputPath;
    let audioName = req.file.originalname || 'speech.wav';
    if (ffmpegAvailable && !audioName.toLowerCase().endsWith('.wav')) {
      wavPath = path.join(UPLOAD_DIR, `${crypto.randomUUID()}.wav`);
      await runFfmpeg(['-y', '-i', inputPath, '-vn', '-ac', '1', '-ar', '16000', '-f', 'wav', wavPath]);
      audioPath = wavPath;
      audioName = 'speech.wav';
    }

    if (provider === 'groq') {
      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) {
        return res.status(400).json({ error: 'GROQ_API_KEY is not set in .env.' });
      }
      const buffer = fs.readFileSync(audioPath);
      const fd = new FormData();
      fd.append('file', new Blob([buffer]), audioName);
      fd.append('model', 'whisper-large-v3');
      fd.append('response_format', 'verbose_json');
      fd.append('timestamp_granularities[]', 'word');
      fd.append('timestamp_granularities[]', 'segment');

      const apiRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: fd,
      });
      const json = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok) {
        return res.status(apiRes.status).json({ error: json.error?.message || 'Groq Whisper API request failed.' });
      }
      return res.json(normalizeWhisper(json, 'Groq Whisper v3'));
    }

    if (provider === 'gemini') {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({ error: 'GEMINI_API_KEY is not set in .env.' });
      }
      const buffer = fs.readFileSync(audioPath);
      const mimeType = audioName.endsWith('.wav') ? 'audio/wav' : req.file.mimetype || 'audio/mp4';
      const prompt = `Transcribe this audio with maximum accuracy. Detect the primary spoken language, confidence (0-100), and any mixed-language / code-switching segments (e.g. Tamil + English).
Return ONLY valid JSON:
{
  "detectedLanguage": "ISO-639-1 code e.g. ta, en, hi",
  "detectedLanguageName": "English name e.g. Tamil",
  "confidence": 94,
  "mixedLanguages": [{ "script": "Tamil", "segCount": 4, "isPrimary": true }],
  "segments": [{ "start": 0.0, "end": 3.4, "text": "properly punctuated native script transcript", "language": "ta" }]
}`;

      const apiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType, data: buffer.toString('base64') } }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
          }),
        }
      );
      const json = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok) {
        return res.status(apiRes.status).json({ error: json.error?.message || 'Gemini API request failed.' });
      }
      const parsed = JSON.parse(json.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
      return res.json({
        detectedLanguage: parsed.detectedLanguage || 'en',
        detectedLanguageName: parsed.detectedLanguageName || 'English',
        confidence: typeof parsed.confidence === 'number' ? Math.round(parsed.confidence) : null,
        confidenceSource: 'model',
        mixedLanguages: parsed.mixedLanguages || [],
        segments: (parsed.segments || []).map((s, i) => ({
          id: `seg-${Date.now()}-${i}`,
          start: Number(s.start) || 0,
          end: Math.max((Number(s.start) || 0) + 0.25, Number(s.end) || 2),
          text: String(s.text || '').trim(),
          sourceText: String(s.text || '').trim(),
          language: s.language || parsed.detectedLanguage || 'en',
        })),
        provider: 'Gemini 2.5 Flash',
      });
    }

    return res.status(400).json({ error: `Unsupported provider: ${provider}` });
  } catch (err) {
    console.error('[transcribe]', err);
    return res.status(500).json({ error: err.message || 'Transcription failed.' });
  } finally {
    safeUnlink(inputPath);
    safeUnlink(wavPath);
  }
});

// ─── POST /api/translate ───
app.post('/api/translate', async (req, res) => {
  try {
    const {
      segments = [],
      sourceLang = 'Auto',
      targetLang = 'English',
      tone = 'natural',
      context = '',
    } = req.body || {};

    if (!segments.length) return res.json({ translations: [] });

    const sys = `You are a world-class subtitle translator converting ${sourceLang} captions naturally into ${targetLang}.
Rules:
- NEVER translate mechanically word-by-word. Capture natural meaning, emotion, cultural nuance, and idioms.
- Style / Tone: ${tone}.
- Keep lines concise and comfortable to read within each segment's durationSec.
- Use accurate native Unicode script and natural punctuation for ${targetLang}.
${context ? `- Context / Glossary: ${context}` : ''}
- Return ONLY JSON: { "translations": ["...", "..."] } with EXACTLY ${segments.length} items.`;

    const user = JSON.stringify(
      segments.map((s, i) => ({
        id: i,
        durationSec: Number(((s.end || 2) - (s.start || 0)).toFixed(1)),
        text: s.text,
      }))
    );

    if (process.env.GEMINI_API_KEY) {
      const apiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sys }] },
            contents: [{ parts: [{ text: user }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.25 },
          }),
        }
      );
      const json = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok) return res.status(apiRes.status).json({ error: json.error?.message || 'Gemini translation error.' });
      const parsed = JSON.parse(json.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
      return res.json({ translations: parsed.translations || [] });
    }

    if (process.env.GROQ_API_KEY) {
      const apiRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.25,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: sys },
            { role: 'user', content: user },
          ],
        }),
      });
      const json = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok) return res.status(apiRes.status).json({ error: json.error?.message || 'Groq translation error.' });
      const parsed = JSON.parse(json.choices?.[0]?.message?.content || '{}');
      return res.json({ translations: parsed.translations || [] });
    }

    return res.status(400).json({ error: 'No translation API key set in .env (GROQ_API_KEY or GEMINI_API_KEY).' });
  } catch (err) {
    console.error('[translate]', err);
    return res.status(500).json({ error: err.message || 'Translation failed.' });
  }
});

// ─── POST /api/render (FFmpeg H.264 MP4 burn-in) ───
app.post('/api/render', upload.single('file'), async (req, res) => {
  const inputPath = req.file?.path;
  const assPath = path.join(UPLOAD_DIR, `${crypto.randomUUID()}.ass`);
  const outPath = path.join(UPLOAD_DIR, `${crypto.randomUUID()}.mp4`);
  try {
    if (!inputPath) return res.status(400).json({ error: 'No video file uploaded.' });
    await checkFfmpeg();
    if (!ffmpegAvailable) return res.status(501).json({ error: 'FFmpeg is not installed on the server.' });

    const w = Math.max(320, Math.min(3840, Number(req.body.width) || 1920));
    const h = Math.max(240, Math.min(3840, Number(req.body.height) || 1080));
    const evenW = w + (w % 2);
    const evenH = h + (h % 2);
    const preserveAudio = req.body.preserveAudio !== '0';

    fs.writeFileSync(assPath, req.body.ass || '', 'utf8');
    const escapedAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
    const vf = `scale=${evenW}:${evenH}:force_original_aspect_ratio=decrease,pad=${evenW}:${evenH}:(ow-iw)/2:(oh-ih)/2:color=0x040507,ass='${escapedAss}'`;

    const args = ['-y', '-i', inputPath, '-vf', vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p'];
    if (preserveAudio) args.push('-c:a', 'aac', '-b:a', '192k');
    else args.push('-an');
    args.push('-movflags', '+faststart', outPath);

    await runFfmpeg(args);

    const dlName = `${String(req.body.filename || 'captioncraft-v3').replace(/[^a-zA-Z0-9_\-]/g, '_')}.mp4`;
    res.download(outPath, dlName, () => {
      safeUnlink(inputPath);
      safeUnlink(assPath);
      safeUnlink(outPath);
    });
  } catch (err) {
    safeUnlink(inputPath);
    safeUnlink(assPath);
    safeUnlink(outPath);
    console.error('[render]', err);
    res.status(500).json({ error: err.message || 'FFmpeg render failed.' });
  }
});

// Serve built React app in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
} else {
  app.get('/', (_req, res) => {
    res.send('<h1>CaptionCraft AI v3</h1><p>Run <code>npm run build</code> first, or run <code>npm run dev</code> for Vite dev mode.</p>');
  });
}

function normalizeWhisper(data, provider) {
  const words = Array.isArray(data.words) ? data.words : [];
  const rawSegs = Array.isArray(data.segments) ? data.segments : [];
  let confSum = 0;
  let confCount = 0;

  const segments = rawSegs
    .map((seg, i) => {
      const start = Number(seg.start) || 0;
      const end = Math.max(start + 0.2, Number(seg.end) || start + 2);
      if (typeof seg.avg_logprob === 'number') {
        confSum += Math.round(Math.max(45, Math.min(99, Math.exp(seg.avg_logprob) * 100)));
        confCount++;
      }
      const segWords = words
        .filter(w => {
          const mid = ((Number(w.start) || 0) + (Number(w.end) || 0)) / 2;
          return mid >= start - 0.12 && mid <= end + 0.12;
        })
        .map(w => ({
          word: String(w.word || '').trim(),
          start: Number(w.start) || start,
          end: Math.max(Number(w.start) || start, Number(w.end) || start + 0.1),
          highlighted: false,
        }))
        .filter(w => w.word);

      return {
        id: `seg-${Date.now()}-${i}`,
        start: +start.toFixed(3),
        end: +end.toFixed(3),
        text: String(seg.text || '').trim(),
        sourceText: String(seg.text || '').trim(),
        language: String(data.language || 'en').toLowerCase().slice(0, 2),
        words: segWords.length ? segWords : undefined,
      };
    })
    .filter(s => s.text);

  const rawLang = String(data.language || 'en');
  return {
    detectedLanguage: rawLang.toLowerCase().slice(0, 2),
    detectedLanguageName: rawLang.charAt(0).toUpperCase() + rawLang.slice(1),
    confidence: confCount ? Math.round(confSum / confCount) : null,
    confidenceSource: confCount ? 'logprob' : 'unavailable',
    mixedLanguages: [],
    segments,
    provider,
  };
}

checkFfmpeg().then(hasFf => {
  app.listen(PORT, () => {
    console.log(`\n✦ CaptionCraft AI v3 — Obsidian Chrome Studio running at http://localhost:${PORT}`);
    console.log(`  FFmpeg: ${hasFf ? 'Available (720p/1080p/4K MP4 burn-in)' : 'Not found (browser Canvas renderer active)'}`);
    console.log(`  Keys (.env) → Groq: ${Boolean(process.env.GROQ_API_KEY)} | Gemini: ${Boolean(process.env.GEMINI_API_KEY)}\n`);
  });
});
