import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePhotoTexture } from '../../utils/photoTexture';
import type { TemplateSceneProps } from '../types';

const TopologyRig: React.FC<TemplateSceneProps> = ({
  data,
  template,
  scrollProgress,
  reducedMotion,
  interactiveState,
}) => {
  const photoRef = useRef<THREE.Mesh>(null);
  const featureActive = Boolean(interactiveState.featureActive);
  const accent = template.palette.accent;
  const variant = template.sceneVariant;

  const photoTex = usePhotoTexture(
    data.profile.avatarUrl,
    data.profile.name,
    accent,
    template.palette.bg,
    template.palette.text
  );

  useFrame((state, delta) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    const m = photoRef.current;
    if (!m || reducedMotion) return;

    if (variant === 'latency-globe') {
      m.rotation.y += delta * (featureActive ? 1.2 : 0.45);
      m.rotation.x = Math.sin(t * 0.7) * 0.12;
    } else if (variant === 'system-arch-graph') {
      // Figure-8 Lissajous float
      m.position.x = Math.sin(t * 0.9) * 0.25;
      m.position.y = Math.sin(t * 1.8) * 0.14;
      m.rotation.y = Math.cos(t * 0.9) * 0.24;
    } else if (variant === 'git-branch-tree') {
      const targetAngle = featureActive ? -0.35 : Math.sin(t * 0.8) * 0.26;
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, targetAngle, delta * 4);
      m.rotation.z = Math.sin(t * 0.6) * 0.06;
    } else {
      // neural-constellation
      const pulse = featureActive ? 1 + Math.sin(t * 4) * 0.06 : 1 + Math.sin(t * 1.5) * 0.025;
      m.scale.set(pulse, pulse, 1);
      m.rotation.y = Math.sin(t * 0.6) * 0.22 + state.pointer.x * 0.25;
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, -state.pointer.y * 0.15 + scrollProgress * 0.25, delta * 3);
    }
  });

  return (
    <>
      <ambientLight intensity={0.85} />
      <pointLight position={[3, 3, 4]} intensity={1.3} color={accent} />

      <mesh ref={photoRef}>
        <planeGeometry args={[2.4, 3.0]} />
        <meshStandardMaterial map={photoTex} side={THREE.DoubleSide} roughness={0.3} />
      </mesh>
    </>
  );
};

export default TopologyRig;
