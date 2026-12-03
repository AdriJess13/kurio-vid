import React, {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {cameraX, getSheet} from '../shared/scene';
import {getPose} from '../shared/walk';
import {Mats, Worker3D} from '../shared/Worker3D';
import {Office3D, OfficeMats, Sheet3D, WALL_Z} from '../shared/Office3D';
import {CameraRig, canvasTex} from '../shared/three-utils';
import {mulberry32} from '../shared/random';

const CYAN = new THREE.Color('#38e8ff');

/** Bloom + ACES output, driven by Remotion's per-frame advance(). */
const PostFX: React.FC = () => {
  const {gl, scene, camera, size} = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), 0.55, 0.25, 0.9));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, size.width, size.height]);
  useLayoutEffect(() => composer.setSize(size.width, size.height), [composer, size]);
  useFrame(() => composer.render(), 1);
  return null;
};

const FloorReflector: React.FC<{x: number}> = ({x}) => {
  const {size} = useThree();
  const refl = useMemo(() => {
    const r = new Reflector(new THREE.PlaneGeometry(30, 10), {
      textureWidth: size.width / 2,
      textureHeight: size.height / 2,
      color: new THREE.Color('#6b7a8c'),
    });
    r.rotation.x = -Math.PI / 2;
    return r;
  }, [size.width, size.height]);
  return <primitive object={refl} position={[x, 0, 1]} />;
};

const useAssets = () =>
  useMemo(() => {
    const S = (color: string, p: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.55, metalness: 0.1, ...p});
    const city = canvasTex(
      256,
      200,
      (c, r) => {
        const g = c.createLinearGradient(0, 0, 0, 200);
        g.addColorStop(0, '#02040a');
        g.addColorStop(1, '#0b1a2e');
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 200);
        for (let layer = 0; layer < 2; layer++) {
          let x = 0;
          while (x < 256) {
            const w = 14 + r() * 26;
            const h = 50 + r() * (layer ? 90 : 140);
            c.fillStyle = layer ? '#081120' : '#050a14';
            c.fillRect(x, 200 - h, w, h);
            for (let yy = 200 - h + 6; yy < 196; yy += 7)
              for (let xx = x + 3; xx < x + w - 3; xx += 5)
                if (r() < 0.32) {
                  c.fillStyle = r() < 0.7 ? '#ffd58a' : '#7fe8ff';
                  c.fillRect(xx, yy, 2, 3);
                }
            x += w + 2;
          }
        }
      },
      {seed: 31},
    );
    const screen = canvasTex(
      64,
      40,
      (c, r) => {
        c.fillStyle = '#062a3a';
        c.fillRect(0, 0, 64, 40);
        for (let i = 0; i < 7; i++) {
          c.fillStyle = r() < 0.5 ? '#3ff0ff' : '#1fa8d8';
          c.fillRect(5, 5 + i * 5, 10 + r() * 44, 2);
        }
      },
      {seed: 4},
    );
    const fogTex = canvasTex(
      256,
      64,
      (c, r) => {
        c.clearRect(0, 0, 256, 64);
        for (let i = 0; i < 40; i++) {
          const x = r() * 256;
          const y = 20 + r() * 30;
          const rad = 20 + r() * 40;
          const g = c.createRadialGradient(x, y, 0, x, y, rad);
          g.addColorStop(0, 'rgba(120,170,210,0.10)');
          g.addColorStop(1, 'rgba(120,170,210,0)');
          c.fillStyle = g;
          c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        }
      },
      {seed: 12, repeat: [3, 1]},
    );
    fogTex.wrapS = THREE.RepeatWrapping;
    const worker: Mats = {
      skin: S('#c99a7c', {roughness: 0.6}),
      hair: S('#141010', {roughness: 0.4}),
      shirt: S('#c7ccd6', {roughness: 0.45}),
      tie: S('#7a0f1f', {roughness: 0.3}),
      trousers: S('#1a1f2b', {roughness: 0.5}),
      shoes: S('#0b0b0d', {roughness: 0.15, metalness: 0.3}),
      paper: S('#e8ecf2', {roughness: 0.7, emissive: new THREE.Color('#223040'), emissiveIntensity: 0.3}),
    };
    const office: OfficeMats = {
      wall: S('#0b1018', {roughness: 0.9}),
      floor: S('#05070a'),
      deskTop: S('#20242c', {roughness: 0.25, metalness: 0.4}),
      deskLeg: S('#3a404c', {metalness: 0.8, roughness: 0.3}),
      monitor: S('#0c0e12', {roughness: 0.2}),
      screen: new THREE.MeshBasicMaterial({map: screen, color: new THREE.Color(2.2, 2.2, 2.2)}),
      board: S('#9aa6b8', {roughness: 0.3}),
      frame: S('#1d222b', {metalness: 0.6, roughness: 0.35}),
      chart: [
        S('#38e8ff', {emissive: CYAN, emissiveIntensity: 0.6}),
        S('#3a8cff', {emissive: new THREE.Color('#3a8cff'), emissiveIntensity: 0.5}),
        S('#38e8ff', {emissive: CYAN, emissiveIntensity: 0.6}),
        S('#ff3a8c', {emissive: new THREE.Color('#ff3a8c'), emissiveIntensity: 0.5}),
        S('#38e8ff', {emissive: CYAN, emissiveIntensity: 0.6}),
      ],
      leaf: S('#0f2a1c', {roughness: 0.6}),
      pot: S('#1c1c22', {roughness: 0.3, metalness: 0.3}),
      clockFace: S('#cfd8e6', {emissive: new THREE.Color('#9fdcff'), emissiveIntensity: 0.4}),
      clockHand: S('#050505'),
      cooler: S('#8a95a6', {roughness: 0.3, metalness: 0.2}),
      bottle: new THREE.MeshPhysicalMaterial({color: '#7fe8ff', transmission: 0, transparent: true, opacity: 0.6, roughness: 0.05, emissive: new THREE.Color('#0a5a6a'), emissiveIntensity: 0.8}),
      glass: new THREE.MeshBasicMaterial({map: city, color: new THREE.Color(1.6, 1.6, 1.6)}),
    };
    const sheet = new THREE.MeshStandardMaterial({color: '#f2f6ff', side: THREE.DoubleSide, emissive: new THREE.Color('#8fdfff'), emissiveIntensity: 0.35});
    const gloss = new THREE.MeshStandardMaterial({color: '#0a0d12', roughness: 0.35, metalness: 0.2, transparent: true, opacity: 0.55});
    const lamp = new THREE.MeshBasicMaterial({color: new THREE.Color(2.2, 2.4, 2.6)});
    const ring = new THREE.MeshBasicMaterial({color: new THREE.Color(0.6, 2.6, 3.2), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false});
    const fog = new THREE.MeshBasicMaterial({map: fogTex, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
    // dust
    const rnd = mulberry32(77);
    const N = 700;
    const base = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      base[i * 3] = -4 + rnd() * 14;
      base[i * 3 + 1] = rnd() * 3;
      base[i * 3 + 2] = -1.2 + rnd() * 4;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
    const dustMat = new THREE.PointsMaterial({color: new THREE.Color(1.4, 1.6, 1.8), size: 0.012, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending});
    return {worker, office, sheet, gloss, lamp, ring, fog, fogTex, dustGeo, dustMat, base};
  }, []);

