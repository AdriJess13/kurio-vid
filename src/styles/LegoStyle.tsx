import React, {useLayoutEffect, useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {PAPERS_BEFORE, SLIP_T} from '../shared/constants';
import {cameraX, getSheet} from '../shared/scene';
import {getPose, HUMAN, WalkParams} from '../shared/walk';
import {BlockFn, Office3D, OfficeMats, WALL_Z} from '../shared/Office3D';
import {CameraRig, canvasTex, ContactShadow} from '../shared/three-utils';
import {Layered} from '../shared/Layered';

/**
 * Same shared walk cycle, re-proportioned for a toy minifigure with rigid legs
 * that swing from the hip. Hip height follows the planted leg (inverted
 * pendulum), so the planted foot still never slides.
 */
const LEGO: WalkParams = {
  ...HUMAN,
  period: 0.84,
  stance: 0.5,
  thigh: 0.3,
  shin: 0.3,
  ankleH: 0,
  lift: 0.05,
  torso: 0.52,
  upperArm: 0.22,
  forearm: 0.2,
  lean: 0,
  bob: 0,
  armSwing: 0.55,
};
const LEG_L = 0.6; // hip pivot -> sole

// ---------- materials ----------
const plastic = (color: string, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({color, roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, ...extra});

const useLegoMats = () =>
  useMemo(() => {
    const face = canvasTex(
      512,
      256,
      (c) => {
        c.fillStyle = '#ffd21f';
        c.fillRect(0, 0, 512, 256);
        // face centred at u = 0.25 (faces +x)
        const cx = 128;
        c.fillStyle = '#1a1a1a';
        c.beginPath();
        c.ellipse(cx - 34, 110, 11, 15, 0, 0, Math.PI * 2);
        c.ellipse(cx + 34, 110, 11, 15, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(cx - 31, 105, 4, 0, Math.PI * 2);
        c.arc(cx + 37, 105, 4, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#1a1a1a';
        c.lineWidth = 8;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(cx, 140, 44, 0.2 * Math.PI, 0.8 * Math.PI);
        c.stroke();
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(cx - 52, 78);
        c.lineTo(cx - 18, 72);
        c.moveTo(cx + 18, 72);
        c.lineTo(cx + 52, 78);
        c.stroke();
      },
      {},
    );
    return {
      yellow: plastic('#ffcd1c'),
      face: plastic('#ffffff', {map: face}),
      hair: plastic('#5b3417'),
      shirt: plastic('#f7f7f4'),
      tie: plastic('#d4141c'),
      legs: plastic('#2b3e7a'),
      hips: plastic('#23336a'),
      paper: new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide}),
      shadowOnly: new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}),
    };
  }, []);

type LM = ReturnType<typeof useLegoMats>;

