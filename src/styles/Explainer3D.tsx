import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {cameraX, getSheet} from '../shared/scene';
import {getPose} from '../shared/walk';
import {Mats, Worker3D} from '../shared/Worker3D';
import {BlockFn, Office3D, OfficeMats, Sheet3D} from '../shared/Office3D';
import {CameraRig, ContactShadow} from '../shared/three-utils';
import {Layered} from '../shared/Layered';

const clay = (color: string, gloss = 0.35) =>
  new THREE.MeshPhysicalMaterial({color, roughness: 0.55, clearcoat: gloss, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.8});

const geo = new Map<string, THREE.BufferGeometry>();
/** Soft, pillowy "clay" block. */
const ClayBlock: BlockFn = ({position, size, mat, rotation}) => {
  const k = size.map((v) => v.toFixed(3)).join('|');
  if (!geo.has(k)) geo.set(k, new RoundedBoxGeometry(size[0], size[1], size[2], 4, Math.min(0.06, ...size.map((v) => v / 2.2))));
  return <mesh geometry={geo.get(k)} position={position} rotation={rotation} material={mat} castShadow receiveShadow />;
};

const useMats = () =>
  useMemo(() => {
    const worker: Mats = {
      skin: clay('#f6c6a8', 0.25),
      hair: clay('#5a3a2e', 0.6),
      shirt: clay('#fdfaf3', 0.3),
      tie: clay('#ff6f61', 0.6),
      trousers: clay('#4f6d8f', 0.3),
      shoes: clay('#3a3f4a', 0.8),
      paper: clay('#ffffff', 0.1),
    };
    const office: OfficeMats = {
      wall: clay('#ffd9c2', 0.1),
      floor: clay('#bfe8d6', 0.2),
      deskTop: clay('#ffffff', 0.4),
      deskLeg: clay('#8fd6bd', 0.5),
      monitor: clay('#4a5568', 0.6),
      screen: new THREE.MeshBasicMaterial({color: '#9ef0db'}),
      board: clay('#ffffff', 0.3),
      frame: clay('#8fd6bd', 0.4),
      chart: [clay('#ff8c7a'), clay('#7fd8be'), clay('#ffc56e'), clay('#ff8c7a'), clay('#8fb8ff')],
      leaf: clay('#5cc49a', 0.5),
      pot: clay('#ff9d80', 0.5),
      clockFace: clay('#ffffff'),
      clockHand: clay('#4a5568'),
      cooler: clay('#ffffff', 0.4),
      bottle: new THREE.MeshPhysicalMaterial({color: '#9fe3ff', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75}),
      glass: new THREE.MeshBasicMaterial({color: '#cdf3ff'}),
    };
    const sheet = clay('#ffffff', 0.1);
    sheet.side = THREE.DoubleSide;
    return {worker, office, sheet};
  }, []);

const cam = (t: number) => {
  const x = getPose(t).x;
  // close to the worker, slightly low, 3/4 front angle
  return {pos: [x + 1.75, 0.68, 3.25] as [number, number, number], look: [x + 0.12, 0.98, 0] as [number, number, number]};
};

const Lights: React.FC<{x: number}> = ({x}) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <hemisphereLight args={['#fff4ea', '#cdeee2', 1.3]} />
      <primitive object={target} position={[x, 0, -0.4]} />
      <directionalLight
        position={[x - 2, 5, 3]}
        target={target}
        intensity={2.2}
        color="#fff1e0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[x + 3, 2, 4]} intensity={0.6} color="#d6fff0" />
    </>
  );
};

const Background: React.FC<{t: number}> = ({t}) => {
  const m = useMats();
  const c = cam(t);
  const camX = cameraX(t);
  return (
    <>
      <CameraRig pos={c.pos} look={c.look} fov={42} />
      <color attach="background" args={['#ffe3d1']} />
      <Lights x={c.look[0]} />
      <Office3D mats={m.office} Block={ClayBlock} t={t} from={camX - 5} to={camX + 6} />
    </>
  );
};

const Foreground: React.FC<{t: number}> = ({t}) => {
  const m = useMats();
  const c = cam(t);
  const pose = getPose(t);
  const sheet = getSheet(t);
  return (
    <>
      <CameraRig pos={c.pos} look={c.look} fov={42} />
      <Lights x={c.look[0]} />
      <ContactShadow x={pose.x + 0.04} w={1.0} d={0.55} opacity={0.38} />
      <ContactShadow x={pose.nearLeg.ankle.x} z={0.11} w={0.34} d={0.2} opacity={pose.nearLeg.inStance ? 0.45 : 0.2} />
      <ContactShadow x={pose.farLeg.ankle.x} z={-0.11} w={0.34} d={0.2} opacity={pose.farLeg.inStance ? 0.45 : 0.2} />
      <Worker3D pose={pose} mats={m.worker} kind="capsule" headSegments={24} />
      <Sheet3D sheet={sheet} mat={m.sheet} />
    </>
  );
};

export const Explainer3D: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return <Layered bg={<Background t={t} />} fg={<Foreground t={t} />} blur={14} background="#ffe3d1" toneMapping={THREE.NeutralToneMapping} exposure={1.05} />;
};
