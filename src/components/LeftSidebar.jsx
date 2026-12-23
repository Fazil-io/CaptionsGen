import React, { useMemo, useState } from 'react';
import { FileText, Palette, Sparkles, Type, UploadCloud, Waves } from 'lucide-react';
import { ANIMATIONS, COLOR_PALETTES, FONTS, PRESET_CATEGORIES, PRESETS } from '../data/catalog.js';

function fmtBytes(b) {
  if (!b) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(3, Math.floor(Math.log(b) / Math.log(1024)));
  return `${(b / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${u[i]}`;
}

export default function LeftSidebar({
  tab,
  setTab,
  collapsed,
  videoMeta,
  audioMeta,
  style,
  setStyle,
  applyPreset,
  fallbackNotice,
  onUploadFile,
  onImportSubs,
  onReanalyze,
  fileInputRef,
}) {
  const [cat, setCat] = useState('All');
  const [fontQ, setFontQ] = useState('');
  const [drag, setDrag] = useState(false);

  const visiblePresets = useMemo(
    () => (cat === 'All' ? PRESETS : PRESETS.filter(p => p.cat === cat)),
    [cat]
  );

  const visibleFonts = useMemo(() => {
    const q = fontQ.trim().toLowerCase();
    return FONTS.filter(f => !q || f.name.toLowerCase().includes(q) || f.scripts.toLowerCase().includes(q) || f.category.toLowerCase().includes(q));
  }, [fontQ]);

  const cardPreviewStyle = p => {
    const s = {
      fontFamily: `'${p.font}', sans-serif`,
      fontWeight: p.weight,
      letterSpacing: `${p.tracking || 0}em`,
      textTransform: p.textTransform || 'none',
    };
    if (!p.className) {
      s.color = p.textColor;
      if (p.outlineWidth > 0) s.WebkitTextStroke = `${Math.min(1.5, p.outlineWidth * 0.34)}px ${p.outlineColor}`;
      if (p.shadowBlur > 0) s.textShadow = `0 2px ${Math.min(11, p.shadowBlur)}px ${p.shadowColor}`;
    }
    return s;
  };

  return (
    <aside className={`sidebar chrome-panel ${collapsed ? 'sidebar-collapsed' : ''}`} aria-label="Media and Style Library">
      <nav className="tabs-rail">
        <button className={`tab ${tab === 'media' ? 'active' : ''}`} onClick={() => setTab('media')}><UploadCloud size={14} />Media</button>
        <button className={`tab ${tab === 'styles' ? 'active' : ''}`} onClick={() => setTab('styles')}><Sparkles size={14} />Styles</button>
        <button className={`tab ${tab === 'fonts' ? 'active' : ''}`} onClick={() => setTab('fonts')}><Type size={14} />Fonts</button>
        <button className={`tab ${tab === 'motion' ? 'active' : ''}`} onClick={() => setTab('motion')}><Waves size={14} />Motion</button>
        <button className={`tab ${tab === 'color' ? 'active' : ''}`} onClick={() => setTab('color')}><Palette size={14} />Color</button>
      </nav>

      <div className="side-scroll">
        {tab === 'media' && (
          <>
            <div className="section">
              <h3 className="sec-title">Upload Video</h3>
              <label
                className={`dropzone ${drag ? 'drag' : ''}`}
                onDragOver={e => { e.preventDefault(); setDrag(true); }}
                onDragLeave={() => setDrag(false)}
                onDrop={e => {
                  e.preventDefault();
                  setDrag(false);
                  const f = e.dataTransfer?.files?.[0];
                  if (f) onUploadFile(f);
                }}
              >
                <input ref={fileInputRef} type="file" accept="video/*,audio/*" hidden onChange={e => { if (e.target.files?.[0]) onUploadFile(e.target.files[0]); e.target.value = ''; }} />
                <div className="dz-orb"><UploadCloud size={22} /></div>
                <div className="dz-title">Drop video or browse</div>
                <div className="dz-sub">MP4, MOV, WebM, MKV · Auto audio extraction</div>
              </label>
            </div>

            {videoMeta?.name && (
              <div className="section">
                <h3 className="sec-title">Source Media</h3>
                <div className="chrome-card meta-card">
                  <div className="meta-name">{videoMeta.name}</div>
                  <div className="meta-grid">
                    <div className="meta-cell"><span className="meta-k">Resolution</span><span className="meta-v">{videoMeta.width ? `${videoMeta.width}×${videoMeta.height}` : 'Audio'}</span></div>
                    <div className="meta-cell"><span className="meta-k">Duration</span><span className="meta-v">{videoMeta.duration.toFixed(1)}s</span></div>
                    <div className="meta-cell"><span className="meta-k">Size</span><span className="meta-v">{fmtBytes(videoMeta.size)}</span></div>
                    <div className="meta-cell"><span className="meta-k">Audio</span><span className="meta-v">{audioMeta?.hasAudio ? `${Math.round(audioMeta.sampleRate / 1000)}kHz` : '—'}</span></div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn-sec btn-xs" style={{ flex: 1 }} onClick={onReanalyze}>Re-Analyse</button>
                    <button className="btn-ghost btn-xs" onClick={() => fileInputRef.current?.click()}>Replace</button>
                  </div>
                </div>
              </div>
            )}

            <div className="section">
              <h3 className="sec-title">Import Captions</h3>
              <label className="btn-sec btn-full" style={{ cursor: 'pointer' }}>
                <input type="file" accept=".srt,.vtt,.ass,.json" hidden onChange={e => { if (e.target.files?.[0]) onImportSubs(e.target.files[0]); e.target.value = ''; }} />
                <FileText size={14} /> Import SRT / VTT / ASS
              </label>
            </div>

            <div className="section">
              <h3 className="sec-title">Quick Text Controls</h3>
              <div className="field">
                <label className="field-lbl">Caption Size <span className="field-val">{style.size}px</span></label>
                <input className="slider" type="range" min={18} max={96} value={style.size} onChange={e => setStyle({ size: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label className="field-lbl">Vertical Position <span className="field-val">{Math.round(style.posY)}%</span></label>
                <input className="slider" type="range" min={8} max={96} value={style.posY} onChange={e => setStyle({ posY: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label className="field-lbl">Words Per Line <span className="field-val">{style.maxWords}</span></label>
                <input className="slider" type="range" min={1} max={14} value={style.maxWords} onChange={e => setStyle({ maxWords: Number(e.target.value) })} />
              </div>
            </div>
          </>
        )}

        {tab === 'styles' && (
          <div className="section">
            <div className="sec-head">
              <h3 className="sec-title">Typography Presets</h3>
              <span className="badge-count">{PRESETS.length}</span>
            </div>
            <div className="chips">
              {PRESET_CATEGORIES.map(c => (
                <button key={c} className={`chip ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</button>
              ))}
            </div>
            <div className="presets-grid">
              {visiblePresets.map(p => (
                <button key={p.id} className={`preset-card ${style.presetId === p.id ? 'active' : ''}`} onClick={() => applyPreset(p)}>
                  <div className={`preset-prev ${p.className || ''}`} style={cardPreviewStyle(p)}>{p.sample}</div>
                  <span className="preset-n">{p.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'fonts' && (
          <div className="section">
            <h3 className="sec-title">Multilingual Font Library</h3>
            <input className="inp" type="search" placeholder="Search font or script (Tamil, Arabic...)" value={fontQ} onChange={e => setFontQ(e.target.value)} />
            {fallbackNotice && <div className="script-badge">{fallbackNotice}</div>}
            <div className="font-list">
              {visibleFonts.map(f => (
                <button key={f.name} className={`font-row ${style.font === f.name ? 'active' : ''}`} onClick={() => setStyle({ font: f.name })}>
                  <div>
                    <div className="font-row-name" style={{ fontFamily: `'${f.name}', sans-serif` }}>{f.name}</div>
                    <div className="font-row-sub">{f.scripts}</div>
                  </div>
                  <span className="font-pill">{f.category}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'motion' && (
          <>
            <div className="section">
              <h3 className="sec-title">Animation Presets</h3>
              <div className="motion-grid">
                {ANIMATIONS.map(a => (
                  <button key={a.id} className={`motion-btn ${style.animation === a.id ? 'active' : ''}`} onClick={() => setStyle({ animation: a.id })}>
                    <span className="motion-demo">{a.demo}</span>
                    <span className="motion-lbl">{a.name}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="section">
              <h3 className="sec-title">Motion Feel</h3>
              <label className="toggle-line" onClick={() => setStyle({ karaoke: !style.karaoke })}>
                <span>Karaoke Word Highlight</span>
                <span className={`sw ${style.karaoke ? 'on' : ''}`} />
              </label>
              <label className="toggle-line" onClick={() => setStyle({ wordScale: !style.wordScale })}>
                <span>Active Word Scale Punch</span>
                <span className={`sw ${style.wordScale ? 'on' : ''}`} />
              </label>
            </div>
          </>
        )}

        {tab === 'color' && (
          <>
            <div className="section">
              <h3 className="sec-title">Color Palettes</h3>
              <div className="pal-grid">
                {COLOR_PALETTES.map(p => (
                  <button
                    key={p.id}
                    className="pal-btn"
                    onClick={() => setStyle({ textColor: p.textColor, highlightColor: p.highlightColor, outlineColor: p.outlineColor, shadowColor: p.shadowColor })}
                  >
                    <div className="pal-sw">{p.colors.map((c, i) => <span key={i} style={{ background: c }} />)}</div>
                    <div className="pal-n">{p.name}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="section">
              <h3 className="sec-title">Custom Swatches</h3>
              <div className="color-grid">
                <label className="color-box"><span>Text</span><input type="color" value={style.textColor} onChange={e => setStyle({ textColor: e.target.value })} /></label>
                <label className="color-box"><span>Highlight</span><input type="color" value={style.highlightColor} onChange={e => setStyle({ highlightColor: e.target.value })} /></label>
                <label className="color-box"><span>Outline</span><input type="color" value={style.outlineColor} onChange={e => setStyle({ outlineColor: e.target.value })} /></label>
                <label className="color-box"><span>Box</span><input type="color" value={style.bgColor} onChange={e => setStyle({ bgColor: e.target.value })} /></label>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
