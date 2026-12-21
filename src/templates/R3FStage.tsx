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
    // Fit 2.4x3.0 portrait tightly inside the 4:5 stage with ~6% tilt/wave margin
    const zForHeight = (3.18 * 0.5) / tanHalfFov;
    const zForWidth = (2.58 * 0.5) / (tanHalfFov * Math.max(0.45, aspect));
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
  reducedMotion: _reducedMotion,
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
        className="flex h-full w-full items-center justify-center rounded-[2px] border p-6 text-center"
        style={{
          borderColor: template.palette.border,
          backgroundColor: template.palette.surface,
        }}
      >
        <div className="space-y-2.5">
          <p className="text-xs font-medium" style={{ color: template.palette.accent }}>
            {template.name}
          </p>
          <p className="text-[11px] leading-relaxed" style={{ color: template.palette.muted }}>
            The 3D scene is paused while WebGL is unavailable.
          </p>
          <button
            type="button"
            onClick={() => {
              setContextLost(false);
              setCanvasKey((k) => k + 1);
            }}
            className="cursor-pointer rounded-[2px] border px-3 py-1.5 text-[11px] font-medium transition-opacity hover:opacity-80"
            style={{
              borderColor: template.palette.border,
              backgroundColor: template.palette.bg,
              color: template.palette.text,
            }}
          >
            Restore 3D scene
          </button>
        </div>
      </div>
    );
  }

  return (
    <Canvas
      key={canvasKey}
      dpr={lowPower ? [1, 1.5] : [1, 2]}
      frameloop="always"
      camera={{ position: [0, 0.8, 6.2], fov: 42, near: 0.1, far: 100 }}
      gl={{ antialias: !lowPower, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}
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

export default R3FStage;
