import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {SLIP_T} from '../shared/constants';
import {cameraX, getSheet, PROP_SIZE, PROPS, sheetTrail} from '../shared/scene';
import {getPose, Pose, stackSheet, V2} from '../shared/walk';
import {makeView, onScreen, smooth, smoothD, View2D} from '../shared/view2d';
import {seededList} from '../shared/random';
import {chalkFont} from '../shared/fonts';

const BX0 = 46;
const BY0 = 70;
const BX1 = 1034;
const BY1 = 1690;
const WHITE = '#f3f1e7';
const YELLOW = '#f3e27a';
const PINK = '#f2a0b4';
const BLUE = '#9fd2f0';

const SMUDGES = seededList(17, 40);

/** A line drawn twice with small fixed offsets so it reads as hand-drawn chalk. */
const CL: React.FC<{a: V2; b: V2; c?: string; w?: number; seed?: number}> = ({a, b, c = WHITE, w = 7, seed = 0}) => {
  const j = (i: number) => (SMUDGES[(seed * 3 + i) % 40] - 0.5) * 5;
  return (
    <>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} strokeWidth={w} strokeLinecap="round" />
      <line x1={a.x + j(0)} y1={a.y + j(1)} x2={b.x + j(2)} y2={b.y + j(3)} stroke={c} strokeWidth={w * 0.45} strokeLinecap="round" opacity={0.7} />
    </>
  );
};

const Rect: React.FC<{x: number; y: number; w: number; h: number; c?: string; sw?: number; seed?: number}> = ({x, y, w, h, c = WHITE, sw = 6, seed = 0}) => (
  <>
    <CL a={{x, y}} b={{x: x + w, y}} c={c} w={sw} seed={seed} />
    <CL a={{x: x + w, y}} b={{x: x + w, y: y + h}} c={c} w={sw} seed={seed + 1} />
    <CL a={{x: x + w, y: y + h}} b={{x, y: y + h}} c={c} w={sw} seed={seed + 2} />
    <CL a={{x, y: y + h}} b={{x, y}} c={c} w={sw} seed={seed + 3} />
  </>
);

