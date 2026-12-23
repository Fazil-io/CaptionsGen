import React, { useRef } from 'react';
import { getPresetById } from '../data/catalog.js';
import { hexToRgba, resolveFontStack, transformText } from '../utils/fonts.js';

export default function CaptionOverlay({
  frame,
  style,
  targetLang,
  visible,
  safeZones,
  stageWidth,
  onMove,
  onToggleWord,
}) {
  const stageRef = useRef(null);
  const draggingRef = useRef(false);

  const preset = getPresetById(style.presetId);
  const resolved = frame ? resolveFontStack(style.font, frame.text, targetLang || frame.segment.language) : null;
  const scaleFactor = Math.max(0.45, Math.min(1.65, (stageWidth || 820) / 1080));
  const scaledSize = Math.round(style.size * scaleFactor);

  const hasGradient =
    preset.gradient &&
    /chrome|prism|mercury|rose|synthwave|aurora|solar/.test(preset.className || '');

  const buildShadow = () => {
    if (preset.extrude3d) {
      const c = preset.extrude3d;
      return `0 ${scaleFactor}px 0 ${c}, 0 ${2 * scaleFactor}px 0 ${c}, 0 ${3.5 * scaleFactor}px 0 #1f2533, 0 ${6 * scaleFactor}px ${14 * scaleFactor}px rgba(0,0,0,0.92)`;
    }
    if (preset.glitch) {
      return `${-2.4 * scaleFactor}px 0 rgba(0,245,255,0.9), ${2.4 * scaleFactor}px 0 rgba(255,40,105,0.9), 0 2px ${style.shadowBlur * scaleFactor}px rgba(0,0,0,0.9)`;
    }
    return style.shadowBlur > 0 ? `0 ${Math.max(1, 3 * scaleFactor)}px ${style.shadowBlur * scaleFactor}px ${hexToRgba(style.shadowColor, 0.9)}` : 'none';
  };

  const onPointerDown = e => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add('dragging');
  };
  const onPointerMove = e => {
    if (!draggingRef.current || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const x = Math.round(Math.max(10, Math.min(90, ((e.clientX - r.left) / r.width) * 100)));
    const y = Math.round(Math.max(8, Math.min(96, ((e.clientY - r.top) / r.height) * 100)));
    onMove(x, y);
  };
  const onPointerUp = e => {
    draggingRef.current = false;
    e.currentTarget.classList.remove('dragging');
  };

  return (
    <div className="cap-stage" ref={stageRef}>
      {safeZones && (
        <>
          <div className="safe-outer" />
          <div className="safe-inner" />
          <div className="safe-v" />
          <div className="safe-h" />
        </>
      )}

      {visible && frame && (
        <div
          className="cap-anchor"
          style={{ left: `${style.posX}%`, top: `${style.posY}%` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          title="Drag to reposition captions"
        >
          <div
            className={`cap-box ${style.animation && style.animation !== 'none' ? `anim-${style.animation}` : ''} ${preset.className || ''}`}
            dir={resolved?.isRtl ? 'rtl' : 'ltr'}
            style={{
              fontFamily: resolved?.fontFamily,
              fontSize: `${scaledSize}px`,
              fontWeight: style.weight,
              letterSpacing: `${style.tracking}em`,
              textAlign: style.align,
              borderRadius: `${style.bgRadius}px`,
              background: style.bgOpacity > 0 ? hexToRgba(style.bgColor, style.bgOpacity / 100) : 'transparent',
              padding: style.bgOpacity > 0 ? `${Math.max(4, scaledSize * 0.16)}px ${Math.max(10, scaledSize * 0.34)}px` : '2px 8px',
              border: style.bgOpacity > 0 && preset.borderGlass ? '1px solid rgba(255,255,255,0.4)' : 'none',
              backdropFilter: style.bgOpacity > 0 && preset.borderGlass ? 'blur(12px)' : 'none',
            }}
          >
            {frame.words.map((w, i) => {
              const isActive = i === frame.activeIndex;
              const isPast = i < frame.activeIndex;
              const hi = Boolean(w.highlighted);
              const stroke = style.outlineWidth > 0 ? `${Math.max(0.5, style.outlineWidth * scaleFactor * 0.65)}px ${style.outlineColor}` : '0 transparent';
              const wStyle = {};

              if (preset.activeBoxColor && (isActive || hi)) {
                wStyle.background = preset.activeBoxColor;
                wStyle.color = '#050806';
                wStyle.padding = '0 0.16em';
                wStyle.borderRadius = '6px';
              } else if (hasGradient && !hi) {
                wStyle.backgroundImage =
                  preset.className === 'p-liquid-chrome'
                    ? 'linear-gradient(180deg, #ffffff 0%, #c8d3e4 32%, #6d7c94 52%, #edf3ff 68%, #90a4c4 100%)'
                    : `linear-gradient(135deg, ${preset.gradient[0]}, ${preset.gradient[1]})`;
                wStyle.filter = style.shadowBlur > 0 ? `drop-shadow(0 2px ${Math.max(2, style.shadowBlur * 0.4)}px ${hexToRgba(style.shadowColor, 0.85)})` : 'none';
              } else {
                const useHi = hi || (style.karaoke && isActive);
                wStyle.color = useHi ? style.highlightColor : style.textColor;
                wStyle.WebkitTextStroke = stroke;
                wStyle.paintOrder = 'stroke fill';
                wStyle.textShadow = buildShadow();
                if (hi) wStyle.filter = `drop-shadow(0 0 10px ${hexToRgba(style.highlightColor, 0.65)})`;
              }

              return (
                <span
                  key={`${frame.segment.id}-${frame.chunkStart + i}`}
                  className={`cap-w ${isActive ? `active ${style.wordScale ? 'punch' : ''}` : isPast ? 'past' : 'future'} ${hasGradient && !hi && !(preset.activeBoxColor && isActive) ? 'grad' : ''}`}
                  style={wStyle}
                  onDoubleClick={ev => {
                    ev.stopPropagation();
                    onToggleWord?.(frame.segment.id, frame.chunkStart + i);
                  }}
                >
                  {transformText(w.word, style.textTransform)}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
