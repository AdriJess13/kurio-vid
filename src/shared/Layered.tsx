import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';

/**
 * Shallow depth-of-field by layers: the background (office) renders in its own
 * WebGL canvas and is blurred with CSS; the subject renders on top in a second,
 * transparent canvas and stays sharp. Both use the same camera rig.
 */
export const Layered: React.FC<{bg: React.ReactNode; fg: React.ReactNode; blur: number; background: string; toneMapping?: THREE.ToneMapping; exposure?: number}> = ({
  bg,
  fg,
  blur,
  background,
  toneMapping = THREE.ACESFilmicToneMapping,
  exposure = 1,
}) => {
  const {width, height} = useVideoConfig();
  const glProps = {antialias: true, preserveDrawingBuffer: true, alpha: true};
  const onCreated = ({gl}: {gl: THREE.WebGLRenderer}) => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.toneMapping = toneMapping;
    gl.toneMappingExposure = exposure;
  };
  return (
    <AbsoluteFill style={{background}}>
      {/* blurred background layer */}
      <AbsoluteFill style={{filter: `blur(${blur}px)`}}>
        <ThreeCanvas width={width} height={height} dpr={1} gl={glProps} shadows onCreated={onCreated as never}>
          {bg}
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill>
        <ThreeCanvas width={width} height={height} dpr={1} gl={glProps} shadows onCreated={onCreated as never}>
          {fg}
        </ThreeCanvas>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
