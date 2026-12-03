import {Prop, PROP_SIZE} from './scene';
import {pathD, smoothD, View2D} from './view2d';

export type Stroke = {d: string; accent?: boolean};

const rectD = (x: number, y: number, w: number, h: number) => `M${x} ${y} h${w} v${h} h${-w} Z`;
const circleD = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0`;

/** Outline strokes for a prop (used by line-based styles). */
export const propStrokes = (p: Prop, v: View2D, t: number): Stroke[] => {
  const z = PROP_SIZE[p.type];
  const k = v.scale;
  const x0 = v.sx(p.x - z.w / 2);
  const yb = v.sy(z.y);
  const w = z.w * k;
  const h = z.h * k;
  const cx = v.sx(p.x);
  switch (p.type) {
    case 'desk': {
      const top = v.sy(0.74);
      const mx = x0 + w * 0.3;
      return [
        {d: `M${x0} ${top} h${w} M${x0 + 20} ${top} V${v.floorY} M${x0 + w - 20} ${top} V${v.floorY} M${x0 + 20} ${top + 0.25 * k} h${0.35 * k} v${0.45 * k}`},
        {d: rectD(mx, top - 0.42 * k, 0.55 * k, 0.34 * k)},
        {d: `M${mx + 0.27 * k} ${top - 0.08 * k} V${top} M${mx + 0.17 * k} ${top} h${0.2 * k}`},
        {d: `M${mx + 24} ${top - 0.34 * k} h${0.3 * k} M${mx + 24} ${top - 0.27 * k} h${0.18 * k} M${mx + 24} ${top - 0.2 * k} h${0.25 * k}`, accent: true},
        {d: `M${x0 + 0.06 * k} ${top} v${-0.1 * k} h${0.09 * k} v${0.1 * k}`, accent: true},
      ];
    }
    case 'window':
      return [
        {d: rectD(x0, yb - h, w, h)},
        {d: `M${x0 + w / 2} ${yb - h} V${yb} M${x0} ${yb - h / 2} h${w}`},
        {d: `M${x0 - 20} ${yb + 14} h${w + 40}`},
        {d: circleD(x0 + w * 0.75, yb - h * 0.78, 0.09 * k), accent: true},
        {
          d: pathD([
            {x: x0, y: yb - 0.15 * k},
            {x: x0 + 0.15 * k, y: yb - 0.15 * k},
            {x: x0 + 0.15 * k, y: yb - 0.35 * k},
            {x: x0 + 0.35 * k, y: yb - 0.35 * k},
            {x: x0 + 0.35 * k, y: yb - 0.22 * k},
            {x: x0 + 0.55 * k, y: yb - 0.22 * k},
            {x: x0 + 0.55 * k, y: yb - 0.45 * k},
            {x: x0 + 0.7 * k, y: yb - 0.45 * k},
            {x: x0 + 0.7 * k, y: yb - 0.1 * k},
            {x: x0 + 1.0 * k, y: yb - 0.1 * k},
            {x: x0 + 1.0 * k, y: yb - 0.3 * k},
            {x: x0 + 1.25 * k, y: yb - 0.3 * k},
            {x: x0 + 1.25 * k, y: yb - 0.18 * k},
            {x: x0 + w, y: yb - 0.18 * k},
          ]),
          accent: true,
        },
      ];
    case 'whiteboard': {
      const bars = [0.3, 0.5, 0.45, 0.75, 0.9];
      return [
        {d: rectD(x0, yb - h, w, h)},
        {d: `M${x0 + w * 0.3} ${yb + 8} h${w * 0.4}`},
        ...bars.map((b, i) => ({d: rectD(x0 + w * (0.12 + i * 0.16), yb - 16 - (h - 40) * b, w * 0.1, (h - 40) * b), accent: true})),
        {d: smoothD(bars.map((b, i) => ({x: x0 + w * (0.17 + i * 0.16), y: yb - 40 - (h - 40) * b})))},
      ];
    }
    case 'plant':
      return [
        {d: `M${cx - 0.17 * k} ${yb - 0.42 * k} h${0.34 * k} l${-0.04 * k} ${0.42 * k} h${-0.26 * k} Z`},
        ...[-0.6, -0.3, 0, 0.3, 0.6].map((a) => ({
          d: `M${cx} ${yb - 0.42 * k} q${a * 0.3 * k} ${-0.3 * k} ${a * 0.5 * k} ${-0.62 * k + Math.abs(a) * 0.25 * k} q${-a * 0.25 * k} ${0.2 * k} ${-a * 0.5 * k} ${0.62 * k - Math.abs(a) * 0.25 * k}`,
          accent: true,
        })),
      ];
    case 'clock': {
      const cy = yb - h / 2;
      const m = t * 4;
      return [
        {d: circleD(cx, cy, h / 2)},
        {d: `M${cx} ${cy} L${cx + Math.sin(m) * h * 0.38} ${cy - Math.cos(m) * h * 0.38} M${cx} ${cy} l${h * 0.25} 0`, accent: true},
      ];
    }
    case 'cooler':
      return [
        {d: rectD(cx - 0.16 * k, yb - 0.85 * k, 0.32 * k, 0.85 * k)},
        {d: `M${cx - 0.12 * k} ${yb - 0.86 * k} v${-0.3 * k} q0 ${-0.1 * k} ${0.12 * k} ${-0.1 * k} q${0.12 * k} 0 ${0.12 * k} ${0.1 * k} v${0.3 * k}`, accent: true},
        {d: `M${cx - 0.05 * k} ${yb - 0.6 * k} h${0.1 * k}`, accent: true},
      ];
  }
};
