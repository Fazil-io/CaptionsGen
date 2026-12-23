import { SCRIPT_DETECTORS, getLanguageByCode } from '../data/catalog.js';
import { ensureWords } from './fonts.js';

const SESSION_KEYS = { groq: 'cc3_groq', gemini: 'cc3_gemini' };

export const getSessionKey = p => { try { return sessionStorage.getItem(SESSION_KEYS[p]) || ''; } catch { return ''; } };
export const setSessionKey = (p, v) => {
  try { v?.trim() ? sessionStorage.setItem(SESSION_KEYS[p], v.trim()) : sessionStorage.removeItem(SESSION_KEYS[p]); } catch { /* noop */ }
};
export const clearSessionKeys = () => Object.values(SESSION_KEYS).forEach(k => { try { sessionStorage.removeItem(k); } catch { /* noop */ } });

export async function checkBackendHealth() {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2000);
    const res = await fetch('/api/health', { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return { online: false };
    return { online: true, ...(await res.json()) };
  } catch {
    return { online: false };
  }
}

function detectMixedScripts(segments, primaryCode) {
  const counts = new Map();
  segments.forEach(s => {
    const txt = s.text || '';
    if (/[A-Za-z]{3,}/.test(txt)) counts.set('Latin / English', (counts.get('Latin / English') || 0) + 1);
    SCRIPT_DETECTORS.forEach(d => { if (d.regex.test(txt)) counts.set(d.name, (counts.get(d.name) || 0) + 1); });
  });
  if (counts.size <= 1) return [];
  const p = getLanguageByCode(primaryCode);
  return Array.from(counts.entries())
    .map(([script, segCount]) => ({ script, segCount, isPrimary: p?.script === script }))
    .sort((a, b) => b.segCount - a.segCount);
}

function normalizeWhisper(data, provider) {
  const rawLang = (data.language || 'en').toLowerCase();
  const meta = getLanguageByCode(rawLang);
  const code = meta ? meta.code : rawLang.slice(0, 2);
  const name = meta ? meta.name : rawLang.charAt(0).toUpperCase() + rawLang.slice(1);
  const apiWords = Array.isArray(data.words) ? data.words : [];
  let confSum = 0, confN = 0;

  const segments = (data.segments || [])
    .map((seg, i) => {
      const start = Number(seg.start) || 0;
      const end = Math.max(start + 0.2, Number(seg.end) || start + 2);
      if (typeof seg.avg_logprob === 'number') {
        confSum += Math.round(Math.max(45, Math.min(99, Math.exp(seg.avg_logprob) * 100)));
        confN++;
      }
      const words = apiWords
        .filter(w => { const mid = (Number(w.start) + Number(w.end)) / 2; return mid >= start - 0.12 && mid <= end + 0.12; })
        .map(w => ({ word: String(w.word || '').trim(), start: Number(w.start) || start, end: Math.max(Number(w.start) || start, Number(w.end) || start + 0.1), highlighted: false }))
        .filter(w => w.word);
      const obj = { id: `seg-${Date.now()}-${i}`, start: +start.toFixed(3), end: +end.toFixed(3), text: String(seg.text || '').trim(), sourceText: String(seg.text || '').trim(), language: code, words: words.length ? words : undefined };
      obj.words = ensureWords(obj);
      return obj;
    })
    .filter(s => s.text);

  return {
    detectedLanguage: code,
    detectedLanguageName: name,
    confidence: confN ? Math.round(confSum / confN) : null,
    confidenceSource: confN ? 'logprob' : 'unavailable',
    mixedLanguages: detectMixedScripts(segments, code),
    segments,
    provider,
  };
}

function blobToBase64(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result || '').split(',')[1] || '');
    r.onerror = () => rej(new Error('Audio read error'));
    r.readAsDataURL(blob);
  });
}

