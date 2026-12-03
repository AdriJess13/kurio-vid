import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {PAPERS_BEFORE, SLIP_T} from '../shared/constants';
import {cameraX, getSheet, PROP_SIZE, PROPS} from '../shared/scene';
import {getPose, Pose, stackSheet, V2} from '../shared/walk';
import {hash2} from '../shared/random';
import {pixelFont} from '../shared/fonts';

// Small canvas, scaled ×6 with crisp pixels.
const CW = 180;
const CH = 320;
const PX = 6;
const S = 62; // canvas px per metre
const FLOOR = 238;
const SPRITE_FPS = 12; // character animates in sprite steps

// DawnBringer-16 palette (limited colours)
const P = {
  k: '#140c1c',
  plum: '#442434',
  navy: '#30346d',
  grey: '#4e4a4e',
  brown: '#854c30',
  dgreen: '#346524',
  red: '#d04648',
  olive: '#757161',
  blue: '#597dce',
  orange: '#d27d2c',
  steel: '#8595a1',
  green: '#6daa2c',
  skin: '#d2aa99',
  cyan: '#6dc2ca',
  yellow: '#dad45e',
  white: '#deeed6',
};

type Ctx = CanvasRenderingContext2D;
const rect = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const disc = (c: Ctx, x: number, y: number, r: number, col: string) => {
  c.fillStyle = col;
  const cx = Math.round(x);
  const cy = Math.round(y);
  const rr = r * r + r * 0.8;
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++)
    for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) if (dx * dx + dy * dy <= rr) c.fillRect(cx + dx, cy + dy, 1, 1);
};
/** Chunky pixel line: stamps discs along the segment. */
const line = (c: Ctx, a: V2, b: V2, r: number, col: string) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
  for (let i = 0; i <= n; i++) disc(c, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, r, col);
};
const limb = (c: Ctx, a: V2, b: V2, r: number, col: string) => {
  line(c, a, b, r + 1, P.k);
  line(c, a, b, r, col);
};
/** Rotated rectangle rasterised pixel by pixel. */
const rotRect = (c: Ctx, cx: number, cy: number, w: number, h: number, ang: number, fill: string, edge: string) => {
  const R = Math.ceil(Math.hypot(w, h) / 2) + 1;
  const cs = Math.cos(ang);
  const sn = Math.sin(ang);
  for (let y = -R; y <= R; y++)
    for (let x = -R; x <= R; x++) {
      const u = x * cs + y * sn;
      const v = -x * sn + y * cs;
      if (Math.abs(u) <= w / 2 + 1 && Math.abs(v) <= h / 2 + 1) {
        const inner = Math.abs(u) <= w / 2 && Math.abs(v) <= h / 2;
        c.fillStyle = inner ? fill : edge;
        c.fillRect(Math.round(cx) + x, Math.round(cy) + y, 1, 1);
      }
    }
};
/** 2-colour ordered dither band. */
const dither = (c: Ctx, x: number, y: number, w: number, h: number, a: string, b: string, density: number) => {
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const px = Math.round(x) + i;
      const py = Math.round(y) + j;
      c.fillStyle = bayer[(py & 3) * 4 + (px & 3)] / 16 < density ? b : a;
      c.fillRect(px, py, 1, 1);
    }
};

