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

/**
 * Three editorial colour modes for the Classic preview and standalone export.
 * Light mode is warm paper stock; dark modes are ink-on-charcoal, not neon.
 */
export const THEME_TOKENS: Record<ThemeId, ThemeTokenSet> = {
  obsidian: {
    id: 'obsidian',
    mode: 'dark',
    bg: '#141310',
    surface: '#1C1A16',
    navBg: '#141310',
    border: '#322E27',
    text: '#F1ECE0',
    muted: '#B3AA99',
    subtle: '#9C9484',
    pillBg: '#141310',
    isMono: false,
  },
  swiss: {
    id: 'swiss',
    mode: 'light',
    bg: '#F4F0E8',
    surface: '#FBF8F2',
    navBg: '#F4F0E8',
    border: '#D8D0C0',
    text: '#1B1915',
    muted: '#665F52',
    subtle: '#665F52',
    pillBg: '#F4F0E8',
    isMono: false,
  },
  terminal: {
    id: 'terminal',
    mode: 'dark',
    bg: '#101210',
    surface: '#171A16',
    navBg: '#101210',
    border: '#2C312B',
    text: '#E9E5D8',
    muted: '#A9A696',
    subtle: '#969384',
    pillBg: '#101210',
    isMono: true,
  },
};
