import { getPresetById } from '../data/catalog.js';
import { getActiveCaptionFrame, hexToRgba, resolveFontStack, transformText } from './fonts.js';
import { formatVttTime } from './subtitles.js';

export function computeExportDimensions(srcW, srcH, aspectRatio, resolution) {
  const maxLong = resolution === '4k' ? 3840 : resolution === '720p' ? 1280 : 1920;
  const ratio = aspectRatio || (srcW && srcH ? srcW / srcH : 16 / 9);
  const w = ratio >= 1 ? maxLong : Math.round(maxLong * ratio);
  const h = ratio >= 1 ? Math.round(maxLong / ratio) : maxLong;
  return { width: w + (w % 2), height: h + (h % 2) };
}

export async function extractAudioAndWaveform(file, onProgress) {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  let decoded;
  try {
    decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
  } catch {
    await ctx.close().catch(() => {});
    return { hasAudio: false, peaks: [], wavBlob: null, duration: 0, sampleRate: 0, channels: 0 };
  }

  const duration = decoded.duration;
  const channels = decoded.numberOfChannels;
  const ch0 = decoded.getChannelData(0);
  const ch1 = channels > 1 ? decoded.getChannelData(1) : null;

  const buckets = Math.min(1800, Math.max(220, Math.floor(duration * 28)));
  const blockSize = Math.floor(ch0.length / buckets) || 1;
  const peaks = new Float32Array(buckets);
  let maxPeak = 0.001;
  for (let i = 0; i < buckets; i++) {
    let peak = 0;
    const start = i * blockSize;
    const end = Math.min(ch0.length, start + blockSize);
    const step = Math.max(1, Math.floor((end - start) / 64));
    for (let j = start; j < end; j += step) {
      const v = ch1 ? Math.abs((ch0[j] + ch1[j]) * 0.5) : Math.abs(ch0[j]);
      if (v > peak) peak = v;
    }
    peaks[i] = peak;
    if (peak > maxPeak) maxPeak = peak;
  }
  for (let i = 0; i < buckets; i++) peaks[i] /= maxPeak;

  onProgress?.(0.55, 'Encoding 16kHz mono speech track...');

  const targetRate = 16000;
  const len16k = Math.max(1, Math.ceil(duration * targetRate));
  let wavBlob = null;
  if (len16k <= targetRate * 2100) {
    const offline = new OfflineAudioContext(1, len16k, targetRate);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start(0);
    const rendered = await offline.startRendering();
    wavBlob = encodeWavPCM16(rendered.getChannelData(0), targetRate);
  }

  await ctx.close().catch(() => {});
  return { hasAudio: true, peaks: Array.from(peaks), wavBlob, duration, sampleRate: decoded.sampleRate, channels };
}

