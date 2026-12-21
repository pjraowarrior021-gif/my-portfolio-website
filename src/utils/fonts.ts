import type { CustomFontAsset, CustomFontsSettings } from '../types/portfolio';
import { safeFilename, safeFontFamilyName, safeWoff2DataUrl } from './sanitize';

export const MAX_WOFF2_BYTES = 500 * 1024;
const WOFF2_MAGIC = [0x77, 0x4f, 0x46, 0x32]; // "wOF2"
const ALLOWED_MIME_TYPES = new Set([
  '',
  'font/woff2',
  'application/font-woff2',
  'application/octet-stream',
]);

export interface Woff2ValidationInput {
  name: string;
  type: string;
  size: number;
  headerBytes?: Uint8Array;
}

export interface Woff2ValidationResult {
  valid: boolean;
  error?: string;
}

export function hasWoff2Magic(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  return WOFF2_MAGIC.every((value, idx) => bytes[idx] === value);
}

export function validateWoff2File(input: Woff2ValidationInput): Woff2ValidationResult {
  const lowerName = (input.name || '').trim().toLowerCase();
  if (!lowerName.endsWith('.woff2')) {
    return { valid: false, error: 'Only .woff2 font files are supported.' };
  }
  const mime = (input.type || '').trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    return { valid: false, error: `Unsupported font MIME type: ${input.type}.` };
  }
  if (!Number.isFinite(input.size) || input.size <= 0) {
    return { valid: false, error: 'Font file appears to be empty.' };
  }
  if (input.size > MAX_WOFF2_BYTES) {
    return { valid: false, error: 'Font file exceeds the 500 KB limit.' };
  }
  if (input.headerBytes && !hasWoff2Magic(input.headerBytes)) {
    return { valid: false, error: 'File does not have a valid WOFF2 header.' };
  }
  return { valid: true };
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export function woff2DataUrlToBytes(dataUrl: string): Uint8Array | null {
  const safe = safeWoff2DataUrl(dataUrl);
  if (!safe) return null;
  const comma = safe.indexOf(',');
  if (comma === -1) return null;
  const bytes = base64ToBytes(safe.slice(comma + 1));
  return hasWoff2Magic(bytes) ? bytes : null;
}

export function dataUrlToBytes(dataUrl: string): Uint8Array | null {
  const comma = dataUrl.indexOf(',');
  if (comma === -1) return null;
  try {
    return base64ToBytes(dataUrl.slice(comma + 1));
  } catch {
    return null;
  }
}

export async function readWoff2AsCustomFont(
  file: File,
  slot: 'display' | 'body'
): Promise<{ asset?: CustomFontAsset; error?: string }> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const check = validateWoff2File({
    name: file.name,
    type: file.type,
    size: bytes.byteLength,
    headerBytes: bytes.subarray(0, 4),
  });
  if (!check.valid) return { error: check.error };

  const stem = safeFilename(file.name, slot === 'display' ? 'custom-display' : 'custom-body');
  const familyName = safeFontFamilyName(file.name, slot === 'display' ? 'Custom Display' : 'Custom Body');
  const dataUrl = `data:font/woff2;base64,${bytesToBase64(bytes)}`;
  return {
    asset: {
      name: familyName,
      filename: `${stem}.woff2`,
      dataUrl,
      sizeBytes: bytes.byteLength,
    },
  };
}

export interface CustomFontExportFile {
  zipPath: string;
  bytes: Uint8Array;
}

export function buildCustomFontExport(
  customFonts: CustomFontsSettings | undefined,
  mode: 'single' | 'bundle'
): { css: string; files: CustomFontExportFile[]; displayFamily?: string; bodyFamily?: string } {
  if (!customFonts) return { css: '', files: [] };

  const rules: string[] = [];
  const files: CustomFontExportFile[] = [];
  let displayFamily: string | undefined;
  let bodyFamily: string | undefined;

  const entries: Array<['display' | 'body', CustomFontAsset | undefined]> = [
    ['display', customFonts.display],
    ['body', customFonts.body],
  ];

  for (const [slot, asset] of entries) {
    if (!asset) continue;
    const safeData = safeWoff2DataUrl(asset.dataUrl);
    if (!safeData) continue;
    const family = safeFontFamilyName(asset.name, slot === 'display' ? 'Custom Display' : 'Custom Body');
    const fileStem = safeFilename(asset.filename || asset.name, `custom-${slot}`);
    const zipFilename = `${fileStem}.woff2`;

    if (mode === 'bundle') {
      const bytes = woff2DataUrlToBytes(safeData);
      if (!bytes) continue;
      files.push({ zipPath: `fonts/${zipFilename}`, bytes });
      rules.push(
        `@font-face { font-family: '${family}'; src: url('./fonts/${zipFilename}') format('woff2'); font-weight: 100 900; font-style: normal; font-display: swap; }`
      );
    } else {
      rules.push(
        `@font-face { font-family: '${family}'; src: url('${safeData}') format('woff2'); font-weight: 100 900; font-style: normal; font-display: swap; }`
      );
    }

    if (slot === 'display') {
      displayFamily = `'${family}'`;
      rules.push(`:root { --font-display: '${family}', 'Instrument Serif', Georgia, serif; }`);
    } else {
      bodyFamily = `'${family}'`;
      rules.push(`:root { --font-sans: '${family}', 'Instrument Sans', system-ui, sans-serif; }`);
    }
  }

  return { css: rules.join('\n'), files, displayFamily, bodyFamily };
}

const loadedFontFaces = new Map<string, FontFace>();

export async function applyStudioCustomFonts(customFonts: CustomFontsSettings | undefined): Promise<void> {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return;
  const root = document.documentElement;

  const applySlot = async (slot: 'display' | 'body', cssVar: string, asset: CustomFontAsset | undefined) => {
    const existing = loadedFontFaces.get(slot);
    if (existing) {
      document.fonts.delete(existing);
      loadedFontFaces.delete(slot);
    }
    if (!asset) {
      root.style.removeProperty(cssVar);
      return;
    }
    const safeData = safeWoff2DataUrl(asset.dataUrl);
    if (!safeData) {
      root.style.removeProperty(cssVar);
      return;
    }
    const family = safeFontFamilyName(asset.name, slot === 'display' ? 'Custom Display' : 'Custom Body');
    try {
      const face = new FontFace(family, `url(${safeData}) format("woff2")`, {
        display: 'swap',
      });
      await face.load();
      document.fonts.add(face);
      loadedFontFaces.set(slot, face);
      root.style.setProperty(
        cssVar,
        slot === 'display'
          ? `'${family}', "Instrument Serif", Georgia, serif`
          : `'${family}', "Instrument Sans", system-ui, sans-serif`
      );
    } catch {
      root.style.removeProperty(cssVar);
    }
  };

  await applySlot('display', '--font-display', customFonts?.display);
  await applySlot('body', '--font-sans', customFonts?.body);
}
