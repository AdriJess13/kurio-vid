import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {mulberry32} from './random';

/** Positions the default camera every frame (deterministic, no controls). */
export const CameraRig: React.FC<{
  pos: [number, number, number];
  look: [number, number, number];
  fov?: number;
}> = ({pos, look, fov = 45}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.fov = fov;
    camera.aspect = size.width / size.height;
    camera.near = 0.05;
    camera.far = 120;
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Tiny procedural canvas texture (seeded). */
export const canvasTex = (
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, rnd: () => number) => void,
  opts: {nearest?: boolean; repeat?: [number, number]; seed?: number; srgb?: boolean} = {},
) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  paint(ctx, mulberry32(opts.seed ?? 7));
  const tex = new THREE.CanvasTexture(c);
  if (opts.nearest) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
  }
  if (opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(...opts.repeat);
  }
  if (opts.srgb !== false) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

/** Soft radial contact shadow lying on the floor. */
export const ContactShadow: React.FC<{x: number; z?: number; w?: number; d?: number; opacity?: number}> = ({x, z = 0, w = 1, d = 0.6, opacity = 0.45}) => {
  const mat = React.useMemo(() => {
    const tex = canvasTex(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.45, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
    return new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, toneMapped: false});
  }, []);
  mat.opacity = opacity;
  return (
    <mesh position={[x, 0.004, z]} rotation={[-Math.PI / 2, 0, 0]} material={mat} renderOrder={1}>
      <planeGeometry args={[w, d]} />
    </mesh>
  );
};
