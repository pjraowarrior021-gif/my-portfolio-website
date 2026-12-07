import type { ThemeId } from '../types/portfolio';

export interface ThemeTokenSet {
  id: ThemeId;
  mode: 'dark' | 'light';
  bg: string;
  surface: string;
  navBg: string;
  border: string;
  text: string;
  muted: string;
  subtle: string;
  pillBg: string;
  isMono: boolean;
}

export const THEME_TOKENS: Record<ThemeId, ThemeTokenSet> = {
  obsidian: {
    id: 'obsidian',
    mode: 'dark',
    bg: '#0B0B0D',
    surface: '#141417',
    navBg: '#0B0B0D',
    border: '#27272A',
    text: '#F5F2EB',
    muted: '#B5B0A6',
    subtle: '#A19D94',
    pillBg: '#0B0B0D',
    isMono: false,
  },
  swiss: {
    id: 'swiss',
    mode: 'light',
    bg: '#FAF8F5',
    surface: '#FFFFFF',
    navBg: '#FAF8F5',
    border: '#E5E0D8',
    text: '#18181B',
    muted: '#52525B',
    subtle: '#52525B',
    pillBg: '#FAF8F5',
    isMono: false,
  },
  terminal: {
    id: 'terminal',
    mode: 'dark',
    bg: '#070A0E',
    surface: '#0E131B',
    navBg: '#070A0E',
    border: '#1F2937',
    text: '#E4E4E7',
    muted: '#A1A1AA',
    subtle: '#A1A1AA',
    pillBg: '#070A0E',
    isMono: true,
  },
};
