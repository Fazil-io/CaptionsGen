import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download, Eye, EyeOff, Grid3X3, Keyboard, Maximize2, PanelLeft, PanelRight,
  Pause, Play, Redo2, Repeat, SkipBack, SkipForward, Sparkles, StepBack, StepForward,
  Undo2, UploadCloud, Volume2, VolumeX,
} from 'lucide-react';
import { ASPECT_RATIOS, getLanguageByCode } from './data/catalog.js';
import { ensureWords, getActiveCaptionFrame, resolveFontStack } from './utils/fonts.js';
import { downloadBlob, downloadText, generateASS, generateSRT, generateVTT, parseSubtitles } from './utils/subtitles.js';
import { computeExportDimensions, exportBurnedVideoClient, extractAudioAndWaveform, extractVideoThumbnails } from './utils/media.js';
import { checkBackendHealth, getSessionKey, renderVideoBackend, transcribeAudio, translateSegments } from './utils/api.js';
import LeftSidebar from './components/LeftSidebar.jsx';
import RightSidebar from './components/RightSidebar.jsx';
import CaptionOverlay from './components/CaptionOverlay.jsx';
import Timeline from './components/Timeline.jsx';
import { ExportModal, SettingsModal, ShortcutsModal } from './components/Modals.jsx';

const STAGES = [
  'Uploading video', 'Analysing audio', 'Detecting language',
  'Generating captions', 'Translating captions', 'Applying caption styles', 'Rendering final video',
];

const DEFAULT_STYLE = {
  presetId: 'liquid-chrome', font: 'Syne', weight: '800', size: 46, tracking: 0.04,
  textTransform: 'uppercase', textColor: '#f0f5ff', highlightColor: '#8ec5ff',
  outlineColor: '#05080f', outlineWidth: 1.5, shadowColor: '#000000', shadowBlur: 14,
  bgColor: '#06080f', bgOpacity: 0, bgRadius: 12, posX: 50, posY: 84, align: 'center',
  maxWords: 6, animation: 'shimmer', karaoke: true, wordScale: true,
};

