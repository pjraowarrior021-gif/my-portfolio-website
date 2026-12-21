import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePhotoTexture } from '../../utils/photoTexture';
import type { TemplateSceneProps } from '../types';

const BrutalistRig: React.FC<TemplateSceneProps> = ({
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

    if (variant === 'kinetic-pendulum') {
      m.rotation.z = Math.sin(t * (featureActive ? 2.4 : 1.15)) * 0.24;
    } else if (variant === 'monolith-slab') {
      const targetRot = featureActive ? Math.PI * 0.5 : scrollProgress * 0.8 + Math.sin(t * 0.5) * 0.22;
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, targetRot, Math.min(1, delta * 4));
    } else if (variant === 'swiss-wiregrid') {
      const snap = featureActive ? Math.PI * 0.12 : Math.sin(t * 0.7) * 0.22;
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, snap + state.pointer.x * 0.2, delta * 5);
    } else {
      m.rotation.y = THREE.MathUtils.lerp(
        m.rotation.y,
        Math.sin(t * 0.5) * 0.18 + state.pointer.x * 0.28 + scrollProgress * 0.45,
        Math.min(1, delta * 3.5)
      );
      m.position.y = Math.sin(t * 0.9) * 0.08;
    }
  });

  const lightX = variant === 'raw-concrete' && featureActive ? -4 : 4;

  return (
    <>
      <ambientLight intensity={0.78} />
      <directionalLight position={[lightX, 4.5, 4]} intensity={1.7} color="#ffffff" />
      <pointLight position={[0, -2, 3]} intensity={0.7} color={accent} />

      <mesh ref={photoRef}>
        <planeGeometry args={[2.4, 3.0]} />
        <meshStandardMaterial map={photoTex} side={THREE.DoubleSide} roughness={0.38} />
      </mesh>
    </>
  );
};

export default BrutalistRig;
