import { useId } from 'react';
import { FACTIONS } from '../data/factions';
import type { FactionId, Formation, UnitType } from '../types/battle';

interface UnitGlyphProps {
  faction: FactionId;
  type: UnitType;
  formation?: Formation;
  width?: number;
  height?: number;
  className?: string;
}

/** Crisp SVG unit block preview matching the Epic History TV glossy documentary style */
export function UnitGlyph({
  faction,
  type,
  formation = 'line',
  width = 36,
  height = 16,
  className = '',
}: UnitGlyphProps) {
  const uid = useId().replace(/:/g, '');
  const f = FACTIONS[faction];

  if (type === 'artillery') {
    const guns = 3;
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 36 16"
        className={className}
        aria-hidden="true"
      >
        {Array.from({ length: guns }).map((_, i) => {
          const cx = 7 + i * 11;
          return (
            <g key={i}>
              <rect x={cx - 3.6} y={5} width={2.1} height={6} fill={f.colorLight} stroke={f.colorBorder} strokeWidth={0.6} />
              <rect x={cx + 1.5} y={5} width={2.1} height={6} fill={f.colorLight} stroke={f.colorBorder} strokeWidth={0.6} />
              <rect x={cx - 1.2} y={1.5} width={2.4} height={11} fill="#1d2026" />
              <rect x={cx - 1} y={1.5} width={2} height={2} fill={f.trimColor} />
            </g>
          );
        })}
      </svg>
    );
  }

  if (type === 'skirmisher') {
    return (
      <svg width={width} height={height} viewBox="0 0 36 16" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={f.colorHighlight} />
            <stop offset="25%" stopColor={f.colorLight} />
            <stop offset="100%" stopColor={f.colorDark} />
          </linearGradient>
        </defs>
        {[2, 11, 20, 29].map((x) => (
          <rect
            key={x}
            x={x}
            y={5}
            width={5.8}
            height={6}
            fill={`url(#g-${uid})`}
            stroke={f.colorBorder}
            strokeWidth={0.9}
          />
        ))}
      </svg>
    );
  }

  if (type === 'hq') {
    return (
      <svg width={width} height={height} viewBox="0 0 36 16" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={f.colorHighlight} />
            <stop offset="25%" stopColor={f.colorLight} />
            <stop offset="100%" stopColor={f.colorDark} />
          </linearGradient>
        </defs>
        <rect x={11} y={1} width={14} height={14} fill={`url(#g-${uid})`} stroke={f.trimColor} strokeWidth={1.3} />
        <polygon points="18,4 19.2,6.7 22,7 19.8,8.9 20.5,11.7 18,10.2 15.5,11.7 16.2,8.9 14,7 16.8,6.7" fill={f.trimColor} />
      </svg>
    );
  }

  if (formation === 'square') {
    return (
      <svg width={width} height={height} viewBox="0 0 36 16" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={f.colorHighlight} />
            <stop offset="25%" stopColor={f.colorLight} />
            <stop offset="100%" stopColor={f.colorDark} />
          </linearGradient>
        </defs>
        <rect x={10.5} y={1} width={15} height={14} fill={`url(#g-${uid})`} stroke={type === 'guard' ? f.trimColor : f.colorBorder} strokeWidth={1.1} />
        <rect x={14.5} y={4.8} width={7} height={6.4} fill="#101216" />
      </svg>
    );
  }

  const rx = formation === 'column' ? 11 : 2;
  const rw = formation === 'column' ? 14 : 32;
  const ry = formation === 'column' ? 0.8 : 2;
  const rh = formation === 'column' ? 14.4 : 12;

  return (
    <svg width={width} height={height} viewBox="0 0 36 16" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={f.colorHighlight} />
          <stop offset="22%" stopColor={f.colorLight} />
          <stop offset="78%" stopColor={f.colorDark} />
          <stop offset="100%" stopColor={f.colorBorder} />
        </linearGradient>
      </defs>
      <rect x={rx} y={ry} width={rw} height={rh} fill={`url(#g-${uid})`} stroke={f.colorBorder} strokeWidth={1} />
      {type === 'cavalry' && (
        <polygon points={`${rx},${ry} ${rx + rw},${ry} ${rx},${ry + rh}`} fill="#f2f3f7" />
      )}
      {type === 'guard' && (
        <>
          <rect x={rx + 1.1} y={ry + 1.1} width={rw - 2.2} height={rh - 2.2} fill="none" stroke={f.trimColor} strokeWidth={1.1} />
          <polygon points={`18,${ry + 3.2} 20.5,8 18,${ry + rh - 3.2} 15.5,8`} fill={f.trimColor} />
        </>
      )}
      <line x1={rx + 1} y1={ry + 1} x2={rx + rw - 1} y2={ry + 1} stroke="rgba(255,255,255,0.35)" strokeWidth={0.7} />
    </svg>
  );
}
