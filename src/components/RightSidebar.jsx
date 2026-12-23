import React, { useMemo, useState } from 'react';
import { AlignLeft, Download, Info, Plus, Sliders, Sparkles, Trash2 } from 'lucide-react';
import { ANIMATIONS, FONTS, LANGUAGES } from '../data/catalog.js';
import { ensureWords } from '../utils/fonts.js';

export default function RightSidebar({
  tab,
  setTab,
  collapsed,
  detected,
  targetLang,
  setTargetLang,
  captionMode,
  setCaptionMode,
  translationTone,
  setTranslationTone,
  translationContext,
  setTranslationContext,
  onGenerate,
  onTranslateOnly,
  segments,
  selectedSegId,
  onSelectSeg,
  onUpdateSegText,
  onUpdateSegTiming,
  onToggleWord,
  onAddSeg,
  onDeleteSeg,
  style,
  setStyle,
  fallbackNotice,
  exportRes,
  setExportRes,
  exportFilename,
  setExportFilename,
  preserveAudio,
  setPreserveAudio,
  onExport,
  hasFfmpeg,
  onOpenSettings,
}) {
  const [segQuery, setSegQuery] = useState('');
  const filteredSegs = useMemo(() => {
    const q = segQuery.trim().toLowerCase();
    return segments.filter(s => !q || (s.text || '').toLowerCase().includes(q));
  }, [segments, segQuery]);

  const posPoints = [
    [16, 16], [50, 16], [84, 16],
    [16, 50], [50, 50], [84, 50],
    [16, 84], [50, 84], [84, 84],
  ];

  return (
    <aside className={`sidebar chrome-panel ${collapsed ? 'sidebar-collapsed' : ''}`} aria-label="AI Language, Script, Design and Export">
      <nav className="tabs-rail">
        <button className={`tab ${tab === 'ai' ? 'active' : ''}`} onClick={() => setTab('ai')}><Sparkles size={14} />AI Lang</button>
        <button className={`tab ${tab === 'script' ? 'active' : ''}`} onClick={() => setTab('script')}><AlignLeft size={14} />Script</button>
        <button className={`tab ${tab === 'design' ? 'active' : ''}`} onClick={() => setTab('design')}><Sliders size={14} />Design</button>
        <button className={`tab ${tab === 'export' ? 'active' : ''}`} onClick={() => setTab('export')}><Download size={14} />Export</button>
      </nav>

      <div className="side-scroll">
        {tab === 'ai' && (
          <>
            <div className="section">
              <h3 className="sec-title">Detected Spoken Language</h3>
              <div className="chrome-card lang-hero">
                <div className="lang-hero-top">
                  <div className="lang-code-orb">{detected.code ? detected.code.toUpperCase() : '—'}</div>
                  <div>
                    <div className="lang-name">{detected.name ? `Detected language: ${detected.name}` : 'Awaiting Video'}</div>
                    <div className="lang-msg">
                      {detected.name
                        ? `We detected ${detected.name} as the primary spoken language.`
                        : 'Upload a video to automatically detect the spoken language with AI.'}
                    </div>
                  </div>
                </div>
                {typeof detected.confidence === 'number' && (
                  <div className="conf-wrap">
                    <div className="conf-row">
                      <span>Confidence</span>
                      <strong>{detected.confidence}%{detected.source === 'logprob' ? ' (est.)' : ''}</strong>
                    </div>
                    <div className="conf-bar"><div className="conf-fill" style={{ width: `${detected.confidence}%` }} /></div>
                  </div>
                )}
                {detected.mixed?.length > 1 && (
                  <div className="mixed-box">
                    <div className="mixed-lbl">Mixed languages / code-switching</div>
                    <div className="mixed-chips">
                      {detected.mixed.map(m => (
                        <span key={m.script} className="mixed-chip">{m.script}{m.isPrimary ? ' · Primary' : ''} ({m.segCount})</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="section">
              <label className="sec-title" htmlFor="targetLangSel" style={{ display: 'block' }}>Choose Your Caption Language</label>
              <select id="targetLangSel" className="sel" value={targetLang} onChange={e => setTargetLang(e.target.value)}>
                {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name} — {l.native} ({l.script})</option>)}
              </select>

              <div className="mode-grid">
                <button className={`mode-btn ${captionMode === 'original' ? 'active' : ''}`} onClick={() => setCaptionMode('original')}>
                  <span className="mode-t">Original Language</span>
                  <span className="mode-s">Match spoken audio</span>
                </button>
                <button className={`mode-btn ${captionMode === 'translate' ? 'active' : ''}`} onClick={() => setCaptionMode('translate')}>
                  <span className="mode-t">Translate Captions</span>
                  <span className="mode-s">Natural AI translation</span>
                </button>
              </div>

              <div className={`tr-box ${captionMode !== 'translate' ? 'dim' : ''}`}>
                <div className="field">
                  <label className="field-lbl">Translation Style</label>
                  <select className="sel sel-sm" value={translationTone} onChange={e => setTranslationTone(e.target.value)}>
                    <option value="natural">Natural &amp; Idiomatic (Recommended)</option>
                    <option value="conversational">Conversational / Reels &amp; Shorts</option>
                    <option value="cinematic">Cinematic Subtitle Standard</option>
                    <option value="formal">Formal &amp; Professional</option>
                    <option value="precise">Close to Source Meaning</option>
                  </select>
                </div>
                <div className="field">
                  <label className="field-lbl">Context / Glossary</label>
                  <input className="inp" value={translationContext} onChange={e => setTranslationContext(e.target.value)} placeholder="Names, brands, tone notes..." />
                </div>
                <div className="audio-keep">
                  <Info size={13} style={{ color: 'var(--sapphire)', flexShrink: 0, marginTop: 1 }} />
                  <span>Original audio track remains completely unchanged and synced.</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <button className="btn-cta btn-full" onClick={onGenerate}>
                  <Sparkles size={14} /> {captionMode === 'translate' ? 'Detect, Generate & Translate' : 'Detect & Generate Captions'}
                </button>
                {captionMode === 'translate' && segments.length > 0 && (
                  <button className="btn-sec btn-full" onClick={onTranslateOnly}>Translate Existing Captions</button>
                )}
              </div>
              <p className="hint">
                Need API keys? Open <button className="inline-link" onClick={onOpenSettings}>AI Setup</button> or configure server <code>.env</code>.
              </p>
            </div>
          </>
        )}

        {tab === 'script' && (
          <div className="section">
            <div className="sec-head">
              <h3 className="sec-title">Caption Segments</h3>
              <button className="btn-sec btn-xs" onClick={onAddSeg}><Plus size={11} />Add</button>
            </div>
            <input className="inp" type="search" placeholder="Search caption text..." value={segQuery} onChange={e => setSegQuery(e.target.value)} style={{ marginBottom: 8 }} />
            <p className="hint" style={{ marginTop: 0, marginBottom: 9 }}>Click any word chip to highlight it. All edits update the live video immediately.</p>
            {filteredSegs.length === 0 ? (
              <p className="hint" style={{ textAlign: 'center', padding: '20px 6px' }}>No captions yet. Upload a video &amp; run AI generation, or click <strong>Add</strong>.</p>
            ) : (
              filteredSegs.map(seg => (
                <div key={seg.id} className={`seg-card ${seg.id === selectedSegId ? 'active' : ''}`} onClick={() => onSelectSeg(seg.id, seg.start)}>
                  <div className="seg-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input className="seg-t" type="number" step="0.1" min="0" value={Number(seg.start).toFixed(2)} onClick={e => e.stopPropagation()} onChange={e => onUpdateSegTiming(seg.id, Number(e.target.value), Math.max(Number(e.target.value) + 0.2, seg.end))} />
                      <span style={{ color: 'var(--ink-dim)', fontSize: 10 }}>→</span>
                      <input className="seg-t" type="number" step="0.1" min="0" value={Number(seg.end).toFixed(2)} onClick={e => e.stopPropagation()} onChange={e => onUpdateSegTiming(seg.id, seg.start, Math.max(seg.start + 0.2, Number(e.target.value)))} />
                    </div>
                    <button className="btn-icon" style={{ width: 22, height: 22 }} onClick={e => { e.stopPropagation(); onDeleteSeg(seg.id); }}><Trash2 size={12} /></button>
                  </div>
                  <textarea className="seg-ta" rows={2} value={seg.text} onClick={e => e.stopPropagation()} onChange={e => onUpdateSegText(seg.id, e.target.value)} />
                  <div className="word-pills">
                    {ensureWords(seg).map((w, idx) => (
                      <button key={idx} className={`wpill ${w.highlighted ? 'hi' : ''}`} onClick={e => { e.stopPropagation(); onToggleWord(seg.id, idx); }}>{w.word}</button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'design' && (
          <>
            <div className="section">
              <h3 className="sec-title">Typography</h3>
              <div className="field">
                <label className="field-lbl">Font Family</label>
                <select className="sel sel-sm" value={style.font} onChange={e => setStyle({ font: e.target.value })}>
                  {FONTS.map(f => <option key={f.name} value={f.name}>{f.name} · {f.category}</option>)}
                </select>
              </div>
              {fallbackNotice && <div className="script-badge">{fallbackNotice}</div>}
              <div className="grid-2">
                <div className="field">
                  <label className="field-lbl">Size <span className="field-val">{style.size}</span></label>
                  <input className="slider" type="range" min={18} max={96} value={style.size} onChange={e => setStyle({ size: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label className="field-lbl">Weight</label>
                  <select className="sel sel-sm" value={style.weight} onChange={e => setStyle({ weight: e.target.value })}>
                    <option value="400">Regular</option><option value="500">Medium</option><option value="600">SemiBold</option><option value="700">Bold</option><option value="800">ExtraBold</option><option value="900">Black</option>
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="field">
                  <label className="field-lbl">Tracking <span className="field-val">{Number(style.tracking).toFixed(2)}</span></label>
                  <input className="slider" type="range" min={-0.06} max={0.24} step={0.01} value={style.tracking} onChange={e => setStyle({ tracking: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label className="field-lbl">Case</label>
                  <select className="sel sel-sm" value={style.textTransform} onChange={e => setStyle({ textTransform: e.target.value })}>
                    <option value="none">Normal</option><option value="uppercase">UPPER</option><option value="lowercase">lower</option><option value="capitalize">Title</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="section">
              <h3 className="sec-title">Color, Outline &amp; Box</h3>
              <div className="color-grid">
                <label className="color-box"><span>Text</span><input type="color" value={style.textColor} onChange={e => setStyle({ textColor: e.target.value })} /></label>
                <label className="color-box"><span>Highlight</span><input type="color" value={style.highlightColor} onChange={e => setStyle({ highlightColor: e.target.value })} /></label>
                <label className="color-box"><span>Outline</span><input type="color" value={style.outlineColor} onChange={e => setStyle({ outlineColor: e.target.value })} /></label>
                <label className="color-box"><span>Shadow</span><input type="color" value={style.shadowColor} onChange={e => setStyle({ shadowColor: e.target.value })} /></label>
              </div>
              <div className="grid-2">
                <div className="field"><label className="field-lbl">Outline <span className="field-val">{style.outlineWidth}</span></label><input className="slider" type="range" min={0} max={10} step={0.5} value={style.outlineWidth} onChange={e => setStyle({ outlineWidth: Number(e.target.value) })} /></div>
                <div className="field"><label className="field-lbl">Shadow <span className="field-val">{style.shadowBlur}</span></label><input className="slider" type="range" min={0} max={40} value={style.shadowBlur} onChange={e => setStyle({ shadowBlur: Number(e.target.value) })} /></div>
                <div className="field"><label className="field-lbl">Box % <span className="field-val">{style.bgOpacity}</span></label><input className="slider" type="range" min={0} max={100} step={2} value={style.bgOpacity} onChange={e => setStyle({ bgOpacity: Number(e.target.value) })} /></div>
                <div className="field"><label className="field-lbl">Radius <span className="field-val">{style.bgRadius}</span></label><input className="slider" type="range" min={0} max={36} value={style.bgRadius} onChange={e => setStyle({ bgRadius: Number(e.target.value) })} /></div>
              </div>
            </div>

            <div className="section">
              <h3 className="sec-title">Position &amp; Motion</h3>
              <div className="pos-row">
                <div className="pos-grid">
                  {posPoints.map(([x, y]) => (
                    <button key={`${x}-${y}`} className={Math.abs(style.posX - x) < 12 && Math.abs(style.posY - y) < 12 ? 'active' : ''} onClick={() => setStyle({ posX: x, posY: y })} />
                  ))}
                </div>
                <div>
                  <div className="field"><label className="field-lbl">X <span className="field-val">{style.posX}%</span></label><input className="slider" type="range" min={10} max={90} value={style.posX} onChange={e => setStyle({ posX: Number(e.target.value) })} /></div>
                  <div className="field"><label className="field-lbl">Y <span className="field-val">{style.posY}%</span></label><input className="slider" type="range" min={8} max={96} value={style.posY} onChange={e => setStyle({ posY: Number(e.target.value) })} /></div>
                </div>
              </div>
              <div className="seg3" style={{ marginBottom: 10 }}>
                {['left', 'center', 'right'].map(a => <button key={a} className={style.align === a ? 'active' : ''} onClick={() => setStyle({ align: a })}>{a[0].toUpperCase() + a.slice(1)}</button>)}
              </div>
              <select className="sel sel-sm" value={style.animation} onChange={e => setStyle({ animation: e.target.value })}>
                {ANIMATIONS.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </>
        )}

        {tab === 'export' && (
          <>
            <div className="section">
              <h3 className="sec-title">Resolution</h3>
              <div className="seg3">
                {[['720p', '720p HD'], ['1080p', '1080p FHD'], ['4k', '4K UHD']].map(([v, l]) => (
                  <button key={v} className={exportRes === v ? 'active' : ''} onClick={() => setExportRes(v)}>{l}</button>
                ))}
              </div>
            </div>
            <div className="section">
              <h3 className="sec-title">Export Format</h3>
              <button className="exp-card" onClick={() => onExport('video')}>
                <div className="exp-badge mp4">MP4</div>
                <div><div className="exp-t">Burned-In Captions Video</div><div className="exp-s">{hasFfmpeg ? 'Server FFmpeg H.264 MP4' : 'Browser Canvas + MediaRecorder'}</div></div>
              </button>
              <button className="exp-card" onClick={() => onExport('srt')}><div className="exp-badge">SRT</div><div><div className="exp-t">SubRip (.srt)</div><div className="exp-s">Universal UTF-8 subtitles</div></div></button>
              <button className="exp-card" onClick={() => onExport('vtt')}><div className="exp-badge">VTT</div><div><div className="exp-t">WebVTT (.vtt)</div><div className="exp-s">HTML5 web players</div></div></button>
              <button className="exp-card" onClick={() => onExport('ass')}><div className="exp-badge ass">ASS</div><div><div className="exp-t">Styled ASS (.ass)</div><div className="exp-s">Fonts, fallbacks &amp; karaoke</div></div></button>
            </div>
            <div className="section">
              <label className="toggle-line" onClick={() => setPreserveAudio(v => !v)}>
                <span>Keep Original Audio Unchanged</span>
                <span className={`sw ${preserveAudio ? 'on' : ''}`} />
              </label>
              <div className="field" style={{ marginTop: 8 }}>
                <label className="field-lbl">Filename</label>
                <input className="inp" value={exportFilename} onChange={e => setExportFilename(e.target.value)} />
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
