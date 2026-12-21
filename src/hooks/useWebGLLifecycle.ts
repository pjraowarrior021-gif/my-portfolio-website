import { useEffect, useState } from 'react';
import type * as THREE from 'three';

/**
 * Dispose all geometries, materials, and textures inside a Three.js scene tree.
 */
export function disposeThreeHierarchy(root: THREE.Object3D | null | undefined): void {
  if (!root) return;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => disposeMaterial(m));
    } else if (mat) {
      disposeMaterial(mat);
    }
  });
}

function disposeMaterial(mat: THREE.Material): void {
  const rec = mat as unknown as Record<string, unknown>;
  for (const val of Object.values(rec)) {
    if (val && typeof val === 'object' && 'isTexture' in val) {
      (val as THREE.Texture).dispose();
    }
  }
  mat.dispose();
}

export function useDeviceCapabilities() {
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [lowPower, setLowPower] = useState(() => {
    if (typeof navigator === 'undefined') return false;
    const cores = navigator.hardwareConcurrency || 8;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    return cores <= 4 || isMobile;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);

    const onResize = () => {
      const cores = navigator.hardwareConcurrency || 8;
      setLowPower(cores <= 4 || window.innerWidth < 768);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return { reducedMotion, lowPower };
}