const drawScene = (c: Ctx, t: number) => {
  const camX = cameraX(t);
  const camPx = Math.round(camX * S);
  const X = (wx: number) => Math.round(wx * S) - camPx + CW / 2;
  const Y = (wy: number) => FLOOR - Math.round(wy * S);

  // --- background: ceiling, wall, wainscot, floor
  rect(c, 0, 0, CW, CH, P.plum);
  rect(c, 0, 44, CW, 14, P.grey); // ceiling beam
  for (let x = -((camPx * 1) % 40); x < CW; x += 40) {
    // ceiling lamps
    rect(c, x + 12, 56, 16, 3, P.white);
    dither(c, x + 8, 59, 24, 6, P.steel, P.yellow, 0.25);
  }
  rect(c, 0, 58, CW, FLOOR - 58, P.steel);
  dither(c, 0, 58, CW, 10, P.steel, P.olive, 0.3);
  // wall panel seams (scroll with the world)
  for (let x = -(camPx % 30); x < CW; x += 30) rect(c, x, 58, 1, FLOOR - 92, '#7a8996');
  rect(c, 0, FLOOR - 34, CW, 2, P.white);
  rect(c, 0, FLOOR - 32, CW, 32, P.olive);
  for (let x = -(camPx % 12); x < CW; x += 12) rect(c, x, FLOOR - 32, 1, 32, P.grey);
  // floor: checker tiles
  for (let y = FLOOR; y < CH; y += 6)
    for (let x = -(camPx % 12) - 12; x < CW; x += 6) {
      const tx = Math.floor((x + camPx) / 6);
      const ty = (y - FLOOR) / 6;
      rect(c, x, y, 6, 6, (tx + ty) % 2 === 0 ? P.navy : P.grey);
    }
  rect(c, 0, FLOOR, CW, 1, P.k);

  // --- OFFICE QUEST sign board (text added as DOM overlay)
  const signX = X(1.15) - 52;
  rect(c, signX - 1, 74, 106, 22, P.k);
  rect(c, signX, 75, 104, 20, P.brown);
  rect(c, signX + 2, 77, 100, 16, P.orange);
  rect(c, signX + 20, 66, 1, 8, P.k);
  rect(c, signX + 84, 66, 1, 8, P.k);

  // --- props
  for (const p of PROPS) {
    const z = PROP_SIZE[p.type];
    const x0 = X(p.x - z.w / 2);
    const x1 = X(p.x + z.w / 2);
    if (x1 < -10 || x0 > CW + 10) continue;
    const yb = Y(z.y);
    const yt = Y(z.y + z.h);
    const w = x1 - x0;
    const h = yb - yt;
    switch (p.type) {
      case 'window': {
        rect(c, x0 - 3, yt - 3, w + 6, h + 6, P.k);
        // sunset sky in dithered bands
        const bands = [P.navy, P.plum, P.red, P.orange, P.yellow];
        const bh = h / bands.length;
        bands.forEach((col, i) => {
          rect(c, x0, yt + i * bh, w, bh + 1, col);
          if (i < bands.length - 1) dither(c, x0, yt + (i + 1) * bh - 3, w, 3, col, bands[i + 1], 0.5);
        });
        disc(c, x0 + w * 0.62, yb - h * 0.22, 9, P.yellow);
        disc(c, x0 + w * 0.62, yb - h * 0.22, 6, P.white);
        // city silhouette
        let bx = x0;
        let i = 0;
        while (bx < x1) {
          const bw = 6 + Math.floor(hash2(p.id, i, 3) * 8);
          const bh2 = 8 + Math.floor(hash2(p.id, i, 4) * 22);
          rect(c, bx, yb - bh2, Math.min(bw, x1 - bx), bh2, P.k);
          if (bh2 > 14) rect(c, bx + 2, yb - bh2 + 4, 1, 1, P.yellow);
          bx += bw;
          i++;
        }
        rect(c, x0 + w / 2 - 1, yt, 2, h, P.grey);
        rect(c, x0, yt + h / 2 - 1, w, 2, P.grey);
        rect(c, x0 - 5, yb, w + 10, 3, P.white);
        break;
      }
      case 'whiteboard': {
        rect(c, x0 - 2, yt - 2, w + 4, h + 4, P.k);
        rect(c, x0 - 1, yt - 1, w + 2, h + 2, P.steel);
        rect(c, x0 + 1, yt + 1, w - 2, h - 2, P.white);
        const bars = [0.3, 0.5, 0.45, 0.75, 0.9];
        const cols = [P.blue, P.green, P.yellow, P.red, P.cyan];
        bars.forEach((b, i) => rect(c, x0 + 8 + i * 13, yb - 6 - Math.round((h - 14) * b), 8, Math.round((h - 14) * b), cols[i]));
        rect(c, x0 + 4, yb - 6, w - 8, 1, P.k);
        rect(c, x0 + w * 0.3, yb + 1, w * 0.4, 2, P.grey);
        break;
      }
      case 'desk': {
        const top = Y(0.74);
        rect(c, x0 - 1, top - 1, w + 2, 6, P.k);
        rect(c, x0, top, w, 4, P.orange);
        rect(c, x0, top + 3, w, 1, P.brown);
        rect(c, x0 + 3, top + 4, 4, FLOOR - top - 4, P.brown);
        rect(c, x1 - 7, top + 4, 4, FLOOR - top - 4, P.brown);
        rect(c, x0 + 3, top + 4, 1, FLOOR - top - 4, P.k);
        // monitor
        const mx = x0 + Math.round(w * 0.32);
        rect(c, mx - 1, top - 26, 36, 24, P.k);
        rect(c, mx + 1, top - 24, 32, 19, P.navy);
        rect(c, mx + 3, top - 22, 18, 2, P.cyan);
        rect(c, mx + 3, top - 18, 12, 2, P.green);
        rect(c, mx + 3, top - 14, 22, 2, P.cyan);
        rect(c, mx + 14, top - 3, 6, 3, P.k);
        // mug
        rect(c, x0 + 8, top - 6, 6, 6, P.red);
        rect(c, x0 + 14, top - 5, 2, 3, P.red);
        break;
      }
      case 'plant': {
        const cx = X(p.x);
        rect(c, cx - 9, FLOOR - 22, 18, 22, P.k);
        rect(c, cx - 8, FLOOR - 21, 16, 21, P.brown);
        rect(c, cx - 8, FLOOR - 21, 16, 3, P.orange);
        const leaves = [-3, -2, -1, 0, 1, 2, 3];
        leaves.forEach((l, i) => {
          const sway = Math.round(Math.sin(t * 3 + i) * 0.6);
          const a = {x: cx, y: FLOOR - 22};
          const b = {x: cx + l * 6 + sway, y: FLOOR - 40 - (3 - Math.abs(l)) * 9};
          line(c, a, b, 3, P.k);
        });
        leaves.forEach((l, i) => {
          const sway = Math.round(Math.sin(t * 3 + i) * 0.6);
          const a = {x: cx, y: FLOOR - 22};
          const b = {x: cx + l * 6 + sway, y: FLOOR - 40 - (3 - Math.abs(l)) * 9};
          line(c, a, b, 2, i % 2 ? P.green : P.dgreen);
        });
        break;
      }
      case 'clock': {
        const cx = X(p.x);
        const cy = (yt + yb) / 2;
        disc(c, cx, cy, 12, P.k);
        disc(c, cx, cy, 11, P.red);
        disc(c, cx, cy, 9, P.white);
        const m = Math.floor(t * 4) * 0.5; // ticking in steps
        line(c, {x: cx, y: cy}, {x: cx + Math.sin(m) * 7, y: cy - Math.cos(m) * 7}, 0, P.k);
        line(c, {x: cx, y: cy}, {x: cx + 5, y: cy}, 0, P.k);
        break;
      }
      case 'cooler': {
        const cx = X(p.x);
        rect(c, cx - 12, FLOOR - 54, 24, 54, P.k);
        rect(c, cx - 11, FLOOR - 53, 22, 53, P.white);
        rect(c, cx - 11, FLOOR - 53, 3, 53, P.steel);
        rect(c, cx - 4, FLOOR - 40, 8, 3, P.blue);
        rect(c, cx - 10, FLOOR - 80, 20, 27, P.k);
        rect(c, cx - 9, FLOOR - 79, 18, 26, P.cyan);
        dither(c, cx - 9, FLOOR - 79, 18, 8, P.cyan, P.white, 0.3);
        break;
      }
    }
  }

  // --- worker (sprite-stepped: the whole rig + position update at 12 fps)
  const tq = Math.floor(t * SPRITE_FPS) / SPRITE_FPS;
  const pose = getPose(tq);
  const s = (p: V2) => ({x: X(p.x), y: Y(p.y)});
  // shadow
  dither(c, X(pose.x) - 16, FLOOR - 1, 32, 3, P.navy, P.k, 0.5);
  drawWorker(c, pose, s);

  // --- loose sheet (moves smoothly; it's a particle)
  const sh = getSheet(t);
  if (sh.loose) {
    const sp = s(sh);
    rotRect(c, sp.x, sp.y, 13, Math.max(2, 9 * Math.abs(sh.tumble)), -sh.rot, P.white, P.k);
  }
};

