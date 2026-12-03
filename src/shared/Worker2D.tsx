import React from 'react';
import {Pose, stackSheet, V2} from './walk';
import {pathD, View2D} from './view2d';

export type WorkerPalette = {
  skin: string;
  skinShade: string;
  hair: string;
  shirt: string;
  shirtShade: string;
  tie: string;
  trousers: string;
  trousersShade: string;
  shoes: string;
  paper: string;
  paperEdge: string;
};

export const DEFAULT_PALETTE: WorkerPalette = {
  skin: '#f1c7a1',
  skinShade: '#d9a983',
  hair: '#3b2a20',
  shirt: '#f4f6fb',
  shirtShade: '#cfd6e4',
  tie: '#c8323c',
  trousers: '#2f3a52',
  trousersShade: '#232c3f',
  shoes: '#1d1715',
  paper: '#ffffff',
  paperEdge: '#c9ccd4',
};

type Props = {
  pose: Pose;
  view: View2D;
  pal?: WorkerPalette;
  /** outline width in px (0 = no outline) */
  outline?: number;
  outlineColor?: string;
  face?: 'simple' | 'minimal' | 'comic';
  /** hide the top sheet (it is drawn separately once it slips) */
  showPapers?: boolean;
};

/** Segment drawn as a round-capped thick line, optionally outlined. */
const Seg: React.FC<{a: V2; b: V2; w: number; color: string; outline: number; oc: string}> = ({a, b, w, color, outline, oc}) => (
  <>
    {outline > 0 && (
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={oc} strokeWidth={w + outline * 2} strokeLinecap="round" />
    )}
    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={w} strokeLinecap="round" />
  </>
);

const Poly: React.FC<{p: V2[]; fill: string; outline: number; oc: string}> = ({p, fill, outline, oc}) => (
  <path
    d={pathD(p, true)}
    fill={fill}
    stroke={outline > 0 ? oc : 'none'}
    strokeWidth={outline * 2}
    strokeLinejoin="round"
    paintOrder="stroke"
  />
);