const ChalkProp: React.FC<{p: (typeof PROPS)[number]; v: View2D; t: number}> = ({p, v, t}) => {
  const z = PROP_SIZE[p.type];
  if (!onScreen(v, p.x, z.w / 2)) return null;
  const k = v.scale;
  const x0 = v.sx(p.x - z.w / 2);
  const yb = v.sy(z.y);
  const w = z.w * k;
  const h = z.h * k;
  const s = p.id * 5;
  switch (p.type) {
    case 'desk': {
      const top = v.sy(0.74);
      const mx = x0 + w * 0.3;
      return (
        <g>
          <CL a={{x: x0, y: top}} b={{x: x0 + w, y: top}} seed={s} w={8} />
          <CL a={{x: x0 + 20, y: top}} b={{x: x0 + 14, y: v.floorY}} seed={s + 1} />
          <CL a={{x: x0 + w - 20, y: top}} b={{x: x0 + w - 14, y: v.floorY}} seed={s + 2} />
          <Rect x={mx} y={top - 0.42 * k} w={0.55 * k} h={0.34 * k} seed={s + 3} c={BLUE} />
          <CL a={{x: mx + 0.27 * k, y: top - 0.08 * k}} b={{x: mx + 0.27 * k, y: top}} seed={s + 4} c={BLUE} />
          {[0, 1, 2].map((i) => (
            <CL key={i} a={{x: mx + 22, y: top - 0.34 * k + i * 26}} b={{x: mx + 22 + (i === 1 ? 70 : 130), y: top - 0.34 * k + i * 26}} w={4} seed={s + 5 + i} c={BLUE} />
          ))}
        </g>
      );
    }
    case 'window':
      return (
        <g>
          <Rect x={x0} y={yb - h} w={w} h={h} seed={s} sw={8} />
          <CL a={{x: x0 + w / 2, y: yb - h}} b={{x: x0 + w / 2, y: yb}} seed={s + 4} />
          <CL a={{x: x0, y: yb - h / 2}} b={{x: x0 + w, y: yb - h / 2}} seed={s + 5} />
          {/* sun and clouds doodle */}
          <circle cx={x0 + w * 0.74} cy={yb - h * 0.76} r={34} stroke={YELLOW} strokeWidth={6} fill="none" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <CL key={i} a={{x: x0 + w * 0.74 + Math.cos(i * 0.785) * 46, y: yb - h * 0.76 + Math.sin(i * 0.785) * 46}} b={{x: x0 + w * 0.74 + Math.cos(i * 0.785) * 60, y: yb - h * 0.76 + Math.sin(i * 0.785) * 60}} c={YELLOW} w={4} seed={i} />
          ))}
          <path d={`M${x0 + 40} ${yb - h * 0.25} q20 -30 45 -8 q20 -30 50 0 q25 0 18 18 h-110 Z`} stroke={WHITE} strokeWidth={5} fill="none" />
        </g>
      );
    case 'whiteboard': {
      const bars = [0.3, 0.5, 0.45, 0.75, 0.9];
      return (
        <g>
          <Rect x={x0} y={yb - h} w={w} h={h} seed={s} sw={7} />
          {bars.map((b, i) => (
            <Rect key={i} x={x0 + w * (0.12 + i * 0.16)} y={yb - 16 - (h - 40) * b} w={w * 0.1} h={(h - 40) * b} c={[BLUE, YELLOW, PINK, BLUE, YELLOW][i]} sw={4} seed={s + i * 4} />
          ))}
          <path d={smoothD(bars.map((b, i) => ({x: x0 + w * (0.17 + i * 0.16), y: yb - 40 - (h - 40) * b})))} stroke={WHITE} strokeWidth={5} fill="none" />
        </g>
      );
    }
    case 'plant': {
      const cx = v.sx(p.x);
      return (
        <g>
          <path d={`M${cx - 0.17 * k} ${yb - 0.42 * k} h${0.34 * k} l${-0.04 * k} ${0.42 * k} h${-0.26 * k} Z`} stroke={PINK} strokeWidth={6} fill="none" />
          {[-0.6, -0.3, 0, 0.3, 0.6].map((a, i) => (
            <path key={i} d={`M${cx} ${yb - 0.42 * k} q${a * 0.3 * k} ${-0.3 * k} ${a * 0.5 * k} ${-0.62 * k + Math.abs(a) * 0.25 * k} q${-a * 0.25 * k} ${0.2 * k} ${-a * 0.5 * k} ${0.62 * k - Math.abs(a) * 0.25 * k}`} stroke="#b8e6a0" strokeWidth={5} fill="none" />
          ))}
        </g>
      );
    }
    case 'clock': {
      const cx = v.sx(p.x);
      const cy = yb - h / 2;
      const m = t * 4;
      return (
        <g>
          <circle cx={cx} cy={cy} r={h / 2} stroke={WHITE} strokeWidth={7} fill="none" />
          <CL a={{x: cx, y: cy}} b={{x: cx + Math.sin(m) * h * 0.38, y: cy - Math.cos(m) * h * 0.38}} w={5} />
          <CL a={{x: cx, y: cy}} b={{x: cx + h * 0.25, y: cy}} w={6} />
        </g>
      );
    }
    case 'cooler': {
      const cx = v.sx(p.x);
      return (
        <g>
          <Rect x={cx - 0.16 * k} y={yb - 0.85 * k} w={0.32 * k} h={0.85 * k} seed={s} />
          <path d={`M${cx - 0.12 * k} ${yb - 0.86 * k} v${-0.3 * k} q0 ${-0.1 * k} ${0.12 * k} ${-0.1 * k} q${0.12 * k} 0 ${0.12 * k} ${0.1 * k} v${0.3 * k}`} stroke={BLUE} strokeWidth={6} fill="none" />
          <text x={cx} y={yb - 0.35 * k} fill={BLUE} fontFamily={chalkFont} fontSize={40} textAnchor="middle">
            H2O
          </text>
        </g>
      );
    }
  }
};

