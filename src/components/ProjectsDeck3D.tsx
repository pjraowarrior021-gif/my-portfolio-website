import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import type { ProjectItem } from '../types/portfolio';

interface ProjectsDeck3DProps {
  projects: ProjectItem[];
  accentColor: string;
  isLight?: boolean;
  onInspect: (project: ProjectItem) => void;
}

export const ProjectsDeck3D: React.FC<ProjectsDeck3DProps> = ({
  projects,
  accentColor,
  isLight = false,
  onInspect,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const bgMountRef = useRef<HTMLDivElement>(null);

  const safeIndex = projects.length > 0 ? activeIndex % projects.length : 0;
  const safeIndexRef = useRef(safeIndex);
  safeIndexRef.current = safeIndex;
  const activeProject = projects[safeIndex];

  useEffect(() => {
    const container = bgMountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 320);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || 640) / (container.clientHeight || 320),
      0.1,
      50,
    );
    camera.position.set(0, 0, 5.5);

    const accent = new THREE.Color(accentColor || '#D97706');
    const planeGeo = new THREE.PlaneGeometry(7, 4, 18, 10);
    const planeMat = new THREE.MeshBasicMaterial({
      color: accent,
      wireframe: true,
      transparent: true,
      opacity: isLight ? 0.12 : 0.14,
    });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    plane.rotation.x = -Math.PI * 0.28;
    plane.position.y = -0.8;
    scene.add(plane);

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    observer.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const render = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      const t = clock.getElapsedTime();
      if (!prefersReducedMotion) {
        plane.rotation.z = Math.sin(t * 0.25) * 0.08 + safeIndexRef.current * 0.12;
      }
      renderer.render(scene, camera);
      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(render);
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
        rafId = requestAnimationFrame(render);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    render();

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer.disconnect();
      planeGeo.dispose();
      planeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [accentColor, isLight]);

  if (!activeProject) {
    return null;
  }

  const prev = () => setActiveIndex((i) => (i - 1 + projects.length) % projects.length);
  const next = () => setActiveIndex((i) => (i + 1) % projects.length);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border p-6 sm:p-8 ${
        isLight
          ? 'border-[#E5E0D8] bg-white text-[#18181B]'
          : 'border-[#27272A] bg-[#141417] text-[#F5F2EB]'
      }`}
    >
      <div
        ref={bgMountRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 flex flex-col justify-between gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className="rounded border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider"
            style={{
              borderColor: `${accentColor}66`,
              color: accentColor,
            }}
          >
            {activeProject.category || 'Case Study'} ({safeIndex + 1} / {projects.length})
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous project"
              className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md border transition focus-visible:outline-none focus-visible:ring-2 ${
                isLight
                  ? 'border-[#D6D0C4] bg-[#FAF8F5] text-[#18181B] hover:bg-[#F2EDE4]'
                  : 'border-[#27272A] bg-[#0B0B0D] text-[#F5F2EB] hover:bg-[#1E1E24]'
              }`}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next project"
              className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md border transition focus-visible:outline-none focus-visible:ring-2 ${
                isLight
                  ? 'border-[#D6D0C4] bg-[#FAF8F5] text-[#18181B] hover:bg-[#F2EDE4]'
                  : 'border-[#27272A] bg-[#0B0B0D] text-[#F5F2EB] hover:bg-[#1E1E24]'
              }`}
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-editorial text-2xl font-bold tracking-tight sm:text-3xl">
            {activeProject.title}
          </h3>
          <p className={`max-w-2xl text-sm leading-relaxed ${isLight ? 'text-[#52525B]' : 'text-[#B5B0A6]'}`}>
            {activeProject.summary}
          </p>
          {activeProject.impact && (
            <p className="text-xs font-semibold" style={{ color: accentColor }}>
              Outcome: {activeProject.impact}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap gap-1.5">
            {activeProject.tech
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
              .map((tech) => (
                <span
                  key={tech}
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                    isLight
                      ? 'border-[#E5E0D8] bg-[#FAF8F5] text-[#18181B]'
                      : 'border-[#27272A] bg-[#0B0B0D] text-[#B5B0A6]'
                  }`}
                >
                  {tech}
                </span>
              ))}
          </div>

          <button
            type="button"
            onClick={() => onInspect(activeProject)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2"
            style={{ backgroundColor: accentColor }}
          >
            Read Case Study
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
