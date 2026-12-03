import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Pose, stackSheet, V2} from './walk';

export type Mats = {
  skin: THREE.Material;
  hair: THREE.Material;
  shirt: THREE.Material;
  tie: THREE.Material;
  trousers: THREE.Material;
  shoes: THREE.Material;
  paper: THREE.Material;
};

type Kind = 'box' | 'capsule';

const UP = new THREE.Vector3(0, 1, 0);
const v3 = (p: V2, z: number) => new THREE.Vector3(p.x, p.y, z);

/** A limb segment spanning a -> b. */
export const Bone: React.FC<{
  a: THREE.Vector3;
  b: THREE.Vector3;
  r: number;
  depth?: number;
  mat: THREE.Material;
  kind?: Kind;
  castShadow?: boolean;
}> = ({a, b, r, depth, mat, kind = 'box', castShadow = true}) => {
  const len = a.distanceTo(b);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
  return (
    <mesh position={mid} quaternion={q} material={mat} castShadow={castShadow}>
      {kind === 'box' ? (
        <boxGeometry args={[r * 2, len + r * 0.6, (depth ?? r) * 2]} />
      ) : (
        <capsuleGeometry args={[r, Math.max(0.001, len), 6, 14]} />
      )}
    </mesh>
  );
};

/**
 * Generic 3D office worker driven by the shared 2D pose (side view in the x/y plane).
 * Near side faces +z (the camera).
 */
export const Worker3D: React.FC<{
  pose: Pose;
  mats: Mats;
  kind?: Kind;
  z?: number;
  headSegments?: number;
}> = ({pose, mats, kind = 'box', z = 0, headSegments = 16}) => {
  const eyeMat = useMemo(() => new THREE.MeshBasicMaterial({color: '#1a1412'}), []);
  const zn = z + 0.11;
  const zf = z - 0.11;
  const legs = [
    {l: pose.farLeg, z: zf},
    {l: pose.nearLeg, z: zn},
  ];
  const lean = pose.lean;
  const torsoMid = new THREE.Vector3(
    pose.hip.x + Math.sin(lean) * 0.26,
    pose.hip.y + Math.cos(lean) * 0.26,
    z,
  );
  const head = v3(pose.head, z);
  const hr = pose.headR;

  const paperGeom = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const st = pose.stack;

  return (
    <group>
      {legs.map(({l, z: lz}, i) => {
        const shoeLen = Math.hypot(l.toe.x - l.heel.x, l.toe.y - l.heel.y);
        const shoeMid = new THREE.Vector3((l.toe.x + l.heel.x) / 2, (l.toe.y + l.heel.y) / 2 + 0.045, lz);
        return (
          <group key={i}>
            <Bone a={v3(l.hip, lz)} b={v3(l.knee, lz)} r={0.075} mat={mats.trousers} kind={kind} />
            <Bone a={v3(l.knee, lz)} b={v3(l.ankle, lz)} r={0.062} mat={mats.trousers} kind={kind} />
            <mesh position={shoeMid} rotation={[0, 0, l.footPitch + (kind === 'capsule' ? Math.PI / 2 : 0)]} material={mats.shoes} castShadow>
              {kind === 'box' ? (
                <boxGeometry args={[shoeLen + 0.02, 0.09, 0.12]} />
              ) : (
                <capsuleGeometry args={[0.055, shoeLen - 0.08, 6, 12]} />
              )}
            </mesh>
          </group>
        );
      })}
      {/* pelvis */}
      <mesh position={[pose.hip.x, pose.hip.y, z]} rotation={[0, 0, -lean]} material={mats.trousers} castShadow>
        {kind === 'box' ? <boxGeometry args={[0.27, 0.18, 0.36]} /> : <capsuleGeometry args={[0.15, 0.06, 6, 14]} />}
      </mesh>
      {/* torso */}
      <mesh position={torsoMid} rotation={[0, 0, -lean]} material={mats.shirt} castShadow>
        {kind === 'box' ? <boxGeometry args={[0.27, 0.56, 0.38]} /> : <capsuleGeometry args={[0.15, 0.3, 8, 16]} />}
      </mesh>
      {/* tie on the chest (front = +x) */}
      <mesh
        position={[torsoMid.x + 0.14 + Math.sin(lean) * 0.04, torsoMid.y + 0.04, z]}
        rotation={[0, 0, -lean]}
        material={mats.tie}
      >
        <boxGeometry args={[0.03, 0.4, 0.07]} />
      </mesh>
      {/* neck + head */}
      <Bone a={v3(pose.shoulder, z)} b={v3(pose.neck, z)} r={0.045} mat={mats.skin} kind={kind} />
      <mesh position={head} material={mats.skin} castShadow>
        {kind === 'box' ? <boxGeometry args={[hr * 1.9, hr * 2.1, hr * 1.8]} /> : <sphereGeometry args={[hr * 1.08, headSegments * 2, headSegments]} />}
      </mesh>
      {/* nose */}
      <mesh position={[head.x + hr * 0.98, head.y - hr * 0.05, z]} material={mats.skin}>
        <boxGeometry args={[hr * 0.3, hr * 0.35, hr * 0.25]} />
      </mesh>
      {/* eye (near side) */}
      <mesh position={[head.x + hr * 0.62, head.y + hr * 0.15, z + hr * 0.72]} material={eyeMat}>
        <boxGeometry args={[hr * 0.24, hr * 0.3, hr * 0.12]} />
      </mesh>
      <mesh position={[head.x + hr * 0.62, head.y + hr * 0.15, z - hr * 0.72]} material={eyeMat}>
        <boxGeometry args={[hr * 0.24, hr * 0.3, hr * 0.12]} />
      </mesh>
      {/* hair cap */}
      <mesh position={[head.x - hr * 0.12, head.y + hr * 0.38, z]} material={mats.hair} castShadow>
        {kind === 'box' ? <boxGeometry args={[hr * 2.0, hr * 1.0, hr * 1.95]} /> : <sphereGeometry args={[hr * 1.05, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />}
      </mesh>
      {/* arms */}
      {[
        {a: pose.farArm, z: z - 0.21},
        {a: pose.nearArm, z: z + 0.21},
      ].map(({a, z: az}, i) => (
        <group key={i}>
          <Bone a={v3(a.shoulder, az)} b={v3(a.elbow, az)} r={0.055} mat={mats.shirt} kind={kind} />
          <Bone a={v3(a.elbow, az)} b={v3(a.hand, az)} r={0.048} mat={mats.shirt} kind={kind} />
          <mesh position={v3(a.hand, az)} material={mats.skin} castShadow>
            {kind === 'box' ? <boxGeometry args={[0.08, 0.08, 0.07]} /> : <sphereGeometry args={[0.05, 12, 8]} />}
          </mesh>
        </group>
      ))}
      {/* paper stack resting on the near forearm (centred a bit inwards) */}
      {Array.from({length: st.count}, (_, i) => {
        const s = stackSheet(st, i);
        return (
          <mesh
            key={i}
            geometry={paperGeom}
            material={mats.paper}
            position={[s.x, s.y, z + 0.14]}
            rotation={[0, 0, s.rot]}
            scale={[st.width, st.sheetGap * 0.8, 0.21]}
            castShadow
          />
        );
      })}
    </group>
  );
};
