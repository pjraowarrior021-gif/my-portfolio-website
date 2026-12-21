import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { SkillGroup } from '../types/portfolio';

interface SkillsSphere3DProps {
  skills: SkillGroup[];
  accentColor: string;
  isLight?: boolean;
}

interface SkillNode {
  label: string;
  category: string;
  pos: THREE.Vector3;
}

export const SkillsSphere3D: React.FC<SkillsSphere3DProps> = ({
  skills,
  accentColor,
  isLight = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [hoveredNode, setHoveredNode] = useState<{ label: string; category: string } | null>(null);
  const [autoSpin, setAutoSpin] = useState(true);
  const [webglOk, setWebglOk] = useState(true);

  const autoSpinRef = useRef(autoSpin);
  autoSpinRef.current = autoSpin;
  const selectedCategoryRef = useRef(selectedCategory);
  selectedCategoryRef.current = selectedCategory;
  const sceneCtxRef = useRef<{
    nodeMeshes: THREE.Mesh[];
    activeMat: THREE.MeshBasicMaterial;
    dimMat: THREE.MeshBasicMaterial;
    renderFrame: () => void;
  } | null>(null);

  const nodes = useMemo<SkillNode[]>(() => {
    const items: { label: string; category: string }[] = [];
    for (const grp of skills) {
      const parsed = grp.items
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      for (const item of parsed) {
        items.push({ label: item, category: grp.category || 'Core' });
      }
    }
    const count = Math.max(items.length, 1);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    return items.map((entry, idx) => {
      const y = count === 1 ? 0 : 1 - (idx / (count - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * idx;
      return {
        ...entry,
        pos: new THREE.Vector3(
          Math.cos(theta) * radius * 2.1,
          y * 2.1,
          Math.sin(theta) * radius * 2.1,
        ),
      };
    });
  }, [skills]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(nodes.map((n) => n.category)))],
    [nodes],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || nodes.length === 0) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglOk(false);
      return;
    }

    const w = container.clientWidth || 520;
    const h = container.clientHeight || 340;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 50);
    camera.position.set(0, 0, 6.2);

    const accent = new THREE.Color(accentColor || '#D97706');
    const neutral = new THREE.Color(isLight ? '#52525B' : '#B5B0A6');

    const group = new THREE.Group();
    scene.add(group);

    const latticeGeo = new THREE.IcosahedronGeometry(2.05, 1);
    const latticeMat = new THREE.MeshBasicMaterial({
      color: neutral,
      wireframe: true,
      transparent: true,
      opacity: isLight ? 0.18 : 0.16,
    });
    group.add(new THREE.Mesh(latticeGeo, latticeMat));

    const sphereGeo = new THREE.SphereGeometry(0.095, 16, 16);
    const activeMat = new THREE.MeshBasicMaterial({ color: accent });
    const dimMat = new THREE.MeshBasicMaterial({
      color: neutral,
      transparent: true,
      opacity: 0.45,
    });

    const nodeMeshes: THREE.Mesh[] = [];
    for (const node of nodes) {
      const isHighlighted =
        selectedCategoryRef.current === 'All' || node.category === selectedCategoryRef.current;
      const mesh = new THREE.Mesh(sphereGeo, isHighlighted ? activeMat : dimMat);
      mesh.position.copy(node.pos);
      mesh.userData = { label: node.label, category: node.category, baseScale: isHighlighted ? 1.2 : 0.9 };
      mesh.scale.setScalar(mesh.userData.baseScale as number);
      group.add(mesh);
      nodeMeshes.push(mesh);
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let velX = 0.004;
    let velY = 0.0015;
    let rafId = 0;
    let lastHoveredLabel: string | null = null;

    const updateHoverAndScale = () => {
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes, false);
      const hitMesh = hits[0]?.object as THREE.Mesh | undefined;
      for (const m of nodeMeshes) {
        const target = m === hitMesh ? 1.85 : (m.userData.baseScale as number);
        m.scale.setScalar(
          prefersReducedMotion ? target : m.scale.x + (target - m.scale.x) * 0.2,
        );
      }

      const nextLabel = hitMesh ? String(hitMesh.userData.label) : null;
      if (nextLabel !== lastHoveredLabel) {
        lastHoveredLabel = nextLabel;
        setHoveredNode(
          hitMesh
            ? { label: String(hitMesh.userData.label), category: String(hitMesh.userData.category) }
            : null,
        );
      }
    };

    const renderOnce = () => {
      updateHoverAndScale();
      renderer.render(scene, camera);
    };

    sceneCtxRef.current = { nodeMeshes, activeMat, dimMat, renderFrame: renderOnce };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      }

      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        group.rotation.y += dx * 0.007;
        group.rotation.x += dy * 0.007;
        velX = dx * 0.0015;
        velY = dy * 0.0015;
      }

      if (prefersReducedMotion) {
        renderOnce();
      }
    };

    const onUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = entry.contentRect.width;
        const nh = entry.contentRect.height;
        if (nw > 0 && nh > 0) {
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
          if (prefersReducedMotion) {
            renderOnce();
          }
        }
      }
    });
    observer.observe(container);

    const tick = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      if (!dragging && autoSpinRef.current && !prefersReducedMotion) {
        group.rotation.y += velX;
        group.rotation.x += velY * 0.35;
        velX = velX * 0.96 + 0.0035 * 0.04;
        velY = velY * 0.96;
      }

      renderOnce();
      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!prefersReducedMotion && rafId === 0) {
        rafId = requestAnimationFrame(tick);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    tick();

    return () => {
      sceneCtxRef.current = null;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      latticeGeo.dispose();
      latticeMat.dispose();
      sphereGeo.dispose();
      activeMat.dispose();
      dimMat.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, [nodes, accentColor, isLight]);

  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    for (const mesh of ctx.nodeMeshes) {
      const isHighlighted = selectedCategory === 'All' || mesh.userData.category === selectedCategory;
      mesh.material = isHighlighted ? ctx.activeMat : ctx.dimMat;
      mesh.userData.baseScale = isHighlighted ? 1.2 : 0.9;
      mesh.scale.setScalar(mesh.userData.baseScale as number);
    }
    ctx.renderFrame();
  }, [selectedCategory]);

  const visibleNodes = useMemo(
    () =>
      selectedCategory === 'All'
        ? nodes
        : nodes.filter((n) => n.category === selectedCategory),
    [nodes, selectedCategory],
  );

  return (
    <div
      className={`rounded-xl border p-4 sm:p-6 ${
        isLight
          ? 'border-[#E5E0D8] bg-white text-[#18181B]'
          : 'border-[#27272A] bg-[#141417] text-[#F5F2EB]'
      }`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Skill categories">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[44px] cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 sm:min-h-[34px] ${
                  active
                    ? 'border-transparent text-white'
                    : isLight
                      ? 'border-[#D6D0C4] bg-[#FAF8F5] text-[#18181B] hover:bg-[#F2EDE4]'
                      : 'border-[#27272A] bg-[#0B0B0D] text-[#B5B0A6] hover:text-[#F5F2EB]'
                }`}
                style={active ? { backgroundColor: accentColor } : undefined}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setAutoSpin((s) => !s)}
          className={`min-h-[44px] cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition sm:min-h-[34px] ${
            isLight
              ? 'border-[#D6D0C4] bg-white text-[#52525B] hover:text-[#18181B]'
              : 'border-[#27272A] bg-[#0B0B0D] text-[#B5B0A6] hover:text-[#F5F2EB]'
          }`}
        >
          {autoSpin ? 'Pause Orbit' : 'Resume Orbit'}
        </button>
      </div>

      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        {webglOk && (
          <div className="lg:col-span-6">
            <div
              ref={containerRef}
              aria-label="Interactive Three.js 3D skill sphere. Drag to rotate."
              className="h-[260px] w-full cursor-grab active:cursor-grabbing sm:h-[320px]"
            />
            <p
              aria-live="polite"
              className={`mt-1 text-center text-xs ${
                isLight ? 'text-[#52525B]' : 'text-[#B5B0A6]'
              }`}
            >
              {hoveredNode
                ? `${hoveredNode.label} (${hoveredNode.category})`
                : 'Drag to orbit or hover a node to inspect'}
            </p>
          </div>
        )}

        <div className={webglOk ? 'lg:col-span-6' : 'lg:col-span-12'}>
          <div className="flex flex-wrap gap-2">
            {visibleNodes.map((node, idx) => {
              const isHovered = hoveredNode?.label === node.label;
              return (
                <span
                  key={`${node.category}-${node.label}-${idx}`}
                  className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                    isLight
                      ? 'border-[#E5E0D8] bg-[#FAF8F5] text-[#18181B]'
                      : 'border-[#27272A] bg-[#0B0B0D] text-[#F5F2EB]'
                  }`}
                  style={isHovered ? { borderColor: accentColor } : undefined}
                >
                  {node.label}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
