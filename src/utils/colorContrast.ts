export interface GradientColorStops {
  from: string;
  via: string;
  to: string;
  opacity?: number;
}

export const HERO_LIGHT_LUMINANCE_THRESHOLD = 0.54;

export function normalizeHexColor(val: string, fallback: string): string {
  const cleaned = (val || '').trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) return cleaned;
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) return `#${cleaned}`;
  if (/^#[0-9A-Fa-f]{3}$/.test(cleaned)) {
    const [, r, g, b] = cleaned;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

export function hexToRgb(
  hex: string,
  fallback = '#091221'
): { r: number; g: number; b: number } {
  const norm = normalizeHexColor(hex, fallback).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

export function hexToRgba(
  hex: string,
  alpha: number,
  fallback = '#091221'
): string {
  const { r, g, b } = hexToRgb(hex, fallback);
  const safeAlpha = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
}

export function getRgbLuminance(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function getGradientLuminance(colors: GradientColorStops): number {
  const c1 = hexToRgb(colors.from, '#091221');
  const c2 = hexToRgb(colors.via, '#1E3A8A');
  const c3 = hexToRgb(colors.to, '#1D4ED8');
  return (
    (getRgbLuminance(c1.r, c1.g, c1.b) +
      getRgbLuminance(c2.r, c2.g, c2.b) +
      getRgbLuminance(c3.r, c3.g, c3.b)) /
    3
  );
}

export function computeCompositeLuminance(
  gradient: GradientColorStops,
  imageLuminance: number | null
): number {
  const opacityVal =
    typeof gradient.opacity === 'number' ? gradient.opacity : 78;
  const alpha = Math.max(0, Math.min(1, opacityVal / 100));
  const gradLum = getGradientLuminance(gradient);
  const bgLum = imageLuminance ?? 0.35;
  return alpha * gradLum + (1 - alpha) * bgLum;
}

export function isHeroBackgroundLight(
  gradient: GradientColorStops,
  imageLuminance: number | null
): boolean {
  return (
    computeCompositeLuminance(gradient, imageLuminance) >=
    HERO_LIGHT_LUMINANCE_THRESHOLD
  );
}

export function measureImageLuminance(
  imageUrl: string
): Promise<number | null> {
  return new Promise((resolve) => {
    const trimmed = (imageUrl || '').trim();
    if (!trimmed || typeof window === 'undefined') {
      resolve(null);
      return;
    }

    const img = new window.Image();
    if (/^https?:\/\//i.test(trimmed)) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        let totalLum = 0;
        let totalWeight = 0;
        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3] / 255;
          if (alpha <= 0) continue;
          // Composite transparent pixels over neutral light-gray/slate base
          const r = data[i] * alpha + 226 * (1 - alpha);
          const g = data[i + 1] * alpha + 232 * (1 - alpha);
          const b = data[i + 2] * alpha + 240 * (1 - alpha);
          totalLum += getRgbLuminance(r, g, b);
          totalWeight += 1;
        }
        resolve(totalWeight > 0 ? totalLum / totalWeight : null);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = trimmed;
  });
}
