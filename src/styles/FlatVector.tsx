import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {cameraX, getSheet, Prop, PROP_SIZE, PROPS} from '../shared/scene';
import {getPose} from '../shared/walk';
import {makeView, onScreen, View2D} from '../shared/view2d';
import {Sheet2D, Worker2D, WorkerPalette} from '../shared/Worker2D';
import {hash2} from '../shared/random';

const PAL: WorkerPalette = {
  skin: '#f6c7a3',
  skinShade: '#e0a988',
  hair: '#2a2440',
  shirt: '#9fd0ff',
  shirtShade: '#7aaee6',
  tie: '#e8414b',
  trousers: '#33406e',
  trousersShade: '#262f55',
  shoes: '#1a1d33',
  paper: '#ffffff',
  paperEdge: '#d5dcf0',
};

const FlatProp: React.FC<{p: Prop; v: View2D; t: number}> = ({p, v, t}) => {
  const z = PROP_SIZE[p.type];
  if (!onScreen(v, p.x, z.w)) return null;
  const k = v.scale;
  switch (p.type) {
    case 'window': {
      // big window with a skyline (parallax) and the moon
      const w = z.w * 1.25 * k;
      const h = 1.75 * k;
      const x0 = v.sx(p.x) - w / 2;
      const y0 = v.sy(2.55);
      const clip = `win${p.id}`;
      const par = (v.camX - p.x) * k * 0.55; // background moves slower
      const bld = Array.from({length: 14}, (_, i) => {
        const bw = 50 + hash2(i, p.id, 2) * 70;
        const bh = 140 + hash2(i, p.id, 3) * 330;
        return {x: x0 - 200 + i * 85 + par, w: bw, h: bh, i};
      });
      return (
        <g>
          <rect x={x0 + 18} y={y0 + 24} width={w} height={h} fill="#18203d" opacity={0.5} />
          <clipPath id={clip}>
            <rect x={x0} y={y0} width={w} height={h} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            <rect x={x0} y={y0} width={w} height={h} fill="url(#sky)" />
            <circle cx={x0 + w * 0.7 + par * 0.4} cy={y0 + h * 0.24} r={110} fill="#fff7d6" opacity={0.12} />
            <circle cx={x0 + w * 0.7 + par * 0.4} cy={y0 + h * 0.24} r={54} fill="#fff3c2" />
            <circle cx={x0 + w * 0.7 + par * 0.4 + 18} cy={y0 + h * 0.24 - 10} r={10} fill="#f0e2a8" />
            {bld.map((b) => (
              <g key={b.i}>
                <rect x={b.x} y={y0 + h - b.h * 0.6} width={b.w} height={b.h} fill={b.i % 2 ? '#2a3561' : '#222c52'} />
                {Array.from({length: 12}, (_, j) =>
                  hash2(b.i, j, 9) > 0.55 ? (
                    <rect key={j} x={b.x + 10 + (j % 3) * (b.w / 3.4)} y={y0 + h - b.h * 0.6 + 16 + Math.floor(j / 3) * 34} width={10} height={14} fill="#ffd36e" opacity={0.85} />
                  ) : null,
                )}
              </g>
            ))}
          </g>
          <rect x={x0} y={y0} width={w} height={h} fill="none" stroke="#e5ebff" strokeWidth={16} />
          <rect x={x0 + w / 2 - 6} y={y0} width={12} height={h} fill="#e5ebff" />
          <rect x={x0 - 24} y={y0 + h} width={w + 48} height={18} fill="#cdd6f5" />
        </g>
      );
    }
    case 'desk': {
      const x0 = v.sx(p.x - z.w / 2);
      const w = z.w * k;
      const top = v.sy(0.74);
      const mx = x0 + w * 0.3;
      return (
        <g>
          <path d={`M${x0 + 10} ${v.floorY} h${w} l60 50 h${-w} Z`} fill="#141a33" opacity={0.35} />
          <rect x={x0 + 20} y={top} width={20} height={v.floorY - top} fill="#3a2f5a" />
          <rect x={x0 + w - 40} y={top} width={20} height={v.floorY - top} fill="#3a2f5a" />
          <rect x={x0 + w * 0.55} y={top + 20} width={w * 0.38} height={v.floorY - top - 20} fill="#4a3d70" />
          <rect x={x0 + w * 0.6} y={top + 50} width={w * 0.28} height={6} fill="#5b4d85" />
          <rect x={x0} y={top - 4} width={w} height={22} fill="#6b5aa0" />
          <rect x={x0} y={top + 14} width={w} height={6} fill="#4f4280" />
          <rect x={mx} y={top - 0.44 * k} width={0.55 * k} height={0.36 * k} rx={10} fill="#1d2343" />
          <rect x={mx + 12} y={top - 0.44 * k + 12} width={0.55 * k - 24} height={0.36 * k - 24} rx={4} fill="#58e0d0" />
          <rect x={mx + 12} y={top - 0.44 * k + 12} width={(0.55 * k - 24) * 0.45} height={0.36 * k - 24} fill="#7af0e2" />
          <rect x={mx + 0.24 * k} y={top - 0.08 * k} width={0.07 * k} height={0.08 * k} fill="#1d2343" />
          <rect x={x0 + 40} y={top - 50} width={36} height={46} rx={6} fill="#ffb86b" />
        </g>
      );
    }
    case 'whiteboard': {
      const x0 = v.sx(p.x - z.w / 2);
      const w = z.w * k;
      const h = z.h * k;
      const yb = v.sy(z.y);
      const bars = [0.3, 0.5, 0.45, 0.75, 0.9];
      return (
        <g>
          <rect x={x0 + 14} y={yb - h + 18} width={w} height={h} fill="#18203d" opacity={0.4} />
          <rect x={x0} y={yb - h} width={w} height={h} rx={8} fill="#eef2ff" />
          {bars.map((b, i) => (
            <rect key={i} x={x0 + w * (0.12 + i * 0.16)} y={yb - 20 - (h - 50) * b} width={w * 0.1} height={(h - 50) * b} rx={4} fill={['#7aa7ff', '#58e0d0', '#ffb86b', '#e8414b', '#9f86ff'][i]} />
          ))}
          <rect x={x0 + w * 0.3} y={yb} width={w * 0.4} height={12} fill="#cdd6f5" />
        </g>
      );
    }
    case 'plant': {
      const cx = v.sx(p.x);
      const yb = v.floorY;
      return (
        <g>
          <ellipse cx={cx + 30} cy={yb + 10} rx={110} ry={16} fill="#141a33" opacity={0.35} />
          {[-0.55, -0.25, 0.05, 0.35, 0.6].map((a, i) => {
            const lx = cx + Math.sin(a) * 0.22 * k;
            const ly = yb - 0.62 * k - Math.cos(a) * 0.18 * k;
            return <ellipse key={i} cx={lx} cy={ly} rx={0.085 * k} ry={0.27 * k} transform={`rotate(${a * 57 + Math.sin(t * 2 + i) * 2} ${lx} ${ly})`} fill={i % 2 ? '#3fbf8f' : '#2e9c76'} />;
          })}
          <path d={`M${cx - 0.17 * k} ${yb - 0.42 * k} h${0.34 * k} l${-0.04 * k} ${0.42 * k} h${-0.26 * k} Z`} fill="#f08a5d" />
          <path d={`M${cx} ${yb - 0.42 * k} h${0.17 * k} l${-0.04 * k} ${0.42 * k} h${-0.13 * k} Z`} fill="#d9724a" />
        </g>
      );
    }
    case 'clock': {
      const cx = v.sx(p.x);
      const cy = v.sy(z.y + z.h / 2);
      const r = (z.h * k) / 2;
      const m = t * 4;
      return (
        <g>
          <circle cx={cx + 8} cy={cy + 10} r={r} fill="#18203d" opacity={0.4} />
          <circle cx={cx} cy={cy} r={r} fill="#eef2ff" />
          <circle cx={cx} cy={cy} r={r * 0.82} fill="#ffffff" />
          <line x1={cx} y1={cy} x2={cx + Math.sin(m) * r * 0.65} y2={cy - Math.cos(m) * r * 0.65} stroke="#33406e" strokeWidth={6} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx + r * 0.42} y2={cy} stroke="#e8414b" strokeWidth={8} strokeLinecap="round" />
        </g>
      );
    }
    case 'cooler': {
      const cx = v.sx(p.x);
      const yb = v.floorY;
      return (
        <g>
          <ellipse cx={cx + 30} cy={yb + 10} rx={100} ry={14} fill="#141a33" opacity={0.35} />
          <rect x={cx - 0.16 * k} y={yb - 0.85 * k} width={0.32 * k} height={0.85 * k} rx={12} fill="#e5ebff" />
          <rect x={cx} y={yb - 0.85 * k} width={0.16 * k} height={0.85 * k} rx={12} fill="#cdd6f5" />
          <rect x={cx - 0.13 * k} y={yb - 1.25 * k} width={0.26 * k} height={0.42 * k} rx={34} fill="#7aa7ff" opacity={0.9} />
          <rect x={cx - 0.08 * k} y={yb - 1.2 * k} width={0.06 * k} height={0.3 * k} rx={10} fill="#b9d0ff" />
          <rect x={cx - 0.05 * k} y={yb - 0.62 * k} width={0.1 * k} height={0.05 * k} fill="#e8414b" />
        </g>
      );
    }
  }
};

