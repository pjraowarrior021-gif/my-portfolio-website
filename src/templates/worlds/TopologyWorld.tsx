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

    if (variant === 'orbital-telemetry') {
      // Polar / equatorial satellite inclination sweep
      m.rotation.y += delta * (featureActive ? 0.95 : 0.35);
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, featureActive ? 0.32 : Math.sin(t * 0.7) * 0.14, delta * 3);
    } else if (variant === 'fiber-backbone') {
      // Figure-8 Lissajous data-packet float
      const speed = featureActive ? 1.6 : 0.85;
      m.position.x = Math.sin(t * speed) * 0.22;
      m.position.y = Math.sin(t * speed * 2) * 0.12;
      m.rotation.y = Math.cos(t * speed) * 0.22;
    } else if (variant === 'voxel-terrain') {
      // Topographic elevation tilt + Z relief breathe
      const relief = featureActive ? 0.32 : Math.sin(t * 0.95) * 0.16;
      m.position.z = THREE.MathUtils.lerp(m.position.z, relief, delta * 3.5);
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, featureActive ? -0.24 : -0.08 + scrollProgress * 0.2, delta * 3.5);
      m.rotation.y = Math.sin(t * 0.5) * 0.18 + state.pointer.x * 0.2;
    } else {
      // neural-constellation: gentle heartbeat pulse + pointer tracking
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
