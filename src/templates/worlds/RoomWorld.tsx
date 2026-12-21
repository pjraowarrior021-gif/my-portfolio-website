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
      // Smooth turntable yaw + subtle tonearm sway (33 / 45 RPM)
      m.rotation.z = Math.sin(t * (featureActive ? 1.5 : 0.65)) * 0.14;
      m.rotation.y = t * (featureActive ? 0.85 : 0.35);
    } else if (variant === 'darkroom-bench') {
      // Gentle hanging-clip sway under amber safelight
      m.rotation.z = Math.sin(t * 1.1) * 0.06;
      m.position.y = Math.sin(t * 1.4) * 0.1;
      m.rotation.y = Math.sin(t * 0.5) * 0.16;
    } else if (variant === 'drafting-table') {
      // Angled architect drawing board tilt toggle
      const targetX = featureActive ? -0.34 : -0.14 + Math.cos(t * 0.6) * 0.05;
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, targetX, Math.min(1, delta * 3.8));
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, state.pointer.x * 0.22 + scrollProgress * 0.25, Math.min(1, delta * 3));
    } else if (variant === 'synth-rack') {
      // Rhythmic tempo-synced micro pulse
      const tempo = featureActive ? 4.8 : 2.4;
      const beat = 1 + Math.pow(Math.abs(Math.sin(t * tempo)), 4) * 0.05;
      m.scale.set(beat, beat, 1);
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, Math.sin(t * 0.8) * 0.18 + state.pointer.x * 0.22, Math.min(1, delta * 4));
    } else {
      // midnight-desk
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
    variant === 'midnight-desk' ? (featureActive ? 0.65 : 2.1) : variant === 'darkroom-bench' && featureActive ? 2.2 : 1.4;
  const lampColor = variant === 'darkroom-bench' && featureActive ? '#ef4444' : accent;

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
