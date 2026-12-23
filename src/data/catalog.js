export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Hello World' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', script: 'Tamil', fallbackFont: 'Noto Sans Tamil', rtl: false, sample: 'வணக்கம்' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', script: 'Devanagari', fallbackFont: 'Noto Sans Devanagari', rtl: false, sample: 'नमस्ते' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', script: 'Malayalam', fallbackFont: 'Noto Sans Malayalam', rtl: false, sample: 'നമസ്കാരം' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', script: 'Telugu', fallbackFont: 'Noto Sans Telugu', rtl: false, sample: 'నమస్కారం' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', script: 'Kannada', fallbackFont: 'Noto Sans Kannada', rtl: false, sample: 'ನಮಸ್ಕಾರ' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', script: 'Bengali', fallbackFont: 'Noto Sans Bengali', rtl: false, sample: 'নমস্কার' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', script: 'Devanagari', fallbackFont: 'Noto Sans Devanagari', rtl: false, sample: 'नमस्कार' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', script: 'Gujarati', fallbackFont: 'Noto Sans Gujarati', rtl: false, sample: 'નમસ્તે' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', fallbackFont: 'Noto Sans Gurmukhi', rtl: false, sample: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ' },
  { code: 'es', name: 'Spanish', native: 'Español', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Hola Mundo' },
  { code: 'fr', name: 'French', native: 'Français', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Bonjour' },
  { code: 'de', name: 'German', native: 'Deutsch', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Hallo Welt' },
  { code: 'ar', name: 'Arabic', native: 'العربية', script: 'Arabic', fallbackFont: 'Noto Sans Arabic', rtl: true, sample: 'مرحبا' },
  { code: 'ja', name: 'Japanese', native: '日本語', script: 'Japanese', fallbackFont: 'Noto Sans JP', rtl: false, sample: 'こんにちは' },
  { code: 'ko', name: 'Korean', native: '한국어', script: 'Korean', fallbackFont: 'Noto Sans KR', rtl: false, sample: '안녕하세요' },
  { code: 'pt', name: 'Portuguese', native: 'Português', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Olá Mundo' },
  { code: 'zh', name: 'Chinese (Simplified)', native: '简体中文', script: 'Han', fallbackFont: 'Noto Sans SC', rtl: false, sample: '你好世界' },
  { code: 'it', name: 'Italian', native: 'Italiano', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Ciao' },
  { code: 'ru', name: 'Russian', native: 'Русский', script: 'Cyrillic', fallbackFont: 'Inter', rtl: false, sample: 'Привет' },
  { code: 'tr', name: 'Turkish', native: 'Türkçe', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Merhaba' },
  { code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Halo' },
  { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Xin chào' },
  { code: 'th', name: 'Thai', native: 'ไทย', script: 'Thai', fallbackFont: 'Noto Sans Thai', rtl: false, sample: 'สวัสดี' },
  { code: 'ur', name: 'Urdu', native: 'اردو', script: 'Arabic', fallbackFont: 'Noto Sans Arabic', rtl: true, sample: 'السلام علیکم' },
  { code: 'nl', name: 'Dutch', native: 'Nederlands', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Hallo' },
  { code: 'pl', name: 'Polish', native: 'Polski', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Cześć' },
  { code: 'uk', name: 'Ukrainian', native: 'Українська', script: 'Cyrillic', fallbackFont: 'Inter', rtl: false, sample: 'Привіт' },
  { code: 'he', name: 'Hebrew', native: 'עברית', script: 'Hebrew', fallbackFont: 'Inter', rtl: true, sample: 'שלום' },
  { code: 'sv', name: 'Swedish', native: 'Svenska', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Hej' },
  { code: 'tl', name: 'Filipino', native: 'Tagalog', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Kamusta' },
  { code: 'sw', name: 'Swahili', native: 'Kiswahili', script: 'Latin', fallbackFont: 'Inter', rtl: false, sample: 'Habari' },
];

export const SCRIPT_DETECTORS = [
  { name: 'Tamil', regex: /[\u0B80-\u0BFF]/, font: 'Noto Sans Tamil', rtl: false },
  { name: 'Devanagari', regex: /[\u0900-\u097F]/, font: 'Noto Sans Devanagari', rtl: false },
  { name: 'Malayalam', regex: /[\u0D00-\u0D7F]/, font: 'Noto Sans Malayalam', rtl: false },
  { name: 'Telugu', regex: /[\u0C00-\u0C7F]/, font: 'Noto Sans Telugu', rtl: false },
  { name: 'Kannada', regex: /[\u0C80-\u0CFF]/, font: 'Noto Sans Kannada', rtl: false },
  { name: 'Bengali', regex: /[\u0980-\u09FF]/, font: 'Noto Sans Bengali', rtl: false },
  { name: 'Gujarati', regex: /[\u0A80-\u0AFF]/, font: 'Noto Sans Gujarati', rtl: false },
  { name: 'Gurmukhi', regex: /[\u0A00-\u0A7F]/, font: 'Noto Sans Gurmukhi', rtl: false },
  { name: 'Arabic', regex: /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/, font: 'Noto Sans Arabic', rtl: true },
  { name: 'Hebrew', regex: /[\u0590-\u05FF]/, font: 'Inter', rtl: true },
  { name: 'Thai', regex: /[\u0E00-\u0E7F]/, font: 'Noto Sans Thai', rtl: false },
  { name: 'Japanese', regex: /[\u3040-\u30FF\u31F0-\u31FF]/, font: 'Noto Sans JP', rtl: false },
  { name: 'Korean', regex: /[\uAC00-\uD7AF\u1100-\u11FF]/, font: 'Noto Sans KR', rtl: false },
  { name: 'Han', regex: /[\u4E00-\u9FFF]/, font: 'Noto Sans SC', rtl: false },
];

export const FONTS = [
  { name: 'Inter', category: 'Clean', scripts: 'Latin, Cyrillic, Greek' },
  { name: 'Montserrat', category: 'Modern', scripts: 'Latin, Cyrillic, Vietnamese' },
  { name: 'Poppins', category: 'Social', scripts: 'Latin, Devanagari' },
  { name: 'Space Grotesk', category: 'Futuristic', scripts: 'Latin, Vietnamese' },
  { name: 'Syne', category: 'Avant-Garde', scripts: 'Latin, Greek' },
  { name: 'Anton', category: 'Viral Bold', scripts: 'Latin, Vietnamese' },
  { name: 'Bebas Neue', category: 'Impact', scripts: 'Latin' },
  { name: 'Oswald', category: 'Condensed', scripts: 'Latin, Cyrillic, Vietnamese' },
  { name: 'Orbitron', category: 'Cyber', scripts: 'Latin' },
  { name: 'Cinzel', category: 'Luxury', scripts: 'Latin' },
  { name: 'Playfair Display', category: 'Editorial', scripts: 'Latin, Cyrillic, Vietnamese' },
  { name: 'Righteous', category: 'Retro', scripts: 'Latin' },
  { name: 'Press Start 2P', category: 'Gaming', scripts: 'Latin, Cyrillic, Greek' },
  { name: 'Caveat', category: 'Handwritten', scripts: 'Latin, Cyrillic' },
  { name: 'Permanent Marker', category: 'Brush', scripts: 'Latin' },
  { name: 'JetBrains Mono', category: 'Monospace', scripts: 'Latin, Cyrillic, Greek' },
  { name: 'Noto Sans Tamil', category: 'Script', scripts: 'Tamil (தமிழ்)' },
  { name: 'Noto Sans Devanagari', category: 'Script', scripts: 'Hindi, Marathi' },
  { name: 'Noto Sans Malayalam', category: 'Script', scripts: 'Malayalam (മലയാളം)' },
  { name: 'Noto Sans Telugu', category: 'Script', scripts: 'Telugu (తెలుగు)' },
  { name: 'Noto Sans Kannada', category: 'Script', scripts: 'Kannada (ಕನ್ನಡ)' },
  { name: 'Noto Sans Bengali', category: 'Script', scripts: 'Bengali (বাংলা)' },
  { name: 'Noto Sans Gujarati', category: 'Script', scripts: 'Gujarati (ગુજરાતી)' },
  { name: 'Noto Sans Gurmukhi', category: 'Script', scripts: 'Punjabi (ਪੰਜਾਬੀ)' },
  { name: 'Noto Sans Arabic', category: 'Script', scripts: 'Arabic, Urdu (RTL)' },
  { name: 'Noto Sans JP', category: 'Script', scripts: 'Japanese (日本語)' },
  { name: 'Noto Sans KR', category: 'Script', scripts: 'Korean (한국어)' },
  { name: 'Noto Sans SC', category: 'Script', scripts: 'Chinese (中文)' },
  { name: 'Noto Sans Thai', category: 'Script', scripts: 'Thai (ไทย)' },
];

export const ANIMATIONS = [
  { id: 'none', name: 'Static', demo: 'AB' },
  { id: 'pop', name: 'Elastic Pop', demo: 'POP' },
  { id: 'bounce', name: 'Smooth Bounce', demo: 'BOUNCE' },
  { id: 'karaoke', name: 'Karaoke Sweep', demo: 'SING' },
  { id: 'focus', name: 'Word Focus', demo: 'ONE' },
  { id: 'slide-up', name: 'Slide Rise', demo: 'RISE' },
  { id: 'zoom', name: 'Zoom Punch', demo: 'ZOOM' },
  { id: 'glitch', name: 'RGB Glitch', demo: 'ERR' },
  { id: 'wave', name: 'Wave Lift', demo: 'WAVE' },
  { id: 'typewriter', name: 'Typewriter', demo: 'TYPE_' },
  { id: 'glow', name: 'Glow Pulse', demo: 'GLOW' },
  { id: 'float', name: 'Liquid Float', demo: 'AIR' },
  { id: 'shimmer', name: 'Metal Shimmer', demo: 'SHINE' },
  { id: 'fade', name: 'Soft Fade', demo: 'FADE' },
];

export const COLOR_PALETTES = [
  { id: 'liquid-silver', name: 'Liquid Silver', colors: ['#ffffff', '#94bfff', '#06080f', '#0d111a'], textColor: '#f5f9ff', highlightColor: '#8ec5ff', outlineColor: '#05080f', shadowColor: '#000000' },
  { id: 'obsidian-ice', name: 'Obsidian Ice', colors: ['#eef6ff', '#b993ff', '#090b14', '#131724'], textColor: '#f2f7ff', highlightColor: '#c39aff', outlineColor: '#070910', shadowColor: '#4c57ff' },
  { id: 'viral-gold', name: 'Viral Gold', colors: ['#ffffff', '#ffe600', '#000000', '#1a1400'], textColor: '#ffffff', highlightColor: '#ffe600', outlineColor: '#000000', shadowColor: '#000000' },
  { id: 'cyber-cyan', name: 'Cyber Cyan', colors: ['#ecffff', '#00eaff', '#021a24', '#042736'], textColor: '#f0ffff', highlightColor: '#00eeff', outlineColor: '#002c3d', shadowColor: '#00c8ff' },
  { id: 'neon-violet', name: 'Ultraviolet', colors: ['#f6eeff', '#c48aff', '#160829', '#1e0d36'], textColor: '#f6eeff', highlightColor: '#c48aff', outlineColor: '#130624', shadowColor: '#803dff' },
  { id: 'mint-voltage', name: 'Acid Mint', colors: ['#f4fff9', '#1dff96', '#031c11', '#072b1b'], textColor: '#f4fff9', highlightColor: '#1dff96', outlineColor: '#021a0f', shadowColor: '#00cc6d' },
  { id: 'solar-rose', name: 'Solar Flare', colors: ['#fff4d4', '#ff5489', '#240711', '#380d1d'], textColor: '#fff6e0', highlightColor: '#ff5d8f', outlineColor: '#1f060e', shadowColor: '#ff366d' },
  { id: 'crimson-punch', name: 'Impact Red', colors: ['#ffffff', '#ff3838', '#000000', '#1c0404'], textColor: '#ffffff', highlightColor: '#ff3838', outlineColor: '#000000', shadowColor: '#000000' },
  { id: 'cinema-champagne', name: 'Champagne', colors: ['#faf1db', '#ebc162', '#0f0b05', '#1c1509'], textColor: '#faf1db', highlightColor: '#f0c665', outlineColor: '#0b0803', shadowColor: '#000000' },
  { id: 'rose-chrome', name: 'Rose Chrome', colors: ['#fff3f7', '#f5a6c2', '#210e15', '#331722'], textColor: '#fff4f7', highlightColor: '#f5a6c2', outlineColor: '#1a0a10', shadowColor: '#000000' },
  { id: 'arcade-yellow', name: 'Arcade Pop', colors: ['#fff98c', '#45ffeb', '#13082b', '#220f4a'], textColor: '#fff98c', highlightColor: '#45ffeb', outlineColor: '#13082b', shadowColor: '#ff3b9a' },
  { id: 'pure-monochrome', name: 'Pure White', colors: ['#ffffff', '#bcc8dc', '#000000', '#11141c'], textColor: '#ffffff', highlightColor: '#bcc8dc', outlineColor: '#000000', shadowColor: '#000000' },
];

// 38 Visually Distinct Typography Presets
export const PRESETS = [
  // Chrome & Mirror
  { id: 'liquid-chrome', name: 'Liquid Chrome', cat: 'Chrome', sample: 'CHROME', className: 'p-liquid-chrome', font: 'Syne', weight: '800', size: 46, tracking: 0.04, textTransform: 'uppercase', textColor: '#f0f5ff', highlightColor: '#8ec5ff', outlineColor: '#05080f', outlineWidth: 1.5, shadowColor: '#000000', shadowBlur: 14, bgColor: '#06080f', bgOpacity: 0, bgRadius: 12, gradient: ['#ffffff', '#8fa5c7'], animation: 'shimmer' },
  { id: 'obsidian-mirror', name: 'Obsidian Mirror', cat: 'Chrome', sample: 'Mirror', className: 'p-obsidian-mirror', font: 'Space Grotesk', weight: '700', size: 40, tracking: 0.01, textTransform: 'none', textColor: '#f6f9ff', highlightColor: '#86bfff', outlineColor: '#04060b', outlineWidth: 0, shadowColor: '#000000', shadowBlur: 10, bgColor: '#0a0e18', bgOpacity: 74, bgRadius: 14, borderGlass: true, animation: 'fade' },
  { id: 'iridescent-prism', name: 'Iridescent Prism', cat: 'Chrome', sample: 'PRISM', className: 'p-iridescent-prism', font: 'Montserrat', weight: '900', size: 46, tracking: 0.03, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#c9a6ff', outlineColor: '#060812', outlineWidth: 1.5, shadowColor: '#7a70ff', shadowBlur: 16, bgColor: '#06080f', bgOpacity: 0, bgRadius: 12, gradient: ['#9ad9ff', '#ffafd7'], animation: 'glow' },
  { id: 'titanium-bevel', name: 'Titanium Bevel', cat: 'Chrome', sample: 'STEEL', className: 'p-titanium-edge', font: 'Orbitron', weight: '800', size: 40, tracking: 0.08, textTransform: 'uppercase', textColor: '#e4eaf4', highlightColor: '#7fc8ff', outlineColor: '#111622', outlineWidth: 1.5, shadowColor: '#000000', shadowBlur: 16, bgColor: '#06080f', bgOpacity: 0, bgRadius: 8, animation: 'slide-up' },
  { id: 'mercury-ripple', name: 'Mercury Ripple', cat: 'Chrome', sample: 'LIQUID', className: 'p-mercury-ripple', font: 'Syne', weight: '800', size: 44, tracking: 0.03, textTransform: 'uppercase', textColor: '#eef4ff', highlightColor: '#a8d1ff', outlineColor: '#050810', outlineWidth: 1.5, shadowColor: '#82b6ff', shadowBlur: 18, bgColor: '#06080f', bgOpacity: 0, bgRadius: 10, gradient: ['#dce8ff', '#6c7c98'], animation: 'wave' },
  { id: 'rose-quartz', name: 'Rose Quartz', cat: 'Chrome', sample: 'ROSE', className: 'p-rose-quartz', font: 'Cinzel', weight: '800', size: 42, tracking: 0.05, textTransform: 'uppercase', textColor: '#fff5f8', highlightColor: '#f5a5be', outlineColor: '#180c12', outlineWidth: 1, shadowColor: '#000000', shadowBlur: 14, bgColor: '#06080f', bgOpacity: 0, bgRadius: 10, gradient: ['#fff5f8', '#d998b0'], animation: 'float' },
  { id: 'glass-capsule', name: 'Glass Capsule', cat: 'Chrome', sample: 'Frosted', className: 'p-glass-capsule', font: 'Inter', weight: '700', size: 38, tracking: 0, textTransform: 'none', textColor: '#ffffff', highlightColor: '#79c2ff', outlineColor: '#000000', outlineWidth: 0, shadowColor: '#000000', shadowBlur: 8, bgColor: '#1e273a', bgOpacity: 56, bgRadius: 36, borderGlass: true, animation: 'slide-up' },

  // Viral & Bold
  { id: 'bold-viral-white', name: 'Bold Viral White', cat: 'Viral', sample: 'VIRAL', className: '', font: 'Anton', weight: '900', size: 52, tracking: 0.02, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#67b8ff', outlineColor: '#000000', outlineWidth: 4.5, shadowColor: '#000000', shadowBlur: 12, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'pop' },
  { id: 'viral-yellow-pop', name: 'Yellow Keyword', cat: 'Viral', sample: 'GOLD', className: '', font: 'Montserrat', weight: '900', size: 46, tracking: -0.01, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#ffe600', outlineColor: '#000000', outlineWidth: 4, shadowColor: '#000000', shadowBlur: 14, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'pop' },
  { id: 'beast-impact', name: 'Beast Impact', cat: 'Viral', sample: 'BOOM', className: '', font: 'Anton', weight: '900', size: 54, tracking: 0.01, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#ff3636', outlineColor: '#000000', outlineWidth: 5, shadowColor: '#000000', shadowBlur: 18, bgColor: '#000000', bgOpacity: 0, bgRadius: 6, animation: 'bounce' },
  { id: 'hormozi-punch', name: 'Hormozi Box', cat: 'Viral', sample: 'ACTION', className: 'p-hormozi-box', font: 'Montserrat', weight: '900', size: 46, tracking: -0.01, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#14ff6a', outlineColor: '#000000', outlineWidth: 3.5, shadowColor: '#000000', shadowBlur: 10, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, activeBoxColor: '#14ff6a', animation: 'pop' },
  { id: 'yellow-box-punch', name: 'Yellow Box Punch', cat: 'Viral', sample: 'WATCH', className: 'p-yellow-box', font: 'Poppins', weight: '900', size: 44, tracking: 0, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#ffe600', outlineColor: '#000000', outlineWidth: 3, shadowColor: '#000000', shadowBlur: 12, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, activeBoxColor: '#ffe600', animation: 'pop' },
  { id: 'clean-creator-pill', name: 'Creator Social', cat: 'Viral', sample: 'Creator', className: '', font: 'Poppins', weight: '800', size: 40, tracking: 0, textTransform: 'none', textColor: '#ffffff', highlightColor: '#ffd93d', outlineColor: '#000000', outlineWidth: 0, shadowColor: '#000000', shadowBlur: 10, bgColor: '#0a0d14', bgOpacity: 78, bgRadius: 16, animation: 'slide-up' },
  { id: 'social-mint-pop', name: 'Reels Mint', cat: 'Viral', sample: 'TREND', className: '', font: 'Poppins', weight: '800', size: 44, tracking: 0.01, textTransform: 'uppercase', textColor: '#f5fffb', highlightColor: '#2bffb1', outlineColor: '#031c13', outlineWidth: 3.5, shadowColor: '#000000', shadowBlur: 14, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'bounce' },

  // Cinematic & Minimal
  { id: 'cinema-gold', name: 'Cinema 2.39 Gold', cat: 'Cinema', sample: 'Cinema', className: '', font: 'Playfair Display', weight: '600', size: 38, tracking: 0.02, textTransform: 'none', textColor: '#f6ebd1', highlightColor: '#f2c15c', outlineColor: '#0b0803', outlineWidth: 1, shadowColor: '#000000', shadowBlur: 18, bgColor: '#000000', bgOpacity: 0, bgRadius: 6, animation: 'fade' },
  { id: 'netflix-minimal', name: 'Streaming Minimal', cat: 'Cinema', sample: 'Subtitles', className: '', font: 'Inter', weight: '600', size: 34, tracking: 0, textTransform: 'none', textColor: '#ffffff', highlightColor: '#ffe082', outlineColor: '#000000', outlineWidth: 1.5, shadowColor: '#000000', shadowBlur: 14, bgColor: '#000000', bgOpacity: 0, bgRadius: 4, animation: 'fade' },
  { id: 'documentary-slate', name: 'Docu Slate', cat: 'Cinema', sample: 'ARCHIVE', className: '', font: 'Space Grotesk', weight: '600', size: 32, tracking: 0.09, textTransform: 'uppercase', textColor: '#ecf1f8', highlightColor: '#7ebdff', outlineColor: '#000000', outlineWidth: 0, shadowColor: '#000000', shadowBlur: 8, bgColor: '#090c12', bgOpacity: 70, bgRadius: 6, animation: 'fade' },
  { id: 'noir-silver', name: 'Noir Silver', cat: 'Cinema', sample: 'Noir', className: '', font: 'Cinzel', weight: '600', size: 36, tracking: 0.06, textTransform: 'none', textColor: '#e9eef6', highlightColor: '#ffffff', outlineColor: '#000000', outlineWidth: 1, shadowColor: '#000000', shadowBlur: 20, bgColor: '#000000', bgOpacity: 0, bgRadius: 4, animation: 'fade' },
  { id: 'minimal-pure-white', name: 'Minimal White', cat: 'Cinema', sample: 'minimal', className: '', font: 'Inter', weight: '500', size: 33, tracking: 0.02, textTransform: 'none', textColor: '#ffffff', highlightColor: '#a8d1ff', outlineColor: '#000000', outlineWidth: 0, shadowColor: '#000000', shadowBlur: 12, bgColor: '#000000', bgOpacity: 0, bgRadius: 4, animation: 'none' },

  // Neon & Gradient
  { id: 'cyber-neon-cyan', name: 'Cyber Neon Cyan', cat: 'Neon', sample: 'NEON', className: 'p-neon-cyan', font: 'Orbitron', weight: '800', size: 42, tracking: 0.06, textTransform: 'uppercase', textColor: '#f0ffff', highlightColor: '#00eeff', outlineColor: '#002c3d', outlineWidth: 1, shadowColor: '#00d9ff', shadowBlur: 24, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'glow' },
  { id: 'synthwave-magenta', name: 'Synthwave', cat: 'Neon', sample: 'SYNTH', className: 'p-synthwave-magenta', font: 'Righteous', weight: '700', size: 46, tracking: 0.04, textTransform: 'uppercase', textColor: '#ff8ad6', highlightColor: '#59e3ff', outlineColor: '#1a0416', outlineWidth: 1.5, shadowColor: '#ff42b0', shadowBlur: 22, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, gradient: ['#ff8ad6', '#59e3ff'], animation: 'glow' },
  { id: 'ultraviolet-pulse', name: 'Ultraviolet', cat: 'Neon', sample: 'ULTRA', className: 'p-ultraviolet-pulse', font: 'Syne', weight: '800', size: 44, tracking: 0.04, textTransform: 'uppercase', textColor: '#f5ecff', highlightColor: '#c387ff', outlineColor: '#19082e', outlineWidth: 1, shadowColor: '#8d48ff', shadowBlur: 26, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'glow' },
  { id: 'electric-emerald', name: 'Electric Matrix', cat: 'Neon', sample: 'MATRIX', className: 'p-electric-emerald', font: 'Space Grotesk', weight: '700', size: 44, tracking: 0.05, textTransform: 'uppercase', textColor: '#e9fff6', highlightColor: '#3dffb4', outlineColor: '#022618', outlineWidth: 1.5, shadowColor: '#00d484', shadowBlur: 22, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'typewriter' },
  { id: 'aurora-gradient', name: 'Aurora Shift', cat: 'Neon', sample: 'AURORA', className: 'p-aurora-gradient', font: 'Montserrat', weight: '900', size: 46, tracking: 0.02, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#66ffe0', outlineColor: '#08101c', outlineWidth: 1.5, shadowColor: '#6aaeff', shadowBlur: 18, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, gradient: ['#62ffe1', '#c28eff'], animation: 'wave' },
  { id: 'solar-sunset', name: 'Solar Sunset', cat: 'Neon', sample: 'SOLAR', className: 'p-solar-sunset', font: 'Oswald', weight: '700', size: 48, tracking: 0.04, textTransform: 'uppercase', textColor: '#fff19c', highlightColor: '#ff4f86', outlineColor: '#21070d', outlineWidth: 2, shadowColor: '#ff5238', shadowBlur: 16, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, gradient: ['#fff19c', '#ff3b7f'], animation: 'slide-up' },

  // Motion & Karaoke
  { id: 'karaoke-gold', name: 'Karaoke Gold', cat: 'Motion', sample: 'SING', className: '', font: 'Poppins', weight: '800', size: 44, tracking: 0.01, textTransform: 'none', textColor: '#b7c2d6', highlightColor: '#ffd84d', outlineColor: '#000000', outlineWidth: 3, shadowColor: '#000000', shadowBlur: 12, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'karaoke' },
  { id: 'karaoke-electric', name: 'Karaoke Electric', cat: 'Motion', sample: 'LYRICS', className: '', font: 'Montserrat', weight: '800', size: 44, tracking: 0.01, textTransform: 'none', textColor: '#c3cee0', highlightColor: '#56bfff', outlineColor: '#041222', outlineWidth: 3, shadowColor: '#2ea8ff', shadowBlur: 16, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'karaoke' },
  { id: 'word-focus', name: 'Word Focus', cat: 'Motion', sample: 'FOCUS', className: '', font: 'Inter', weight: '900', size: 48, tracking: -0.01, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#7ebdff', outlineColor: '#000000', outlineWidth: 3.5, shadowColor: '#000000', shadowBlur: 14, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'focus' },
  { id: 'elastic-popup', name: 'Elastic Pop-Up', cat: 'Motion', sample: 'BOING', className: '', font: 'Poppins', weight: '900', size: 48, tracking: 0, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#ff71c6', outlineColor: '#120312', outlineWidth: 3.5, shadowColor: '#000000', shadowBlur: 12, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'pop' },
  { id: 'smooth-bounce', name: 'Smooth Bounce', cat: 'Motion', sample: 'JUMP', className: '', font: 'Oswald', weight: '700', size: 50, tracking: 0.03, textTransform: 'uppercase', textColor: '#f4f8ff', highlightColor: '#75e6ff', outlineColor: '#05080f', outlineWidth: 3.5, shadowColor: '#000000', shadowBlur: 14, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'bounce' },

  // 3D & Glitch FX
  { id: 'rgb-glitch', name: 'RGB Glitch', cat: '3D & FX', sample: 'GLITCH', className: 'p-glitch-rgb', font: 'JetBrains Mono', weight: '800', size: 42, tracking: 0.03, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#00f5ff', outlineColor: '#000000', outlineWidth: 1, shadowColor: '#ff2869', shadowBlur: 12, bgColor: '#000000', bgOpacity: 0, bgRadius: 6, glitch: true, animation: 'glitch' },
  { id: '3d-chrome', name: '3D Chrome', cat: '3D & FX', sample: '3D', className: 'p-3d-chrome', font: 'Bebas Neue', weight: '800', size: 56, tracking: 0.05, textTransform: 'uppercase', textColor: '#eef4ff', highlightColor: '#8ec5ff', outlineColor: '#1f2633', outlineWidth: 1.5, shadowColor: '#000000', shadowBlur: 18, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, extrude3d: '#596780', animation: 'zoom' },
  { id: '3d-gold', name: '3D Gold Luxe', cat: '3D & FX', sample: 'LUXE', className: 'p-3d-gold', font: 'Anton', weight: '900', size: 52, tracking: 0.03, textTransform: 'uppercase', textColor: '#fff2a8', highlightColor: '#ffd447', outlineColor: '#422c06', outlineWidth: 2, shadowColor: '#000000', shadowBlur: 18, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, extrude3d: '#8a6011', animation: 'pop' },

  // Editorial, Retro, Gaming & Handwritten
  { id: 'luxury-vogue', name: 'Luxury Editorial', cat: 'Editorial', sample: 'VOGUE', className: '', font: 'Cinzel', weight: '600', size: 38, tracking: 0.2, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#e5d1a3', outlineColor: '#000000', outlineWidth: 0.5, shadowColor: '#000000', shadowBlur: 16, bgColor: '#000000', bgOpacity: 0, bgRadius: 4, animation: 'fade' },
  { id: 'handwritten-journal', name: 'Handwritten', cat: 'Editorial', sample: 'Notes', className: '', font: 'Caveat', weight: '700', size: 50, tracking: 0.01, textTransform: 'none', textColor: '#fff9eb', highlightColor: '#ffd485', outlineColor: '#1a120a', outlineWidth: 1.5, shadowColor: '#000000', shadowBlur: 14, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'wave' },
  { id: 'street-marker', name: 'Street Brush', cat: 'Editorial', sample: 'RAW', className: '', font: 'Permanent Marker', weight: '400', size: 42, tracking: 0.02, textTransform: 'uppercase', textColor: '#ffffff', highlightColor: '#ff5277', outlineColor: '#000000', outlineWidth: 3, shadowColor: '#000000', shadowBlur: 14, bgColor: '#000000', bgOpacity: 0, bgRadius: 8, animation: 'pop' },
  { id: 'arcade-pixel', name: 'Gaming Pixel', cat: 'Retro', sample: 'PLAY', className: '', font: 'Press Start 2P', weight: '400', size: 24, tracking: 0.04, textTransform: 'uppercase', textColor: '#fffb85', highlightColor: '#42ffea', outlineColor: '#120829', outlineWidth: 3, shadowColor: '#ff3697', shadowBlur: 10, bgColor: '#0b041c', bgOpacity: 60, bgRadius: 6, animation: 'typewriter' },
  { id: 'vhs-1989', name: 'VHS 1989', cat: 'Retro', sample: '1989', className: '', font: 'Righteous', weight: '700', size: 42, tracking: 0.04, textTransform: 'uppercase', textColor: '#ffe873', highlightColor: '#ff70a6', outlineColor: '#1e0b05', outlineWidth: 3, shadowColor: '#000000', shadowBlur: 14, bgColor: '#000000', bgOpacity: 0, bgRadius: 6, animation: 'glitch' },
];

export const PRESET_CATEGORIES = ['All', 'Chrome', 'Viral', 'Cinema', 'Neon', 'Motion', '3D & FX', 'Editorial', 'Retro'];

export const ASPECT_RATIOS = {
  original: null,
  '16:9': 16 / 9,
  '9:16': 9 / 16,
  '1:1': 1,
  '4:5': 4 / 5,
  '21:9': 21 / 9,
};

export function getLanguageByCode(code) {
  if (!code) return null;
  const norm = String(code).toLowerCase().trim();
  return LANGUAGES.find(l => l.code === norm || l.name.toLowerCase() === norm) || null;
}

export function getPresetById(id) {
  return PRESETS.find(p => p.id === id) || PRESETS[0];
}
