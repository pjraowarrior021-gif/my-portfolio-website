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

    if (variant === 'raw-concrete') {
      // Heavy architectural slab tilt with crisp directional shadow sweep
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, Math.sin(t * 0.45) * 0.16 + state.pointer.x * 0.22, Math.min(1, delta * 3));
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, (featureActive ? 0.12 : -0.06) - state.pointer.y * 0.12, Math.min(1, delta * 3));
      m.position.y = Math.sin(t * 0.7) * 0.05;
    } else if (variant === 'wire-scaffold') {
      // Isometric axis-locked CAD rotation
      const targetY = featureActive ? Math.PI * 0.25 : Math.sin(t * 0.65) * 0.26 + state.pointer.x * 0.2;
      const targetX = featureActive ? -0.18 : Math.cos(t * 0.5) * 0.06;
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, targetY, Math.min(1, delta * 5));
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, targetX, Math.min(1, delta * 5));
    } else if (variant === 'void-obelisk') {
      // Tall vertical rise / elevation drift
      const targetY = featureActive ? 0.34 : Math.sin(t * 0.8) * 0.14 + scrollProgress * 0.25;
      m.position.y = THREE.MathUtils.lerp(m.position.y, targetY, Math.min(1, delta * 3.5));
      m.rotation.y = Math.sin(t * 0.35) * 0.14 + state.pointer.x * 0.16;
      m.scale.set(1, featureActive ? 1.06 : 1, 1);
    } else {
      // grid-matrix: rhythmic stepped pulse across the frame
      const wave = featureActive ? 1 + Math.sin(t * 3.2) * 0.07 : 1 + Math.sin(t * 1.4) * 0.025;
      m.scale.set(wave, wave, 1);
      m.rotation.z = Math.sin(t * 0.9) * 0.05;
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, state.pointer.x * 0.28 + scrollProgress * 0.35, Math.min(1, delta * 3.5));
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
        <meshStandardMaterial
          map={photoTex}
          side={THREE.DoubleSide}
          roughness={0.38}
          wireframe={variant === 'wire-scaffold' && featureActive}
        />
      </mesh>
    </>
  );
};

export default BrutalistRig;
