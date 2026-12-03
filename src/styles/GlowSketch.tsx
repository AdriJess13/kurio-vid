import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {cameraX, getSheet, PROP_SIZE, PROPS, sheetTrail} from '../shared/scene';
import {getPose} from '../shared/walk';
import {makeView, onScreen, smoothD} from '../shared/view2d';
import {propStrokes} from '../shared/propPaths';
import {workerLines} from '../shared/workerLines';

const GOLD = '#ffc54d';
const AMBER = '#ff9a2e';
const PALE = '#fff1c4';

/** Dotted golden stroke props */
const dots = (w: number, gap: number) => ({
  stroke: GOLD,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  strokeDasharray: `0.1 ${gap}`,
  fill: 'none',
});

export const GlowSketch: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const v = makeView(cameraX(t), 400, 1420);
  const pose = getPose(t);
  const sheet = getSheet(t);
  const wl = workerLines(pose, v);
  const fx = v.sx(pose.x);
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);

  const scene = (
    <g>
      {/* floor: dotted line + perspective dotted rows */}
      <path d={`M0 ${v.floorY} H1080`} {...dots(6, 16)} />
      {[1, 2, 3].map((i) => (
        <path key={i} d={`M0 ${v.floorY + i * i * 34} H1080`} {...dots(4, 22 + i * 6)} opacity={0.55 - i * 0.12} strokeDashoffset={-(v.camX * 400 * (1 + i * 0.35)) % (22 + i * 6)} />
      ))}
      {/* ceiling line */}
      <path d={`M0 ${v.sy(2.75)} H1080`} {...dots(5, 18)} opacity={0.6} />
      {PROPS.filter((p) => onScreen(v, p.x, PROP_SIZE[p.type].w / 2)).map((p) =>
        propStrokes(p, v, t).map((s, i) => (
          <path key={`${p.id}-${i}`} d={s.d} {...dots(s.accent ? 5 : 7, s.accent ? 11 : 14)} stroke={s.accent ? AMBER : GOLD} />
        )),
      )}
    </g>
  );

  const trail = sheetTrail(t, 1 / 30).map(v.s);

  const worker = (
    <g>
      <path d={wl.farArm} {...dots(8, 12)} opacity={0.55} />
      <path d={wl.farLeg} {...dots(8, 12)} opacity={0.55} />
      <path d={wl.nearLeg} {...dots(9, 12)} />
      <path d={wl.torso} {...dots(9, 12)} />
      <path d={wl.tie} {...dots(6, 9)} stroke={AMBER} />
      <path d={wl.neck} {...dots(8, 10)} />
      <circle cx={wl.head.x} cy={wl.head.y} r={wl.hr} {...dots(9, 11)} />
      <circle cx={wl.head.x + wl.hr * 0.5} cy={wl.head.y - wl.hr * 0.1} r={5} fill={PALE} />
      <path d={wl.papers} {...dots(7, 9)} stroke={PALE} />
      <path d={wl.nearArm} {...dots(9, 12)} />
    </g>
  );

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <svg width={1080} height={1920}>
        <defs>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b1" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="b2" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="28" result="b3" />
            <feMerge>
              <feMergeNode in="b3" />
              <feMergeNode in="b2" />
              <feMergeNode in="b1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={PALE} stopOpacity={0.5} />
            <stop offset="0.7" stopColor={GOLD} stopOpacity={0.12} />
            <stop offset="1" stopColor={GOLD} stopOpacity={0.22} />
          </linearGradient>
          <radialGradient id="ring" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0.55" stopColor={GOLD} stopOpacity={0} />
            <stop offset="0.8" stopColor={GOLD} stopOpacity={0.55} />
            <stop offset="0.9" stopColor={PALE} stopOpacity={0.9} />
            <stop offset="1" stopColor={GOLD} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={GOLD} stopOpacity={0.35} />
            <stop offset="1" stopColor={GOLD} stopOpacity={0} />
          </radialGradient>
          <filter id="soft">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        {/* spotlight beam following the worker */}
        <g filter="url(#soft)">
          <path d={`M${fx - 50} -20 L${fx + 50} -20 L${fx + 300} ${v.floorY} L${fx - 300} ${v.floorY} Z`} fill="url(#beam)" />
        </g>
        <ellipse cx={fx} cy={v.floorY + 6} rx={420} ry={90} fill="url(#pool)" />

        <g filter="url(#glow)">
          {scene}
          {/* glowing ring under his feet */}
          <ellipse cx={fx} cy={v.floorY + 4} rx={230 + pulse * 12} ry={44 + pulse * 3} fill="url(#ring)" />
          <ellipse cx={fx} cy={v.floorY + 4} rx={250 + pulse * 12} ry={50 + pulse * 3} {...dots(5, 12)} stroke={PALE} strokeDashoffset={t * 60} />
          {worker}
          {trail.length > 1 && <path d={smoothD(trail)} {...dots(5, 14)} stroke={PALE} opacity={0.8} />}
          {sheet.loose && (
            <g transform={`translate(${v.sx(sheet.x)} ${v.sy(sheet.y)}) rotate(${(-sheet.rot * 180) / Math.PI}) scale(1 ${Math.max(0.15, Math.abs(sheet.tumble))})`}>
              <rect x={-60} y={-42} width={120} height={84} {...dots(7, 10)} stroke={PALE} />
              <path d="M-38 -14 h76 M-38 8 h50" {...dots(5, 9)} stroke={PALE} />
            </g>
          )}
          {/* OFFICE label */}
          <text x={540} y={170} textAnchor="middle" fill="none" stroke={GOLD} strokeWidth={3} fontFamily="Helvetica, Arial, sans-serif" fontWeight={700} fontSize={64} letterSpacing={28}>
            OFFICE
          </text>
          <path d="M380 200 H700" {...dots(4, 10)} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
