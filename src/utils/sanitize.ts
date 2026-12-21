const SAFE_HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Validate a user-supplied URL, permitting only http:, https:, mailto:, or local # anchors.
 * Returns null for javascript:, data:, vbscript:, or malformed URLs.
 */
export function safeUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validate an image URL, permitting http:, https:, or safe raster base64 data:image/* URLs.
 */
export function safeImageUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validate a CSS hex accent color, falling back to vermilion (#B33A1B).
 */
export function safeAccentColor(raw: string | undefined | null, fallback = '#B33A1B'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  return SAFE_HEX_RE.test(trimmed) ? trimmed : fallback;
}

/**
 * Escape special HTML/XML characters.
 */
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SAFE_WOFF2_DATA_URL_RE =
  /^data:(?:font\/woff2|application\/font-woff2|application\/octet-stream);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Strip unsafe characters from a CSS font-family identifier.
 */
export function safeFontFamilyName(raw: string | undefined | null, fallback = 'CustomFont'): string {
  if (!raw) return fallback;
  const cleaned = raw
    .replace(/\.[^.]+$/, '')
    .replace(/[^A-Za-z0-9 _-]/g, '')
    .trim()
    .slice(0, 48);
  return cleaned || fallback;
}

/**
 * Validate a base64-encoded .woff2 data URL.
 */
export function safeWoff2DataUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return SAFE_WOFF2_DATA_URL_RE.test(trimmed) ? trimmed : null;
}

/**
 * Sanitize a user-supplied filename stem for safe download/ZIP entry paths.
 */
export function safeFilename(raw: string | undefined | null, fallback = 'file'): string {
  if (!raw) return fallback;
  const cleaned = raw
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

const ALLOWED_EMBED_HOSTS = new Set([
  'codepen.io',
  'www.codepen.io',
  'stackblitz.com',
  'codesandbox.io',
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
  'vimeo.com',
]);

/**
 * Validate a live demo embed URL against an explicit HTTPS host allowlist.
 * Returns null for non-HTTPS, malformed, or unlisted origins.
 */
export function safeDemoEmbedUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_EMBED_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Sanitize a CSS view-transition-name identifier.
 */
export function safeTransitionName(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return clean || 'item';
}
