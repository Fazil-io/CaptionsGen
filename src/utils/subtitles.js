import { ensureWords, resolveFontStack, transformText } from './fonts.js';

const pad = (n, len = 2) => String(Math.floor(n)).padStart(len, '0');

export function formatSrtTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = Math.floor(s % 60);
  const ms = Math.round((s - Math.floor(s)) * 1000) % 1000;
  return `${pad(h)}:${pad(m)}:${pad(r)},${pad(ms, 3)}`;
}

export const formatVttTime = sec => formatSrtTime(sec).replace(',', '.');

export function formatAssTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = Math.floor(s % 60);
  const cs = Math.round((s - Math.floor(s)) * 100) % 100;
  return `${h}:${pad(m)}:${pad(r)}.${pad(cs, 2)}`;
}

export function hexToAssColor(hex, opacity = 1) {
  const clean = (hex || '#FFFFFF').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const r = (full.slice(0, 2) || 'FF').toUpperCase();
  const g = (full.slice(2, 4) || 'FF').toUpperCase();
  const b = (full.slice(4, 6) || 'FF').toUpperCase();
  const aa = Math.round((1 - Math.max(0, Math.min(1, opacity))) * 255).toString(16).toUpperCase().padStart(2, '0');
  return `&H${aa}${b}${g}${r}`;
}

export function generateSRT(segments, style) {
  return segments
    .map((s, i) => `${i + 1}\n${formatSrtTime(s.start)} --> ${formatSrtTime(s.end)}\n${transformText(s.text, style?.textTransform)}\n`)
    .join('\n');
}

export function generateVTT(segments, style) {
  const cues = segments
    .map((s, i) => {
      const pos = style ? ` line:${Math.round(style.posY)}% align:${style.align || 'center'}` : '';
      return `${i + 1}\n${formatVttTime(s.start)} --> ${formatVttTime(s.end)}${pos}\n${transformText(s.text, style?.textTransform)}\n`;
    })
    .join('\n');
  return `WEBVTT\n\n${cues}`;
}

export function generateASS(segments, style, targetLang, width = 1920, height = 1080) {
  const allText = segments.map(s => s.text).join(' ');
  const fi = resolveFontStack(style.font || 'Inter', allText, targetLang);
  const chosenFont = fi.fallbackUsed ? fi.fallbackFont : fi.primaryFont;
  const scale = width / 1080;
  const fontSize = Math.max(18, Math.round((style.size || 42) * scale));
  const bold = Number(style.weight) >= 600 ? -1 : 0;
  const primaryCol = hexToAssColor(style.karaoke ? style.highlightColor : style.textColor, 1);
  const secondaryCol = hexToAssColor(style.textColor || '#FFFFFF', 1);
  const outlineCol = hexToAssColor(style.outlineColor || '#000000', 1);
  const backCol = hexToAssColor(style.bgOpacity > 0 ? style.bgColor : style.shadowColor, style.bgOpacity > 0 ? style.bgOpacity / 100 : 0.72);
  const borderStyle = style.bgOpacity > 0 ? 3 : 1;
  const outlinePx = style.bgOpacity > 0 ? Math.max(2, 10 * scale) : Math.max(0, (style.outlineWidth || 0) * scale);
  const shadowPx = style.shadowBlur > 0 ? Math.min(6, (style.shadowBlur / 8) * scale) : 0;
  const px = Math.round((style.posX / 100) * width);
  const py = Math.round((style.posY / 100) * height);

  const header = `[Script Info]
Title: CaptionCraft AI v3
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
PlayResX: ${width}
PlayResY: ${height}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${chosenFont},${fontSize},${primaryCol},${secondaryCol},${outlineCol},${backCol},${bold},0,0,0,100,100,${(style.tracking || 0) * 10},0,${borderStyle},${outlinePx.toFixed(1)},${shadowPx.toFixed(1)},5,40,40,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events = segments
    .map(seg => {
      const words = ensureWords(seg);
      const pos = `{\\an5\\pos(${px},${py})}`;
      const body =
        style.karaoke && words.length
          ? words
              .map(w => {
                const cs = Math.max(5, Math.round((w.end - w.start) * 100));
                const lbl = transformText(w.word, style.textTransform).replace(/[{}\\]/g, '');
                const col = w.highlighted ? `{\\c${hexToAssColor(style.highlightColor, 1)}}` : '';
                return `{\\kf${cs}}${col}${lbl}`;
              })
              .join(' ')
          : transformText(seg.text, style.textTransform).replace(/\n/g, '\\N');
      return `Dialogue: 0,${formatAssTime(seg.start)},${formatAssTime(seg.end)},Default,,0,0,0,,${pos}${body}`;
    })
    .join('\n');

  return '\uFEFF' + header + events + '\n';
}

function parseTime(str) {
  if (!str) return 0;
  const parts = str.trim().replace(',', '.').split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(parts[0]) || 0;
}

export function parseSubtitles(content, filename) {
  const ext = (filename.split('.').pop() || '').toLowerCase();
  const clean = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

  if (ext === 'json') {
    const parsed = JSON.parse(clean);
    const list = Array.isArray(parsed) ? parsed : parsed.segments || [];
    return list.map((s, i) => {
      const obj = {
        id: s.id || `seg-${Date.now()}-${i}`,
        start: Number(s.start) || 0,
        end: Number(s.end) || 2,
        text: String(s.text || '').trim(),
        language: s.language || '',
        words: Array.isArray(s.words) ? s.words : undefined,
      };
      obj.words = ensureWords(obj);
      return obj;
    });
  }

  if (ext === 'ass') {
    return clean
      .split('\n')
      .filter(l => l.startsWith('Dialogue:'))
      .map((line, i) => {
        const parts = line.replace('Dialogue:', '').split(',');
        const obj = {
          id: `seg-${Date.now()}-${i}`,
          start: parseTime(parts[1]),
          end: parseTime(parts[2]),
          text: parts.slice(9).join(',').replace(/\{[^}]*\}/g, '').replace(/\\N/g, ' ').trim(),
        };
        obj.words = ensureWords(obj);
        return obj;
      })
      .filter(s => s.text);
  }

  return clean
    .replace(/^WEBVTT[^\n]*\n+/i, '')
    .split(/\n{2,}/)
    .map((block, i) => {
      const lines = block.trim().split('\n').filter(Boolean);
      const tIdx = lines.findIndex(l => l.includes('-->'));
      if (tIdx === -1) return null;
      const [sRaw, eRaw] = lines[tIdx].split('-->').map(x => x.trim().split(' ')[0]);
      const text = lines.slice(tIdx + 1).join(' ').replace(/<[^>]+>/g, '').trim();
      if (!text) return null;
      const obj = { id: `seg-${Date.now()}-${i}`, start: parseTime(sRaw), end: parseTime(eRaw), text };
      obj.words = ensureWords(obj);
      return obj;
    })
    .filter(Boolean);
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1000);
}

export const downloadText = (text, filename, mime = 'text/plain;charset=utf-8') =>
  downloadBlob(new Blob([text], { type: mime }), filename);
