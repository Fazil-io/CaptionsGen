import { SCRIPT_DETECTORS, getLanguageByCode } from '../data/catalog.js';

export function resolveFontStack(primaryFont, text, langCode) {
  const sample = text || '';
  let matched = null;

  for (const det of SCRIPT_DETECTORS) {
    if (det.regex.test(sample)) {
      matched = det;
      break;
    }
  }

  const langObj = getLanguageByCode(langCode);
  if (!matched && langObj && langObj.fallbackFont && langObj.fallbackFont !== 'Inter') {
    matched = { name: langObj.script, font: langObj.fallbackFont, rtl: langObj.rtl };
  }

  const isRtl = Boolean((matched && matched.rtl) || (langObj && langObj.rtl));

  if (matched && matched.font) {
    const primaryIsScript = primaryFont === matched.font;
    return {
      fontFamily: primaryIsScript
        ? `'${matched.font}', 'Inter', sans-serif`
        : `'${primaryFont}', '${matched.font}', 'Inter', sans-serif`,
      primaryFont: primaryIsScript ? matched.font : primaryFont,
      fallbackFont: matched.font,
      fallbackUsed: !primaryIsScript,
      detectedScript: matched.name,
      isRtl,
    };
  }

  return {
    fontFamily: `'${primaryFont}', 'Inter', sans-serif`,
    primaryFont,
    fallbackFont: null,
    fallbackUsed: false,
    detectedScript: 'Latin',
    isRtl,
  };
}

export function hexToRgba(hex, alpha = 1) {
  const clean = (hex || '#000000').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const num = parseInt(full, 16) || 0;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function transformText(text, mode) {
  if (!text) return '';
  if (mode === 'uppercase') return text.toUpperCase();
  if (mode === 'lowercase') return text.toLowerCase();
  if (mode === 'capitalize') return text.replace(/\b\p{L}/gu, c => c.toUpperCase());
  return text;
}

export function ensureWords(seg) {
  if (Array.isArray(seg.words) && seg.words.length > 0) return seg.words;
  const raw = (seg.text || '').trim();
  if (!raw) return [];
  const tokens = raw.split(/\s+/);
  const dur = Math.max(0.2, (seg.end || 1) - (seg.start || 0));
  const totalW = tokens.reduce((acc, t) => acc + Math.max(1, t.length), 0);
  let cursor = seg.start || 0;
  return tokens.map((word, idx) => {
    const share = (Math.max(1, word.length) / totalW) * dur;
    const wStart = cursor;
    const wEnd = idx === tokens.length - 1 ? seg.end : cursor + share;
    cursor = wEnd;
    return { word, start: +wStart.toFixed(3), end: +wEnd.toFixed(3), highlighted: false };
  });
}

export function getActiveCaptionFrame(segments, currentTime, maxWords = 6) {
  if (!segments?.length) return null;
  const seg = segments.find(s => currentTime >= s.start && currentTime <= s.end);
  if (!seg) return null;
  const words = ensureWords(seg);
  if (!words.length) return { segment: seg, words: [], activeIndex: -1, chunkStart: 0, text: seg.text };

  let activeIdx = words.findIndex(w => currentTime >= w.start && currentTime <= w.end);
  if (activeIdx === -1) {
    for (let i = words.length - 1; i >= 0; i--) {
      if (currentTime >= words[i].start) { activeIdx = i; break; }
    }
    if (activeIdx === -1) activeIdx = 0;
  }

  const limit = Math.max(1, maxWords);
  const chunkStart = Math.floor(activeIdx / limit) * limit;
  const chunkWords = words.slice(chunkStart, chunkStart + limit);
  return {
    segment: seg,
    words: chunkWords,
    activeIndex: activeIdx - chunkStart,
    chunkStart,
    text: chunkWords.map(w => w.word).join(' '),
  };
}
