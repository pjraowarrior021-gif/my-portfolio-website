import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePhotoTexture } from '../../utils/photoTexture';
import type { TemplateSceneProps } from '../types';

const ArchitecturalRig: React.FC<TemplateSceneProps> = ({
  data,
  template,
  scrollProgress,
  reducedMotion,
  interactiveState,
}) => {
  const photoRef = useRef<THREE.Mesh>(null);
  const spotRef = useRef<THREE.DirectionalLight>(null);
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

    if (variant === 'atrium-monolith') {
      m.position.y = Math.sin(t * 0.9) * 0.14;
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, Math.sin(t * 0.4) * 0.2 + state.pointer.x * 0.25, delta * 3);
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, -state.pointer.y * 0.15, delta * 3);
    } else if (variant === 'pavilion-arch') {
      m.position.y = Math.sin(t * 1.1) * 0.08;
      m.rotation.y = Math.sin(t * 0.55) * 0.18 + state.pointer.x * 0.2;
      if (spotRef.current) {
        spotRef.current.position.x = featureActive ? -3.5 : Math.sin(t * 0.8) * 3.5;
      }
    } else if (variant === 'cantilever-gallery') {
      const targetYaw = featureActive ? 0.42 : Math.sin(t * 0.65) * 0.28 + state.pointer.x * 0.25;
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, targetYaw, delta * 3.5);
      m.position.z = Math.sin(t * 0.8) * 0.22;
    } else if (variant === 'spiral-ziggurat') {
      m.rotation.y = t * (featureActive ? 0.7 : 0.35) + scrollProgress * 1.4;
      m.position.y = Math.sin(t * 1.2) * 0.16;
      m.rotation.z = Math.sin(t * 0.7) * 0.08;
    } else {
      // horizon-colonnade
      m.position.z = Math.sin(t * (featureActive ? 1.8 : 0.9)) * 0.38;
      m.rotation.x = Math.sin(t * 0.7) * 0.12 - state.pointer.y * 0.15;
      m.rotation.y = state.pointer.x * 0.28;
    }
  });

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight ref={spotRef} position={[3.2, 4, 4]} intensity={1.4} color="#fff7ed" />
      <pointLight position={[-2.5, -1.5, 3]} intensity={0.7} color={accent} />

      <mesh ref={photoRef}>
        <planeGeometry args={[2.4, 3.0, 1, 1]} />
        <meshStandardMaterial
          map={photoTex}
          side={THREE.DoubleSide}
          roughness={0.3}
          metalness={0.05}
          wireframe={featureActive && variant === 'atrium-monolith'}
        />
      </mesh>
    </>
  );
};

export default ArchitecturalRig;