const ChalkWorker: React.FC<{pose: Pose; v: View2D}> = ({pose, v}) => {
  const S = v.s;
  const k = v.scale;
  const limbs = (a: V2[], c: string, w: number, seed: number) => (
    <>
      {a.slice(1).map((p, i) => (
        <CL key={i} a={S(a[i])} b={S(p)} c={c} w={w} seed={seed + i} />
      ))}
    </>
  );
  const leg = (l: Pose['nearLeg'], near: boolean, seed: number) => (
    <g opacity={near ? 1 : 0.6}>
      {limbs([l.hip, l.knee, l.ankle], WHITE, 9, seed)}
      <CL a={S(l.heel)} b={S(l.toe)} w={12} seed={seed + 3} />
    </g>
  );
  const arm = (a: Pose['farArm'], near: boolean, seed: number) => (
    <g opacity={near ? 1 : 0.6}>
      {limbs([a.shoulder, a.elbow, a.hand], WHITE, 8, seed)}
      <circle cx={S(a.hand).x} cy={S(a.hand).y} r={0.04 * k} stroke={WHITE} strokeWidth={5} fill="none" />
    </g>
  );
  const lean = pose.lean;
  const ax = {x: Math.sin(lean), y: Math.cos(lean)};
  const nx = {x: ax.y, y: -ax.x};
  const at = (up: number, fwd: number) => S({x: pose.hip.x + ax.x * up + nx.x * fwd, y: pose.hip.y + ax.y * up + nx.y * fwd});
  const head = S(pose.head);
  const hr = pose.headR * k;
  const st = pose.stack;
  return (
    <g>
      {arm(pose.farArm, false, 40)}
      {leg(pose.farLeg, false, 10)}
      {leg(pose.nearLeg, true, 20)}
      {/* torso outline */}
      <path d={smoothD([at(-0.03, -0.1), at(0.3, -0.13), at(0.54, -0.07)])} stroke={WHITE} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d={smoothD([at(-0.03, 0.11), at(0.36, 0.14), at(0.52, 0.1)])} stroke={WHITE} strokeWidth={8} fill="none" strokeLinecap="round" />
      <CL a={at(-0.03, -0.1)} b={at(-0.03, 0.11)} w={7} seed={33} />
      <CL a={at(0.02, -0.11)} b={at(0.02, 0.12)} w={5} seed={34} />
      {/* tie in pink chalk */}
      <path d={`M${at(0.5, 0.1).x} ${at(0.5, 0.1).y} L${at(0.2, 0.15).x} ${at(0.2, 0.15).y} L${at(0.15, 0.12).x} ${at(0.15, 0.12).y} L${at(0.2, 0.11).x} ${at(0.2, 0.11).y} Z`} stroke={PINK} strokeWidth={5} fill={PINK} fillOpacity={0.35} />
      {/* head */}
      <CL a={S(pose.neck)} b={at(0.5, 0.0)} w={7} />
      <circle cx={head.x} cy={head.y} r={hr} stroke={WHITE} strokeWidth={7} fill="none" />
      <path d={`M${head.x - hr} ${head.y} A${hr} ${hr} 0 0 1 ${head.x + hr * 0.8} ${head.y - hr * 0.6} M${head.x - hr * 0.8} ${head.y - hr * 0.3} l${hr * 0.4} ${-hr * 0.35} M${head.x - hr * 0.5} ${head.y - hr * 0.6} l${hr * 0.4} ${-hr * 0.25}`} stroke={YELLOW} strokeWidth={5} fill="none" />
      <circle cx={head.x + hr * 0.5} cy={head.y - hr * 0.1} r={5} fill={WHITE} />
      <path d={`M${head.x + hr * 0.25} ${head.y + hr * 0.45} q${hr * 0.25} ${hr * 0.18} ${hr * 0.5} 0`} stroke={WHITE} strokeWidth={4} fill="none" />
      {/* papers in yellow chalk */}
      {Array.from({length: st.count}, (_, i) => {
        const sp = S(stackSheet(st, i));
        return <CL key={i} a={{x: sp.x - (st.width * k) / 2, y: sp.y - i * 4}} b={{x: sp.x + (st.width * k) / 2, y: sp.y - i * 4}} c={YELLOW} w={5} seed={50 + i} />;
      })}
      {arm(pose.nearArm, true, 60)}
    </g>
  );
};

/** Text written on over time (a clip rect sweeps left to right). */
const Written: React.FC<{id: string; t: number; start: number; dur: number; x: number; y: number; size: number; color?: string; children: string; anchor?: 'start' | 'middle'; width: number}> = ({
  id,
  t,
  start,
  dur,
  x,
  y,
  size,
  color = WHITE,
  children,
  anchor = 'start',
  width,
}) => {
  const p = smooth(start, start + dur, t);
  if (p <= 0) return null;
  const left = anchor === 'middle' ? x - width / 2 : x;
  return (
    <g>
      <clipPath id={id}>
        <rect x={left - 10} y={y - size * 1.2} width={(width + 30) * p} height={size * 1.6} />
      </clipPath>
      <text x={x} y={y} fill={color} fontFamily={chalkFont} fontSize={size} textAnchor={anchor} clipPath={`url(#${id})`}>
        {children}
      </text>
    </g>
  );
};