const fmtTC = s => {
  const v = Math.max(0, Number(s) || 0);
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${(v % 60).toFixed(2).padStart(5, '0')}`;
};

const STORAGE_KEY = 'captioncraft_v3_state';

export default function App() {
  const saved = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
  }, []);

  const videoRef = useRef(null);
  const stageVpRef = useRef(null);
  const videoShellRef = useRef(null);
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);

  const [projectTitle, setProjectTitle] = useState(saved.projectTitle || 'Untitled Chrome Project');
  const [videoFile, setVideoFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoMeta, setVideoMeta] = useState({ name: '', width: 0, height: 0, duration: 0, size: 0 });
  const [audioData, setAudioData] = useState({ hasAudio: false, peaks: [], wavBlob: null, sampleRate: 0 });
  const [thumbs, setThumbs] = useState([]);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [rate, setRate] = useState(1);
  const [loop, setLoop] = useState(false);

  const [leftTab, setLeftTab] = useState('media');
  const [rightTab, setRightTab] = useState('ai');
  const [hideLeft, setHideLeft] = useState(false);
  const [hideRight, setHideRight] = useState(false);

  const [aspectRatio, setAspectRatio] = useState(saved.aspectRatio || 'original');
  const [captionsVisible, setCaptionsVisible] = useState(true);
  const [safeZones, setSafeZones] = useState(false);
  const [stageWidth, setStageWidth] = useState(840);

  const [detected, setDetected] = useState(saved.detected || { code: '', name: '', confidence: null, source: '', mixed: [] });
  const [targetLang, setTargetLang] = useState(saved.targetLang || 'en');
  const [captionMode, setCaptionMode] = useState(saved.captionMode || 'original');
  const [translationTone, setTranslationTone] = useState('natural');
  const [translationContext, setTranslationContext] = useState('');

  const [segments, setSegments] = useState(saved.segments || []);
  const [selectedSegId, setSelectedSegId] = useState(null);
  const [style, setStyleState] = useState({ ...DEFAULT_STYLE, ...(saved.style || {}) });
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  const [exportRes, setExportRes] = useState('1080p');
  const [exportFilename, setExportFilename] = useState('captioncraft-export');
  const [preserveAudio, setPreserveAudio] = useState(true);

  const [settings, setSettings] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('cc3_settings') || '{}');
      return { apiMode: parsed.apiMode || 'auto', sttProvider: parsed.sttProvider === 'gemini' ? 'gemini' : 'groq' };
    } catch { return { apiMode: 'auto', sttProvider: 'groq' }; }
  });
  const [backendHealth, setBackendHealth] = useState({ online: false });
  const [statusPill, setStatusPill] = useState({ text: 'Ready — Upload a video to begin', tone: 'idle' });
  const [proc, setProc] = useState(null); // { title, sub, stage, pct }
  const [modal, setModal] = useState(null); // 'settings' | 'export' | 'shortcuts'
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((msg, tone = 'info', ms = 3800) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev.slice(-3), { id, msg, tone }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), ms);
  }, []);

  const recheckBackend = useCallback(async () => {
    const h = await checkBackendHealth();
    setBackendHealth(h);
  }, []);

  useEffect(() => { recheckBackend(); }, [recheckBackend]);

  // Measure video stage width for WYSIWYG font scaling
  useEffect(() => {
    const el = videoShellRef.current;
    if (!el) return;
    const obs = new ResizeObserver(entries => {
      if (entries[0]?.contentRect?.width) setStageWidth(entries[0].contentRect.width);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [aspectRatio, hideLeft, hideRight]);

  // Auto-save project state (never stores keys)
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ projectTitle, aspectRatio, detected, targetLang, captionMode, segments, style }));
      } catch { /* quota */ }
    }, 350);
    return () => clearTimeout(id);
  }, [projectTitle, aspectRatio, detected, targetLang, captionMode, segments, style]);

  // Smooth RAF playhead sync
  useEffect(() => {
    let raf;
    const tick = () => {
      const v = videoRef.current;
      if (v && !v.paused && !v.ended) {
        setCurrentTime(v.currentTime);
        raf = requestAnimationFrame(tick);
      }
    };
    if (playing) raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // Undo / Redo helpers
  const pushUndo = useCallback(() => {
    setPast(p => [...p.slice(-35), { segments, style }]);
    setFuture([]);
  }, [segments, style]);

  const undo = useCallback(() => {
    setPast(p => {
      if (!p.length) return p;
      const last = p[p.length - 1];
      setFuture(f => [{ segments, style }, ...f.slice(0, 35)]);
      setSegments(last.segments);
      setStyleState(last.style);
      return p.slice(0, -1);
    });
  }, [segments, style]);

  const redo = useCallback(() => {
    setFuture(f => {
      if (!f.length) return f;
      const next = f[0];
      setPast(p => [...p.slice(-35), { segments, style }]);
      setSegments(next.segments);
      setStyleState(next.style);
      return f.slice(1);
    });
  }, [segments, style]);

  const setStyle = patch => setStyleState(prev => ({ ...prev, ...patch }));
  const applyPreset = p => {
    pushUndo();
    setStyleState(prev => ({
      ...prev, presetId: p.id, font: p.font, weight: p.weight, size: p.size,
      tracking: p.tracking || 0, textTransform: p.textTransform || 'none',
      textColor: p.textColor, highlightColor: p.highlightColor,
      outlineColor: p.outlineColor, outlineWidth: p.outlineWidth,
      shadowColor: p.shadowColor, shadowBlur: p.shadowBlur,
      bgColor: p.bgColor, bgOpacity: p.bgOpacity, bgRadius: p.bgRadius,
      animation: p.animation || 'pop',
    }));
  };

  // Video upload & audio pipeline
  const handleUploadFile = async file => {
    if (!file.type.startsWith('video/') && !file.type.startsWith('audio/')) {
      toast('Please upload a valid video or audio file.', 'err');
      return;
    }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoUrl(url);
    setExportFilename(file.name.replace(/\.[^.]+$/, '') + '-captioned');
    setProc({ title: 'Uploading Video', sub: 'Loading media stream & dimensions...', stage: 1, pct: 18 });

    const v = videoRef.current;
    v.src = url;
    await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('Format unsupported by browser player.')); }).catch(e => {
      setProc(null); toast(e.message, 'err');
    });

    const meta = { name: file.name, width: v.videoWidth || 1280, height: v.videoHeight || 720, duration: v.duration || 0, size: file.size };
    setVideoMeta(meta);
    setProc({ title: 'Analysing Audio', sub: 'Decoding PCM waveform & extracting 16kHz speech...', stage: 2, pct: 52 });
    try {
      const ad = await extractAudioAndWaveform(file, (p, msg) => setProc({ title: 'Analysing Audio', sub: msg, stage: 2, pct: 52 + p * 38 }));
      setAudioData(ad);
    } catch { /* fallback */ }
    extractVideoThumbnails(file, meta.duration || 10).then(setThumbs);
    setProc(null);
    setStatusPill({ text: 'Audio analysed — Ready for AI language detection', tone: 'ready' });
    toast(`Loaded "${file.name}"`, 'ok');
    setRightTab('ai');
  };

  const handleImportSubs = async file => {
    try {
      const parsed = parseSubtitles(await file.text(), file.name);
      if (!parsed.length) throw new Error('No subtitle cues found.');
      pushUndo();
      setSegments(parsed);
      toast(`Imported ${parsed.length} captions from ${file.name}`, 'ok');
      setRightTab('script');
    } catch (e) { toast(e.message, 'err'); }
  };

  // AI Transcription + Language Detection + Translation
  const handleGenerate = async () => {
    if (!videoFile) { toast('Upload a video first.', 'info'); setLeftTab('media'); return; }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      setProc({ title: 'AI Speech Engine', sub: 'Preparing speech audio...', stage: 2, pct: 20 });
      const res = await transcribeAudio({
        videoFile, wavBlob: audioData.wavBlob, settings, backendHealth, signal: ctrl.signal,
        onStage: (st, msg) => setProc({ title: 'AI Speech Engine', sub: msg, stage: st, pct: st === 3 ? 44 : 64 }),
      });

      pushUndo();
      const det = { code: res.detectedLanguage, name: res.detectedLanguageName, confidence: res.confidence, source: res.confidenceSource, mixed: res.mixedLanguages || [] };
      setDetected(det);
      let nextSegs = res.segments || [];

      if (captionMode === 'original') {
        setTargetLang(res.detectedLanguage);
      } else if (targetLang && targetLang !== res.detectedLanguage) {
        const tgtName = getLanguageByCode(targetLang)?.name || targetLang;
        setProc({ title: 'Translating Captions', sub: `Naturally translating ${res.detectedLanguageName} → ${tgtName}...`, stage: 5, pct: 80 });
        nextSegs = await translateSegments({ segments: nextSegs, sourceLang: res.detectedLanguage, targetLang, tone: translationTone, context: translationContext, settings, backendHealth, signal: ctrl.signal });
      }

      setProc({ title: 'Applying Caption Styles', sub: 'Resolving Unicode script fallbacks...', stage: 6, pct: 95 });
      setSegments(nextSegs);
      setProc(null);
      setStatusPill({ text: `Detected ${det.name} · ${nextSegs.length} captions ready`, tone: 'ready' });
      toast(`We detected ${det.name}. Generated ${nextSegs.length} captions!`, 'ok', 4800);
    } catch (e) {
      setProc(null);
      if (e.name !== 'AbortError') { setStatusPill({ text: 'AI Setup required', tone: 'err' }); toast(e.message, 'err', 6500); }
    } finally { abortRef.current = null; }
  };

  const handleTranslateOnly = async () => {
    if (!segments.length) return;
    const tgtName = getLanguageByCode(targetLang)?.name || targetLang;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      setProc({ title: 'Translating Captions', sub: `Translating naturally to ${tgtName}...`, stage: 5, pct: 60 });
      pushUndo();
      const next = await translateSegments({ segments, sourceLang: detected.code || 'auto', targetLang, tone: translationTone, context: translationContext, settings, backendHealth, signal: ctrl.signal });
      setSegments(next);
      setProc(null);
      toast(`Translated naturally to ${tgtName} (original audio unchanged).`, 'ok');
    } catch (e) { setProc(null); toast(e.message, 'err', 6000); }
    finally { abortRef.current = null; }
  };

  // Segment editing
  const seekTo = useCallback(t => {
    const v = videoRef.current;
    const maxT = v?.duration || videoMeta.duration || 20;
    const c = Math.max(0, Math.min(maxT, t));
    if (v?.src && v.readyState >= 1) v.currentTime = c;
    setCurrentTime(c);
  }, [videoMeta.duration]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v?.src) { toast('Upload a video to start playback.', 'info'); return; }
    v.paused ? v.play().catch(() => {}) : v.pause();
  }, [toast]);

  const updateSegText = (id, text) => {
    setSegments(prev => prev.map(s => {
      if (s.id !== id) return s;
      const u = { ...s, text, words: undefined };
      u.words = ensureWords(u);
      return u;
    }));
  };

  const updateSegTiming = (id, ns, ne) => {
    pushUndo();
    setSegments(prev =>
      prev.map(s => {
        if (s.id !== id) return s;
        const oldDur = Math.max(0.1, s.end - s.start), newDur = Math.max(0.2, ne - ns);
        const words = ensureWords(s).map(w => ({
          ...w,
          start: +(ns + ((w.start - s.start) / oldDur) * newDur).toFixed(3),
          end: +(ns + ((w.end - s.start) / oldDur) * newDur).toFixed(3),
        }));
        return { ...s, start: +ns.toFixed(3), end: +ne.toFixed(3), words };
      }).sort((a, b) => a.start - b.start)
    );
  };

  const toggleWord = (segId, wordIdx) => {
    pushUndo();
    setSegments(prev => prev.map(s => {
      if (s.id !== segId) return s;
      const words = ensureWords(s).map((w, i) => (i === wordIdx ? { ...w, highlighted: !w.highlighted } : w));
      return { ...s, words };
    }));
  };

  const addSeg = () => {
    pushUndo();
    const s = { id: `seg-${Date.now()}`, start: +currentTime.toFixed(2), end: +(currentTime + 2.5).toFixed(2), text: 'New caption text', language: targetLang };
    s.words = ensureWords(s);
    setSegments(prev => [...prev, s].sort((a, b) => a.start - b.start));
    setSelectedSegId(s.id);
    setRightTab('script');
  };

  const splitAtPlayhead = useCallback(() => {
    const idx = segments.findIndex(s => currentTime > s.start + 0.15 && currentTime < s.end - 0.15);
    if (idx === -1) { toast('Move playhead inside a caption segment to split.', 'info'); return; }
    const seg = segments[idx];
    const words = ensureWords(seg);
    const sp = Math.max(1, words.findIndex(w => w.start >= currentTime));
    const lw = words.slice(0, sp), rw = words.slice(sp);
    if (!rw.length) return;
    pushUndo();
    const a = { ...seg, end: +currentTime.toFixed(3), text: lw.map(w => w.word).join(' '), words: lw };
    const b = { ...seg, id: `seg-${Date.now()}`, start: +currentTime.toFixed(3), text: rw.map(w => w.word).join(' '), words: rw };
    setSegments(prev => [...prev.slice(0, idx), a, b, ...prev.slice(idx + 1)]);
    setSelectedSegId(b.id);
    toast('Split segment at playhead', 'ok', 1500);
  }, [segments, currentTime, pushUndo, toast]);

  const mergeNext = () => {
    const idx = segments.findIndex(s => s.id === selectedSegId);
    if (idx === -1 || idx >= segments.length - 1) { toast('Select a segment followed by another to merge.', 'info'); return; }
    pushUndo();
    const a = segments[idx], b = segments[idx + 1];
    const merged = { ...a, end: b.end, text: `${a.text} ${b.text}`.trim(), words: [...ensureWords(a), ...ensureWords(b)] };
    setSegments(prev => [...prev.slice(0, idx), merged, ...prev.slice(idx + 2)]);
    toast('Merged segments', 'ok', 1500);
  };

  const deleteSeg = id => {
    const target = id || selectedSegId;
    if (!target) return;
    pushUndo();
    setSegments(prev => prev.filter(s => s.id !== target));
    if (selectedSegId === target) setSelectedSegId(null);
  };

  // Exports
  const handleExport = async fmt => {
    setModal(null);
    const base = (exportFilename || 'captioncraft-export').replace(/[^a-zA-Z0-9_\- ]/g, '_');
    if (fmt !== 'video' && !segments.length) { toast('No captions to export yet.', 'err'); return; }
    if (fmt === 'srt') { downloadText(generateSRT(segments, style), `${base}.srt`); toast(`Exported ${base}.srt`, 'ok'); return; }
    if (fmt === 'vtt') { downloadText(generateVTT(segments, style), `${base}.vtt`, 'text/vtt;charset=utf-8'); toast(`Exported ${base}.vtt`, 'ok'); return; }
    const dims = computeExportDimensions(videoMeta.width, videoMeta.height, ASPECT_RATIOS[aspectRatio], exportRes);
    if (fmt === 'ass') { downloadText(generateASS(segments, style, targetLang, dims.width, dims.height), `${base}.ass`); toast(`Exported ${base}.ass`, 'ok'); return; }

    if (!videoFile) { toast('Upload a video before exporting.', 'err'); return; }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      if (backendHealth.online && backendHealth.ffmpeg) {
        setProc({ title: 'Rendering Final Video', sub: `FFmpeg H.264 MP4 · ${dims.width}×${dims.height}...`, stage: 7, pct: 68 });
        const ass = generateASS(segments, style, targetLang, dims.width, dims.height);
        const blob = await renderVideoBackend({ videoFile, assContent: ass, width: dims.width, height: dims.height, preserveAudio, filename: base, signal: ctrl.signal });
        downloadBlob(blob, `${base}.mp4`);
        setProc(null);
        toast(`Exported ${base}.mp4 (${dims.width}×${dims.height})!`, 'ok', 5000);
      } else {
        setProc({ title: 'Rendering Final Video', sub: `Browser Canvas Renderer · ${dims.width}×${dims.height}...`, stage: 7, pct: 6 });
        const res = await exportBurnedVideoClient({
          videoFile, segments, style, targetLang, aspectRatio: ASPECT_RATIOS[aspectRatio],
          resolution: exportRes, preserveAudio, signal: ctrl.signal,
          onProgress: (p, msg) => setProc({ title: 'Rendering Final Video', sub: msg, stage: 7, pct: Math.round(p * 100) }),
        });
        downloadBlob(res.blob, `${base}.${res.ext}`);
        setProc(null);
        toast(`Exported ${base}.${res.ext}!`, 'ok', 5000);
      }
    } catch (e) { setProc(null); toast(e.message, 'err', 6000); }
    finally { abortRef.current = null; }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = e => {
      if (/input|textarea|select/i.test(e.target.tagName)) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); seekTo(currentTime - (e.shiftKey ? 5 : 1)); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); seekTo(currentTime + (e.shiftKey ? 5 : 1)); }
      else if (e.key.toLowerCase() === 's') splitAtPlayhead();
      else if (e.key.toLowerCase() === 'm') setMuted(m => { if (videoRef.current) videoRef.current.muted = !m; return !m; });
      else if (e.key.toLowerCase() === 'f') {
        document.fullscreenElement ? document.exitFullscreen() : stageVpRef.current?.requestFullscreen?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentTime, redo, seekTo, splitAtPlayhead, togglePlay, undo]);

  // Active caption frame & script fallback notice
  const activeFrame = useMemo(() => getActiveCaptionFrame(segments, currentTime, style.maxWords), [segments, currentTime, style.maxWords]);
  const fallbackNotice = useMemo(() => {
    const txt = activeFrame?.text || segments[0]?.text || '';
    const fi = resolveFontStack(style.font, txt, targetLang);
    return fi.fallbackUsed ? `Auto Unicode fallback active: ${fi.fallbackFont} applied for ${fi.detectedScript} script.` : '';
  }, [activeFrame, segments, style.font, targetLang]);

  const numericRatio = ASPECT_RATIOS[aspectRatio] || (videoMeta.width && videoMeta.height ? videoMeta.width / videoMeta.height : 16 / 9);
  const hasSessionKey = Boolean(getSessionKey('groq') || getSessionKey('gemini'));
  const engineLabel = backendHealth.online
    ? (backendHealth.providers?.groq ? 'Server · Groq' : backendHealth.providers?.gemini ? 'Server · Gemini' : 'Server Ready')
    : hasSessionKey ? 'Direct API' : 'AI Setup';

  return (
    <>
      <div className="ambient-bg" />
      <div className="studio-shell">
        {/* TOP CHROME BAR */}
        <header className="topbar chrome-panel">
          <div className="topbar-l">
            <div className="brand">
              <div className="brand-gem"><Sparkles size={15} /></div>
              <div>
                <div className="brand-title">CaptionCraft <span>AI</span></div>
                <span className="brand-ver">Obsidian Studio v3</span>
              </div>
            </div>
            <div className="v-divider" />
            <input className="proj-input" value={projectTitle} onChange={e => setProjectTitle(e.target.value)} aria-label="Project title" />
            <span className="save-chip">Auto-saved</span>
          </div>

          <div className="topbar-c">
            <div className="status-pill">
              <span className={`led ${statusPill.tone === 'ready' ? 'ready' : statusPill.tone === 'err' ? 'err' : proc ? 'busy' : ''}`} />
              <span>{proc ? `${proc.title}: ${proc.sub}` : statusPill.text}</span>
            </div>
          </div>

          <div className="topbar-r">
            <div className="group-pill">
              <button className={`btn-icon ${!hideLeft ? 'active' : ''}`} onClick={() => setHideLeft(v => !v)} title="Toggle left panel"><PanelLeft size={15} /></button>
              <button className={`btn-icon ${!hideRight ? 'active' : ''}`} onClick={() => setHideRight(v => !v)} title="Toggle right panel"><PanelRight size={15} /></button>
            </div>
            <div className="group-pill">
              <button className="btn-icon" onClick={undo} disabled={!past.length} title="Undo (Cmd+Z)"><Undo2 size={15} /></button>
              <button className="btn-icon" onClick={redo} disabled={!future.length} title="Redo (Cmd+Shift+Z)"><Redo2 size={15} /></button>
            </div>
            <button className="engine-pill" onClick={() => setModal('settings')}>
              <span className={`led ${backendHealth.online ? 'ready' : hasSessionKey ? 'busy' : 'warn'}`} />
              {engineLabel}
            </button>
            <button className="btn-icon" onClick={() => setModal('shortcuts')} title="Keyboard shortcuts"><Keyboard size={15} /></button>
            <button className="btn-cta" onClick={() => setModal('export')}><Download size={14} />Export</button>
          </div>
        </header>

        {/* 3-COLUMN WORKSPACE */}
        <main className={`workspace ${hideLeft ? 'hide-left' : ''} ${hideRight ? 'hide-right' : ''}`}>
          <LeftSidebar
            tab={leftTab} setTab={setLeftTab} collapsed={hideLeft}
            videoMeta={videoMeta} audioMeta={audioData}
            style={style} setStyle={setStyle} applyPreset={applyPreset}
            fallbackNotice={fallbackNotice}
            onUploadFile={handleUploadFile} onImportSubs={handleImportSubs}
            onReanalyze={() => videoFile && handleUploadFile(videoFile)}
            fileInputRef={fileInputRef}
          />

          {/* EXACT-CENTRE VIDEO STAGE */}
          <section className="stage-col" aria-label="Video Preview Stage">
            <div className="stage-bar chrome-bar">
              <div className="aspect-row">
                {Object.keys(ASPECT_RATIOS).map(k => (
                  <button key={k} className={`aspect-btn ${aspectRatio === k ? 'active' : ''}`} onClick={() => setAspectRatio(k)}>
                    {k === 'original' ? 'Original' : k}
                  </button>
                ))}
              </div>
              <div className="stage-tools">
                <button className={`tool-chip ${safeZones ? 'active' : ''}`} onClick={() => setSafeZones(v => !v)}><Grid3X3 size={12} />Guides</button>
                <button className={`tool-chip ${captionsVisible ? 'active' : ''}`} onClick={() => setCaptionsVisible(v => !v)}>{captionsVisible ? <Eye size={12} /> : <EyeOff size={12} />}CC</button>
                <button className="tool-chip" onClick={() => document.fullscreenElement ? document.exitFullscreen() : stageVpRef.current?.requestFullscreen?.()} title="Fullscreen (F)"><Maximize2 size={12} /></button>
              </div>
            </div>

            <div className="stage-vp" ref={stageVpRef}>
              <div className={`video-shell ${numericRatio < 1.05 ? 'portrait' : ''}`} ref={videoShellRef} style={{ aspectRatio: String(numericRatio) }}>
                <video
                  ref={videoRef}
                  className="video-el"
                  playsInline
                  preload="metadata"
                  loop={loop}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onEnded={() => setPlaying(false)}
                  onTimeUpdate={e => !playing && setCurrentTime(e.target.currentTime)}
                />

                {!videoUrl && (
                  <div className="empty-stage">
                    <div className="empty-gem"><Play size={34} fill="currentColor" /></div>
                    <h1 className="empty-h1">CaptionCraft AI v3</h1>
                    <p className="empty-p">
                      Obsidian mirror-chrome video caption studio. Upload any video to auto-detect its spoken language, translate naturally, style 38 liquid-chrome typography presets, and export in 4K.
                    </p>
                    <div className="empty-btns">
                      <button className="btn-cta btn-lg" onClick={() => fileInputRef.current?.click()}><UploadCloud size={16} />Upload Video</button>
                      <button className="btn-sec btn-lg" onClick={() => setModal('settings')}>Configure AI Engine</button>
                    </div>
                    <div className="wf-steps">
                      <span>Upload</span><i>→</i><span>Detect Language</span><i>→</i><span>Translate</span><i>→</i><span>Style Chrome</span><i>→</i><span>Export</span>
                    </div>
                  </div>
                )}

                <CaptionOverlay
                  frame={activeFrame}
                  style={style}
                  targetLang={targetLang}
                  visible={captionsVisible && Boolean(videoUrl)}
                  safeZones={safeZones}
                  stageWidth={stageWidth}
                  onMove={(x, y) => setStyle({ posX: x, posY: y })}
                  onToggleWord={toggleWord}
                />

                {proc && (
                  <div className="proc-overlay">
                    <div className="proc-card chrome-panel">
                      <div className="proc-head">
                        <div className="spinner" />
                        <div>
                          <div className="proc-title">{proc.title}</div>
                          <div className="proc-sub">{proc.sub}</div>
                        </div>
                        <button className="btn-ghost btn-xs" onClick={() => abortRef.current?.abort()}>Cancel</button>
                      </div>
                      <div className="prog-rail"><div className="prog-fill" style={{ width: `${proc.pct}%` }} /></div>
                      <ol className="stage-list">
                        {STAGES.map((label, i) => (
                          <li key={label} className={i + 1 < proc.stage ? 'done' : i + 1 === proc.stage ? 'active' : ''}>
                            <span>{i + 1}</span>{label}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* TRANSPORT BAR */}
            <div className="transport chrome-bar">
              <div><span className="tc">{fmtTC(currentTime)}</span> <span className="tc tc-dim">/ {fmtTC(videoMeta.duration)}</span></div>
              <div className="tr-c">
                <button className="btn-icon" onClick={() => seekTo(currentTime - 5)}><SkipBack size={15} /></button>
                <button className="btn-icon" onClick={() => seekTo(currentTime - 1 / 30)}><StepBack size={15} /></button>
                <button className="play-btn" onClick={togglePlay}>{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" style={{ marginLeft: 2 }} />}</button>
                <button className="btn-icon" onClick={() => seekTo(currentTime + 1 / 30)}><StepForward size={15} /></button>
                <button className="btn-icon" onClick={() => seekTo(currentTime + 5)}><SkipForward size={15} /></button>
              </div>
              <div className="tr-r">
                <select className="sel-xs" value={rate} onChange={e => { const r = Number(e.target.value); setRate(r); if (videoRef.current) videoRef.current.playbackRate = r; }}>
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map(r => <option key={r} value={r}>{r}×</option>)}
                </select>
                <button className={`btn-icon ${loop ? 'active' : ''}`} onClick={() => setLoop(l => !l)}><Repeat size={14} /></button>
                <button className={`btn-icon ${muted ? 'active' : ''}`} onClick={() => setMuted(m => { if (videoRef.current) videoRef.current.muted = !m; return !m; })}>
                  {muted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </button>
                <input className="slider" style={{ width: 68 }} type="range" min={0} max={1} step={0.02} value={volume} onChange={e => { const v = Number(e.target.value); setVolume(v); setMuted(v === 0); if (videoRef.current) { videoRef.current.volume = v; videoRef.current.muted = v === 0; } }} />
              </div>
            </div>
          </section>

          <RightSidebar
            tab={rightTab} setTab={setRightTab} collapsed={hideRight}
            detected={detected} targetLang={targetLang} setTargetLang={code => {
              setTargetLang(code);
              if (detected.code && code !== detected.code) setCaptionMode('translate');
            }}
            captionMode={captionMode} setCaptionMode={m => {
              setCaptionMode(m);
              if (m === 'original' && detected.code) setTargetLang(detected.code);
            }}
            translationTone={translationTone} setTranslationTone={setTranslationTone}
            translationContext={translationContext} setTranslationContext={setTranslationContext}
            onGenerate={handleGenerate} onTranslateOnly={handleTranslateOnly}
            segments={segments} selectedSegId={selectedSegId}
            onSelectSeg={(id, t) => { setSelectedSegId(id); if (typeof t === 'number') seekTo(t + 0.02); }}
            onUpdateSegText={updateSegText} onUpdateSegTiming={updateSegTiming}
            onToggleWord={toggleWord} onAddSeg={addSeg} onDeleteSeg={deleteSeg}
            style={style} setStyle={setStyle} fallbackNotice={fallbackNotice}
            exportRes={exportRes} setExportRes={setExportRes}
            exportFilename={exportFilename} setExportFilename={setExportFilename}
            preserveAudio={preserveAudio} setPreserveAudio={setPreserveAudio}
            onExport={handleExport} hasFfmpeg={Boolean(backendHealth.ffmpeg)}
            onOpenSettings={() => setModal('settings')}
          />
        </main>

        {/* BOTTOM TIMELINE */}
        <Timeline
          duration={Math.max(videoMeta.duration || 0, segments[segments.length - 1]?.end || 0, 20)}
          currentTime={currentTime}
          peaks={audioData.peaks}
          thumbs={thumbs}
          segments={segments}
          selectedSegId={selectedSegId}
          onSeek={seekTo}
          onSelectSeg={id => setSelectedSegId(id)}
          onUpdateTiming={updateSegTiming}
          onToggleWord={toggleWord}
          onAddSeg={addSeg}
          onSplit={splitAtPlayhead}
          onMerge={mergeNext}
          onDelete={() => deleteSeg()}
        />
      </div>

      <SettingsModal
        open={modal === 'settings'} onClose={() => setModal(null)}
        settings={settings} onSave={s => { setSettings(s); localStorage.setItem('cc3_settings', JSON.stringify(s)); toast('AI settings saved', 'ok'); recheckBackend(); }}
        backendHealth={backendHealth} onRecheck={recheckBackend}
      />
      <ExportModal
        open={modal === 'export'} onClose={() => setModal(null)}
        resolution={exportRes} setResolution={setExportRes}
        filename={exportFilename} setFilename={setExportFilename}
        segmentsCount={segments.length} targetLang={targetLang}
        presetId={style.presetId} aspectRatio={aspectRatio}
        onExport={handleExport} hasFfmpeg={Boolean(backendHealth.ffmpeg)}
      />
      <ShortcutsModal open={modal === 'shortcuts'} onClose={() => setModal(null)} />

      <div className="toasts">
        {toasts.map(t => <div key={t.id} className={`toast ${t.tone}`}>{t.msg}</div>)}
      </div>
    </>
  );
}
