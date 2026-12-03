import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {SLIP_T} from '../shared/constants';
import {cameraX, getSheet, Prop, PROP_SIZE, PROPS} from '../shared/scene';
import {getPose} from '../shared/walk';
import {makeView, onScreen, View2D} from '../shared/view2d';
import {Sheet2D, Worker2D, WorkerPalette} from '../shared/Worker2D';
import {seededList} from '../shared/random';
import {comicFont} from '../shared/fonts';

const INK = '#111';
const OL = 6; // outline width
const P1 = {x: 36, y: 36, w: 1008, h: 1110};
const P2 = {x: 36, y: 1186, w: 1008, h: 698};
const RAND = seededList(99, 80);

const PAL: WorkerPalette = {
  skin: '#ffcf9e',
  skinShade: '#eaa877',
  hair: '#2b1a10',
  shirt: '#ffffff',
  shirtShade: '#cfe3ff',
  tie: '#e3262f',
  trousers: '#2346a8',
  trousersShade: '#18337d',
  shoes: '#111',
  paper: '#fffbe8',
  paperEdge: '#e9e1c0',
};

const ComicProp: React.FC<{p: Prop; v: View2D; t: number}> = ({p, v, t}) => {
  const z = PROP_SIZE[p.type];
  if (!onScreen(v, p.x, z.w / 2)) return null;
  const k = v.scale;
  const x0 = v.sx(p.x - z.w / 2);
  const yb = v.sy(z.y);
  const w = z.w * k;
  const h = z.h * k;
  const st = {stroke: INK, strokeWidth: OL, strokeLinejoin: 'round' as const};
  switch (p.type) {
    case 'window':
      return (
        <g>
          <rect x={x0} y={yb - h} width={w} height={h} fill="#4fc3f7" {...st} />
          <rect x={x0} y={yb - h} width={w} height={h} fill="url(#dotsWhite)" />
          <path d={`M${x0 + w * 0.2} ${yb - h * 0.2} l${w * 0.25} ${-h * 0.5} M${x0 + w * 0.32} ${yb - h * 0.15} l${w * 0.2} ${-h * 0.4}`} stroke="#fff" strokeWidth={10} strokeLinecap="round" />
          <line x1={x0 + w / 2} x2={x0 + w / 2} y1={yb - h} y2={yb} {...st} />
          <line x1={x0} x2={x0 + w} y1={yb - h / 2} y2={yb - h / 2} {...st} />
        </g>
      );
    case 'whiteboard': {
      const bars = [0.3, 0.5, 0.45, 0.75, 0.9];
      return (
        <g>
          <rect x={x0} y={yb - h} width={w} height={h} fill="#fff" {...st} rx={6} />
          {bars.map((b, i) => (
            <rect key={i} x={x0 + w * (0.12 + i * 0.16)} y={yb - 14 - (h - 40) * b} width={w * 0.1} height={(h - 40) * b} fill={['#e3262f', '#ffd400', '#2346a8', '#e3262f', '#ffd400'][i]} {...st} strokeWidth={4} />
          ))}
        </g>
      );
    }
    case 'desk': {
      const top = v.sy(0.74);
      const mx = x0 + w * 0.3;
      return (
        <g>
          <rect x={x0 + 14} y={top} width={22} height={v.floorY - top} fill="#7a3d1a" {...st} />
          <rect x={x0 + w - 36} y={top} width={22} height={v.floorY - top} fill="#7a3d1a" {...st} />
          <rect x={x0} y={top - 6} width={w} height={26} fill="#c0662b" {...st} />
          <rect x={mx} y={top - 0.44 * k} width={0.55 * k} height={0.36 * k} rx={8} fill="#333" {...st} />
          <rect x={mx + 14} y={top - 0.44 * k + 14} width={0.55 * k - 28} height={0.36 * k - 28} fill="#7cf0b4" />
          <rect x={mx + 14} y={top - 0.44 * k + 14} width={0.55 * k - 28} height={0.36 * k - 28} fill="url(#dotsWhite)" />
          <rect x={mx + 0.24 * k} y={top - 0.08 * k} width={0.07 * k} height={0.08 * k} fill="#333" {...st} strokeWidth={4} />
        </g>
      );
    }
    case 'plant': {
      const cx = v.sx(p.x);
      return (
        <g>
          {[-0.55, -0.25, 0.05, 0.35, 0.6].map((a, i) => {
            const lx = cx + Math.sin(a) * 0.22 * k;
            const ly = yb - 0.62 * k - Math.cos(a) * 0.18 * k;
            return <ellipse key={i} cx={lx} cy={ly} rx={0.08 * k} ry={0.26 * k} transform={`rotate(${a * 57} ${lx} ${ly})`} fill={i % 2 ? '#2fbf4a' : '#1d9a37'} {...st} strokeWidth={5} />;
          })}
          <path d={`M${cx - 0.17 * k} ${yb - 0.42 * k} h${0.34 * k} l${-0.04 * k} ${0.42 * k} h${-0.26 * k} Z`} fill="#e3262f" {...st} />
        </g>
      );
    }
    case 'clock': {
      const cx = v.sx(p.x);
      const cy = yb - h / 2;
      const m = t * 4;
      return (
        <g>
          <circle cx={cx} cy={cy} r={h / 2} fill="#fff" {...st} strokeWidth={8} />
          <line x1={cx} y1={cy} x2={cx + Math.sin(m) * h * 0.36} y2={cy - Math.cos(m) * h * 0.36} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx + h * 0.22} y2={cy} stroke={INK} strokeWidth={8} strokeLinecap="round" />
        </g>
      );
    }
    case 'cooler': {
      const cx = v.sx(p.x);
      return (
        <g>
          <rect x={cx - 0.16 * k} y={yb - 0.85 * k} width={0.32 * k} height={0.85 * k} rx={10} fill="#eee" {...st} />
          <rect x={cx - 0.13 * k} y={yb - 1.25 * k} width={0.26 * k} height={0.42 * k} rx={30} fill="#4fc3f7" {...st} />
          <rect x={cx - 0.13 * k} y={yb - 1.25 * k} width={0.26 * k} height={0.42 * k} rx={30} fill="url(#dotsWhite)" />
          <rect x={cx - 0.05 * k} y={yb - 0.62 * k} width={0.1 * k} height={0.06 * k} fill="#2346a8" {...st} strokeWidth={4} />
        </g>
      );
    }
  }
};

