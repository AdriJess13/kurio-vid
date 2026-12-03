import {HEIGHT, WIDTH} from './constants';
import {V2} from './walk';

/** 2D camera: world metres -> screen pixels (y down). */
export type View2D = {
  scale: number; // px per metre
  camX: number; // world x at screen centre
  floorY: number; // screen y of the floor line
  cx: number; // screen x of camera centre
  s: (p: V2) => V2;
  sx: (x: number) => number;
  sy: (y: number) => number;
};

export const makeView = (camX: number, scale = 420, floorY = 1460, cx = WIDTH / 2): View2D => {
  const sx = (x: number) => cx + (x - camX) * scale;
  const sy = (y: number) => floorY - y * scale;
  return {scale, camX, floorY, cx, sx, sy, s: (p) => ({x: sx(p.x), y: sy(p.y)})};
};

export const onScreen = (v: View2D, x: number, halfW: number, margin = 200) =>
  v.sx(x + halfW) > -margin && v.sx(x - halfW) < WIDTH + margin;

export const pts = (arr: V2[]) => arr.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

export const pathD = (arr: V2[], close = false) =>
  arr.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ') + (close ? ' Z' : '');

/** Smooth path through points (Catmull-Rom -> cubic Bézier). */
export const smoothD = (arr: V2[]) => {
  if (arr.length < 2) return '';
  let d = `M${arr[0].x.toFixed(2)} ${arr[0].y.toFixed(2)}`;
  for (let i = 0; i < arr.length - 1; i++) {
    const p0 = arr[i - 1] ?? arr[i];
    const p1 = arr[i];
    const p2 = arr[i + 1];
    const p3 = arr[i + 2] ?? p2;
    const c1 = {x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6};
    const c2 = {x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6};
    d += ` C${c1.x.toFixed(2)} ${c1.y.toFixed(2)} ${c2.x.toFixed(2)} ${c2.y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
};

export const H = HEIGHT;
export const W = WIDTH;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
