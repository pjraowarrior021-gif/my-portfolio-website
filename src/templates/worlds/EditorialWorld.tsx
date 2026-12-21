import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePhotoTexture } from '../../utils/photoTexture';
import type { TemplateSceneProps } from '../types';

const EditorialRig: React.FC<TemplateSceneProps> = ({
  data,
  template,
  scrollProgress,
  reducedMotion,
  interactiveState,
}) => {
  const photoRef = useRef<THREE.Mesh>(null);
  const leftFoldRef = useRef<THREE.Mesh>(null);
  const rightFoldRef = useRef<THREE.Mesh>(null);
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

  const ribbonGeo = useMemo(() => new THREE.PlaneGeometry(2.4, 3.0, 28, 28), []);

  const leftTex = useMemo(() => {
    const t = photoTex.clone();
    t.repeat.set(0.5, 1);
    t.offset.set(0, 0);
    t.needsUpdate = true;
    return t;
  }, [photoTex]);

  const rightTex = useMemo(() => {
    const t = photoTex.clone();
    t.repeat.set(0.5, 1);
    t.offset.set(0.5, 0);
    t.needsUpdate = true;
    return t;
  }, [photoTex]);

  useFrame((state, delta) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime;

    if (variant === 'broadsheet-ribbons' && !reducedMotion) {
      const pos = ribbonGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        pos.setZ(i, Math.sin(x * 2.1 + t * 1.8) * 0.16 + Math.cos(y * 1.7 - t * 1.4) * 0.1);
      }
      pos.needsUpdate = true;
      ribbonGeo.computeVertexNormals();
    }

    if (variant === 'folded-zine' && leftFoldRef.current && rightFoldRef.current && !reducedMotion) {
      const openAngle = featureActive ? 0.08 : 0.36 + Math.sin(t * 0.9) * 0.14 - scrollProgress * 0.18;
      leftFoldRef.current.rotation.y = openAngle;
      rightFoldRef.current.rotation.y = -openAngle;
    }

    const m = photoRef.current;
    if (!m || reducedMotion) return;

    if (variant === 'type-extrusion') {
      const targetX = featureActive ? 0 : -state.pointer.y * 0.25 + Math.cos(t * 0.8) * 0.08;
      const targetY = featureActive ? 0 : state.pointer.x * 0.35 + Math.sin(t * 0.7) * 0.12;
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, targetX, delta * 4);
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, targetY, delta * 4);
    } else if (variant === 'folio-prism') {
      m.rotation.y = Math.sin(t * (featureActive ? 1.3 : 0.65)) * 0.35;
      m.rotation.z = Math.cos(t * 0.5) * 0.06;
    } else if (variant === 'copperplate-press') {
      // Engraved plate with gentle raking tilt catching side light
      const targetY = featureActive ? 0.38 : Math.sin(t * 0.55) * 0.2 + state.pointer.x * 0.24;
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, targetY, delta * 3.2);
      m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, (featureActive ? -0.1 : 0.03) - state.pointer.y * 0.12, delta * 3.2);
      m.position.y = Math.sin(t * 0.85) * 0.07;
    }
  });

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[variant === 'copperplate-press' && featureActive ? -4.5 : 3, 4, 4]} intensity={1.3} color="#ffffff" />
      <pointLight position={[-3, 1, 3]} intensity={0.8} color={accent} />

      {variant === 'broadsheet-ribbons' ? (
        <mesh geometry={ribbonGeo}>
          <meshStandardMaterial map={photoTex} side={THREE.DoubleSide} roughness={0.35} wireframe={featureActive} />
        </mesh>
      ) : variant === 'folded-zine' ? (
        <group>
          <mesh ref={leftFoldRef} position={[-0.6, 0, 0]}>
            <planeGeometry args={[1.2, 3.0]} />
            <meshStandardMaterial map={leftTex} side={THREE.DoubleSide} roughness={0.32} />
          </mesh>
          <mesh ref={rightFoldRef} position={[0.6, 0, 0]}>
            <planeGeometry args={[1.2, 3.0]} />
            <meshStandardMaterial map={rightTex} side={THREE.DoubleSide} roughness={0.32} />
          </mesh>
        </group>
      ) : (
        <mesh ref={photoRef}>
          <planeGeometry args={[2.4, 3.0]} />
          <meshStandardMaterial
            map={photoTex}
            side={THREE.DoubleSide}
            roughness={variant === 'folio-prism' ? 0.12 : variant === 'copperplate-press' ? 0.24 : 0.32}
            metalness={variant === 'folio-prism' ? 0.22 : variant === 'copperplate-press' ? 0.38 : 0.05}
          />
        </mesh>
      )}
    </>
  );
};

export default EditorialRig;