const RimSpot: React.FC<{from: [number, number, number]; to: [number, number, number]; intensity: number}> = ({from, to, intensity}) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <primitive object={target} position={to} />
      <spotLight position={from} target={target} intensity={intensity} angle={0.6} penumbra={0.8} color={CYAN} distance={8} decay={1.4} />
    </>
  );
};

const Scene: React.FC<{t: number}> = ({t}) => {
  const a = useAssets();
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.0;
  }, [gl]);
  const camX = cameraX(t);
  const pose = getPose(t);
  const sheet = getSheet(t);

  // dust drift (pure function of t)
  const pos = a.dustGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      a.base[i * 3] + Math.sin(t * 0.4 + i) * 0.08 + t * 0.05,
      a.base[i * 3 + 1] + Math.sin(t * 0.3 + i * 1.7) * 0.1,
      a.base[i * 3 + 2] + Math.cos(t * 0.35 + i * 0.7) * 0.05,
    );
  }
  pos.needsUpdate = true;
  a.fogTex.offset.x = t * 0.02;

  const lights = [];
  for (let i = Math.floor((camX - 4) / 2.2); i <= Math.ceil((camX + 4) / 2.2); i++) {
    const lx = i * 2.2 + 0.4;
    lights.push(
      <group key={i}>
        <mesh position={[lx, 2.95, 0.2]} material={a.lamp}>
          <boxGeometry args={[1.1, 0.04, 0.22]} />
        </mesh>
        <mesh position={[lx, 0.006, 0.2]} rotation={[-Math.PI / 2, 0, 0]} material={a.ring}>
          <ringGeometry args={[0.5, 0.56, 64]} />
        </mesh>
        <mesh position={[lx, 0.007, 0.2]} rotation={[-Math.PI / 2, 0, 0]} material={a.ring}>
          <ringGeometry args={[0.78, 0.8, 64]} />
        </mesh>
        <pointLight position={[lx, 2.6, 0.4]} intensity={1.4} distance={4.5} decay={1.6} color="#bfe9ff" />
      </group>,
    );
  }

  return (
    <>
      <CameraRig pos={[camX - 0.4, 1.0, 5.6]} look={[camX, 1.25, 0]} fov={40} />
      <color attach="background" args={['#020409']} />
      <fogExp2 attach="fog" args={['#05101c', 0.11]} />
      <ambientLight intensity={0.12} color="#4a6a9a" />
      {/* cyan rim lights from behind the worker */}
      <RimSpot from={[pose.x - 1.6, 2.2, -1.0]} to={[pose.x, 1.1, 0]} intensity={14} />
      <RimSpot from={[pose.x + 1.4, 2.0, -1.1]} to={[pose.x, 1.1, 0]} intensity={10} />
      <pointLight position={[pose.x + 1.2, 1.7, 2.4]} intensity={3} distance={6} color="#ffb98a" />
      {lights}
      <Office3D mats={a.office} t={t} from={camX - 6} to={camX + 6} floor={false} wallH={3} />
      <mesh position={[camX, 3.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 8]} />
        <meshBasicMaterial color="#030508" />
      </mesh>
      <FloorReflector x={camX} />
      <mesh position={[camX, 0.003, 1]} rotation={[-Math.PI / 2, 0, 0]} material={a.gloss}>
        <planeGeometry args={[30, 10]} />
      </mesh>
      {/* layered fog sheets */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[camX + i * 0.7, 0.35 + i * 0.3, -1.1 + i * 0.35]} material={a.fog}>
          <planeGeometry args={[12, 1.8]} />
        </mesh>
      ))}
      <points geometry={a.dustGeo} material={a.dustMat} />
      <Worker3D pose={pose} mats={a.worker} kind="capsule" />
      <Sheet3D sheet={sheet} mat={a.sheet} />
      <mesh position={[camX, 1.5, WALL_Z + 0.01]} visible={false}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <PostFX />
    </>
  );
};

export const CGIMotion: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <ThreeCanvas width={width} height={height} dpr={1} gl={{antialias: true, preserveDrawingBuffer: true}}>
        <Scene t={t} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
