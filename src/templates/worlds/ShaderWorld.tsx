import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePhotoTexture } from '../../utils/photoTexture';
import { initFolioWasm } from '../../utils/rustWasm';
import type { TemplateSceneProps } from '../types';

const PHOTO_SHADER_VERT = `
  uniform float uTime;
  uniform float uAmp;
  varying vec2 vUv;
  varying float vElev;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(pos.x * 2.3 + uTime * 1.7) * cos(pos.y * 2.0 + uTime * 1.3) * uAmp;
    pos.z += wave;
    vElev = wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const PHOTO_SHADER_FRAG = `
  uniform sampler2D uPhoto;
  uniform float uTime;
  uniform float uSplit;
  uniform float uMosaic;
  uniform float uSwirl;
  uniform float uAurora;
  varying vec2 vUv;
  varying float vElev;
  void main() {
    vec2 uv = vUv;
    if (uSwirl > 0.5) {
      vec2 centered = uv - 0.5;
      float dist = length(centered);
      float angle = sin(uTime * 1.2) * 0.45 * (1.0 - smoothstep(0.0, 0.7, dist));
      float s = sin(angle);
      float c = cos(angle);
      uv = vec2(centered.x * c - centered.y * s, centered.x * s + centered.y * c) + 0.5;
    }
    if (uMosaic > 0.5) {
      float cells = 24.0;
      uv = floor(uv * cells) / cells + 0.5 / cells;
    }
    float shift = uSplit * 0.02 * sin(uTime * 2.2 + uv.y * 9.0);
    float r = texture2D(uPhoto, clamp(uv + vec2(shift, 0.0), 0.0, 1.0)).r;
    float g = texture2D(uPhoto, clamp(uv, 0.0, 1.0)).g;
    float b = texture2D(uPhoto, clamp(uv - vec2(shift, 0.0), 0.0, 1.0)).b;
    vec3 col = vec3(r, g, b) + vec3(vElev * 0.16);
    if (uAurora > 0.5) {
      col += vec3(0.05, 0.14, 0.12) * (0.5 + 0.5 * sin(uTime * 1.8 + uv.y * 6.0));
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

const ShaderRig: React.FC<TemplateSceneProps> = ({
  data,
  template,
  scrollProgress,
  reducedMotion,
  lowPower,
  interactiveState,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const shaderMatRef = useRef<THREE.ShaderMaterial>(null);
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

  useEffect(() => {
    initFolioWasm();
  }, []);

  const uniforms = useMemo(
    () => ({
      uPhoto: { value: photoTex },
      uTime: { value: 0 },
      uAmp: { value: 0.15 },
      uSplit: { value: 0.0 },
      uMosaic: { value: 0.0 },
      uSwirl: { value: 0.0 },
      uAurora: { value: 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame((state, delta) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    const matUniforms = shaderMatRef.current?.uniforms ?? uniforms;
    matUniforms.uPhoto.value = photoTex;
    matUniforms.uTime.value = t;
    matUniforms.uAmp.value =
      variant === 'simplex-ocean' || variant === 'aurora-field'
        ? featureActive
          ? 0.28
          : 0.14 + scrollProgress * 0.08
        : 0.07;
    matUniforms.uSplit.value = variant === 'plasma-caustics' ? (featureActive ? 1.8 : 0.85) : 0.0;
    matUniforms.uMosaic.value = variant === 'voronoi-crystal' && featureActive ? 1.0 : 0.0;
    matUniforms.uSwirl.value = variant === 'attractor-swarm' ? (featureActive ? 1.0 : 0.72) : 0.0;
    matUniforms.uAurora.value = variant === 'aurora-field' ? 1.0 : 0.0;

    if (meshRef.current && !reducedMotion) {
      meshRef.current.rotation.y = THREE.MathUtils.lerp(
        meshRef.current.rotation.y,
        state.pointer.x * 0.25 + Math.sin(t * 0.45) * 0.12,
        Math.min(1, delta * 3)
      );
      meshRef.current.rotation.x = THREE.MathUtils.lerp(
        meshRef.current.rotation.x,
        -state.pointer.y * 0.16,
        Math.min(1, delta * 3)
      );
    }
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[2.4, 3.0, lowPower ? 24 : 40, lowPower ? 24 : 40]} />
      <shaderMaterial
        ref={shaderMatRef}
        vertexShader={PHOTO_SHADER_VERT}
        fragmentShader={PHOTO_SHADER_FRAG}
        uniforms={uniforms}
        side={THREE.DoubleSide}
        wireframe={variant === 'simplex-ocean' && featureActive}
      />
    </mesh>
  );
};

export default ShaderRig;