const drawWorker = (c: Ctx, pose: Pose, s: (p: V2) => V2) => {
  const leg = (l: Pose['nearLeg'], near: boolean) => {
    const tr = near ? P.navy : '#262a58';
    limb(c, s(l.hip), s(l.knee), 3, tr);
    limb(c, s(l.knee), s(l.ankle), 3, tr);
    const heel = s(l.heel);
    const toe = s(l.toe);
    line(c, {x: heel.x, y: heel.y - 2}, {x: toe.x, y: toe.y - 2}, 3, P.k);
    line(c, {x: heel.x, y: heel.y - 2}, {x: toe.x - 1, y: toe.y - 2}, 2, near ? P.grey : P.plum);
  };
  const arm = (a: Pose['farArm'], near: boolean) => {
    limb(c, s(a.shoulder), s(a.elbow), 3, near ? P.white : P.steel);
    limb(c, s(a.elbow), s(a.hand), 2, near ? P.white : P.steel);
    disc(c, s(a.hand).x, s(a.hand).y, 3, P.k);
    disc(c, s(a.hand).x, s(a.hand).y, 2, P.skin);
  };
  arm(pose.farArm, false);
  leg(pose.farLeg, false);
  leg(pose.nearLeg, true);
  // torso
  const hip = s(pose.hip);
  const sho = s(pose.shoulder);
  line(c, hip, sho, 7, P.k);
  line(c, hip, sho, 6, P.white);
  line(c, {x: hip.x - 6, y: hip.y + 1}, {x: hip.x + 6, y: hip.y + 1}, 2, P.navy); // belt / waist
  // tie
  line(c, {x: sho.x + 5, y: sho.y + 2}, {x: hip.x + 7, y: hip.y - 8}, 1, P.red);
  // head
  const hd = s(pose.head);
  disc(c, hd.x, hd.y, 8, P.k);
  disc(c, hd.x, hd.y, 7, P.skin);
  // hair
  for (let y = -7; y <= -2; y++) for (let x = -7; x <= 5; x++) if (x * x + y * y <= 52 && !(y > -4 && x > 1)) rect(c, hd.x + x, hd.y + y, 1, 1, P.brown);
  rect(c, hd.x - 7, hd.y - 2, 3, 5, P.brown);
  rect(c, hd.x + 4, hd.y - 1, 2, 2, P.k); // eye
  rect(c, hd.x + 7, hd.y + 1, 2, 2, P.skin); // nose
  rect(c, hd.x + 3, hd.y + 4, 3, 1, P.plum); // mouth
  rect(c, hd.x - 2, hd.y, 2, 3, '#b88b7a'); // ear
  // papers: one 1px sheet per sheet (thicker than reality for readability)
  const st = pose.stack;
  for (let i = 0; i < st.count; i++) {
    const sp = s(stackSheet(st, 0));
    const y = sp.y - 1 - i * 2;
    rect(c, sp.x - 10, y - 1, 21, 1, P.k);
    rect(c, sp.x - 10 + ((i * 3) % 3) - 1, y, 21, 2, i % 2 ? P.white : P.cyan);
  }
  arm(pose.nearArm, true);
};

