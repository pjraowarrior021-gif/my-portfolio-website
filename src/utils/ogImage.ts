import type { PortfolioData } from '../types/portfolio';
import { getContrastForeground } from './color';
import { safeAccentColor } from './sanitize';
import { THEME_TOKENS } from './themeTokens';

export interface OgImageOptions {
  title: string;
  subtitle?: string;
  accent?: string;
  theme?: PortfolioData['theme'];
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (lines.length === maxLines && words.length > 0) {
    const consumed = lines.join(' ').split(/\s+/).filter(Boolean).length;
    if (consumed < words.length) {
      let last = lines[maxLines - 1];
      while (last.length > 4 && ctx.measureText(`${last}…`).width > maxWidth) {
        last = last.slice(0, -2);
      }
      lines[maxLines - 1] = `${last.replace(/[\s,.;:]+$/, '')}…`;
    }
  }
  return lines;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export async function renderOgPng(data: PortfolioData, opts: OgImageOptions): Promise<Uint8Array | null> {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const tokens = THEME_TOKENS[opts.theme ?? data.theme] ?? THEME_TOKENS.obsidian;
  const accent = safeAccentColor(opts.accent ?? data.accentColor, '#2563eb');
  const name = data.profile.name.trim() || 'Your Name';
  const role = data.profile.role.trim() || 'Portfolio';

  ctx.fillStyle = tokens.bg;
  ctx.fillRect(0, 0, 1200, 630);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 18, 630);

  ctx.globalAlpha = 0.08;
  ctx.fillStyle = accent;
  ctx.fillRect(18, 470, 1182, 1.5);
  ctx.globalAlpha = 1;

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(84, 76, 84, 84, 18);
  ctx.fill();
  ctx.fillStyle = getContrastForeground(accent);
  ctx.font = '700 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials(name), 126, 120);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = tokens.text;
  ctx.font = '700 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(name, 196, 112);
  ctx.fillStyle = tokens.muted;
  ctx.font = '500 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(role, 196, 148);

  ctx.fillStyle = accent;
  ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('CASE STUDY', 88, 250);

  ctx.fillStyle = tokens.text;
  ctx.font = '400 74px Georgia, "Times New Roman", serif';
  const lines = wrapLines(ctx, opts.title || 'Project', 1020, 4);
  const lineHeight = 84;
  const startY = lines.length > 2 ? 330 : 360;
  lines.forEach((line, index) => ctx.fillText(line, 84, startY + index * lineHeight));

  if (opts.subtitle) {
    ctx.fillStyle = tokens.muted;
    ctx.font = '400 24px system-ui, -apple-system, sans-serif';
    const sub = wrapLines(ctx, opts.subtitle, 1000, 2);
    sub.forEach((line, index) => ctx.fillText(line, 88, 590 + index * 30));
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(null);
        return;
      }
      blob
        .arrayBuffer()
        .then((buffer) => resolve(new Uint8Array(buffer)))
        .catch(() => resolve(null));
    }, 'image/png');
  });
}
