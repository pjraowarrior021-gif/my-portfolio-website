import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePhotoTexture } from '../../utils/photoTexture';
import type { TemplateSceneProps } from '../types';

const RoomRig: React.FC<TemplateSceneProps> = ({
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

    if (variant === 'vinyl-listening') {
      m.rotation.z = Math.sin(t * (featureActive ? 1.4 : 0.6)) * 0.14;
      m.rotation.y = t * (featureActive ? 0.85 : 0.35);
    } else if (variant === 'darkroom-archive') {
      m.rotation.z = Math.sin(t * 1.1) * 0.05;
      m.position.y = Math.sin(t * 1.4) * 0.1;
      m.rotation.y = Math.sin(t * 0.5) * 0.16;
    } else {
      m.rotation.y = THREE.MathUtils.lerp(
        m.rotation.y,
        Math.sin(t * 0.5) * 0.16 + state.pointer.x * 0.25 + scrollProgress * 0.35,
        Math.min(1, delta * 3)
      );
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, -state.pointer.y * 0.14, Math.min(1, delta * 3));
      m.position.y = Math.sin(t * 1.1) * 0.07;
    }
  });

  const lampIntensity =
    variant === 'midnight-desk' ? (featureActive ? 0.65 : 2.1) : variant === 'darkroom-archive' && featureActive ? 2.2 : 1.4;
  const lampColor = variant === 'darkroom-archive' && featureActive ? '#ef4444' : accent;

  return (
    <>
      <ambientLight intensity={variant === 'midnight-desk' && featureActive ? 0.45 : 0.8} />
      <pointLight position={[2.2, 2.5, 3]} intensity={lampIntensity} color={lampColor} />

      <mesh ref={photoRef}>
        <planeGeometry args={[2.4, 3.0]} />
        <meshStandardMaterial
          map={photoTex}
          side={THREE.DoubleSide}
          emissive={variant === 'midnight-desk' ? '#ffffff' : lampColor}
          emissiveMap={photoTex}
          emissiveIntensity={variant === 'midnight-desk' ? (featureActive ? 0.18 : 0.42) : 0.08}
          roughness={0.28}
        />
      </mesh>
    </>
  );
};

export default RoomRig;
