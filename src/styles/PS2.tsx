import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {cameraX, getSheet} from '../shared/scene';
import {getPose} from '../shared/walk';
import {Mats, Worker3D} from '../shared/Worker3D';
import {Office3D, OfficeMats, Sheet3D, WALL_Z} from '../shared/Office3D';
import {CameraRig, canvasTex} from '../shared/three-utils';

// Render at 1/3 resolution and scale up with nearest-neighbour.
const LW = 360;
const LH = 640;

const useMats = () =>
  useMemo(() => {
    const L = (color: string, map?: THREE.Texture, extra: THREE.MeshLambertMaterialParameters = {}) =>
      new THREE.MeshLambertMaterial({color, map, flatShading: true, ...extra});
    const noiseTex = (base: string, dots: string[], n = 16, seed = 3, rep: [number, number] = [1, 1]) =>
      canvasTex(
        n,
        n,
        (c, r) => {
          c.fillStyle = base;
          c.fillRect(0, 0, n, n);
          for (let i = 0; i < n * n * 0.35; i++) {
            c.fillStyle = dots[Math.floor(r() * dots.length)];
            c.fillRect(Math.floor(r() * n), Math.floor(r() * n), 1, 1);
          }
        },
        {nearest: true, seed, repeat: rep},
      );
    const carpet = noiseTex('#7a5a4a', ['#6c4e40', '#86665a', '#5f463a'], 16, 11, [40, 6]);
    const wallTex = canvasTex(
      16,
      16,
      (c, r) => {
        c.fillStyle = '#c9a98a';
        c.fillRect(0, 0, 16, 16);
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (r() < 0.25) { c.fillStyle = r() < 0.5 ? '#bf9f80' : '#d3b394'; c.fillRect(x, y, 1, 1); }
        c.fillStyle = '#a8876a';
        c.fillRect(0, 12, 16, 1);
      },
      {nearest: true, repeat: [24, 3], seed: 5},
    );
    const wood = canvasTex(
      16,
      8,
      (c, r) => {
        c.fillStyle = '#8c5a36';
        c.fillRect(0, 0, 16, 8);
        for (let y = 0; y < 8; y += 2) { c.fillStyle = '#7a4c2c'; c.fillRect(0, y, 16, 1); }
        for (let i = 0; i < 12; i++) { c.fillStyle = '#a06a42'; c.fillRect(Math.floor(r() * 16), Math.floor(r() * 8), 2, 1); }
      },
      {nearest: true, seed: 9},
    );
    const screen = canvasTex(
      8,
      8,
      (c) => {
        c.fillStyle = '#2a6fb0';
        c.fillRect(0, 0, 8, 8);
        c.fillStyle = '#8fd0ff';
        c.fillRect(1, 1, 5, 1);
        c.fillRect(1, 3, 3, 1);
        c.fillRect(1, 5, 4, 1);
      },
      {nearest: true},
    );
    const sunset = canvasTex(
      8,
      8,
      (c) => {
        const rows = ['#3b2a5c', '#6a2f62', '#b43f5a', '#e2694a', '#f59a45', '#ffc85a', '#ffdd8a', '#ffb070'];
        rows.forEach((col, y) => { c.fillStyle = col; c.fillRect(0, y, 8, 1); });
        c.fillStyle = '#fff2b0';
        c.fillRect(3, 5, 2, 2);
        c.fillStyle = '#3a2440';
        c.fillRect(0, 7, 3, 1);
        c.fillRect(5, 6, 3, 2);
      },
      {nearest: true},
    );
    const shirt = noiseTex('#e8ecf2', ['#d6dce6', '#c7d0de'], 8, 21);
    const trousers = noiseTex('#36405a', ['#2c3550', '#3e4a66'], 8, 23);
    const skin = noiseTex('#e2b48c', ['#d6a67e'], 4, 25);
    const chartTex = canvasTex(8, 8, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 8, 8); c.fillStyle = '#c8ccd2'; c.fillRect(0, 7, 8, 1); }, {nearest: true});

    const worker: Mats = {
      skin: L('#ffffff', skin),
      hair: L('#3a2618'),
      shirt: L('#ffffff', shirt),
      tie: L('#b8262e'),
      trousers: L('#ffffff', trousers),
      shoes: L('#1c1714'),
      paper: L('#f4f1e6'),
    };
    const office: OfficeMats = {
      wall: L('#ffffff', wallTex),
      floor: L('#ffffff', carpet),
      deskTop: L('#ffffff', wood),
      deskLeg: L('#4a4a52'),
      monitor: L('#3a3c44'),
      screen: new THREE.MeshBasicMaterial({map: screen, fog: false}),
      board: L('#ffffff', chartTex),
      frame: L('#8f8a84'),
      chart: [L('#3d7fd6'), L('#4fae63'), L('#e8b13a'), L('#d6543f'), L('#7f58c9')],
      leaf: L('#3f8a3a'),
      pot: L('#b45d33'),
      clockFace: L('#f2ecd8'),
      clockHand: L('#222222'),
      cooler: L('#d8dde4'),
      bottle: new THREE.MeshLambertMaterial({color: '#7fc4f0', transparent: true, opacity: 0.85}),
      glass: new THREE.MeshBasicMaterial({map: sunset, fog: false}),
    };
    const sheet = new THREE.MeshLambertMaterial({color: '#f4f1e6', side: THREE.DoubleSide});
    const ceiling = L('#b89878');
    return {worker, office, sheet, ceiling};
  }, []);

const Scene: React.FC<{t: number}> = ({t}) => {
  const m = useMats();
  const camX = cameraX(t);
  const pose = getPose(t);
  const sheet = getSheet(t);
  return (
    <>
      <CameraRig pos={[camX, 1.35, 5.4]} look={[camX, 1.05, 0]} fov={38} />
      <color attach="background" args={['#d88a5a']} />
      <fog attach="fog" args={['#d9895c', 4.5, 13]} />
      <ambientLight intensity={1.6} color="#ffd9b8" />
      <directionalLight position={[-3, 5, 4]} intensity={2.2} color="#ffb070" />
      <hemisphereLight args={['#ffcf9a', '#5a3a40', 0.6]} />
      <Office3D mats={m.office} t={t} from={camX - 6} to={camX + 6} />
      {/* ceiling strip + baseboard */}
      <mesh position={[camX, 3.1, WALL_Z + 1.5]} rotation={[Math.PI / 2, 0, 0]} material={m.ceiling}>
        <planeGeometry args={[20, 3]} />
      </mesh>
      <Worker3D pose={pose} mats={m.worker} kind="box" />
      <Sheet3D sheet={sheet} mat={m.sheet} />
      {/* blob shadow, PS2-style */}
      <mesh position={[pose.x, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.38, 8]} />
        <meshBasicMaterial color="#000" transparent opacity={0.35} />
      </mesh>
    </>
  );
};

export const PS2: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{width: LW, height: LH, transform: `scale(${width / LW}, ${height / LH})`, transformOrigin: '0 0', imageRendering: 'pixelated'}}>
        <ThreeCanvas width={LW} height={LH} dpr={1} gl={{antialias: false, preserveDrawingBuffer: true}} style={{imageRendering: 'pixelated'}} linear={false} flat>
          <Scene t={t} />
        </ThreeCanvas>
      </div>
      {/* faint scanlines + slight vignette */}
      <AbsoluteFill
        style={{
          background: 'repeating-linear-gradient(to bottom, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 2px, rgba(0,0,0,0) 3px, rgba(0,0,0,0) 6px)',
          mixBlendMode: 'multiply',
        }}
      />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)'}} />
    </AbsoluteFill>
  );
};