const Heart: React.FC<{full: boolean; flash?: boolean}> = ({full, flash}) => {
  const rows = ['.XX.XX.', 'XOOXOOX', 'XOOOOOX', 'XOOOOOX', '.XOOOX.', '..XOX..', '...X...'];
  return (
    <svg width={7 * PX} height={7 * PX} shapeRendering="crispEdges" style={{opacity: flash ? 0.3 : 1}}>
      {rows.flatMap((r, y) =>
        [...r].map((ch, x) =>
          ch === '.' ? null : (
            <rect key={`${x}-${y}`} x={x * PX} y={y * PX} width={PX} height={PX} fill={ch === 'X' ? P.k : full ? P.red : P.grey} />
          ),
        ),
      )}
      {full && <rect x={2 * PX} y={2 * PX} width={PX} height={PX} fill={P.white} />}
    </svg>
  );
};

const Crowd: React.FC<{t: number; oops: boolean}> = ({t, oops}) => {
  const people = [
    {x: 2, hair: P.brown, shirt: P.red},
    {x: 26, hair: P.k, shirt: P.blue},
    {x: 50, hair: P.yellow, shirt: P.green},
    {x: 76, hair: P.orange, shirt: P.cyan},
    {x: 102, hair: P.k, shirt: P.orange},
    {x: 128, hair: P.brown, shirt: P.plum},
    {x: 154, hair: P.grey, shirt: P.blue},
  ];
  // these are drawn in the canvas grid as SVG (crisp), in canvas pixel units
  return (
    <svg width={CW * PX} height={CH * PX} viewBox={`0 0 ${CW} ${CH}`} shapeRendering="crispEdges" style={{position: 'absolute', left: 0, top: 0}}>
      {people.map((p, i) => {
        const hop = oops ? 0 : Math.floor(t * 6 + i * 0.5) % 2 === 0 ? -2 : 0;
        const y = 280 + hop + (i % 2) * 3;
        return (
          <g key={i}>
            <rect x={p.x - 1} y={y + 13} width={24} height={40} fill={P.k} />
            <rect x={p.x} y={y + 14} width={22} height={40} fill={p.shirt} />
            <rect x={p.x + 4} y={y - 1} width={14} height={16} fill={P.k} />
            <rect x={p.x + 5} y={y} width={12} height={14} fill={P.skin} />
            <rect x={p.x + 5} y={y} width={12} height={5} fill={p.hair} />
            <rect x={p.x + 4} y={y} width={2} height={8} fill={p.hair} />
            <rect x={p.x + 16} y={y} width={2} height={8} fill={p.hair} />
            {/* back of head: we're behind the crowd */}
            {/* raised arms */}
            {!oops ? (
              <>
                <rect x={p.x - 2} y={y + 2 + (hop ? 0 : 2)} width={3} height={14} fill={p.shirt} />
                <rect x={p.x + 21} y={y + 2 + (hop ? 2 : 0)} width={3} height={14} fill={p.shirt} />
                <rect x={p.x - 2} y={y + (hop ? 0 : 2)} width={3} height={3} fill={P.skin} />
                <rect x={p.x + 21} y={y + (hop ? 2 : 0)} width={3} height={3} fill={P.skin} />
              </>
            ) : (
              <>
                <rect x={p.x + 2} y={y - 2} width={3} height={6} fill={P.skin} />
                <rect x={p.x + 17} y={y - 2} width={3} height={6} fill={P.skin} />
              </>
            )}
          </g>
        );
      })}
      {/* the big sign held by two coworkers */}
      <rect x={93} y={262} width={2} height={26} fill={P.k} />
      <rect x={149} y={262} width={2} height={26} fill={P.k} />
      <rect x={86} y={248} width={72} height={22} fill={P.k} />
      <rect x={87} y={249} width={70} height={20} fill={oops ? P.red : P.yellow} />
    </svg>
  );
};

