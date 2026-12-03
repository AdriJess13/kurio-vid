import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {cameraX, getSheet, Prop, PROP_SIZE, PROPS} from '../shared/scene';
import {getPose} from '../shared/walk';
import {makeView, onScreen, View2D} from '../shared/view2d';
import {Sheet2D, Worker2D} from '../shared/Worker2D';

/** Neutral reference version of the base scene (plain 2D). */
const PropBase: React.FC<{p: Prop; v: View2D; t: number}> = ({p, v, t}) => {
  const z = PROP_SIZE[p.type];
  if (!onScreen(v, p.x, z.w / 2)) return null;
  const k = v.scale;
  const x0 = v.sx(p.x - z.w / 2);
  const yb = v.sy(z.y);
  const w = z.w * k;
  const h = z.h * k;
  switch (p.type) {
    case 'window':
      return (
        <g>
          <rect x={x0} y={yb - h} width={w} height={h} fill="#a9d6f2" stroke="#e9edf2" strokeWidth={18} />
          <line x1={x0 + w / 2} x2={x0 + w / 2} y1={yb - h} y2={yb} stroke="#e9edf2" strokeWidth={10} />
          <line x1={x0} x2={x0 + w} y1={yb - h / 2} y2={yb - h / 2} stroke="#e9edf2" strokeWidth={10} />
        </g>
      );
    case 'whiteboard': {
      const bars = [0.3, 0.5, 0.45, 0.75, 0.9];
      return (
        <g>
          <rect x={x0} y={yb - h} width={w} height={h} fill="#fff" stroke="#9aa3ad" strokeWidth={10} rx={6} />
          {bars.map((b, i) => (
            <rect key={i} x={x0 + w * (0.15 + i * 0.15)} y={yb - h * 0.12 - h * 0.7 * b} width={w * 0.09} height={h * 0.7 * b} fill={['#4e8fe0', '#58b37a', '#f2b33d', '#e0634e', '#8a62d6'][i]} />
          ))}
          <polyline points={bars.map((b, i) => `${x0 + w * (0.195 + i * 0.15)},${yb - h * 0.2 - h * 0.7 * b}`).join(' ')} fill="none" stroke="#333" strokeWidth={5} />
        </g>
      );
    }
    case 'desk': {
      const top = yb - h;
      return (
        <g>
          <rect x={x0} y={top} width={w} height={0.05 * k} fill="#b07a4a" />
          <rect x={x0 + 0.06 * k} y={top} width={0.05 * k} height={h} fill="#8a5d37" />
          <rect x={x0 + w - 0.11 * k} y={top} width={0.05 * k} height={h} fill="#8a5d37" />
          <rect x={x0 + w * 0.3} y={top - 0.42 * k} width={0.55 * k} height={0.36 * k} rx={8} fill="#2c2f36" />
          <rect x={x0 + w * 0.3 + 10} y={top - 0.42 * k + 10} width={0.55 * k - 20} height={0.36 * k - 20} fill="#5fb8f0" />
          <rect x={x0 + w * 0.3 + 0.24 * k} y={top - 0.06 * k} width={0.07 * k} height={0.06 * k} fill="#2c2f36" />
        </g>
      );
    }
    case 'plant':
      return (
        <g>
          {[-0.5, -0.2, 0.15, 0.45, 0].map((a, i) => (
            <ellipse key={i} cx={v.sx(p.x) + Math.sin(a) * 0.25 * k} cy={yb - 0.65 * k - Math.cos(a) * 0.2 * k} rx={0.08 * k} ry={0.26 * k} transform={`rotate(${a * 57} ${v.sx(p.x) + Math.sin(a) * 0.25 * k} ${yb - 0.65 * k - Math.cos(a) * 0.2 * k})`} fill={i % 2 ? '#3f9a54' : '#2f7d43'} />
          ))}
          <path d={`M${v.sx(p.x) - 0.17 * k} ${yb - 0.42 * k} h${0.34 * k} l${-0.04 * k} ${0.42 * k} h${-0.26 * k} Z`} fill="#c8693f" />
        </g>
      );
    case 'clock': {
      const cx = v.sx(p.x);
      const cy = yb - h / 2;
      const r = h / 2;
      const m = t * 40; // fast-ticking minute hand, deterministic
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill="#fff" stroke="#333" strokeWidth={10} />
          <line x1={cx} y1={cy} x2={cx + Math.sin(m * 0.0175 * 6) * r * 0.75} y2={cy - Math.cos(m * 0.0175 * 6) * r * 0.75} stroke="#333" strokeWidth={6} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx + r * 0.45} y2={cy} stroke="#333" strokeWidth={8} strokeLinecap="round" />
        </g>
      );
    }
    case 'cooler': {
      const cx = v.sx(p.x);
      return (
        <g>
          <rect x={cx - 0.16 * k} y={yb - 0.85 * k} width={0.32 * k} height={0.85 * k} rx={10} fill="#e6e9ee" />
          <rect x={cx - 0.13 * k} y={yb - 1.25 * k} width={0.26 * k} height={0.42 * k} rx={30} fill="#9fd3f5" opacity={0.85} />
          <rect x={cx - 0.05 * k} y={yb - 0.6 * k} width={0.1 * k} height={0.05 * k} fill="#4a7bd1" />
        </g>
      );
    }
  }
};

export const Base: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const v = makeView(cameraX(t));
  const pose = getPose(t);
  const sheet = getSheet(t);
  return (
    <AbsoluteFill style={{background: '#efe7da'}}>
      <svg width={1080} height={1920}>
        <rect x={0} y={v.floorY} width={1080} height={1920 - v.floorY} fill="#b9a58a" />
        <rect x={0} y={v.floorY - 0.12 * v.scale} width={1080} height={0.12 * v.scale} fill="#d9cdb8" />
        {PROPS.map((p) => (
          <PropBase key={p.id} p={p} v={v} t={t} />
        ))}
        <ellipse cx={v.sx(pose.x)} cy={v.floorY + 6} rx={0.45 * v.scale} ry={18} fill="rgba(0,0,0,0.15)" />
        <Worker2D pose={pose} view={v} />
        {sheet.loose && <Sheet2D {...v.s(sheet)} rot={sheet.rot} tumble={sheet.tumble} w={0.3 * v.scale} fill="#fff" stroke="#bbb" sw={2} lines="#9aa" />}
      </svg>
    </AbsoluteFill>
  );
};