/** Spiky burst polygon */
const burst = (cx: number, cy: number, r1: number, r2: number, n: number, seed = 0) =>
  Array.from({length: n * 2}, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2;
    const r = i % 2 ? r1 * (0.85 + RAND[(i + seed) % 80] * 0.3) : r2;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r * 0.8).toFixed(1)}`;
  }).join(' ');

const Face: React.FC<{shock: number; t: number}> = ({shock, t}) => {
  // close-up, 3/4 view, centred in panel 2
  const cx = 360;
  const cy = 1560 + Math.sin(t * Math.PI * 4) * 6; // walking bob
  const R = 230;
  const st = {stroke: INK, strokeWidth: 8, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
  const s = shock > 0.5;
  return (
    <g>
      {/* shirt + tie */}
      <path d={`M${cx - 330} 1900 Q${cx - 250} ${cy + 230} ${cx - 40} ${cy + 210} L${cx + 120} ${cy + 210} Q${cx + 320} ${cy + 230} ${cx + 360} 1900 Z`} fill="#fff" {...st} />
      <path d={`M${cx + 20} ${cy + 215} l40 0 l20 40 l-15 15 l20 140 l-45 40 l-45 -40 l20 -140 l-15 -15 Z`} fill="#e3262f" {...st} />
      <path d={`M${cx - 60} ${cy + 205} l70 60 l-40 30 Z M${cx + 150} ${cy + 205} l-70 60 l40 30 Z`} fill="#fff" {...st} />
      {/* neck */}
      <rect x={cx - 40} y={cy + 120} width={150} height={110} fill="#eaa877" {...st} />
      {/* head */}
      <ellipse cx={cx} cy={cy} rx={R} ry={R * 1.08} fill="#ffcf9e" {...st} />
      <ellipse cx={cx} cy={cy} rx={R} ry={R * 1.08} fill="url(#dotsSkin)" />
      {/* ear */}
      <ellipse cx={cx - R + 10} cy={cy + 20} rx={40} ry={60} fill="#ffcf9e" {...st} />
      {/* hair */}
      <path d={`M${cx - R - 10} ${cy + 10} Q${cx - R} ${cy - R * 1.3} ${cx + 30} ${cy - R * 1.12} Q${cx + R * 0.9} ${cy - R} ${cx + R + 6} ${cy - R * 0.35} Q${cx + 60} ${cy - R * 0.72} ${cx - 60} ${cy - R * 0.5} Q${cx - R * 0.6} ${cy - R * 0.3} ${cx - R * 0.75} ${cy + 30} Z`} fill="#2b1a10" {...st} />
      {s && (
        <path d={`M${cx - 120} ${cy - R * 1.05} l-20 -60 M${cx} ${cy - R * 1.12} l0 -70 M${cx + 120} ${cy - R * 1.02} l25 -60`} {...st} strokeWidth={10} />
      )}
      {/* eyes */}
      {[
        {x: cx + 20, sc: 1},
        {x: cx + 150, sc: 0.85},
      ].map((e, i) => (
        <g key={i}>
          <ellipse cx={e.x} cy={cy - 10} rx={42 * e.sc} ry={s ? 56 : 34} fill="#fff" {...st} strokeWidth={6} />
          <circle cx={e.x + 10} cy={cy - 6} r={s ? 9 : 18} fill={INK} />
          {!s && <path d={`M${e.x - 44 * e.sc} ${cy - 18} Q${e.x} ${cy - 48} ${e.x + 44 * e.sc} ${cy - 18} Z`} fill="#ffcf9e" {...st} strokeWidth={6} />}
          <path
            d={s ? `M${e.x - 40} ${cy - 100} Q${e.x} ${cy - 140} ${e.x + 40} ${cy - 105}` : `M${e.x - 40} ${cy - 62} Q${e.x} ${cy - 70} ${e.x + 40} ${cy - 56}`}
            {...st}
            fill="none"
            strokeWidth={12}
          />
        </g>
      ))}
      {/* nose */}
      <path d={`M${cx + 95} ${cy + 10} q35 50 -10 60`} {...st} fill="none" strokeWidth={7} />
      {/* mouth */}
      {s ? (
        <ellipse cx={cx + 80} cy={cy + 130} rx={36} ry={48} fill="#7a1010" {...st} />
      ) : (
        <path d={`M${cx + 30} ${cy + 125} q55 22 110 -6`} {...st} fill="none" strokeWidth={8} />
      )}
      {/* sweat */}
      <path d={`M${cx - 150} ${cy - 90} q-26 40 0 52 q26 -12 0 -52 Z`} fill="#4fc3f7" {...st} strokeWidth={5} />
      {s && <path d={`M${cx + R - 10} ${cy - 120} q-22 36 0 46 q22 -10 0 -46 Z`} fill="#4fc3f7" {...st} strokeWidth={5} />}
    </g>
  );
};

export const ComicArt: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const v = makeView(cameraX(t), 380, 1030);
  const pose = getPose(t);
  const sheet = getSheet(t);
  const slipF = Math.round(SLIP_T * fps);
  const pop = frame >= slipF ? spring({frame: frame - slipF, fps, config: {damping: 9, stiffness: 180}}) : 0;
  const shock = frame >= slipF + 4 ? 1 : 0;
  const fx = v.sx(pose.x);
  const shoulderY = v.sy(pose.shoulder.y);

  // speed lines streaming behind the worker
  const speed = Array.from({length: 14}, (_, i) => {
    const y = shoulderY - 140 + i * 52 + RAND[i] * 20;
    const len = 120 + RAND[i + 20] * 220;
    const off = ((t * 900 + RAND[i + 40] * 400) % 500) - 100;
    const x2 = fx - 150 - off * 0.5;
    return <line key={i} x1={x2 - len} y1={y} x2={x2} y2={y} stroke={INK} strokeWidth={4 + RAND[i + 60] * 6} strokeLinecap="round" opacity={0.85} />;
  });

  const bubbleText = shock ? 'MY REPORT!!' : 'Almost done...';
  const sheetS = v.s(sheet);

  return (
    <AbsoluteFill style={{background: '#fdf6e3'}}>
      <svg width={1080} height={1920}>
        <defs>
          <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <circle cx="11" cy="11" r="5" fill="#e3262f" opacity="0.35" />
          </pattern>
          <pattern id="dotsBlue" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <circle cx="13" cy="13" r="7" fill="#2346a8" opacity="0.25" />
          </pattern>
          <pattern id="dotsWhite" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <circle cx="8" cy="8" r="3" fill="#fff" opacity="0.5" />
          </pattern>
          <pattern id="dotsSkin" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <circle cx="8" cy="8" r="3.2" fill="#e8946a" opacity="0.45" />
          </pattern>
          <pattern id="dotsFloor" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <circle cx="10" cy="10" r="6" fill="#111" opacity="0.18" />
          </pattern>
          <radialGradient id="shockBg" cx="0.35" cy="0.55" r="0.8">
            <stop offset="0" stopColor="#ffe94d" />
            <stop offset="1" stopColor="#ff7a1a" />
          </radialGradient>
          <clipPath id="p1">
            <rect x={P1.x} y={P1.y} width={P1.w} height={P1.h} />
          </clipPath>
          <clipPath id="p2">
            <rect x={P2.x} y={P2.y} width={P2.w} height={P2.h} />
          </clipPath>
        </defs>

        {/* PANEL 1: the office */}
        <g clipPath="url(#p1)">
          <rect x={P1.x} y={P1.y} width={P1.w} height={P1.h} fill="#ffd400" />
          <rect x={P1.x} y={P1.y} width={P1.w} height={P1.h} fill="url(#dots)" />
          <rect x={P1.x} y={v.floorY} width={P1.w} height={200} fill="#9c6bd6" stroke={INK} strokeWidth={OL} />
          <rect x={P1.x} y={v.floorY} width={P1.w} height={200} fill="url(#dotsFloor)" />
          {PROPS.map((p) => (
            <ComicProp key={p.id} p={p} v={v} t={t} />
          ))}
          {speed}
          <ellipse cx={fx} cy={v.floorY + 8} rx={150} ry={18} fill={INK} opacity={0.35} />
          <Worker2D pose={pose} view={v} pal={PAL} outline={3} outlineColor={INK} />
          {sheet.loose && <Sheet2D x={sheetS.x} y={sheetS.y} rot={sheet.rot} tumble={sheet.tumble} w={120} fill="#fffbe8" stroke={INK} sw={5} lines="#2346a8" />}
          {pop > 0 && (
            <g transform={`translate(${Math.min(780, Math.max(300, sheetS.x - 40))} ${P1.y + 300}) scale(${pop}) rotate(-8)`}>
              <polygon points={burst(0, 0, 250, 150, 14)} fill="#e3262f" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
              <polygon points={burst(0, 0, 190, 120, 14, 7)} fill="#ffd400" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
              <text x={0} y={30} textAnchor="middle" fontFamily={comicFont} fontSize={110} fill="#e3262f" stroke={INK} strokeWidth={5} paintOrder="stroke" letterSpacing={2}>
                WHOOPS!
              </text>
            </g>
          )}
        </g>
        <rect x={P1.x} y={P1.y} width={P1.w} height={P1.h} fill="none" stroke={INK} strokeWidth={12} />

        {/* caption box */}
        <g transform="rotate(-1.5 300 100)">
          <rect x={20} y={20} width={600} height={100} fill="#fff27a" stroke={INK} strokeWidth={8} />
          <text x={320} y={90} textAnchor="middle" fontFamily={comicFont} fontSize={56} fill={INK} letterSpacing={1}>
            MEANWHILE, AT THE OFFICE...
          </text>
        </g>

        {/* PANEL 2: close-up */}
        <g clipPath="url(#p2)">
          <rect x={P2.x} y={P2.y} width={P2.w} height={P2.h} fill={shock ? 'url(#shockBg)' : '#7fd3ff'} />
          <rect x={P2.x} y={P2.y} width={P2.w} height={P2.h} fill={shock ? 'url(#dots)' : 'url(#dotsBlue)'} />
          {shock &&
            Array.from({length: 28}, (_, i) => {
              const a = (i / 28) * Math.PI * 2;
              return <line key={i} x1={360 + Math.cos(a) * 300} y1={1560 + Math.sin(a) * 300} x2={360 + Math.cos(a) * 900} y2={1560 + Math.sin(a) * 900} stroke={INK} strokeWidth={6 + (i % 3) * 3} />;
            })}
          <Face shock={shock} t={t} />
          {/* speech bubble */}
          {shock ? (
            <g transform={`translate(800 1340) scale(${interpolate(frame - slipF, [4, 14], [0.4, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})})`}>
              <polygon points={burst(0, 0, 250, 190, 16, 3)} fill="#fff" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
              <polygon points="-120,110 -260,250 -40,140" fill="#fff" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
              <text x={0} y={22} textAnchor="middle" fontFamily={comicFont} fontSize={84} fill="#e3262f">
                {bubbleText}
              </text>
            </g>
          ) : (
            <g transform="translate(790 1320)">
              <path d="M-90 80 Q-150 190 -250 210 Q-140 150 -150 70 Z" fill="#fff" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
              <ellipse cx={0} cy={0} rx={225} ry={110} fill="#fff" stroke={INK} strokeWidth={8} />
              <rect x={-150} y={40} width={100} height={50} fill="#fff" />
              <text x={0} y={22} textAnchor="middle" fontFamily={comicFont} fontSize={70} fill={INK}>
                {bubbleText.slice(0, Math.max(1, Math.min(bubbleText.length, Math.floor((t - 0.2) * 24))))}
              </text>
            </g>
          )}
        </g>
        <rect x={P2.x} y={P2.y} width={P2.w} height={P2.h} fill="none" stroke={INK} strokeWidth={12} />
      </svg>
    </AbsoluteFill>
  );
};