// ---------- bricks ----------
const geoCache = new Map<string, THREE.BufferGeometry>();
const rounded = (w: number, h: number, d: number) => {
  const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`;
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(0.025, w / 4, h / 4, d / 4)));
  return geoCache.get(k)!;
};
const STUD_GEO = new THREE.CylinderGeometry(0.048, 0.048, 0.04, 20);
const PITCH = 0.16;

const Studs: React.FC<{w: number; d: number; y: number; mat: THREE.Material}> = ({w, d, y, mat}) => {
  const nx = Math.min(12, Math.floor(w / PITCH + 0.01));
  const nz = Math.min(8, Math.floor(d / PITCH + 0.01));
  const mesh = useMemo(() => {
    if (nx < 1 || nz < 1) return null;
    const m = new THREE.InstancedMesh(STUD_GEO, mat, nx * nz);
    const o = new THREE.Object3D();
    let i = 0;
    for (let a = 0; a < nx; a++)
      for (let b = 0; b < nz; b++) {
        o.position.set((a - (nx - 1) / 2) * PITCH, y + 0.02, (b - (nz - 1) / 2) * PITCH);
        o.updateMatrix();
        m.setMatrixAt(i++, o.matrix);
      }
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [nx, nz, y, mat]);
  return mesh ? <primitive object={mesh} /> : null;
};

export const LegoBlock: BlockFn = ({position, size, mat, rotation}) => (
  <group position={position} rotation={rotation}>
    <mesh geometry={rounded(...size)} material={mat} castShadow receiveShadow />
    {size[0] >= 0.15 && size[2] >= 0.15 && <Studs w={size[0]} d={size[2]} y={size[1] / 2} mat={mat} />}
  </group>
);

// ---------- environment ----------
const Env: React.FC = () => {
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    return () => {
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  return null;
};

const Lights: React.FC<{x: number}> = ({x}) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <hemisphereLight args={['#ffffff', '#c9d2e0', 0.35]} />
      <primitive object={target} position={[x, 0, 0]} />
      <directionalLight
        position={[x - 3, 6, 2.5]}
        target={target}
        intensity={3.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-radius={6}
        shadow-bias={-0.0004}
      />
    </>
  );
};

// ---------- minifigure ----------
type Fig = {
  hip: {x: number; y: number};
  legA: [number, number]; // [far, near] rotation about z (+ = forward)
  armFar: number;
  armNear: number;
};

const figAt = (t: number): Fig => {
  const pose = getPose(t, LEGO);
  const hx = pose.x;
  const ax = [pose.farLeg, pose.nearLeg];
  const stance = ax.find((l) => l.inStance) ?? ax[0];
  const dx = hx - stance.ankle.x;
  const hy = Math.sqrt(Math.max(0.01, LEG_L * LEG_L - dx * dx));
  const ang = (l: (typeof ax)[0]) => {
    const fx = l.inStance ? l.ankle.x : l.ankle.x;
    const fy = l.inStance ? 0 : l.ankle.y;
    return Math.atan2(fx - hx, hy - fy);
  };
  return {hip: {x: hx, y: hy}, legA: [ang(ax[0]), ang(ax[1])], armFar: pose.farArm.upperAngle * 1.2, armNear: 0.95 + 0.04 * Math.sin(t * 15)};
};

// local offsets (figure space, hip pivot at origin)
const SHOULDER_Y = 0.6;
const ARM_Z = 0.27;
const HAND_LOCAL = new THREE.Vector3(0.13, -0.36, 0);
const handWorld = (f: Fig) => {
  const a = f.armNear;
  const h = HAND_LOCAL.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), a);
  return {x: f.hip.x + h.x, y: f.hip.y + SHOULDER_Y + h.y};
};
const paperPos = (f: Fig, i: number) => {
  const h = handWorld(f);
  return {x: h.x + 0.02, y: h.y + 0.08 + i * 0.022};
};

const Arm: React.FC<{a: number; z: number; m: LM; side: 1 | -1}> = ({a, z, m, side}) => (
  <group position={[0, SHOULDER_Y, z]} rotation={[0, 0, a]}>
    <mesh material={m.shirt} castShadow position={[0, -0.02, 0]}>
      <sphereGeometry args={[0.085, 20, 14]} />
    </mesh>
    <mesh material={m.shirt} castShadow position={[0.02, -0.15, 0]} rotation={[0, 0, 0.15]}>
      <cylinderGeometry args={[0.075, 0.08, 0.26, 18]} />
    </mesh>
    <mesh material={m.shirt} castShadow position={[0.08, -0.28, 0]} rotation={[0, 0, 0.9]}>
      <cylinderGeometry args={[0.07, 0.075, 0.16, 18]} />
    </mesh>
    {/* wrist + claw hand */}
    <mesh material={m.yellow} castShadow position={[0.13, -0.33, 0]} rotation={[0, 0, 0.9]}>
      <cylinderGeometry args={[0.035, 0.035, 0.08, 12]} />
    </mesh>
    <mesh material={m.yellow} castShadow position={[0.15, -0.37, 0]} rotation={[0, side * 0, 0.9 + Math.PI / 2]}>
      <torusGeometry args={[0.055, 0.026, 10, 20, Math.PI * 1.45]} />
    </mesh>
  </group>
);

const Minifig: React.FC<{f: Fig; m: LM; count: number}> = ({f, m, count}) => (
  <group>
    <group position={[f.hip.x, f.hip.y, 0]}>
      {/* legs: rigid, swing from the hip */}
      {[-1, 1].map((s, i) => (
        <group key={s} position={[0, 0, s * 0.11]} rotation={[0, 0, f.legA[i]]}>
          <mesh geometry={rounded(0.27, 0.44, 0.21)} material={m.legs} position={[0, -0.26, 0]} castShadow />
          <mesh geometry={rounded(0.34, 0.12, 0.21)} material={m.legs} position={[0.035, -0.54, 0]} castShadow />
        </group>
      ))}
      <mesh material={m.hips} position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.46, 16]} />
      </mesh>
      <mesh geometry={rounded(0.28, 0.1, 0.46)} material={m.hips} position={[0, 0.06, 0]} castShadow />
      {/* torso: tapered */}
      <group position={[0, 0.36, 0]} scale={[0.56, 1, 1]}>
        <mesh material={m.shirt} rotation={[0, Math.PI / 4, 0]} castShadow>
          <cylinderGeometry args={[0.235, 0.33, 0.5, 4]} />
        </mesh>
      </group>
      {/* tie */}
      <mesh material={m.tie} position={[0.118, 0.36, 0]} rotation={[0, 0, 0.074]} castShadow>
        <boxGeometry args={[0.02, 0.34, 0.07]} />
      </mesh>
      <mesh material={m.tie} position={[0.1, 0.56, 0]} rotation={[0, 0, 0.074]}>
        <boxGeometry args={[0.03, 0.06, 0.09]} />
      </mesh>
      {/* neck + head + hair */}
      <mesh material={m.yellow} position={[0, 0.64, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.05, 16]} />
      </mesh>
      <mesh material={m.face} position={[0, 0.81, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.3, 40, 1]} />
      </mesh>
      <mesh material={m.hair} position={[-0.01, 0.92, 0]} scale={[1, 0.62, 1]} castShadow>
        <sphereGeometry args={[0.2, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
      </mesh>
      <mesh material={m.hair} position={[-0.015, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.192, 0.192, 0.26, 32, 1, false, Math.PI, Math.PI]} />
      </mesh>
      {/* arms (far swings, near carries the papers) */}
      <Arm a={f.armFar} z={-ARM_Z} m={m} side={-1} />
      <Arm a={f.armNear} z={ARM_Z} m={m} side={1} />
    </group>
    {/* paper stack resting on the near hand */}
    {Array.from({length: count}, (_, i) => {
      const p = paperPos(f, i);
      return (
        <mesh key={i} material={m.paper} position={[p.x, p.y, ARM_Z - 0.02]} rotation={[0, 0, (i % 2 ? 1 : -1) * 0.03]} castShadow>
          <boxGeometry args={[0.36, 0.014, 0.26]} />
        </mesh>
      );
    })}
  </group>
);

/** Loose sheet: shared trajectory, shifted so it starts exactly on top of this rig's stack. */
const legoSheet = (t: number) => {
  const s = getSheet(t, LEGO);
  const ref = getSheet(SLIP_T, LEGO);
  const top = paperPos(figAt(SLIP_T), PAPERS_BEFORE - 1);
  return {...s, x: s.x + (top.x - ref.x), y: s.y + (top.y - ref.y)};
};

// ---------- floor / wall ----------
const TileFloor: React.FC<{x: number; mat: THREE.Material; grout: THREE.Material}> = ({x, mat, grout}) => {
  const x0 = Math.floor(x / 0.64) * 0.64 - 7.68;
  const mesh = useMemo(() => {
    const cols = 26;
    const rows = 12;
    const m = new THREE.InstancedMesh(rounded(0.62, 0.05, 0.62), mat, cols * rows);
    const o = new THREE.Object3D();
    let i = 0;
    for (let a = 0; a < cols; a++)
      for (let b = 0; b < rows; b++) {
        o.position.set(a * 0.64, -0.025, WALL_Z + 0.32 + b * 0.64);
        o.updateMatrix();
        m.setMatrixAt(i++, o.matrix);
      }
    m.receiveShadow = true;
    return m;
  }, [mat]);
  return (
    <group>
      <mesh position={[x, -0.03, 2]} rotation={[-Math.PI / 2, 0, 0]} material={grout} receiveShadow>
        <planeGeometry args={[40, 12]} />
      </mesh>
      <primitive object={mesh} position={[x0, 0, 0]} />
    </group>
  );
};

const BrickWall: React.FC<{x: number; mats: THREE.Material[]}> = ({x, mats}) => {
  const x0 = Math.floor(x / 1.28) * 1.28 - 8.96;
  const meshes = useMemo(
    () =>
      mats.map((mat, mi) => {
        const cols = 15;
        const rows = 10;
        const m = new THREE.InstancedMesh(rounded(1.26, 0.3, 0.2), mat, cols * rows);
        const o = new THREE.Object3D();
        let n = 0;
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) {
            if ((r * 7 + c * 3) % mats.length !== mi) continue;
            o.position.set(c * 1.28 + (r % 2) * 0.64, 0.16 + r * 0.32, WALL_Z - 0.1);
            o.updateMatrix();
            m.setMatrixAt(n++, o.matrix);
          }
        m.count = n;
        m.receiveShadow = true;
        return m;
      }),
    [mats],
  );
  return (
    <group position={[x0, 0, 0]}>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  );
};

const useOffice = () =>
  useMemo(() => {
    const office: OfficeMats = {
      wall: plastic('#f2f0ea'),
      floor: plastic('#d9dce1'),
      deskTop: plastic('#e3a33a'),
      deskLeg: plastic('#7a7f87'),
      monitor: plastic('#2c2f35'),
      screen: new THREE.MeshBasicMaterial({color: '#7fd4ff'}),
      board: plastic('#ffffff'),
      frame: plastic('#9aa1ab'),
      chart: [plastic('#0a5ad6'), plastic('#16a34a'), plastic('#f5b70a'), plastic('#d4141c'), plastic('#7c3aed')],
      leaf: plastic('#16a34a'),
      pot: plastic('#c2410c'),
      clockFace: plastic('#ffffff'),
      clockHand: plastic('#111111'),
      cooler: plastic('#e8eef5'),
      bottle: new THREE.MeshPhysicalMaterial({color: '#6cc6ff', transparent: true, opacity: 0.7, roughness: 0.05, clearcoat: 1}),
      glass: new THREE.MeshBasicMaterial({color: '#bfe6ff'}),
    };
    const wallMats = [plastic('#f4efe6'), plastic('#ebe4d6'), plastic('#f8f5ef')];
    const tile = plastic('#d5d9df', {roughness: 0.15, clearcoatRoughness: 0.03});
    const grout = plastic('#b9bec6');
    return {office, wallMats, tile, grout};
  }, []);

const cam = (t: number) => {
  const cx = cameraX(t, LEGO);
  return {pos: [cx + 1.6, 1.35, 5.3] as [number, number, number], look: [cx - 0.05, 0.85, 0] as [number, number, number]};
};

const Background: React.FC<{t: number}> = ({t}) => {
  const o = useOffice();
  const m = useLegoMats();
  const c = cam(t);
  const f = figAt(t);
  const shadowMats = useMemo(() => Object.fromEntries(Object.keys(m).map((k) => [k, m.shadowOnly])) as unknown as LM, [m]);
  const s = legoSheet(t);
  return (
    <>
      <CameraRig pos={c.pos} look={c.look} fov={36} />
      <color attach="background" args={['#eef2f7']} />
      <Env />
      <Lights x={f.hip.x} />
      <TileFloor x={c.look[0]} mat={o.tile} grout={o.grout} />
      <BrickWall x={c.look[0]} mats={o.wallMats} />
      <Office3D mats={o.office} Block={LegoBlock} t={t} from={c.look[0] - 6} to={c.look[0] + 7} floor={false} wall={false} />
      <ContactShadow x={f.hip.x + 0.03} w={0.95} d={0.7} opacity={0.4} />
      {/* invisible copy of the figure so it casts its shadow onto the blurred layer */}
      <Minifig f={f} m={shadowMats} count={t < SLIP_T ? PAPERS_BEFORE : PAPERS_BEFORE - 1} />
      {s.loose && (
        <mesh position={[s.x, s.y, ARM_Z]} rotation={[-Math.PI / 2 + Math.acos(s.tumble) * 0.8, s.rot * 1.5, s.rot]} material={m.shadowOnly} castShadow>
          <planeGeometry args={[0.36, 0.26]} />
        </mesh>
      )}
    </>
  );
};

const Foreground: React.FC<{t: number}> = ({t}) => {
  const m = useLegoMats();
  const c = cam(t);
  const f = figAt(t);
  const s = legoSheet(t);
  return (
    <>
      <CameraRig pos={c.pos} look={c.look} fov={36} />
      <Env />
      <Lights x={f.hip.x} />
      <Minifig f={f} m={m} count={t < SLIP_T ? PAPERS_BEFORE : PAPERS_BEFORE - 1} />
      {s.loose && (
        <mesh position={[s.x, s.y, ARM_Z]} rotation={[-Math.PI / 2 + Math.acos(s.tumble) * 0.8, s.rot * 1.5, s.rot]} material={m.paper} castShadow>
          <planeGeometry args={[0.36, 0.26]} />
        </mesh>
      )}
    </>
  );
};

export const LegoStyle: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return <Layered bg={<Background t={t} />} fg={<Foreground t={t} />} blur={5} background="#eef2f7" toneMapping={THREE.NeutralToneMapping} />;
};
