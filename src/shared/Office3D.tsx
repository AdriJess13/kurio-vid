import React from 'react';
import * as THREE from 'three';
import {PROPS, PROP_SIZE, SheetState} from './scene';

export type OfficeMats = {
  wall: THREE.Material;
  floor: THREE.Material;
  deskTop: THREE.Material;
  deskLeg: THREE.Material;
  monitor: THREE.Material;
  screen: THREE.Material;
  board: THREE.Material;
  frame: THREE.Material;
  chart: THREE.Material[];
  leaf: THREE.Material;
  pot: THREE.Material;
  clockFace: THREE.Material;
  clockHand: THREE.Material;
  cooler: THREE.Material;
  bottle: THREE.Material;
  glass: THREE.Material;
};

export type BlockFn = React.FC<{
  position: [number, number, number];
  size: [number, number, number];
  mat: THREE.Material;
  rotation?: [number, number, number];
}>;

export const PlainBlock: BlockFn = ({position, size, mat, rotation}) => (
  <mesh position={position} rotation={rotation} material={mat} castShadow receiveShadow>
    <boxGeometry args={size} />
  </mesh>
);

export const WALL_Z = -1.3;

/**
 * The shared office, built from "blocks" so each 3D style can swap the block
 * (plain box, rounded clay, toy brick...). Same layout as the 2D styles.
 */
