# CaptionCraft AI v3 — Obsidian Chrome Studio

A brand-new React + Vite + Express rewrite of **CaptionCraft AI**, designed as a flagship mirror-chrome multilingual video caption studio.

## Highlights
- **Obsidian Mirror-Chrome UI**: Deep charcoal studio canvas, reflective silver hairline borders, translucent glass panels, glossy sapphire/violet chrome buttons, collapsible sidebars, and exact-centre video focus.
- **Intelligent Language Detection & Natural Translation**:
  - Real speech recognition via **Groq Whisper (`whisper-large-v3`)** or **Gemini 2.5 Flash**.
  - Automatic primary language detection with confidence meter & mixed-language / code-switching badges.
  - 32 supported languages (English, Tamil, Hindi, Malayalam, Telugu, Kannada, Bengali, Marathi, Gujarati, Punjabi, Spanish, French, German, Arabic RTL, Japanese, Korean, Portuguese, Chinese, and more).
  - Natural, idiomatic subtitle translation synced to original speech timestamps while keeping original audio untouched.
- **38 Distinct Typography Presets + Auto Script Fallback**: Chrome metallic, obsidian mirror, iridescent prism, viral bold, Hormozi punch, yellow keyword pop, cinematic gold, neon cyan/magenta/violet, aurora gradient, karaoke sweeps, word focus, pop-up, bounce, RGB glitch, 3D extruded chrome/gold, luxury editorial, retro pixel/VHS, handwritten, and street brush — with automatic **Noto Sans** Unicode fallback detection.
- **Interactive Pro Timeline**: Real video thumbnails, high-DPI Web Audio PCM waveform, zoomable time ruler, draggable playhead, draggable/edge-resizable caption blocks with snap, and clickable word-level highlight chips.
- **Real Exports**: Burned-in **720p / 1080p / 4K** video (backend FFmpeg H.264 MP4 with `libass` Unicode shaping, or built-in browser Canvas + MediaRecorder), **SRT**, **VTT**, and styled **ASS**.

## Quick Start

```bash
npm install
cp .env.example .env   # add GROQ_API_KEY and/or GEMINI_API_KEY
npm run build
npm start              # open http://localhost:3000
```

For hot-reload frontend development alongside the API server:
```bash
npm run server         # terminal 1 (port 3000)
npm run dev            # terminal 2 (port 5173, proxies /api -> 3000)
```

*(Optional for server-side H.264 MP4 rendering: install FFmpeg with `brew install ffmpeg`. Without FFmpeg, the studio automatically uses its built-in browser Canvas + MediaRecorder renderer.)*
