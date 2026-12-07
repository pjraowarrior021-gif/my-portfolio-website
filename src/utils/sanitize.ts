const SAFE_HEX_RE = /^#[0-9a-fA-F]{6}$/;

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
 * Validate a CSS hex accent color, falling back to editorial amber (#D97706).
 */
export function safeAccentColor(raw: string | undefined | null, fallback = '#D97706'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  return SAFE_HEX_RE.test(trimmed) ? trimmed : fallback;
}