export const Office3D: React.FC<{
  mats: OfficeMats;
  Block?: BlockFn;
  t: number;
  from: number;
  to: number;
  floor?: boolean;
  wall?: boolean;
  wallH?: number;
}> = ({mats, Block = PlainBlock, t, from, to, floor = true, wall = true, wallH = 3.2}) => {
  const wz = WALL_Z;
  const items: React.ReactNode[] = [];
  for (const p of PROPS) {
    const z = PROP_SIZE[p.type];
    if (p.x + z.w / 2 < from || p.x - z.w / 2 > to) continue;
    const k = `${p.type}-${p.id}`;
    switch (p.type) {
      case 'desk': {
        const dz = wz + 0.45;
        items.push(
          <group key={k}>
            <Block position={[p.x, 0.72, dz]} size={[z.w, 0.05, 0.7]} mat={mats.deskTop} />
            {[-1, 1].map((s) =>
              [-1, 1].map((u) => (
                <Block key={`${s}${u}`} position={[p.x + s * (z.w / 2 - 0.06), 0.35, dz + u * 0.28]} size={[0.05, 0.7, 0.05]} mat={mats.deskLeg} />
              )),
            )}
            <Block position={[p.x + 0.05, 0.99, dz - 0.15]} size={[0.6, 0.38, 0.04]} mat={mats.monitor} />
            <mesh position={[p.x + 0.05, 0.99, dz - 0.125]} material={mats.screen}>
              <planeGeometry args={[0.54, 0.32]} />
            </mesh>
            <Block position={[p.x + 0.05, 0.77, dz - 0.15]} size={[0.06, 0.08, 0.06]} mat={mats.monitor} />
            <Block position={[p.x - 0.35, 0.765, dz + 0.1]} size={[0.24, 0.04, 0.3]} mat={mats.board} />
          </group>,
        );
        break;
      }
      case 'whiteboard': {
        const cy = z.y + z.h / 2;
        const bars = [0.3, 0.5, 0.45, 0.75, 0.9];
        items.push(
          <group key={k}>
            <Block position={[p.x, cy, wz + 0.03]} size={[z.w + 0.08, z.h + 0.08, 0.04]} mat={mats.frame} />
            <mesh position={[p.x, cy, wz + 0.056]} material={mats.board}>
              <planeGeometry args={[z.w, z.h]} />
            </mesh>
            {bars.map((b, i) => (
              <Block key={i} position={[p.x - z.w * 0.35 + i * z.w * 0.16, z.y + 0.1 + (z.h * 0.7 * b) / 2, wz + 0.075]} size={[z.w * 0.1, z.h * 0.7 * b, 0.025]} mat={mats.chart[i % mats.chart.length]} />
            ))}
          </group>,
        );
        break;
      }
      case 'window': {
        const cy = z.y + z.h / 2;
        items.push(
          <group key={k}>
            <mesh position={[p.x, cy, wz + 0.02]} material={mats.glass}>
              <planeGeometry args={[z.w, z.h]} />
            </mesh>
            <Block position={[p.x, cy + z.h / 2, wz + 0.05]} size={[z.w + 0.1, 0.07, 0.08]} mat={mats.frame} />
            <Block position={[p.x, cy - z.h / 2, wz + 0.08]} size={[z.w + 0.16, 0.07, 0.16]} mat={mats.frame} />
            <Block position={[p.x - z.w / 2, cy, wz + 0.05]} size={[0.07, z.h, 0.08]} mat={mats.frame} />
            <Block position={[p.x + z.w / 2, cy, wz + 0.05]} size={[0.07, z.h, 0.08]} mat={mats.frame} />
            <Block position={[p.x, cy, wz + 0.05]} size={[0.05, z.h, 0.05]} mat={mats.frame} />
            <Block position={[p.x, cy, wz + 0.05]} size={[z.w, 0.05, 0.05]} mat={mats.frame} />
          </group>,
        );
        break;
      }
      case 'plant': {
        const pz = wz + 0.35;
        const leaves = [-0.6, -0.25, 0.1, 0.45, 0.8, -0.1, 0.3];
        items.push(
          <group key={k}>
            <Block position={[p.x, 0.21, pz]} size={[0.32, 0.42, 0.32]} mat={mats.pot} />
            {leaves.map((a, i) => (
              <Block
                key={i}
                position={[p.x + Math.sin(a) * 0.18, 0.72 + (i % 3) * 0.08, pz + Math.cos(a * 3 + i) * 0.1]}
                rotation={[Math.cos(i * 1.7) * 0.4, i * 0.9, -a * 0.8]}
                size={[0.12, 0.5, 0.04]}
                mat={mats.leaf}
              />
            ))}
          </group>,
        );
        break;
      }
      case 'clock': {
        const cy = z.y + z.h / 2;
        const m = t * 40 * 0.105;
        items.push(
          <group key={k} position={[p.x, cy, wz + 0.04]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.frame}>
              <cylinderGeometry args={[z.w / 2, z.w / 2, 0.05, 24]} />
            </mesh>
            <mesh position={[0, 0, 0.027]} material={mats.clockFace}>
              <circleGeometry args={[z.w / 2 - 0.03, 24]} />
            </mesh>
            <mesh position={[Math.sin(m) * 0.07, Math.cos(m) * 0.07, 0.035]} rotation={[0, 0, -m]} material={mats.clockHand}>
              <boxGeometry args={[0.015, 0.14, 0.01]} />
            </mesh>
            <mesh position={[0.045, 0, 0.035]} rotation={[0, 0, -Math.PI / 2]} material={mats.clockHand}>
              <boxGeometry args={[0.02, 0.09, 0.01]} />
            </mesh>
          </group>,
        );
        break;
      }
      case 'cooler': {
        const cz = wz + 0.3;
        items.push(
          <group key={k}>
            <Block position={[p.x, 0.42, cz]} size={[0.34, 0.84, 0.34]} mat={mats.cooler} />
            <mesh position={[p.x, 1.05, cz]} material={mats.bottle}>
              <cylinderGeometry args={[0.13, 0.13, 0.42, 16]} />
            </mesh>
            <Block position={[p.x + 0.17, 0.62, cz]} size={[0.04, 0.05, 0.1]} mat={mats.chart[0]} />
          </group>,
        );
        break;
      }
    }
  }
  const mid = (from + to) / 2;
  const span = to - from + 6;
  return (
    <group>
      {floor && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[mid, 0, 1]} material={mats.floor} receiveShadow>
          <planeGeometry args={[span, 8]} />
        </mesh>
      )}
      {wall && (
        <mesh position={[mid, wallH / 2, wz]} material={mats.wall} receiveShadow>
          <planeGeometry args={[span, wallH]} />
        </mesh>
      )}
      {items}
    </group>
  );
};

/** Loose sheet in 3D: flat sheet spinning in-plane and tumbling. */
export const Sheet3D: React.FC<{sheet: SheetState; mat: THREE.Material; z?: number; w?: number}> = ({sheet, mat, z = 0.14, w = 0.3}) => {
  if (!sheet.loose) return null;
  // Sheet lies flat-ish (normal up) and tumbles around x; spins around y.
  const tilt = Math.acos(Math.max(-1, Math.min(1, sheet.tumble)));
  return (
    <mesh position={[sheet.x, sheet.y, z]} rotation={[-Math.PI / 2 + tilt * 0.8, sheet.rot * 1.5, sheet.rot]} material={mat} castShadow>
      <planeGeometry args={[w, w * 0.72]} />
    </mesh>
  );
};
