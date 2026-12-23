import React, { useState } from 'react';
import { X } from 'lucide-react';
import { clearSessionKeys, getSessionKey, setSessionKey } from '../utils/api.js';
import { getLanguageByCode, getPresetById } from '../data/catalog.js';

export function SettingsModal({ open, onClose, settings, onSave, backendHealth, onRecheck }) {
  const [apiMode, setApiMode] = useState(settings.apiMode);
  const [sttProvider, setSttProvider] = useState(settings.sttProvider === 'gemini' ? 'gemini' : 'groq');
  const [groqKey, setGroqKey] = useState(() => getSessionKey('groq'));
  const [geminiKey, setGeminiKey] = useState(() => getSessionKey('gemini'));

  if (!open) return null;

  const provs = [];
  if (backendHealth.providers?.groq) provs.push('Groq');
  if (backendHealth.providers?.gemini) provs.push('Gemini');

  const save = () => {
    setSessionKey('groq', groqKey);
    setSessionKey('gemini', geminiKey);
    onSave({ apiMode, sttProvider });
    onClose();
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal chrome-panel" onClick={e => e.stopPropagation()}>
        <div className="modal-hd">
          <div>
            <h2>AI Engine &amp; Secure Backend</h2>
            <p>Use your Express server <code>.env</code> keys (recommended) or session-only browser keys.</p>
          </div>
          <button className="btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-bd">
          <div className="status-bar">
            <span className={`led ${backendHealth.online ? 'ready' : 'warn'}`} />
            <div style={{ flex: 1 }}>
              {backendHealth.online ? (
                <>
                  <strong>Backend online</strong> · FFmpeg: {backendHealth.ffmpeg ? <span style={{ color: 'var(--mint)' }}>Ready</span> : <span style={{ color: 'var(--amber)' }}>Missing</span>} · Keys: {provs.length ? provs.join(', ') : 'Add to .env'}
                </>
              ) : (
                <>Backend offline — run <code>npm start</code> for secure <code>.env</code> mode or add a session key below.</>
              )}
            </div>
            <button className="btn-sec btn-xs" onClick={onRecheck}>Recheck</button>
          </div>

          <div className="field">
            <label className="field-lbl">Execution Mode</label>
            <select className="sel" value={apiMode} onChange={e => setApiMode(e.target.value)}>
              <option value="auto">Auto (Prefer Backend .env, else Session Key)</option>
              <option value="backend">Secure Backend Server Only (/api/*)</option>
              <option value="direct">Browser-Direct API (Session Memory Only)</option>
            </select>
          </div>
          <div className="field">
            <label className="field-lbl">Speech Recognition Provider</label>
            <select className="sel" value={sttProvider} onChange={e => setSttProvider(e.target.value)}>
              <option value="groq">Groq Whisper Large v3 (ultra-fast · word timestamps)</option>
              <option value="gemini">Google Gemini 2.5 Flash (audio + code-switching)</option>
            </select>
          </div>

          <div className="keys-panel">
            <p className="hint" style={{ marginTop: 0, marginBottom: 10 }}>
              Session keys stay exclusively in <code>sessionStorage</code> for this tab and are cleared when closed.
            </p>
            <div className="field">
              <label className="field-lbl">Groq API Key</label>
              <input className="inp" type="password" value={groqKey} onChange={e => setGroqKey(e.target.value)} placeholder="gsk_..." />
            </div>
            <div className="field">
              <label className="field-lbl">Gemini API Key</label>
              <input className="inp" type="password" value={geminiKey} onChange={e => setGeminiKey(e.target.value)} placeholder="AIza..." />
            </div>
          </div>
        </div>
        <div className="modal-ft">
          <button className="btn-ghost" onClick={() => { clearSessionKeys(); setGroqKey(''); setGeminiKey(''); }}>Clear Keys</button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-sec" onClick={onClose}>Cancel</button>
            <button className="btn-cta" onClick={save}>Save Settings</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExportModal({ open, onClose, resolution, setResolution, filename, setFilename, segmentsCount, targetLang, presetId, aspectRatio, onExport, hasFfmpeg }) {
  if (!open) return null;
  const langName = getLanguageByCode(targetLang)?.name || targetLang;
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal wide chrome-panel" onClick={e => e.stopPropagation()}>
        <div className="modal-hd">
          <div>
            <h2>Export Studio</h2>
            <p>Render burned-in captions at 720p / 1080p / 4K or download Unicode subtitle files.</p>
          </div>
          <button className="btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-bd">
          <div className="exp-stats">
            <span className="exp-stat">Captions: <strong>{segmentsCount}</strong></span>
            <span className="exp-stat">Language: <strong>{langName}</strong></span>
            <span className="exp-stat">Preset: <strong>{getPresetById(presetId).name}</strong></span>
            <span className="exp-stat">Aspect: <strong>{aspectRatio.toUpperCase()}</strong></span>
          </div>
          <div className="grid-2" style={{ marginBottom: 14 }}>
            <div className="field">
              <label className="field-lbl">Resolution</label>
              <select className="sel" value={resolution} onChange={e => setResolution(e.target.value)}>
                <option value="720p">720p HD</option>
                <option value="1080p">1080p Full HD</option>
                <option value="4k">4K Ultra HD</option>
              </select>
            </div>
            <div className="field">
              <label className="field-lbl">Filename</label>
              <input className="inp" value={filename} onChange={e => setFilename(e.target.value)} />
            </div>
          </div>
          <div className="grid-2">
            <button className="exp-card" onClick={() => onExport('video')}>
              <div className="exp-badge mp4">MP4</div>
              <div>
                <div className="exp-t">Embedded Captions Video</div>
                <div className="exp-s">{hasFfmpeg ? 'Server FFmpeg H.264 MP4' : 'Browser Canvas Recorder'}</div>
              </div>
            </button>
            <button className="exp-card" onClick={() => onExport('srt')}>
              <div className="exp-badge">SRT</div>
              <div><div className="exp-t">SubRip (.srt)</div><div className="exp-s">Universal UTF-8 captions</div></div>
            </button>
            <button className="exp-card" onClick={() => onExport('vtt')}>
              <div className="exp-badge">VTT</div>
              <div><div className="exp-t">WebVTT (.vtt)</div><div className="exp-s">Web players &amp; HTML5</div></div>
            </button>
            <button className="exp-card" onClick={() => onExport('ass')}>
              <div className="exp-badge ass">ASS</div>
              <div><div className="exp-t">Styled ASS (.ass)</div><div className="exp-s">Fonts, colors, fallbacks &amp; karaoke</div></div>
            </button>
          </div>
        </div>
        <div className="modal-ft">
          <span className="hint" style={{ margin: 0 }}>Original audio remains synchronized and unchanged.</span>
          <button className="btn-sec" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

export function ShortcutsModal({ open, onClose }) {
  if (!open) return null;
  const list = [
    ['Play / Pause', 'Space'],
    ['Seek ±1s / ±5s', '← / → (Shift)'],
    ['Split at playhead', 'S'],
    ['Mute / Unmute', 'M'],
    ['Fullscreen preview', 'F'],
    ['Undo / Redo', '⌘/Ctrl + Z / Shift+Z'],
  ];
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal sm chrome-panel" onClick={e => e.stopPropagation()}>
        <div className="modal-hd">
          <h2>Keyboard Shortcuts</h2>
          <button className="btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-bd">
          {list.map(([label, keys]) => (
            <div className="sc-row" key={label}><span>{label}</span><kbd>{keys}</kbd></div>
          ))}
        </div>
      </div>
    </div>
  );
}
