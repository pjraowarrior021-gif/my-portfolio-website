import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePhotoTexture } from '../../utils/photoTexture';
import type { TemplateSceneProps } from '../types';

const HardwareRig: React.FC<TemplateSceneProps> = ({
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

    if (variant === 'anodized-audio') {
      // Precision stepped rotary detent tilt
      const step = Math.floor(t * (featureActive ? 3 : 1.5)) * 0.25;
      m.rotation.z = THREE.MathUtils.lerp(m.rotation.z, Math.sin(step) * 0.14, delta * 8);
      m.rotation.y = Math.sin(t * 0.45) * 0.18;
    } else if (variant === 'optics-lens') {
      const targetZ = featureActive ? 0.65 : Math.sin(t * 1.1) * 0.35;
      m.position.z = THREE.MathUtils.lerp(m.position.z, targetZ, delta * 4);
      m.rotation.y = state.pointer.x * 0.25;
    } else {
      const targetZ = featureActive ? 0.45 : 0;
      m.position.z = THREE.MathUtils.lerp(m.position.z, targetZ, delta * 5);
      m.rotation.y = THREE.MathUtils.lerp(
        m.rotation.y,
        state.pointer.x * 0.35 + Math.sin(t * 0.55) * 0.2 + scrollProgress * 0.4,
        Math.min(1, delta * 3.5)
      );
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, -state.pointer.y * 0.2, Math.min(1, delta * 3.5));
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 4, 4]} intensity={1.5} color="#ffffff" />
      <pointLight position={[-3, -2, 3]} intensity={featureActive ? 1.8 : 0.9} color={accent} />

      <mesh ref={photoRef}>
        <planeGeometry args={[2.4, 3.0]} />
        <meshStandardMaterial
          map={photoTex}
          side={THREE.DoubleSide}
          roughness={variant === 'ceramic-minimal' ? 0.55 : 0.18}
          metalness={0.14}
        />
      </mesh>
    </>
  );
};

export default HardwareRig;
