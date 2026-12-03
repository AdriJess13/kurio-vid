import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {cameraX, getSheet, PROP_SIZE, PROPS, sheetTrail} from '../shared/scene';
import {getPose} from '../shared/walk';
import {makeView, onScreen, smoothD} from '../shared/view2d';
import {propStrokes} from '../shared/propPaths';
import {workerLines} from '../shared/workerLines';

const hair = {stroke: '#fff', strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};

export const MinimalLine: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const v = makeView(cameraX(t), 400, 1380);
  const pose = getPose(t);
  const sheet = getSheet(t);
  const wl = workerLines(pose, v);
  const hip = v.s(pose.hip);
  const trail = sheetTrail(t, 1 / 30).map(v.s);

  // pins: rows of tiny pins on a world grid; they ripple as the worker passes
  const pins: React.ReactNode[] = [];
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const spacing = 0.12;
    const y0 = 1530 + r * 90;
    const startX = Math.floor((v.camX - 1.6) / spacing);
    for (let i = startX; i < startX + 28; i++) {
      const wx = i * spacing + (r % 2) * spacing * 0.5;
      const x = v.sx(wx);
      if (x < -10 || x > 1090) continue;
      const d = wx - pose.x; // distance to worker (m)
      const env = Math.exp(-(d * d) / 0.35);
      const wave = Math.sin(d * 14 - t * 12 - r * 0.6) * env;
      const tilt = wave * 0.7;
      const len = 26 + 22 * env;
      const tx = x + Math.sin(tilt) * len;
      const ty = y0 - Math.cos(tilt) * len;
      pins.push(
        <g key={`${r}-${i}`} opacity={0.35 + 0.65 * env}>
          <line x1={x} y1={y0} x2={tx} y2={ty} {...hair} strokeWidth={1.5} />
          <circle cx={tx} cy={ty} r={4 + env * 2} fill="#fff" />
        </g>,
      );
    }
  }

  // rotating rings around joints
  const rings = wl.joints.map((j, i) => {
    const r = 18 + (i % 3) * 5;
    const rot = (t * (i % 2 ? 140 : -110) + i * 40) % 360;
    return (
      <g key={i} transform={`rotate(${rot} ${j.x} ${j.y})`}>
        <circle cx={j.x} cy={j.y} r={r} {...hair} strokeWidth={1.2} strokeDasharray={`${r * 1.6} ${r * 0.5} 3 ${r * 0.5}`} opacity={0.75} />
      </g>
    );
  });

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <svg width={1080} height={1920}>
        <defs>
          <filter id="glowW" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="8" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* big faint construction circles behind him */}
        <g opacity={0.16}>
          <circle cx={hip.x} cy={hip.y} r={520} {...hair} strokeWidth={1.2} />
          <circle cx={hip.x} cy={hip.y} r={380} {...hair} strokeWidth={1.2} strokeDasharray="4 10" transform={`rotate(${t * 20} ${hip.x} ${hip.y})`} />
          <circle cx={hip.x} cy={hip.y - 300} r={250} {...hair} strokeWidth={1.2} />
          <circle cx={hip.x + 140} cy={hip.y + 60} r={160} {...hair} strokeWidth={1.2} />
          <line x1={hip.x - 600} y1={hip.y} x2={hip.x + 600} y2={hip.y} {...hair} strokeWidth={1} />
          <line x1={hip.x} y1={hip.y - 700} x2={hip.x} y2={hip.y + 500} {...hair} strokeWidth={1} />
          <line x1={hip.x - 500} y1={hip.y - 500} x2={hip.x + 500} y2={hip.y + 500} {...hair} strokeWidth={1} strokeDasharray="2 8" />
        </g>
        {/* office in hairlines */}
        <g opacity={0.5}>
          <line x1={0} y1={v.floorY} x2={1080} y2={v.floorY} {...hair} strokeWidth={1.5} />
          <line x1={0} y1={v.sy(2.8)} x2={1080} y2={v.sy(2.8)} {...hair} strokeWidth={1} />
          {PROPS.filter((p) => onScreen(v, p.x, PROP_SIZE[p.type].w / 2)).map((p) =>
            propStrokes(p, v, t).map((s, i) => <path key={`${p.id}-${i}`} d={s.d} {...hair} strokeWidth={s.accent ? 1 : 1.6} opacity={s.accent ? 0.6 : 1} />),
          )}
        </g>
        <text x={80} y={180} fill="#fff" opacity={0.7} fontFamily="Helvetica, Arial, sans-serif" fontSize={28} letterSpacing={10}>
          OFFICE / WALK CYCLE
        </text>
        <text x={80} y={220} fill="#fff" opacity={0.4} fontFamily="Helvetica, Arial, sans-serif" fontSize={22} letterSpacing={6}>
          {`T ${t.toFixed(2)}s   STEP ${String(pose.steps).padStart(2, '0')}`}
        </text>
        {pins}
        {/* worker */}
        <g>
          <path d={wl.farArm} {...hair} opacity={0.45} />
          <path d={wl.farLeg} {...hair} opacity={0.45} />
          <path d={wl.nearLeg} {...hair} strokeWidth={2.5} />
          <path d={wl.torso} {...hair} strokeWidth={2.5} />
          <path d={wl.tie} {...hair} strokeWidth={1.5} />
          <path d={wl.neck} {...hair} />
          <circle cx={wl.head.x} cy={wl.head.y} r={wl.hr} {...hair} strokeWidth={2.5} />
          <path d={wl.papers} {...hair} strokeWidth={2} />
          <path d={wl.nearArm} {...hair} strokeWidth={2.5} />
          {wl.joints.map((j, i) => (
            <circle key={i} cx={j.x} cy={j.y} r={6} fill="#fff" />
          ))}
          {rings}
        </g>
        {/* the loose sheet glows, with a dashed path */}
        {trail.length > 1 && <path d={smoothD(trail)} {...hair} strokeWidth={1.5} strokeDasharray="10 10" opacity={0.8} />}
        {sheet.loose && (
          <g filter="url(#glowW)" transform={`translate(${v.sx(sheet.x)} ${v.sy(sheet.y)}) rotate(${(-sheet.rot * 180) / Math.PI}) scale(1 ${Math.max(0.15, Math.abs(sheet.tumble))})`}>
            <rect x={-60} y={-42} width={120} height={84} fill="#fff" fillOpacity={0.85} stroke="#fff" strokeWidth={2} />
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
