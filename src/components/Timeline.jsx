import React, { useEffect, useRef, useState } from 'react';
import { Magnet, Maximize2, Merge, Minus, Plus, Scissors, Trash2 } from 'lucide-react';
import { ensureWords } from '../utils/fonts.js';

function fmtTick(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function Timeline({
  duration,
  currentTime,
  peaks,
  thumbs,
  segments,
  selectedSegId,
  onSeek,
  onSelectSeg,
  onUpdateTiming,
  onToggleWord,
  onAddSeg,
  onSplit,
  onMerge,
  onDelete,
}) {
  const vpRef = useRef(null);
  const rulerRef = useRef(null);
  const waveRef = useRef(null);
  const [pxPerSec, setPxPerSec] = useState(90);
  const [snap, setSnap] = useState(true);
  const dragRef = useRef(null);

  const safeDur = Math.max(8, duration || 20);
  const totalW = Math.max(vpRef.current?.clientWidth || 720, Math.ceil(safeDur * pxPerSec) + 90);

  // Draw crisp high-DPI ruler
  useEffect(() => {
    const c = rulerRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = totalW * dpr;
    c.height = 24 * dpr;
    c.style.width = `${totalW}px`;
    c.style.height = '24px';
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, totalW, 24);
    const step = pxPerSec < 40 ? 5 : pxPerSec < 75 ? 2 : pxPerSec > 180 ? 0.5 : 1;
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(205,218,240,0.65)';
    for (let t = 0; t <= safeDur + step; t += step) {
      const x = t * pxPerSec;
      ctx.strokeStyle = 'rgba(215,228,250,0.28)';
      ctx.beginPath(); ctx.moveTo(x + 0.5, 10); ctx.lineTo(x + 0.5, 24); ctx.stroke();
      ctx.fillText(fmtTick(t), x + 4, 10);
      ctx.strokeStyle = 'rgba(215,228,250,0.1)';
      for (let k = 1; k < 5; k++) {
        const sx = (t + (step * k) / 5) * pxPerSec;
        ctx.beginPath(); ctx.moveTo(sx + 0.5, 17); ctx.lineTo(sx + 0.5, 24); ctx.stroke();
      }
    }
  }, [totalW, pxPerSec, safeDur]);

  // Draw high-DPI PCM waveform
  useEffect(() => {
    const c = waveRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = totalW * dpr;
    c.height = 42 * dpr;
    c.style.width = `${totalW}px`;
    c.style.height = '42px';
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, totalW, 42);
    if (!peaks?.length) return;
    const drawableW = safeDur * pxPerSec;
    const mid = 21;
    const grad = ctx.createLinearGradient(0, 0, 0, 42);
    grad.addColorStop(0, 'rgba(220,236,255,0.88)');
    grad.addColorStop(0.5, 'rgba(116,180,255,0.95)');
    grad.addColorStop(1, 'rgba(182,138,255,0.74)');
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, mid - 0.5, drawableW, 1);
    ctx.fillStyle = grad;
    for (let x = 0; x < drawableW; x += 3) {
      const i = Math.min(peaks.length - 1, Math.floor((x / drawableW) * peaks.length));
      const h = Math.max(0.06, peaks[i] || 0) * 35;
      ctx.fillRect(x, mid - h / 2, 1.8, h);
    }
  }, [peaks, totalW, pxPerSec, safeDur]);

  const seekFromClientX = clientX => {
    const r = rulerRef.current?.getBoundingClientRect();
    if (!r) return;
    onSeek(Math.max(0, Math.min(safeDur, (clientX - r.left) / pxPerSec)));
  };

  const fit = () => {
    const w = vpRef.current?.clientWidth || 720;
    setPxPerSec(Math.max(24, Math.min(260, (w - 30) / Math.max(2, safeDur))));
  };

  const startDragSeg = (e, seg, mode) => {
    e.stopPropagation();
    onSelectSeg(seg.id);
    dragRef.current = { id: seg.id, mode, startX: e.clientX, oS: seg.start, oE: seg.end, pS: seg.start, pE: seg.end };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const moveDragSeg = e => {
    const d = dragRef.current;
    if (!d) return;
    const dt = (e.clientX - d.startX) / pxPerSec;
    const snapT = t => (snap && Math.abs(t - currentTime) < 10 / pxPerSec ? currentTime : t);
    let ns = d.oS, ne = d.oE;
    if (d.mode === 'move') {
      const len = d.oE - d.oS;
      ns = snapT(Math.max(0, Math.min(safeDur - len, d.oS + dt)));
      ne = ns + len;
    } else if (d.mode === 'l') ns = snapT(Math.max(0, Math.min(d.oE - 0.25, d.oS + dt)));
    else if (d.mode === 'r') ne = snapT(Math.max(d.oS + 0.25, Math.min(safeDur, d.oE + dt)));
    d.pS = +ns.toFixed(3);
    d.pE = +ne.toFixed(3);
    const el = document.querySelector(`[data-tl-seg="${d.id}"]`);
    if (el) {
      el.style.left = `${ns * pxPerSec}px`;
      el.style.width = `${Math.max(20, (ne - ns) * pxPerSec)}px`;
    }
  };
  const endDragSeg = () => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    if (d.pS !== d.oS || d.pE !== d.oE) onUpdateTiming(d.id, d.pS, d.pE);
  };

  return (
    <section className="timeline chrome-panel" aria-label="Video and Caption Timeline">
      <div className="tl-bar">
        <div className="tl-grp">
          <button className="tl-btn" onClick={onAddSeg}><Plus size={12} />Add</button>
          <button className="tl-btn" onClick={onSplit} title="Split at playhead (S)"><Scissors size={12} />Split</button>
          <button className="tl-btn" onClick={onMerge}><Merge size={12} />Merge</button>
          <button className="tl-btn danger" onClick={onDelete} title="Delete selected"><Trash2 size={12} /></button>
        </div>
        <div className="tl-grp">
          <button className={`tl-btn ${snap ? 'active' : ''}`} onClick={() => setSnap(s => !s)}><Magnet size={12} />Snap</button>
          <button className="tl-btn" onClick={() => setPxPerSec(z => Math.max(24, z - 25))}><Minus size={12} /></button>
          <input className="slider" style={{ width: 92 }} type="range" min={24} max={260} value={pxPerSec} onChange={e => setPxPerSec(Number(e.target.value))} />
          <button className="tl-btn" onClick={() => setPxPerSec(z => Math.min(260, z + 25))}><Plus size={12} /></button>
          <button className="tl-btn" onClick={fit}><Maximize2 size={11} />Fit</button>
        </div>
      </div>

      <div className="tl-body">
        <div className="tl-labels">
          <div>TIME</div>
          <div>VIDEO</div>
          <div>AUDIO</div>
          <div>CAPTIONS</div>
          <div>WORDS</div>
        </div>
        <div className="tl-vp" ref={vpRef}>
          <div className="tl-inner" style={{ width: totalW }}>
            <canvas
              ref={rulerRef}
              className="tl-ruler"
              onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); seekFromClientX(e.clientX); }}
              onPointerMove={e => { if (e.buttons === 1) seekFromClientX(e.clientX); }}
            />
            <div className="tl-track tl-video">
              {thumbs.map((src, i) => <img key={i} src={src} alt="" />)}
            </div>
            <div className="tl-track tl-audio">
              <canvas ref={waveRef} />
              {!peaks?.length && <div className="tl-hint">Upload a video to render its live PCM audio waveform</div>}
            </div>
            <div className="tl-track tl-caps">
              {segments.map(seg => (
                <div
                  key={seg.id}
                  data-tl-seg={seg.id}
                  className={`tl-seg ${seg.id === selectedSegId ? 'sel' : ''}`}
                  style={{ left: seg.start * pxPerSec, width: Math.max(22, (seg.end - seg.start) * pxPerSec) }}
                  onPointerDown={e => startDragSeg(e, seg, 'move')}
                  onPointerMove={moveDragSeg}
                  onPointerUp={endDragSeg}
                  onPointerCancel={endDragSeg}
                >
                  <div className="tl-h l" onPointerDown={e => startDragSeg(e, seg, 'l')} />
                  <span>{seg.text || '(empty)'}</span>
                  <div className="tl-h r" onPointerDown={e => startDragSeg(e, seg, 'r')} />
                </div>
              ))}
            </div>
            <div className="tl-track tl-words">
              {segments.flatMap(seg =>
                ensureWords(seg).map((w, idx) => {
                  const width = (w.end - w.start) * pxPerSec;
                  if (width < 15) return null;
                  const now = currentTime >= w.start && currentTime <= w.end;
                  return (
                    <button
                      key={`${seg.id}-${idx}`}
                      className={`tl-wchip ${w.highlighted ? 'hi' : ''} ${now ? 'now' : ''}`}
                      style={{ left: w.start * pxPerSec, width: Math.max(18, width - 2) }}
                      title={`${w.word} (${w.start.toFixed(2)}s)`}
                      onClick={() => { onSeek(w.start + 0.01); onToggleWord(seg.id, idx); }}
                    >
                      {w.word}
                    </button>
                  );
                })
              )}
            </div>
            <div className="playhead" style={{ left: currentTime * pxPerSec }} />
          </div>
        </div>
      </div>
    </section>
  );
}
