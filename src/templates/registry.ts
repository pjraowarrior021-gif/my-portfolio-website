import { lazy } from 'react';
import { TEMPLATE_CATALOG } from './catalog';
import type { RegisteredTemplate, TemplateCategory } from './types';

const ArchitecturalWorld = lazy(() => import('./worlds/ArchitecturalWorld'));
const EditorialWorld = lazy(() => import('./worlds/EditorialWorld'));
const ShaderWorld = lazy(() => import('./worlds/ShaderWorld'));
const RoomWorld = lazy(() => import('./worlds/RoomWorld'));
const HardwareWorld = lazy(() => import('./worlds/HardwareWorld'));
const BrutalistWorld = lazy(() => import('./worlds/BrutalistWorld'));
const TopologyWorld = lazy(() => import('./worlds/TopologyWorld'));

const WORLD_COMPONENTS: Record<
  TemplateCategory,
  RegisteredTemplate['Component']
> = {
  'Architectural & Spatial': ArchitecturalWorld,
  'Kinetic Editorial 3D': EditorialWorld,
  'GLSL Shaders & Particles': ShaderWorld,
  'Desk & Room Environments': RoomWorld,
  'Hardware & Product Studio': HardwareWorld,
  'Minimalist Brutalist 3D': BrutalistWorld,
  'Data & Network Topology': TopologyWorld,
};

export const TEMPLATE_REGISTRY: RegisteredTemplate[] = TEMPLATE_CATALOG.map((meta) => ({
  ...meta,
  Component: WORLD_COMPONENTS[meta.category],
}));

export function getTemplateBySlug(slug: string | null | undefined): RegisteredTemplate {
  if (slug) {
    const found = TEMPLATE_REGISTRY.find((t) => t.slug === slug);
    if (found) return found;
  }
  return TEMPLATE_REGISTRY[0];
}
