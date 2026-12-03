/**
 * Shared scene description: the slipping sheet, the camera track and the office
 * layout. Every style reads these so all ten versions tell the same story.
 */
import {DURATION_S, PAPERS_BEFORE, SLIP_T} from './constants';
import {getPose, HUMAN, stackSheet, WalkParams} from './walk';

export type SheetState = {
  loose: boolean;
  x: number;
  y: number;
  rot: number; // in-plane rotation (rad)
  tumble: number; // -1..1, cos of the flip around the sheet's long axis (for 3D / foreshortening)
  vx: number;
  vy: number;
};

const sheetAt = (t: number, p: WalkParams): {x: number; y: number; rot: number; tumble: number} => {
  if (t < SLIP_T) {
    const pose = getPose(t, p);
    const s = stackSheet(pose.stack, PAPERS_BEFORE - 1);
    return {...s, tumble: 1};
  }
  const start = stackSheet(getPose(SLIP_T, p).stack, PAPERS_BEFORE - 1);
  const k = p.torso / 0.52; // scale for non-human rigs
  const tau = t - SLIP_T;
  // Leaves with the worker's speed, air drag stops it, a gentle draft carries it back.
  const x =
    start.x +
    p.speed * 0.32 * (1 - Math.exp(-tau / 0.32)) -
    0.16 * k * tau +
    0.06 * k * Math.sin(5.2 * tau);
  // Pops up off the stack, then flutters slowly downwards.
  const y =
    start.y +
    k * (0.3 * (1 - Math.exp(-4 * tau)) - 0.2 * tau + 0.05 * Math.sin(6.3 * tau + 0.4) - 0.05 * Math.sin(0.4));
  const rot = start.rot + 0.55 * Math.sin(4.1 * tau) * Math.min(1, tau * 2) - 0.35 * tau;
  const tumble = Math.cos(3.3 * tau);
  return {x, y, rot, tumble};
};

export const getSheet = (t: number, p: WalkParams = HUMAN): SheetState => {
  const a = sheetAt(t, p);
  const b = sheetAt(t + 1 / 120, p);
  return {...a, loose: t >= SLIP_T, vx: (b.x - a.x) * 120, vy: (b.y - a.y) * 120};
};

/** World-space trail of the loose sheet from the slip until t. */
export const sheetTrail = (t: number, step = 1 / 30, p: WalkParams = HUMAN) => {
  const pts: {x: number; y: number}[] = [];
  for (let s = SLIP_T; s <= t; s += step) pts.push(sheetAt(s, p));
  if (t >= SLIP_T) pts.push(sheetAt(t, p));
  return pts;
};

/** Smooth tracking camera: centred slightly ahead of the worker. */
export const cameraX = (t: number, p: WalkParams = HUMAN) => p.speed * t + 0.22 * (p.torso / 0.52);

export type PropType = 'whiteboard' | 'desk' | 'window' | 'plant' | 'clock' | 'cooler';
export type Prop = {type: PropType; x: number; id: number};

/** Office props along the back wall (world x of each prop's centre, metres). */
export const PROPS: Prop[] = [
  {type: 'plant', x: -2.1},
  {type: 'desk', x: -1.4},
  {type: 'whiteboard', x: -0.15},
  {type: 'desk', x: 1.1},
  {type: 'window', x: 2.45},
  {type: 'plant', x: 3.45},
  {type: 'desk', x: 4.35},
  {type: 'clock', x: 5.25},
  {type: 'cooler', x: 6.05},
  {type: 'desk', x: 7.15},
  {type: 'window', x: 8.5},
  {type: 'plant', x: 9.55},
].map((p, id) => ({...p, id}) as Prop);

export const PROP_SIZE: Record<PropType, {w: number; h: number; y: number}> = {
  // y = bottom edge height above floor
  whiteboard: {w: 1.3, h: 0.85, y: 1.0},
  desk: {w: 1.25, h: 0.74, y: 0},
  window: {w: 1.5, h: 1.25, y: 0.9},
  plant: {w: 0.5, h: 1.1, y: 0},
  clock: {w: 0.38, h: 0.38, y: 1.95},
  cooler: {w: 0.36, h: 1.25, y: 0},
};

export const WORLD_END_X = cameraX(DURATION_S) + 3;
export const WORLD_START_X = cameraX(0) - 3;

/** Helper: seconds from a Remotion frame. */
export const secs = (frame: number, fps: number) => frame / fps;
