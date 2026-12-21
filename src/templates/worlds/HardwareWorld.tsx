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

    if (variant === 'rotary-dial') {
      // Precision stepped rotary detent click
      const step = Math.floor(t * (featureActive ? 3 : 1.5)) * 0.28;
      m.rotation.z = THREE.MathUtils.lerp(m.rotation.z, Math.sin(step) * 0.14, delta * 9);
      m.rotation.y = Math.sin(t * 0.45) * 0.16;
    } else if (variant === 'optical-lens') {
      // Smooth focal-plane dolly zoom matching f/1.4 ↔ f/8
      const targetZ = featureActive ? 0.65 : Math.sin(t * 1.05) * 0.32;
      m.position.z = THREE.MathUtils.lerp(m.position.z, targetZ, delta * 4);
      m.rotation.y = state.pointer.x * 0.25;
      m.scale.setScalar(featureActive ? 1.04 : 1);
    } else if (variant === 'machined-chassis') {
      // Exploded-layer elevation pull forward + steady tilt
      const targetZ = featureActive ? 0.52 : 0;
      const targetY = featureActive ? 0.16 : Math.sin(t * 0.7) * 0.08;
      m.position.z = THREE.MathUtils.lerp(m.position.z, targetZ, delta * 4.5);
      m.position.y = THREE.MathUtils.lerp(m.position.y, targetY, delta * 4.5);
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, Math.sin(t * 0.5) * 0.2 + scrollProgress * 0.35, delta * 3.5);
    } else {
      // oled-handheld: responsive glass slab reacting directly to pointer tilt
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, state.pointer.x * 0.38 + Math.sin(t * 0.55) * 0.12, Math.min(1, delta * 5));
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, -state.pointer.y * 0.24 + Math.cos(t * 0.6) * 0.05, Math.min(1, delta * 5));
      m.position.z = THREE.MathUtils.lerp(m.position.z, featureActive ? 0.28 : 0, delta * 4);
    }
  });

  return (
    <>
      <ambientLight intensity={variant === 'oled-handheld' && featureActive ? 0.55 : 0.8} />
      <directionalLight position={[4, 4, 4]} intensity={variant === 'oled-handheld' && featureActive ? 2.1 : 1.5} color="#ffffff" />
      <pointLight position={[-3, -2, 3]} intensity={featureActive ? 1.8 : 0.9} color={accent} />

      <mesh ref={photoRef}>
        <planeGeometry args={[2.4, 3.0]} />
        <meshStandardMaterial
          map={photoTex}
          side={THREE.DoubleSide}
          roughness={variant === 'oled-handheld' ? 0.12 : variant === 'rotary-dial' ? 0.42 : 0.18}
          metalness={variant === 'machined-chassis' ? 0.32 : 0.14}
        />
      </mesh>
    </>
  );
};

export default HardwareRig;
