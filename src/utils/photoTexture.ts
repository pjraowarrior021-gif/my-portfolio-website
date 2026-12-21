import { useEffect, useState } from 'react';
import * as THREE from 'three';

function createFallbackPortraitTexture(name: string, accent: string, bg: string, text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 800);

    // Subtle horizontal print ruling for tactile paper depth
    ctx.strokeStyle = `${text}10`;
    ctx.lineWidth = 1;
    for (let y = 48; y < 760; y += 32) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.lineTo(600, y);
      ctx.stroke();
    }

    // Double hairline editorial specimen border
    ctx.strokeStyle = `${text}44`;
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, 584, 744);
    ctx.strokeStyle = `${text}22`;
    ctx.lineWidth = 1;
    ctx.strokeRect(38, 38, 564, 724);

    // Registration crosshairs at top and bottom centers
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(320, 14); ctx.lineTo(320, 42);
    ctx.moveTo(320, 758); ctx.lineTo(320, 786);
    ctx.stroke();

    // Accent bar rule
    ctx.fillStyle = accent;
    ctx.fillRect(68, 72, 48, 4);

    const initials = (name || 'HO')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');

    ctx.fillStyle = text;
    ctx.font = '400 184px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials || 'FF', 320, 390);

    // Divider rule + full name below monogram
    ctx.strokeStyle = `${text}33`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(68, 668);
    ctx.lineTo(572, 668);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = '500 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText((name || 'Portfolio Specimen').toUpperCase(), 68, 706);

    ctx.fillStyle = `${text}99`;
    ctx.font = '400 16px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('EDITION 01', 572, 706);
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