export async function transcribeAudio({ videoFile, wavBlob, settings, backendHealth, onStage, signal }) {
  const useBackend = settings.apiMode === 'backend' || (settings.apiMode === 'auto' && backendHealth.online);
  if (useBackend) {
    onStage?.(3, 'Detecting spoken language via secure backend...');
    const fd = new FormData();
    fd.append('file', wavBlob || videoFile, wavBlob ? 'speech.wav' : videoFile.name);
    fd.append('provider', settings.sttProvider);
    const res = await fetch('/api/transcribe', { method: 'POST', body: fd, signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Backend error (${res.status})`);
    const segs = (data.segments || []).map(s => ({ ...s, words: ensureWords(s) }));
    return { ...data, segments: segs, mixedLanguages: data.mixedLanguages?.length ? data.mixedLanguages : detectMixedScripts(segs, data.detectedLanguage) };
  }

  const p = settings.sttProvider;
  const key = getSessionKey(p);
  if (!key) throw new Error(`Add a ${p.toUpperCase()} API key in AI Setup or configure .env on the backend server.`);
  const audio = wavBlob || videoFile;

  if (p === 'groq') {
    onStage?.(3, 'Detecting language (whisper-large-v3)...');
    const fd = new FormData();
    fd.append('file', audio, wavBlob ? 'speech.wav' : videoFile.name);
    fd.append('model', 'whisper-large-v3');
    fd.append('response_format', 'verbose_json');
    fd.append('timestamp_granularities[]', 'word');
    fd.append('timestamp_granularities[]', 'segment');
    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: fd, signal });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error?.message || `GROQ error (${res.status})`);
    onStage?.(4, 'Aligning word-level timestamps...');
    return normalizeWhisper(json, 'Groq Whisper v3');
  }

  if (p === 'gemini') {
    onStage?.(3, 'Analysing speech & code-switching (Gemini 2.5 Flash)...');
    const b64 = await blobToBase64(audio);
    const mimeType = wavBlob ? 'audio/wav' : videoFile.type || 'audio/mp4';
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        contents: [{ parts: [
          { text: `Transcribe accurately. Detect primary language, confidence (0-100), and code-switching. Return ONLY JSON: {"detectedLanguage":"ta","detectedLanguageName":"Tamil","confidence":94,"mixedLanguages":[{"script":"Tamil","segCount":3,"isPrimary":true}],"segments":[{"start":0.0,"end":3.0,"text":"native script transcript","language":"ta"}]}` },
          { inlineData: { mimeType, data: b64 } },
        ]}],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error?.message || `Gemini error (${res.status})`);
    const parsed = JSON.parse(json.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
    const segments = (parsed.segments || []).map((s, i) => {
      const obj = { id: `seg-${Date.now()}-${i}`, start: Number(s.start) || 0, end: Math.max((Number(s.start) || 0) + 0.25, Number(s.end) || 2), text: String(s.text || '').trim(), sourceText: String(s.text || '').trim(), language: s.language || parsed.detectedLanguage || 'en' };
      obj.words = ensureWords(obj);
      return obj;
    });
    return { ...parsed, segments, confidenceSource: 'model', mixedLanguages: parsed.mixedLanguages || detectMixedScripts(segments, parsed.detectedLanguage), provider: 'Gemini 2.5 Flash' };
  }

  throw new Error('Unsupported provider.');
}

export async function translateSegments({ segments, sourceLang, targetLang, tone, context, settings, backendHealth, signal }) {
  const srcMeta = getLanguageByCode(sourceLang) || { name: sourceLang || 'Auto' };
  const tgtMeta = getLanguageByCode(targetLang) || { name: targetLang, code: targetLang };
  const payload = segments.map((s, idx) => ({ index: idx, start: s.start, end: s.end, text: s.sourceText || s.text }));

  const apply = translations =>
    segments.map((seg, i) => {
      const obj = { ...seg, sourceText: seg.sourceText || seg.text, text: String(translations[i] ?? seg.text).trim(), language: tgtMeta.code, words: undefined };
      obj.words = ensureWords(obj);
      return obj;
    });

  const useBackend = settings.apiMode === 'backend' || (settings.apiMode === 'auto' && backendHealth.online);
  if (useBackend) {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({ segments: payload, sourceLang: srcMeta.name, targetLang: tgtMeta.name, tone, context }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Translation failed (${res.status})`);
    return apply(data.translations || []);
  }

  const sys = `Translate naturally from ${srcMeta.name} into ${tgtMeta.name} (tone: ${tone}). NEVER translate mechanically word-by-word; preserve meaning, emotion, and natural speech cadence. Keep lines concise. ${context ? `Glossary: ${context}.` : ''} Return ONLY JSON: {"translations":["..."]} with exactly ${payload.length} items.`;
  const user = JSON.stringify(payload.map(s => ({ id: s.index, durationSec: +(s.end - s.start).toFixed(1), text: s.text })));

  const gk = getSessionKey('gemini'), qk = getSessionKey('groq');
  if (gk) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(gk)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal, body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: [{ parts: [{ text: user }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.25 } }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || 'Gemini translation error');
    return apply(JSON.parse(j.candidates?.[0]?.content?.parts?.[0]?.text || '{}').translations || []);
  }
  if (qk) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${qk}` }, signal, body: JSON.stringify({ model: 'llama-3.3-70b-versatile', temperature: 0.25, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sys }, { role: 'user', content: user }] }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || 'Groq translation error');
    return apply(JSON.parse(j.choices?.[0]?.message?.content || '{}').translations || []);
  }
  throw new Error('Configure a Groq or Gemini API key in AI Setup to translate captions.');
}

export async function renderVideoBackend({ videoFile, assContent, width, height, preserveAudio, filename, signal }) {
  const fd = new FormData();
  fd.append('file', videoFile, videoFile.name);
  fd.append('ass', assContent);
  fd.append('width', String(width));
  fd.append('height', String(height));
  fd.append('preserveAudio', preserveAudio ? '1' : '0');
  fd.append('filename', filename || 'captioncraft-v3');
  const res = await fetch('/api/render', { method: 'POST', body: fd, signal });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || `FFmpeg render failed (${res.status})`);
  }
  return await res.blob();
}
