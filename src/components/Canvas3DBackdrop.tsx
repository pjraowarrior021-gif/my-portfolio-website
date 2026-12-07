import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface Canvas3DBackdropProps {
  accentColor: string;
  isLight?: boolean;
}

const VERTEX_SHADER = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vec3 displaced = position + normal * (sin(position.x * 3.0 + uTime * 1.2) * cos(position.y * 3.0 + uTime * 0.9) * 0.055);
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewPos = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
  uniform vec3 uBaseColor;
  uniform vec3 uAccentColor;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.4);
    vec3 color = mix(uBaseColor, uAccentColor, clamp(fresnel * 1.15, 0.0, 1.0));
    gl_FragColor = vec4(color, 0.96);
  }
`;

export const Canvas3DBackdrop: React.FC<Canvas3DBackdropProps> = ({
  accentColor,
  isLight = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 420);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 800) / (container.clientHeight || 420),
      0.1,
      100,
    );
    camera.position.set(0, 0, 7.2);

    const accent = new THREE.Color(accentColor || '#D97706');
    const baseColor = new THREE.Color(isLight ? '#E7E2D8' : '#141417');
    const wireTint = isLight ? new THREE.Color('#18181B') : new THREE.Color('#F5F2EB');

    const sculpture = new THREE.Group();
    sculpture.position.set(0, 0, 0);
    scene.add(sculpture);

    const coreGeo = new THREE.IcosahedronGeometry(1.32, 3);
    const coreMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBaseColor: { value: baseColor },
        uAccentColor: { value: accent },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    sculpture.add(coreMesh);

    const wireGeo = new THREE.IcosahedronGeometry(1.56, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: accent,
      wireframe: true,
      transparent: true,
      opacity: isLight ? 0.45 : 0.38,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    sculpture.add(wireMesh);

    const ringGeo = new THREE.TorusGeometry(2.12, 0.014, 12, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: wireTint,
      transparent: true,
      opacity: isLight ? 0.25 : 0.22,
    });
    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = Math.PI * 0.38;
    ring1.rotation.y = Math.PI * 0.12;
    sculpture.add(ring1);

    const ring2 = new THREE.Mesh(ringGeo, wireMat);
    ring2.scale.setScalar(0.84);
    ring2.rotation.x = -Math.PI * 0.28;
    ring2.rotation.z = Math.PI * 0.22;
    sculpture.add(ring2);

    const particleCount = 280;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1.5;
    }
    const ptsGeo = new THREE.BufferGeometry();
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const ptsMat = new THREE.PointsMaterial({
      color: accent,
      size: 0.036,
      transparent: true,
      opacity: isLight ? 0.4 : 0.52,
    });
    const points = new THREE.Points(ptsGeo, ptsMat);
    scene.add(points);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const updateLayout = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      sculpture.position.x = 0;
      sculpture.scale.setScalar(w < 320 ? 0.78 : 0.96);
    };

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateLayout(entry.contentRect.width, entry.contentRect.height);
      }
    });
    observer.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      const elapsed = clock.getElapsedTime();
      if (!prefersReducedMotion) {
        coreMat.uniforms.uTime.value = elapsed;
        coreMesh.rotation.y = elapsed * 0.16;
        wireMesh.rotation.y = -elapsed * 0.11;
        ring1.rotation.z = elapsed * 0.14;
        ring2.rotation.z = -elapsed * 0.19;
        points.rotation.y = elapsed * 0.022;

        sculpture.rotation.y += (pointerX * 0.3 - sculpture.rotation.y) * 0.04;
        sculpture.rotation.x += (-pointerY * 0.2 - sculpture.rotation.x) * 0.04;
      }
      renderer.render(scene, camera);
      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!prefersReducedMotion && rafId === 0) {
        clock.getDelta();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setWebglFailed(true);
    };

    const onContextRestored = () => {
      setWebglFailed(false);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ptsGeo.dispose();
      ptsMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [accentColor, isLight]);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-25"
        style={{
          background: `radial-gradient(circle at 78% 35%, ${accentColor}33, transparent 55%)`,
        }}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    />
  );
};
