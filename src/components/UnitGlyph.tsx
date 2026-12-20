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
        viewBox="0 0 60 22"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`aw-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={f.colorHighlight} />
            <stop offset="50%" stopColor={f.colorLight} />
            <stop offset="100%" stopColor={f.colorBorder} />
          </linearGradient>
          <linearGradient id={`ab-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={f.colorBorder} />
            <stop offset="32%" stopColor={f.colorLight} />
            <stop offset="52%" stopColor={f.colorHighlight} />
            <stop offset="75%" stopColor={f.colorDark} />
            <stop offset="100%" stopColor={f.colorBorder} />
          </linearGradient>
        </defs>
        {Array.from({ length: guns }).map((_, i) => {
          const cx = 11 + i * 19;
          return (
            <g key={i} transform={`translate(${cx}, 11)`}>
              {/* Axle crossbar */}
              <rect x={-4.6} y={-0.4} width={9.2} height={1.8} fill={f.colorBorder} />
              {/* Flanking carriage wheels */}
              <rect x={-5.0} y={-4.0} width={2.3} height={9.0} fill={`url(#aw-${uid})`} stroke={f.colorBorder} strokeWidth={0.85} />
              <rect x={2.7} y={-4.0} width={2.3} height={9.0} fill={`url(#aw-${uid})`} stroke={f.colorBorder} strokeWidth={0.85} />
              {/* Carriage trail */}
              <rect x={-1.35} y={3.2} width={2.7} height={5.2} fill={f.colorDark} stroke={f.colorBorder} strokeWidth={0.75} />
              {/* Tapered cannon barrel pointing up */}
              <polygon points="-1.45,-10.2 1.45,-10.2 1.95,3.4 -1.95,3.4" fill={`url(#ab-${uid})`} stroke={f.colorBorder} strokeWidth={0.8} />
              {/* Muzzle rim highlight */}
              <rect x={-1.3} y={-10.1} width={2.6} height={1.1} fill="rgba(255,255,255,0.4)" />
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

  if (formation === 'extended' && type !== 'cavalry' && type !== 'light_cavalry' && type !== 'heavy_cavalry' && type !== 'lancers') {
    return (
      <svg width={width} height={height} viewBox="0 0 36 16" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={f.colorHighlight} />
            <stop offset="25%" stopColor={f.colorLight} />
            <stop offset="100%" stopColor={f.colorDark} />
          </linearGradient>
        </defs>
        <rect x={1} y={5} width={16} height={6} fill={`url(#g-${uid})`} stroke={type === 'guard' ? f.trimColor : f.colorBorder} strokeWidth={0.9} />
        <rect x={19} y={5} width={16} height={6} fill={`url(#g-${uid})`} stroke={type === 'guard' ? f.trimColor : f.colorBorder} strokeWidth={0.9} />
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
      {(type === 'cavalry' ||
        type === 'light_cavalry' ||
        type === 'heavy_cavalry' ||
        type === 'lancers') && (
        <>
          <polygon
            points={`${rx},${ry} ${rx + rw},${ry} ${rx},${ry + rh}`}
            fill={
              type === 'light_cavalry'
                ? '#8e96a2'
                : type === 'heavy_cavalry'
                  ? '#15181e'
                  : '#f2f3f7'
            }
          />
          {type === 'lancers' && (
            <>
              <line
                x1={rx + rw * 0.11}
                y1={ry + rh * 0.68}
                x2={rx + rw * 0.34}
                y2={ry + rh * 0.15}
                stroke="#1c1915"
                strokeWidth={1.1}
                strokeLinecap="round"
              />
              <polygon
                points={`${rx + rw * 0.36},${ry + rh * 0.1} ${rx + rw * 0.31},${ry + rh * 0.23} ${rx + rw * 0.38},${ry + rh * 0.22}`}
                fill="#b91f28"
              />
              <line
                x1={rx + rw * 0.24}
                y1={ry + rh * 0.56}
                x2={rx + rw * 0.47}
                y2={ry + rh * 0.09}
                stroke="#1c1915"
                strokeWidth={1.1}
                strokeLinecap="round"
              />
              <polygon
                points={`${rx + rw * 0.49},${ry + rh * 0.05} ${rx + rw * 0.44},${ry + rh * 0.17} ${rx + rw * 0.51},${ry + rh * 0.16}`}
                fill="#b91f28"
              />
            </>
          )}
        </>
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
