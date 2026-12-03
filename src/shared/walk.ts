/**
 * THE shared walk cycle used by every style.
 *
 * World space: metres, x to the right (walking direction), y up, ground at y = 0.
 *
 * No foot sliding by construction: each foot has a world-space plant position
 * that is held exactly while the foot is in stance. Hip position is a pure
 * function of time, and the knee comes from 2-bone IK between hip and ankle,
 * so the planted foot never moves while the body travels over it.
 *
 * Arms: the far arm swings in counter-phase with the legs; the near arm holds
 * a stack of papers on a (nearly) horizontal forearm.
 */
import {PAPERS_AFTER, PAPERS_BEFORE, SLIP_T} from './constants';
import {seededList} from './random';

export type V2 = {x: number; y: number};

export type WalkParams = {
  speed: number; // m/s
  period: number; // s per full gait cycle (2 steps)
  stance: number; // fraction of the cycle a foot is planted
  thigh: number;
  shin: number;
  ankleH: number; // ankle height above ground when planted
  hipH: number; // average hip height above ground
  bob: number; // vertical hip bob amplitude
  lift: number; // swing-foot lift
  torso: number; // hip -> shoulder length
  upperArm: number;
  forearm: number;
  lean: number; // forward torso lean (rad)
  armSwing: number; // far-arm swing amplitude (rad)
};

export const HUMAN: WalkParams = {
  speed: 1.2,
  period: 1.0,
  stance: 0.6,
  thigh: 0.46,
  shin: 0.46,
  ankleH: 0.08,
  hipH: 0.93,
  bob: 0.02,
  lift: 0.1,
  torso: 0.52,
  upperArm: 0.3,
  forearm: 0.27,
  lean: 0.07,
  armSwing: 0.38,
};

export type LegPose = {
  phase: number; // 0..1 within this leg's cycle
  inStance: boolean;
  swingU: number; // 0..1 progress through swing (0 when in stance)
  hip: V2;
  knee: V2;
  ankle: V2;
  heel: V2;
  toe: V2;
  footPitch: number; // rad, + = toe up
  thighAngle: number; // rad from straight-down, + = forward
  kneeBend: number; // rad, >= 0
  shinAngle: number; // rad from straight-down, + = forward
};

export type ArmPose = {
  shoulder: V2;
  elbow: V2;
  hand: V2;
  upperAngle: number; // rad from straight-down, + = forward
  foreAngle: number; // rad from straight-down, + = forward
};

export type Pose = {
  t: number;
  x: number; // worker world x (pelvis)
  hip: V2;
  shoulder: V2;
  neck: V2;
  head: V2; // head centre
  headR: number;
  lean: number;
  nearLeg: LegPose;
  farLeg: LegPose;
  nearArm: ArmPose; // holds the papers
  farArm: ArmPose; // swings
  stack: StackPose;
  steps: number; // heel strikes so far
};

export type StackPose = {
  /** centre of the bottom of the stack (sits on the forearm) */
  base: V2;
  angle: number; // rad, tilt of the stack (follows forearm)
  width: number;
  sheetGap: number;
  /** per-sheet offsets (x, rot) – fixed, seeded */
  sheets: {dx: number; rot: number}[];
  count: number; // sheets currently on the stack
};

const TAU = Math.PI * 2;
const frac = (v: number) => v - Math.floor(v);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const add = (a: V2, b: V2): V2 => ({x: a.x + b.x, y: a.y + b.y});
const polar = (len: number, angFromDown: number): V2 => ({
  x: Math.sin(angFromDown) * len,
  y: -Math.cos(angFromDown) * len,
});

export const workerX = (t: number, p: WalkParams = HUMAN) => p.speed * t;

export const hipHeight = (t: number, p: WalkParams = HUMAN) =>
  // highest at mid-stance of either leg (twice per cycle)
  p.hipH + p.bob * Math.cos(TAU * 2 * (t / p.period - p.stance / 2));

const ik = (hip: V2, ankle: V2, l1: number, l2: number): V2 => {
  const dx = ankle.x - hip.x;
  const dy = ankle.y - hip.y;
  const d = clamp(Math.hypot(dx, dy), 1e-4, l1 + l2 - 1e-4);
  const a = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const k = a + Math.acos(cosA); // knee bends forward (+x)
  return {x: hip.x + Math.cos(k) * l1, y: hip.y + Math.sin(k) * l1};
};

const angFromDown = (from: V2, to: V2) => Math.atan2(to.x - from.x, from.y - to.y);