export const FlatVector: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const v = makeView(cameraX(t), 400, 1500);
  const pose = getPose(t);
  const sheet = getSheet(t);
  const ceil = v.sy(3.0);

  // ceiling lamps every 1.9 m
  const lamps = [];
  for (let i = Math.floor((v.camX - 2.5) / 1.9); i <= Math.ceil((v.camX + 2.5) / 1.9); i++) {
    const x = v.sx(i * 1.9 + 0.6);
    lamps.push(
      <g key={i}>
        <path d={`M${x - 60} ${ceil + 150} L${x + 60} ${ceil + 150} L${x + 330} ${v.floorY} L${x - 330} ${v.floorY} Z`} fill="url(#cone)" />
        <ellipse cx={x} cy={v.floorY + 30} rx={330} ry={40} fill="#ffe3a3" opacity={0.08} />
        <rect x={x - 3} y={ceil} width={6} height={110} fill="#141a33" />
        <path d={`M${x - 70} ${ceil + 150} Q${x} ${ceil + 60} ${x + 70} ${ceil + 150} Z`} fill="#ffcf6e" />
        <path d={`M${x - 70} ${ceil + 150} Q${x} ${ceil + 60} ${x} ${ceil + 100} L${x} ${ceil + 150} Z`} fill="#f2b84f" />
        <ellipse cx={x} cy={ceil + 150} rx={40} ry={8} fill="#fff6d8" />
      </g>,
    );
  }

  const ss = v.s(sheet);
  // motion relative to the tracking camera (what the viewer sees), opposite direction, screen space
  const rvx = sheet.vx - 1.2;
  const sp = Math.hypot(rvx, sheet.vy) || 1;
  const dir = {x: -rvx / sp, y: sheet.vy / sp};

  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}>
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f2a52" />
            <stop offset="1" stopColor="#3a4a80" />
          </linearGradient>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#141c3d" />
            <stop offset="0.6" stopColor="#3b3f7d" />
            <stop offset="1" stopColor="#7a5c9a" />
          </linearGradient>
          <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe3a3" stopOpacity={0.32} />
            <stop offset="1" stopColor="#ffe3a3" stopOpacity={0.02} />
          </linearGradient>
          <filter id="blur10">
            <feGaussianBlur stdDeviation="10" />
          </filter>
        </defs>
        <rect width={1080} height={1920} fill="url(#wall)" />
        <rect y={0} width={1080} height={ceil} fill="#171f3d" />
        <rect y={v.floorY - 60} width={1080} height={60} fill="#2e3c6e" />
        <rect y={v.floorY} width={1080} height={1920 - v.floorY} fill="#232c55" />
        {Array.from({length: 12}, (_, i) => {
          const wx = Math.floor(v.camX) - 4 + i;
          return <path key={i} d={`M${v.sx(wx)} ${v.floorY} l${-160} ${420}`} stroke="#1e2649" strokeWidth={6} />;
        })}
        {PROPS.map((p) => (
          <FlatProp key={p.id} p={p} v={v} t={t} />
        ))}
        {lamps}
        {/* soft shadow under the worker */}
        <ellipse cx={v.sx(pose.x) + 20} cy={v.floorY + 10} rx={170} ry={22} fill="#0e1328" opacity={0.45} filter="url(#blur10)" />
        <Worker2D pose={pose} view={v} pal={PAL} face="comic" />
        {sheet.loose && (
          <g>
            {[-1, 0, 1].map((i) => {
              const nx = -dir.y;
              const ny = dir.x;
              const a = {x: ss.x + dir.x * 75 + nx * i * 26, y: ss.y + dir.y * 75 + ny * i * 26};
              const len = 70 + (i === 0 ? 50 : 0);
              return <line key={i} x1={a.x} y1={a.y} x2={a.x + dir.x * len} y2={a.y + dir.y * len} stroke="#e5ebff" strokeWidth={6} strokeLinecap="round" opacity={0.75} />;
            })}
            <Sheet2D x={ss.x} y={ss.y} rot={sheet.rot} tumble={sheet.tumble} w={120} fill="#ffffff" lines="#9fb3e6" />
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
