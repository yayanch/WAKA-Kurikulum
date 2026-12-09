export type HeroTextColorMode = 'auto' | 'light' | 'dark';

export interface GradientColorStops {
  from: string;
  via: string;
  to: string;
  opacity?: number;
  textMode?: HeroTextColorMode;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

// Standard WCAG relative luminance crossover where dark text (#0F172A) has higher contrast than white (#FFFFFF)
export const HERO_LIGHT_WCAG_THRESHOLD = 0.18;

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

export function hexToRgb(hex: string, fallback = '#091221'): RgbColor {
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

function srgbChannelToLinear(channel255: number): number {
  const c = Math.max(0, Math.min(255, channel255)) / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function getWcagRelativeLuminance(rgb: RgbColor): number {
  const r = srgbChannelToLinear(rgb.r);
  const g = srgbChannelToLinear(rgb.g);
  const b = srgbChannelToLinear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getWeightedGradientRgb(colors: GradientColorStops): RgbColor {
  const cFrom = hexToRgb(colors.from, '#091221');
  const cVia = hexToRgb(colors.via, '#1E3A8A');
  const cTo = hexToRgb(colors.to, '#1D4ED8');
  // Hero text sits primarily on the left/top-left region ('from' -> 'via')
  return {
    r: cFrom.r * 0.45 + cVia.r * 0.4 + cTo.r * 0.15,
    g: cFrom.g * 0.45 + cVia.g * 0.4 + cTo.g * 0.15,
    b: cFrom.b * 0.45 + cVia.b * 0.4 + cTo.b * 0.15,
  };
}

export function computeCompositeWcagLuminance(
  gradient: GradientColorStops,
  imageAvgColor: RgbColor | null
): number {
  const opacityVal =
    typeof gradient.opacity === 'number' ? gradient.opacity : 78;
  const alpha = Math.max(0, Math.min(1, opacityVal / 100));
  const gradRgb = getWeightedGradientRgb(gradient);
  // If image pixels couldn't be sampled, fall back to neutral mid-slate
  const bgRgb: RgbColor = imageAvgColor ?? { r: 71, g: 85, b: 105 };

  const compositeRgb: RgbColor = {
    r: alpha * gradRgb.r + (1 - alpha) * bgRgb.r,
    g: alpha * gradRgb.g + (1 - alpha) * bgRgb.g,
    b: alpha * gradRgb.b + (1 - alpha) * bgRgb.b,
  };
  return getWcagRelativeLuminance(compositeRgb);
}

export function isHeroBackgroundLight(
  gradient: GradientColorStops,
  imageAvgColor: RgbColor | null
): boolean {
  if (gradient.textMode === 'dark') return true;
  if (gradient.textMode === 'light') return false;
  return (
    computeCompositeWcagLuminance(gradient, imageAvgColor) >=
    HERO_LIGHT_WCAG_THRESHOLD
  );
}

function sampleImageElementRgb(img: HTMLImageElement): RgbColor | null {
  try {
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    let totalR = 0;
    let totalG = 0;
    let totalB = 0;
    let totalWeight = 0;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const alpha = data[idx + 3] / 255;
        if (alpha <= 0.02) continue;
        // Weight the left 70% (where hero text sits) twice as much as the far right
        const weight = x < size * 0.7 ? 2 : 1;
        // Composite any transparency over neutral light slate
        const r = data[idx] * alpha + 226 * (1 - alpha);
        const g = data[idx + 1] * alpha + 232 * (1 - alpha);
        const b = data[idx + 2] * alpha + 240 * (1 - alpha);
        totalR += r * weight;
        totalG += g * weight;
        totalB += b * weight;
        totalWeight += weight;
      }
    }

    if (totalWeight <= 0) return null;
    return {
      r: totalR / totalWeight,
      g: totalG / totalWeight,
      b: totalB / totalWeight,
    };
  } catch {
    return null;
  }
}

function loadAndSampleImage(
  src: string,
  useCors: boolean
): Promise<RgbColor | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    if (useCors) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(sampleImageElementRgb(img));
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function measureImageColor(
  imageUrl: string
): Promise<RgbColor | null> {
  const trimmed = (imageUrl || '').trim();
  if (!trimmed || typeof window === 'undefined') {
    return null;
  }

  // Data URLs or same-origin relative URLs can be sampled directly without CORS issues
  const isExternalHttp = /^https?:\/\//i.test(trimmed);
  if (!isExternalHttp) {
    return loadAndSampleImage(trimmed, false);
  }

  // For external URLs, fetch with CORS first to avoid Chrome's non-CORS image cache conflict
  try {
    const res = await fetch(trimmed, { mode: 'cors' });
    if (res.ok) {
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      try {
        const sampled = await loadAndSampleImage(objectUrl, false);
        if (sampled) return sampled;
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    }
  } catch {
    // Fall through to Image fallback
  }

  // Fallback with cache-busting query if possible
  const separator = trimmed.includes('?') ? '&' : '?';
  return loadAndSampleImage(`${trimmed}${separator}cors_probe=1`, true);
}