function encodeWavPCM16(samples, sampleRate) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const ws = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  ws(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  ws(8, 'WAVE');
  ws(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  ws(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  let off = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    off += 2;
  }
  return new Blob([buf], { type: 'audio/wav' });
}

export async function extractVideoThumbnails(file, duration) {
  if (!file || !file.type.startsWith('video/')) return [];
  const url = URL.createObjectURL(file);
  const vid = document.createElement('video');
  vid.src = url;
  vid.muted = true;
  vid.preload = 'auto';
  const thumbs = [];
  try {
    await new Promise((res, rej) => { vid.onloadedmetadata = res; vid.onerror = rej; });
    const count = Math.min(20, Math.max(6, Math.ceil(duration / 2.5)));
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 54;
    const ctx = c.getContext('2d');
    for (let i = 0; i < count; i++) {
      const t = Math.min(duration - 0.1, (i / Math.max(1, count - 1)) * duration);
      await new Promise(res => {
        const fn = () => { vid.removeEventListener('seeked', fn); res(); };
        vid.addEventListener('seeked', fn);
        vid.currentTime = Math.max(0, t);
      });
      ctx.drawImage(vid, 0, 0, c.width, c.height);
      thumbs.push(c.toDataURL('image/jpeg', 0.55));
    }
  } catch {
    // Non-fatal
  } finally {
    URL.revokeObjectURL(url);
  }
  return thumbs;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawCaptionOnCanvas(ctx, width, height, frame, style, targetLang) {
  if (!frame?.words?.length) return;
  const preset = getPresetById(style.presetId);
  const resolved = resolveFontStack(style.font, frame.text, targetLang || frame.segment.language);
  const sf = width / 1080;
  const fontSize = Math.round(style.size * sf);
  const maxW = width * 0.84;

  ctx.save();
  ctx.font = `${style.weight} ${fontSize}px ${resolved.fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.direction = resolved.isRtl ? 'rtl' : 'ltr';

  const sp = ctx.measureText(' ').width * 1.15;
  const lines = [];
  let cur = [];
  let cw = 0;

  frame.words.forEach((w, idx) => {
    const label = transformText(w.word, style.textTransform);
    const iw = ctx.measureText(label).width;
    if (cur.length && cw + sp + iw > maxW) {
      lines.push({ items: cur, width: cw });
      cur = [];
      cw = 0;
    }
    cur.push({ label, width: iw, isActive: idx === frame.activeIndex, isManual: Boolean(w.highlighted) });
    cw += (cur.length > 1 ? sp : 0) + iw;
  });
  if (cur.length) lines.push({ items: cur, width: cw });

  const lh = fontSize * 1.28;
  const totalH = lines.length * lh;
  const ax = (style.posX / 100) * width;
  const ay = (style.posY / 100) * height;
  const boxW = Math.max(...lines.map(l => l.width), 40);

  if (style.bgOpacity > 0) {
    const px = fontSize * 0.42;
    const py = fontSize * 0.24;
    ctx.beginPath();
    roundRectPath(ctx, ax - boxW / 2 - px, ay - totalH / 2 - py, boxW + px * 2, totalH + py * 2, Math.min(style.bgRadius * sf, (totalH + py * 2) / 2));
    ctx.fillStyle = hexToRgba(style.bgColor, style.bgOpacity / 100);
    ctx.fill();
    if (preset.borderGlass) {
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = Math.max(1, 1.5 * sf);
      ctx.stroke();
    }
  }

  lines.forEach((line, li) => {
    const ly = ay - totalH / 2 + lh * (li + 0.5);
    let cx = style.align === 'left' ? ax - boxW / 2 : style.align === 'right' ? ax + boxW / 2 - line.width : ax - line.width / 2;

    line.items.forEach(item => {
      const wx = cx + item.width / 2;
      ctx.save();
      ctx.translate(wx, ly);
      if (item.isActive && style.wordScale) ctx.scale(1.09, 1.09);

      if (preset.activeBoxColor && (item.isActive || item.isManual)) {
        const pad = fontSize * 0.14;
        ctx.beginPath();
        roundRectPath(ctx, -item.width / 2 - pad, -fontSize * 0.58, item.width + pad * 2, fontSize * 1.16, 8 * sf);
        ctx.fillStyle = preset.activeBoxColor;
        ctx.fill();
        ctx.fillStyle = '#050806';
        ctx.textAlign = 'center';
        ctx.fillText(item.label, 0, 0);
        ctx.restore();
        cx += item.width + sp;
        return;
      }

      ctx.textAlign = 'center';
      if (preset.extrude3d) {
        ctx.fillStyle = preset.extrude3d;
        for (let d = 5; d >= 1; d--) ctx.fillText(item.label, 0, d * sf * 1.1);
      }
      if (preset.glitch) {
        ctx.fillStyle = 'rgba(0,245,255,0.88)';
        ctx.fillText(item.label, -3 * sf, 0);
        ctx.fillStyle = 'rgba(255,40,105,0.88)';
        ctx.fillText(item.label, 3 * sf, 0);
      }
      if (style.outlineWidth > 0) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(1, style.outlineWidth * sf * 1.35);
        ctx.strokeStyle = style.outlineColor;
        ctx.strokeText(item.label, 0, 0);
      }
      if (style.shadowBlur > 0) {
        ctx.shadowColor = hexToRgba(style.shadowColor, 0.9);
        ctx.shadowBlur = style.shadowBlur * sf * 1.1;
        ctx.shadowOffsetY = preset.glitch ? 0 : 2.5 * sf;
      }

      const hi = item.isManual || (style.karaoke && item.isActive);
      if (!hi && preset.gradient && !preset.extrude3d && !preset.glitch) {
        const g = ctx.createLinearGradient(0, -fontSize * 0.55, 0, fontSize * 0.55);
        if (preset.className === 'p-liquid-chrome') {
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.35, '#c8d3e4');
          g.addColorStop(0.55, '#6d7c94');
          g.addColorStop(0.72, '#edf3ff');
          g.addColorStop(1, '#90a4c4');
        } else {
          g.addColorStop(0, preset.gradient[0]);
          g.addColorStop(1, preset.gradient[1]);
        }
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = hi ? style.highlightColor : style.textColor;
      }

      ctx.fillText(item.label, 0, 0);
      ctx.restore();
      cx += item.width + sp;
    });
  });

  ctx.restore();
}

export async function exportBurnedVideoClient({ videoFile, segments, style, targetLang, aspectRatio, resolution, preserveAudio, onProgress, signal }) {
  const url = URL.createObjectURL(videoFile);
  const vid = document.createElement('video');
  vid.src = url;
  vid.playsInline = true;
  vid.preload = 'auto';
  await new Promise((res, rej) => { vid.onloadedmetadata = res; vid.onerror = () => rej(new Error('Could not decode video.')); });

  const dims = computeExportDimensions(vid.videoWidth, vid.videoHeight, aspectRatio, resolution);
  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(30);

  let audioCtx = null;
  if (preserveAudio !== false) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const src = audioCtx.createMediaElementSource(vid);
      const dest = audioCtx.createMediaStreamDestination();
      const gain = audioCtx.createGain();
      gain.gain.value = 0;
      src.connect(dest);
      src.connect(gain);
      gain.connect(audioCtx.destination);
      dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    } catch { /* silent video */ }
  }

  const mimes = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const mimeType = mimes.find(m => MediaRecorder.isTypeSupported(m)) || '';
  const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
  const bps = resolution === '4k' ? 18_000_000 : resolution === '720p' ? 5_000_000 : 10_000_000;
  const rec = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: bps } : { videoBitsPerSecond: bps });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
  const done = new Promise((res, rej) => { rec.onstop = () => res(new Blob(chunks, { type: mimeType || 'video/webm' })); rec.onerror = e => rej(e.error); });

  let cancelled = false;
  const onAbort = () => { cancelled = true; vid.pause(); if (rec.state !== 'inactive') rec.stop(); };
  signal?.addEventListener('abort', onAbort, { once: true });

  const sr = vid.videoWidth / Math.max(1, vid.videoHeight);
  const dr = dims.width / dims.height;
  let dw = dims.width, dh = dims.height, dx = 0, dy = 0;
  if (sr > dr) { dh = dims.width / sr; dy = (dims.height - dh) / 2; }
  else { dw = dims.height * sr; dx = (dims.width - dw) / 2; }

  const draw = () => {
    if (cancelled) return;
    ctx.fillStyle = '#040507';
    ctx.fillRect(0, 0, dims.width, dims.height);
    ctx.drawImage(vid, dx, dy, dw, dh);
    const frame = getActiveCaptionFrame(segments, vid.currentTime, style.maxWords);
    if (frame) drawCaptionOnCanvas(ctx, dims.width, dims.height, frame, style, targetLang);
    onProgress?.(Math.min(0.99, vid.currentTime / Math.max(1, vid.duration)), `Rendering ${formatVttTime(vid.currentTime)}`);
    if (!vid.paused && !vid.ended) requestAnimationFrame(draw);
  };

  rec.start(200);
  await vid.play();
  draw();
  await new Promise(res => { vid.onended = res; });
  if (rec.state !== 'inactive') rec.stop();
  const blob = await done;
  signal?.removeEventListener('abort', onAbort);
  audioCtx?.close().catch(() => {});
  URL.revokeObjectURL(url);
  if (cancelled) throw new Error('Render cancelled.');
  return { blob, ext, width: dims.width, height: dims.height };
}
