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
      while (last.length > 4 && ctx.measureText(`${last}.`).width > maxWidth) {
        last = last.slice(0, -2);
      }
      lines[maxLines - 1] = `${last.replace(/[\s,.;:]+$/, '')}.`;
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

  const tokens = THEME_TOKENS[opts.theme ?? data.theme] ?? THEME_TOKENS.swiss;
  const accent = safeAccentColor(opts.accent ?? data.accentColor, '#B33A1B');
  const name = data.profile.name.trim() || 'Your Name';
  const role = data.profile.role.trim() || 'Portfolio';
  const sans = '"Instrument Sans", "Helvetica Neue", Arial, sans-serif';
  const serif = '"Instrument Serif", Georgia, "Times New Roman", serif';
  const mono = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

  ctx.fillStyle = tokens.bg;
  ctx.fillRect(0, 0, 1200, 630);

  // Masthead: monogram plate, name and role.
  ctx.fillStyle = accent;
  ctx.fillRect(72, 64, 56, 56);
  ctx.fillStyle = getContrastForeground(accent);
  ctx.font = `600 24px ${sans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials(name), 100, 92);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = tokens.text;
  ctx.font = `600 26px ${sans}`;
  ctx.fillText(name, 148, 92);
  ctx.fillStyle = tokens.muted;
  ctx.font = `400 20px ${mono}`;
  ctx.fillText(role, 148, 122);

  // Hairline rule.
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = tokens.border;
  ctx.fillRect(72, 168, 1056, 1);
  ctx.globalAlpha = 1;

  ctx.fillStyle = accent;
  ctx.font = `500 18px ${mono}`;
  ctx.fillText('Case study', 72, 222);

  ctx.fillStyle = tokens.text;
  ctx.font = `400 78px ${serif}`;
  const lines = wrapLines(ctx, opts.title || 'Project', 1020, 3);
  const lineHeight = 86;
  const startY = lines.length > 2 ? 310 : 336;
  lines.forEach((line, index) => ctx.fillText(line, 72, startY + index * lineHeight));

  if (opts.subtitle) {
    ctx.fillStyle = tokens.muted;
    ctx.font = `400 24px ${sans}`;
    const sub = wrapLines(ctx, opts.subtitle, 1000, 2);
    sub.forEach((line, index) => ctx.fillText(line, 76, 552 + index * 30));
  }

  // Colophon.
  ctx.fillStyle = tokens.border;
  ctx.fillRect(72, 588, 1056, 1);
  ctx.fillStyle = tokens.subtle;
  ctx.font = `400 16px ${mono}`;
  ctx.textAlign = 'right';
  ctx.fillText(name, 1128, 616);
  ctx.textAlign = 'left';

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