export const Worker2D: React.FC<Props> = ({
  pose,
  view,
  pal = DEFAULT_PALETTE,
  outline = 0,
  outlineColor = '#111',
  face = 'simple',
  showPapers = true,
}) => {
  const S = view.s;
  const k = view.scale;
  const o = outline;
  const oc = outlineColor;
  const leg = (l: Pose['nearLeg'], near: boolean) => {
    const tr = near ? pal.trousers : pal.trousersShade;
    const hip = S(l.hip);
    const knee = S(l.knee);
    const ank = S(l.ankle);
    const heel = S(l.heel);
    const toe = S(l.toe);
    const shoeTop = S({x: l.ankle.x + 0.02, y: l.ankle.y + 0.02});
    return (
      <g>
        <Seg a={hip} b={knee} w={0.15 * k} color={tr} outline={o} oc={oc} />
        <Seg a={knee} b={ank} w={0.12 * k} color={tr} outline={o} oc={oc} />
        {/* shoe: heel -> toe with a rounded top */}
        <path
          d={`M${heel.x} ${heel.y} L${toe.x} ${toe.y} Q${toe.x} ${(toe.y + shoeTop.y) / 2 - 0.02 * k} ${(toe.x + shoeTop.x) / 2} ${shoeTop.y} L${shoeTop.x - 0.07 * k} ${shoeTop.y - 0.01 * k} Q${heel.x - 0.02 * k} ${shoeTop.y} ${heel.x} ${heel.y} Z`}
          fill={pal.shoes}
          stroke={o ? oc : 'none'}
          strokeWidth={o * 2}
          paintOrder="stroke"
          strokeLinejoin="round"
        />
      </g>
    );
  };
  const arm = (a: Pose['farArm'], near: boolean) => {
    const sh = S(a.shoulder);
    const el = S(a.elbow);
    const ha = S(a.hand);
    const col = near ? pal.shirt : pal.shirtShade;
    return (
      <g>
        <Seg a={sh} b={el} w={0.105 * k} color={col} outline={o} oc={oc} />
        <Seg a={el} b={ha} w={0.09 * k} color={col} outline={o} oc={oc} />
        <circle cx={ha.x} cy={ha.y} r={0.045 * k} fill={near ? pal.skin : pal.skinShade} stroke={o ? oc : 'none'} strokeWidth={o * 2} paintOrder="stroke" />
      </g>
    );
  };

  // torso polygon (shirt): from hip to shoulder, slightly wider at chest
  const lean = pose.lean;
  const ax = {x: Math.sin(lean), y: Math.cos(lean)}; // up along torso (world)
  const nx = {x: ax.y, y: -ax.x}; // forward normal
  const at = (base: V2, up: number, fwd: number) => S({x: base.x + ax.x * up + nx.x * fwd, y: base.y + ax.y * up + nx.y * fwd});
  const hp = pose.hip;
  const torso = [at(hp, -0.04, -0.11), at(hp, -0.04, 0.12), at(hp, 0.36, 0.14), at(hp, 0.52, 0.1), at(hp, 0.55, -0.08), at(hp, 0.3, -0.13)];
  const belt = [at(hp, -0.02, -0.115), at(hp, -0.02, 0.125), at(hp, 0.04, 0.125), at(hp, 0.04, -0.115)];
  const tie = [at(hp, 0.5, 0.1), at(hp, 0.5, 0.135), at(hp, 0.2, 0.15), at(hp, 0.15, 0.13), at(hp, 0.2, 0.115)];
  const collar = [at(hp, 0.53, 0.02), at(hp, 0.55, 0.12), at(hp, 0.47, 0.13)];
  const neck = S(pose.neck);
  const head = S(pose.head);
  const hr = pose.headR * k;

  const papers = () => {
    const st = pose.stack;
    const items = [];
    for (let i = 0; i < st.count; i++) {
      const sp = stackSheet(st, i);
      const c = S(sp);
      items.push(
        <rect
          key={i}
          x={-st.width * k * 0.5}
          y={-st.sheetGap * k * 0.5}
          width={st.width * k}
          height={Math.max(2, st.sheetGap * k * 0.9)}
          fill={i % 2 ? pal.paper : pal.paperEdge}
          stroke={o ? oc : 'none'}
          strokeWidth={o}
          transform={`translate(${c.x} ${c.y}) rotate(${(-sp.rot * 180) / Math.PI})`}
        />,
      );
    }
    return <g>{items}</g>;
  };

  const eye = S({x: pose.head.x + pose.headR * 0.55, y: pose.head.y + pose.headR * 0.12});
  return (
    <g>
      {arm(pose.farArm, false)}
      {leg(pose.farLeg, false)}
      {leg(pose.nearLeg, true)}
      <Poly p={torso} fill={pal.shirt} outline={o} oc={oc} />
      <Poly p={belt} fill={pal.trousersShade} outline={0} oc={oc} />
      <Poly p={collar} fill={pal.shirtShade} outline={0} oc={oc} />
      <Poly p={tie} fill={pal.tie} outline={o ? o * 0.6 : 0} oc={oc} />
      {/* neck + head */}
      <Seg a={at(hp, 0.5, 0.0)} b={neck} w={0.08 * k} color={pal.skinShade} outline={o} oc={oc} />
      <circle cx={head.x} cy={head.y} r={hr} fill={pal.skin} stroke={o ? oc : 'none'} strokeWidth={o * 2} paintOrder="stroke" />
      {/* nose */}
      <path
        d={`M${head.x + hr * 0.9} ${head.y - hr * 0.05} q${hr * 0.28} ${hr * 0.25} ${-hr * 0.02} ${hr * 0.32}`}
        fill={pal.skin}
        stroke={o ? oc : 'none'}
        strokeWidth={o}
      />
      {/* hair */}
      <path
        d={`M${head.x - hr * 1.02} ${head.y + hr * 0.15} A${hr * 1.04} ${hr * 1.04} 0 0 1 ${head.x + hr * 0.85} ${head.y - hr * 0.62} Q${head.x + hr * 0.2} ${head.y - hr * 0.45} ${head.x - hr * 0.1} ${head.y - hr * 0.2} Q${head.x - hr * 0.5} ${head.y + hr * 0.3} ${head.x - hr * 0.55} ${head.y + hr * 0.6} Z`}
        fill={pal.hair}
        stroke={o ? oc : 'none'}
        strokeWidth={o * 2}
        paintOrder="stroke"
        strokeLinejoin="round"
      />
      {/* ear */}
      <ellipse cx={head.x - hr * 0.12} cy={head.y + hr * 0.08} rx={hr * 0.16} ry={hr * 0.22} fill={pal.skinShade} />
      {face !== 'minimal' && <circle cx={eye.x} cy={eye.y} r={hr * 0.11} fill="#1a1a1a" />}
      {face === 'simple' && (
        <path d={`M${head.x + hr * 0.45} ${head.y + hr * 0.5} q${hr * 0.2} ${hr * 0.1} ${hr * 0.38} ${-hr * 0.05}`} stroke="#7a3b2e" strokeWidth={hr * 0.08} fill="none" strokeLinecap="round" />
      )}
      {showPapers && papers()}
      {arm(pose.nearArm, true)}
    </g>
  );
};

/** One loose sheet in 2D (rotation + tumble foreshortening). */
export const Sheet2D: React.FC<{
  x: number;
  y: number;
  rot: number;
  tumble: number;
  w: number;
  fill: string;
  stroke?: string;
  sw?: number;
  lines?: string;
}> = ({x, y, rot, tumble, w, fill, stroke = 'none', sw = 0, lines}) => {
  const h = w * 0.72;
  const sy = Math.max(0.12, Math.abs(tumble));
  return (
    <g transform={`translate(${x} ${y}) rotate(${(-rot * 180) / Math.PI}) scale(1 ${sy})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={fill} stroke={stroke} strokeWidth={sw} rx={2} />
      {lines &&
        [0, 1, 2, 3].map((i) => (
          <line key={i} x1={-w * 0.36} x2={w * (i === 3 ? 0.05 : 0.36)} y1={-h * 0.28 + i * h * 0.17} y2={-h * 0.28 + i * h * 0.17} stroke={lines} strokeWidth={Math.max(1.5, w * 0.025)} />
        ))}
    </g>
  );
};
