import type React from 'react';
import type { PortfolioData, ProjectItem } from '../types/portfolio';

export type TemplateCategory =
  | 'Architectural & Spatial'
  | 'Kinetic Editorial 3D'
  | 'GLSL Shaders & Particles'
  | 'Desk & Room Environments'
  | 'Hardware & Product Studio'
  | 'Minimalist Brutalist 3D'
  | 'Data & Network Topology';

export interface TemplatePalette {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentFg: string;
  border: string;
  isLight: boolean;
}

export interface TemplateTypography {
  display: string;
  body: string;
  mono: string;
  googleFontsQuery: string;
}

export interface TemplateSceneProps {
  data: PortfolioData;
  template: TemplateMeta;
  scrollProgress: number;
  reducedMotion: boolean;
  lowPower: boolean;
  interactiveState: Record<string, unknown>;
  onSelectProject: (project: ProjectItem) => void;
}

export interface TemplateMeta {
  slug: string;
  name: string;
  category: TemplateCategory;
  tagline: string;
  story?: string;
  signatureFeature: string;
  controlLabel: string;
  palette: TemplatePalette;
  typography: TemplateTypography;
  sceneVariant: string;
}

export interface RegisteredTemplate extends TemplateMeta {
  Component: React.LazyExoticComponent<React.ComponentType<TemplateSceneProps>>;
}