const legPose = (t: number, offset: number, hip: V2, p: WalkParams): LegPose => {
  const cyc = t / p.period + offset;
  const n = Math.floor(cyc);
  const phase = frac(cyc);
  const tc = (n - offset) * p.period; // start time of this cycle (heel strike)
  const stanceLen = p.stance * p.speed * p.period; // ground covered by hip during stance
  const plant = p.speed * tc + stanceLen / 2; // where the foot lands at heel strike
  const stride = p.speed * p.period;

  let ax: number;
  let ay = p.ankleH;
  let pitch = 0;
  let swingU = 0;
  const inStance = phase < p.stance;
  if (inStance) {
    ax = plant; // planted: exactly fixed in world space
  } else {
    // swing: from this plant to the next plant (lands at phase 1 == next heel strike)
    swingU = (phase - p.stance) / (1 - p.stance);
    const e = 0.5 - 0.5 * Math.cos(Math.PI * swingU); // zero velocity at lift-off and landing
    ax = plant + stride * e;
    ay = p.ankleH + p.lift * Math.sin(Math.PI * swingU) ** 1.2;
    pitch = 0.9 * (swingU - 0.5) * Math.sin(Math.PI * swingU); // toe-off down, heel-strike up
  }
  const ankle = {x: ax, y: ay};
  const knee = ik(hip, ankle, p.thigh, p.shin);
  const footLen = 0.27 * (p.thigh / 0.46);
  const heelBack = 0.05 * (p.thigh / 0.46);
  const heel = {x: ankle.x - Math.cos(pitch) * heelBack, y: ankle.y - p.ankleH - Math.sin(pitch) * heelBack};
  const toe = {
    x: ankle.x + Math.cos(pitch) * (footLen - heelBack),
    y: ankle.y - p.ankleH + Math.sin(pitch) * (footLen - heelBack),
  };
  const thighAngle = angFromDown(hip, knee);
  const shinAngle = angFromDown(knee, ankle);
  return {
    phase,
    inStance,
    swingU,
    hip,
    knee,
    ankle,
    heel,
    toe,
    footPitch: pitch,
    thighAngle,
    shinAngle,
    kneeBend: thighAngle - shinAngle,
  };
};

const STACK_JITTER = seededList(42, 16);

export const getPose = (t: number, p: WalkParams = HUMAN): Pose => {
  const x = workerX(t, p);
  const hip = {x, y: hipHeight(t, p)};
  const ph = t / p.period;
  const lean = p.lean + 0.015 * Math.cos(TAU * 2 * ph);
  const shoulder = add(hip, polar(p.torso, Math.PI - lean)); // up, leaned forward
  const neck = add(shoulder, polar(0.06 * (p.torso / 0.52), Math.PI - lean * 1.5));
  const headR = 0.115 * (p.torso / 0.52);
  const head = add(neck, polar(headR * 1.15, Math.PI - lean * 0.5 - 0.15));

  const nearLeg = legPose(t, 0, hip, p);
  const farLeg = legPose(t, 0.5, hip, p);

  // Far arm: forward when the near leg is forward (counter-phase to its own leg).
  const swing = p.armSwing * Math.cos(TAU * ph);
  const farUpper = swing;
  const farFore = farUpper + 0.25 + 0.3 * Math.max(0, swing);
  const fShoulder = add(shoulder, {x: -0.015, y: 0});
  const fElbow = add(fShoulder, polar(p.upperArm, farUpper));
  const farArm: ArmPose = {
    shoulder: fShoulder,
    elbow: fElbow,
    hand: add(fElbow, polar(p.forearm, farFore)),
    upperAngle: farUpper,
    foreAngle: farFore,
  };

  // Near arm: carrying papers – upper arm slightly forward, forearm ~horizontal.
  const nUpper = 0.16 + 0.03 * Math.sin(TAU * 2 * ph + 0.6);
  const nFore = Math.PI / 2 + 0.06 + 0.03 * Math.sin(TAU * 2 * ph + 1.4); // a hair above horizontal
  const nShoulder = add(shoulder, {x: 0.015, y: 0});
  const nElbow = add(nShoulder, polar(p.upperArm, nUpper));
  const nearArm: ArmPose = {
    shoulder: nShoulder,
    elbow: nElbow,
    hand: add(nElbow, polar(p.forearm, nFore)),
    upperAngle: nUpper,
    foreAngle: nFore,
  };

  const s = p.torso / 0.52;
  const foreDir = polar(1, nFore);
  const stackAngle = Math.atan2(foreDir.y, foreDir.x);
  const base = add(nElbow, {
    x: foreDir.x * p.forearm * 0.55 - Math.sin(stackAngle) * 0.035 * s,
    y: foreDir.y * p.forearm * 0.55 + Math.cos(stackAngle) * 0.035 * s,
  });
  const sheets = Array.from({length: PAPERS_BEFORE}, (_, i) => ({
    dx: (STACK_JITTER[i * 2] - 0.5) * 0.03 * s,
    rot: (STACK_JITTER[i * 2 + 1] - 0.5) * 0.06,
  }));
  const stack: StackPose = {
    base,
    angle: stackAngle,
    width: 0.3 * s,
    sheetGap: 0.014 * s,
    sheets,
    count: t < SLIP_T ? PAPERS_BEFORE : PAPERS_AFTER,
  };

  // heel strikes so far (near strikes at integer cycles, far at half cycles)
  const steps = Math.max(0, Math.floor(ph * 2) + 1);

  return {t, x, hip, shoulder, neck, head, headR, lean, nearLeg, farLeg, nearArm, farArm, stack, steps};
};

/** Position of sheet i (0 = bottom) on the stack, in world space. */
export const stackSheet = (stack: StackPose, i: number) => {
  const up = {x: -Math.sin(stack.angle), y: Math.cos(stack.angle)};
  const along = {x: Math.cos(stack.angle), y: Math.sin(stack.angle)};
  const sh = stack.sheets[i] ?? {dx: 0, rot: 0};
  const h = (i + 0.5) * stack.sheetGap;
  return {
    x: stack.base.x + up.x * h + along.x * sh.dx,
    y: stack.base.y + up.y * h + along.y * sh.dx,
    rot: stack.angle + sh.rot,
  };
};
