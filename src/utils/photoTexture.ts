import { useEffect, useState } from 'react';
import * as THREE from 'three';

function createFallbackPortraitTexture(name: string, accent: string, bg: string, text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Editorial gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, 512, 640);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, '#111318');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 640);

    // Subtle architectural grid
    ctx.strokeStyle = `${accent}28`;
    ctx.lineWidth = 1;
    for (let x = 48; x < 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 640);
      ctx.stroke();
    }
    for (let y = 48; y < 640; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Accent halo ring
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 280, 128, 0, Math.PI * 2);
    ctx.stroke();

    // Monogram initials
    const initials = (name || 'YN')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');

    ctx.fillStyle = text;
    ctx.font = '700 104px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials || 'FF', 256, 284);

    // Subtle prompt label at bottom
    ctx.fillStyle = `${text}AA`;
    ctx.font = '600 18px ui-monospace, monospace';
    ctx.fillText('UPLOAD PHOTO IN PROFILE', 256, 560);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Loads the user's portfolio photo into a Three.js texture, falling back to a crisp
 * procedural editorial portrait texture if no photo is set or if an external host blocks CORS.
 */
export function usePhotoTexture(
  avatarUrl: string | undefined,
  name: string,
  accent: string,
  bg: string,
  text: string
): THREE.Texture {
  const [texture, setTexture] = useState<THREE.Texture>(() =>
    createFallbackPortraitTexture(name, accent, bg, text)
  );

  useEffect(() => {
    let active = true;
    let currentTex: THREE.Texture | null = null;

    const cleanUrl = (avatarUrl || '').trim();
    if (!cleanUrl) {
      const fb = createFallbackPortraitTexture(name, accent, bg, text);
      currentTex = fb;
      setTexture(fb);
      return () => {
        active = false;
        fb.dispose();
      };
    }

    const img = new Image();
    if (!cleanUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      if (!active) return;
      const canvas = document.createElement('canvas');
      const targetW = 640;
      const targetH = 800;
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Cover-fit user photo into 4:5 editorial aspect ratio
        const scale = Math.max(targetW / img.width, targetH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const dx = (targetW - drawW) * 0.5;
        const dy = (targetH - drawH) * 0.5;
        ctx.drawImage(img, dx, dy, drawW, drawH);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      currentTex = tex;
      setTexture(tex);
    };

    img.onerror = () => {
      if (!active) return;
      const fb = createFallbackPortraitTexture(name, accent, bg, text);
      currentTex = fb;
      setTexture(fb);
    };

    img.src = cleanUrl;

    return () => {
      active = false;
      currentTex?.dispose();
    };
  }, [avatarUrl, name, accent, bg, text]);

  return texture;
}
