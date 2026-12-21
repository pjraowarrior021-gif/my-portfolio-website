import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { disposeThreeHierarchy } from '../hooks/useWebGLLifecycle';
import type { TemplateMeta } from './types';

interface R3FStageProps {
  template: TemplateMeta;
  reducedMotion: boolean;
  lowPower: boolean;
  children: React.ReactNode;
}

const SceneDisposer: React.FC<{
  slug: string;
  groupRef: React.RefObject<THREE.Group | null>;
}> = ({ slug, groupRef }) => {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const halfFovRad = (42 * 0.5 * Math.PI) / 180;
    const tanHalfFov = Math.tan(halfFovRad);
    // Fit 2.4x3.0 photo with ~14% breathing room for 3D tilt/wave across all aspect ratios
    const zForHeight = (3.45 * 0.5) / tanHalfFov;
    const zForWidth = (2.78 * 0.5) / (tanHalfFov * Math.max(0.45, aspect));
    const zDist = Math.max(zForHeight, zForWidth);
    camera.position.set(0, 0, zDist);
    camera.lookAt(0, 0, 0);
    if ('updateProjectionMatrix' in camera) {
      (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    }
  }, [slug, size.width, size.height, camera]);

  useEffect(() => {
    const group = groupRef.current;
    return () => {
      disposeThreeHierarchy(group);
    };
  }, [slug, groupRef]);

  return null;
};

export const R3FStage: React.FC<R3FStageProps> = ({
  template,
  reducedMotion,
  lowPower,
  children,
}) => {
  const [contextLost, setContextLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const groupRef = useRef<THREE.Group | null>(null);

  if (contextLost) {
    return (
      <div
        role="img"
        aria-label={`${template.name} 3D fallback visual`}
        className="flex h-full w-full items-center justify-center rounded-xl border p-6 text-center"
        style={{
          borderColor: template.palette.border,
          background: `radial-gradient(circle at 50% 45%, ${template.palette.accent}22, ${template.palette.surface} 72%)`,
        }}
      >
        <div className="space-y-2.5">
          <p className="text-xs font-semibold" style={{ color: template.palette.accent }}>
            {template.name}
          </p>
          <p className="text-[11px]" style={{ color: template.palette.muted }}>
            WebGL context paused or unavailable. Static fallback active.
          </p>
          <button
            type="button"
            onClick={() => {
              setContextLost(false);
              setCanvasKey((k) => k + 1);
            }}
            className="cursor-pointer rounded-md border px-3 py-1 text-[11px] font-semibold transition-opacity hover:opacity-90"
            style={{
              borderColor: template.palette.border,
              backgroundColor: template.palette.bg,
              color: template.palette.text,
            }}
          >
            Restore 3D Scene
          </button>
        </div>
      </div>
    );
  }

  return (
    <Canvas
      key={canvasKey}
      dpr={lowPower ? [1, 1.5] : [1, 2]}
      frameloop={reducedMotion ? 'demand' : 'always'}
      camera={{ position: [0, 0.8, 6.2], fov: 42, near: 0.1, far: 100 }}
      gl={{ antialias: !lowPower, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          setContextLost(true);
        });
        canvas.addEventListener('webglcontextrestored', () => {
          setContextLost(false);
        });
      }}
      className="h-full w-full"
    >
      <group key={template.slug} ref={groupRef}>
        {children}
      </group>
      <SceneDisposer slug={template.slug} groupRef={groupRef} />
    </Canvas>
  );
};