export const PixelArt: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    drawScene(c, t);
  }, [t]);

  const oops = t >= SLIP_T;
  const tq = Math.floor(t * SPRITE_FPS) / SPRITE_FPS;
  const steps = getPose(tq).steps;
  const xp = Math.min(1, 0.18 + t * 0.12 + (oops ? -0.06 : 0));
  const xpCells = Math.round(xp * 20);
  const camPx = Math.round(cameraX(t) * S);
  const signLeft = (Math.round(1.15 * S) - camPx + CW / 2 - 52 + 4) * PX;
  const since = t - SLIP_T;
  const hearts = oops ? 2 : 3;
  const txt: React.CSSProperties = {fontFamily: pixelFont, fontSize: 48, lineHeight: '48px', color: P.white, position: 'absolute', whiteSpace: 'pre'};
  const shadow = `${PX}px ${PX}px 0 ${P.k}`;

  return (
    <AbsoluteFill style={{background: P.k}}>
      <canvas ref={ref} width={CW} height={CH} style={{width: CW * PX, height: CH * PX, imageRendering: 'pixelated', position: 'absolute'}} />
      {/* wall sign */}
      <div style={{...txt, left: signLeft, top: 79 * PX, fontSize: 36, lineHeight: '36px', color: P.white, textShadow: `${PX / 2}px ${PX / 2}px 0 ${P.brown}`}}>
        OFFICE QUEST
      </div>
      <Crowd t={t} oops={oops} />
      <div style={{...txt, left: 87 * PX, top: 251 * PX, width: 70 * PX, textAlign: 'center', fontSize: 72, lineHeight: '96px', color: oops ? P.white : P.k}}>
        {oops ? 'OOPS' : 'GO!'}
      </div>
      {/* HUD */}
      <div style={{position: 'absolute', left: 0, top: 0, width: CW * PX, height: 40 * PX, background: P.k, borderBottom: `${PX}px solid ${P.white}`}} />
      <div style={{...txt, left: 3 * PX, top: 3 * PX, textShadow: shadow}}>TASKS 3/10</div>
      <div style={{...txt, left: 3 * PX, top: 14 * PX, color: P.yellow, textShadow: shadow}}>STEPS {String(steps).padStart(3, '0')}</div>
      <div style={{...txt, left: 3 * PX, top: 27 * PX, color: P.cyan, fontSize: 36}}>XP</div>
      <div style={{position: 'absolute', left: 17 * PX, top: 27 * PX, width: 82 * PX, height: 8 * PX, background: P.white, boxSizing: 'border-box', padding: PX}}>
        <div style={{display: 'flex', gap: PX, background: P.k, height: '100%', padding: 0}}>
          {Array.from({length: 20}, (_, i) => (
            <div key={i} style={{width: 3 * PX, height: '100%', background: i < xpCells ? (i < 14 ? P.green : P.yellow) : P.k}} />
          ))}
        </div>
      </div>
      <div style={{position: 'absolute', right: 3 * PX, top: 4 * PX, display: 'flex', gap: 2 * PX}}>
        {[0, 1, 2].map((i) => (
          <Heart key={i} full={i < hearts} flash={i === 2 && oops && since < 0.6 && Math.floor(since * 10) % 2 === 0} />
        ))}
      </div>
      {oops && since < 1.6 && (
        <div style={{...txt, right: 5 * PX, top: (14 - Math.floor(since * 10)) * PX + 6 * PX, color: P.red, fontSize: 48, textShadow: shadow, opacity: since > 1.2 ? 0 : 1}}>
          -1
        </div>
      )}
    </AbsoluteFill>
  );
};
