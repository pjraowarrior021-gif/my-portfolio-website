import { escapeHtml } from './sanitize';
import { getContrastForeground } from './color';

/**
 * Resize and compress a user-selected image file into a lightweight data URL
 * so it embeds cleanly in localStorage and standalone exported HTML.
 */
export function compressImageFile(file: File, maxWidth = 800, maxHeight = 600, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select an image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/webp', quality));
      };
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Generate a crisp SVG data-URI favicon from initials and accent color.
 */
export function buildSvgFaviconDataUrl(name: string, accentColor: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length === 0
      ? 'FS'
      : parts.length === 1
      ? parts[0].slice(0, 2).toUpperCase()
      : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();

  const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(accentColor) ? accentColor : '#B33A1B';
  const safeInitials = escapeHtml(initials);
  const fg = getContrastForeground(safeColor);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="4" fill="${safeColor}"/><rect x="3" y="3" width="58" height="58" fill="none" stroke="${fg}" stroke-opacity="0.32" stroke-width="1"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="${fg}" font-family="Georgia, 'Times New Roman', serif" font-size="30" font-weight="400">${safeInitials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