export const ChalkBoard: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const v = makeView(cameraX(t), 360, 1330);
  const pose = getPose(t);
  const sheet = getSheet(t);
  const slipP = (a: number, d: number) => smooth(SLIP_T + a, SLIP_T + a + d, t);

  // arrow from "PAPERS" label to the stack
  const stackTop = v.s(stackSheet(pose.stack, pose.stack.count - 1));
  const label = {x: 830, y: 560};
  const tip = {x: stackTop.x + 40, y: stackTop.y - 34};
  const arrowP = smooth(1.5, 2.1, t);
  const arrowD = `M${label.x - 40} ${label.y + 20} Q${(label.x + tip.x) / 2 + 60} ${(label.y + tip.y) / 2 - 10} ${tip.x} ${tip.y}`;
  const ang = Math.atan2(tip.y - ((label.y + tip.y) / 2 - 10), tip.x - ((label.x + tip.x) / 2 + 60));

  const trail = sheetTrail(t, 1 / 30).map((p) => v.s(p));

  return (
    <AbsoluteFill style={{background: '#4a3020'}}>
      <svg width={1080} height={1920}>
        <defs>
          {/* rough chalk: displaced edges + grainy alpha */}
          <filter id="chalk" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
            <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="warp" />
            <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="rough" />
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="8" result="grain" />
            <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 1.75" result="grainA" />
            <feComposite in="rough" in2="grainA" operator="in" result="grained" />
            <feGaussianBlur in="grained" stdDeviation="0.6" />
          </filter>
          <filter id="smudge">
            <feGaussianBlur stdDeviation="40" />
          </filter>
          <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9a6236" />
            <stop offset="0.5" stopColor="#7d4b26" />
            <stop offset="1" stopColor="#6a3c1c" />
          </linearGradient>
          <radialGradient id="board" cx="0.5" cy="0.45" r="0.75">
            <stop offset="0" stopColor="#3f6b4c" />
            <stop offset="1" stopColor="#223d2b" />
          </radialGradient>
          <clipPath id="boardClip">
            <rect x={BX0} y={BY0} width={BX1 - BX0} height={BY1 - BY0} />
          </clipPath>
        </defs>

        {/* wooden frame */}
        <rect x={BX0 - 40} y={BY0 - 40} width={BX1 - BX0 + 80} height={BY1 - BY0 + 80} rx={10} fill="url(#wood)" />
        {[...Array(9)].map((_, i) => (
          <line key={i} x1={BX0 - 40} x2={BX1 + 40} y1={BY0 - 34 + i * 4} y2={BY0 - 34 + i * 4 + (i % 3)} stroke="#5d3518" strokeWidth={1.5} opacity={0.5} />
        ))}
        <rect x={BX0} y={BY0} width={BX1 - BX0} height={BY1 - BY0} fill="url(#board)" />
        {/* old eraser smudges */}
        <g filter="url(#smudge)" clipPath="url(#boardClip)" opacity={0.12}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <ellipse key={i} cx={BX0 + SMUDGES[i] * 980} cy={BY0 + SMUDGES[i + 6] * 1600} rx={160 + SMUDGES[i + 12] * 160} ry={60 + SMUDGES[i + 18] * 60} fill="#fff" />
          ))}
        </g>

        <g filter="url(#chalk)" clipPath="url(#boardClip)">
          {/* floor */}
          <CL a={{x: BX0 + 10, y: v.floorY}} b={{x: BX1 - 10, y: v.floorY}} w={8} seed={2} />
          {Array.from({length: 14}, (_, i) => {
            const wx = Math.floor(v.camX) - 3 + i * 0.5;
            return <CL key={i} a={{x: v.sx(wx), y: v.floorY + 12}} b={{x: v.sx(wx) - 50, y: v.floorY + 70}} w={4} seed={i} />;
          })}
          {PROPS.map((p) => (
            <ChalkProp key={p.id} p={p} v={v} t={t} />
          ))}

          {/* lesson notes */}
          <Written id="w1" t={t} start={0.05} dur={0.7} x={540} y={250} size={150} anchor="middle" width={560}>
            Office 101
          </Written>
          {smooth(0.6, 0.9, t) > 0 && (
            <path d={`M290 290 Q540 ${300 - 8} ${290 + 500 * smooth(0.6, 0.9, t)} 286`} stroke={YELLOW} strokeWidth={7} fill="none" strokeLinecap="round" />
          )}
          <Written id="w2" t={t} start={0.8} dur={0.8} x={110} y={420} size={92} width={720}>
            SPEED &gt; DEADLINE
          </Written>
          <Written id="w3" t={t} start={1.55} dur={0.25} x={845} y={420} size={110} color="#9ff09a" width={70}>
            ✓
          </Written>
          {/* cross out the check after the slip */}
          {t > SLIP_T + 0.05 && (
            <>
              <line x1={830} y1={330} x2={830 + 110 * slipP(0.05, 0.18)} y2={330 + 110 * slipP(0.05, 0.18)} stroke={PINK} strokeWidth={10} strokeLinecap="round" />
              <line x1={940} y1={330} x2={940 - 110 * slipP(0.2, 0.18)} y2={330 + 110 * slipP(0.2, 0.18)} stroke={PINK} strokeWidth={10} strokeLinecap="round" />
            </>
          )}
          <Written id="w4" t={t} start={1.2} dur={0.35} x={label.x} y={label.y} size={80} color={YELLOW} anchor="middle" width={240}>
            PAPERS
          </Written>
          {arrowP > 0 && (
            <g>
              <path d={arrowD} stroke={YELLOW} strokeWidth={7} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={`${arrowP} 1`} />
              {arrowP > 0.98 && (
                <path d={`M${tip.x - Math.cos(ang - 0.5) * 40} ${tip.y - Math.sin(ang - 0.5) * 40} L${tip.x} ${tip.y} L${tip.x - Math.cos(ang + 0.5) * 40} ${tip.y - Math.sin(ang + 0.5) * 40}`} stroke={YELLOW} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          )}

          <ChalkWorker pose={pose} v={v} />
          {/* dashed path of the lost sheet */}
          {trail.length > 1 && <path d={smoothD(trail)} stroke={PINK} strokeWidth={6} fill="none" strokeDasharray="18 18" strokeLinecap="round" />}
          {sheet.loose && (
            <g transform={`translate(${v.sx(sheet.x)} ${v.sy(sheet.y)}) rotate(${(-sheet.rot * 180) / Math.PI}) scale(1 ${Math.max(0.15, Math.abs(sheet.tumble))})`}>
              <rect x={-54} y={-38} width={108} height={76} stroke={WHITE} strokeWidth={6} fill={WHITE} fillOpacity={0.15} />
              <line x1={-36} x2={36} y1={-14} y2={-14} stroke={WHITE} strokeWidth={4} />
              <line x1={-36} x2={20} y1={8} y2={8} stroke={WHITE} strokeWidth={4} />
            </g>
          )}


          <Written id="w5" t={t} start={SLIP_T + 0.25} dur={0.6} x={540} y={1490} size={110} color={PINK} anchor="middle" width={620}>
            1 SHEET LOST!
          </Written>
          <Written id="w6" t={t} start={SLIP_T + 0.95} dur={0.8} x={540} y={1610} size={88} anchor="middle" width={560}>
            papers: 5 -&gt; 4
          </Written>
        </g>

        {/* chalk tray */}
        <rect x={BX0 - 60} y={BY1 + 30} width={BX1 - BX0 + 120} height={46} rx={8} fill="#6a3c1c" />
        <rect x={BX0 - 60} y={BY1 + 30} width={BX1 - BX0 + 120} height={12} fill="#8a5630" />
        <rect x={180} y={BY1 + 14} width={110} height={20} rx={8} fill="#f3f1e7" />
        <rect x={330} y={BY1 + 16} width={70} height={18} rx={8} fill="#f2a0b4" />
        <rect x={430} y={BY1 + 17} width={60} height={17} rx={8} fill="#f3e27a" />
        <rect x={700} y={BY1 - 14} width={190} height={48} rx={6} fill="#2a2a33" />
        <rect x={700} y={BY1 + 14} width={190} height={20} rx={4} fill="#c9c2b0" />
        <rect x={0} y={BY1 + 76} width={1080} height={200} fill="#3a2418" />
      </svg>
    </AbsoluteFill>
  );
};
