export type FontId =
  | 'inter'
  | 'plus-jakarta'
  | 'outfit'
  | 'dm-sans'
  | 'poppins'
  | 'manrope'
  | 'lora'
  | 'merriweather';

export interface FontOption {
  id: FontId;
  label: string;
  category: 'Sans-Serif' | 'Serif';
  tagline: string;
  cssFamily: string;
  googleQuery: string;
}

export interface PortalFontSettings {
  headingFont: FontId;
  bodyFont: FontId;
  fontScale: number;
}

export interface FontPairPreset {
  id: string;
  name: string;
  description: string;
  headingFont: FontId;
  bodyFont: FontId;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'inter',
    label: 'Inter',
    category: 'Sans-Serif',
    tagline: 'Netral, presisi & standar web',
    cssFamily: "'Inter', sans-serif",
    googleQuery: 'Inter:wght@400;500;600;700;800',
  },
  {
    id: 'plus-jakarta',
    label: 'Plus Jakarta Sans',
    category: 'Sans-Serif',
    tagline: 'Modern, bersih & mudah dibaca',
    cssFamily: "'Plus Jakarta Sans', sans-serif",
    googleQuery: 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
  },
  {
    id: 'outfit',
    label: 'Outfit',
    category: 'Sans-Serif',
    tagline: 'Geometris tegas & kontemporer',
    cssFamily: "'Outfit', sans-serif",
    googleQuery: 'Outfit:wght@400;500;600;700;800',
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    category: 'Sans-Serif',
    tagline: 'Minimalis, rapi & ringkas',
    cssFamily: "'DM Sans', sans-serif",
    googleQuery: 'DM+Sans:wght@400;500;600;700',
  },
  {
    id: 'poppins',
    label: 'Poppins',
    category: 'Sans-Serif',
    tagline: 'Ramah, bulat & informatif',
    cssFamily: "'Poppins', sans-serif",
    googleQuery: 'Poppins:wght@400;500;600;700;800',
  },
  {
    id: 'manrope',
    label: 'Manrope',
    category: 'Sans-Serif',
    tagline: 'Profesional & seimbang untuk data',
    cssFamily: "'Manrope', sans-serif",
    googleQuery: 'Manrope:wght@400;500;600;700;800',
  },
  {
    id: 'lora',
    label: 'Lora',
    category: 'Serif',
    tagline: 'Klasik elegan & akademik',
    cssFamily: "'Lora', Georgia, serif",
    googleQuery: 'Lora:wght@400;500;600;700',
  },
  {
    id: 'merriweather',
    label: 'Merriweather',
    category: 'Serif',
    tagline: 'Jurnalistik berwibawa & nyaman dibaca',
    cssFamily: "'Merriweather', Georgia, serif",
    googleQuery: 'Merriweather:wght@400;700',
  },
];

export const FONT_PAIR_PRESETS: FontPairPreset[] = [
  {
    id: 'standar',
    name: 'Standar Portal',
    description: 'Inter untuk judul & isi',
    headingFont: 'inter',
    bodyFont: 'inter',
  },
  {
    id: 'modern-akademik',
    name: 'Modern Akademik',
    description: 'Plus Jakarta Sans menyeluruh',
    headingFont: 'plus-jakarta',
    bodyFont: 'plus-jakarta',
  },
  {
    id: 'kontemporer',
    name: 'Kontemporer Tegas',
    description: 'Judul Outfit + isi DM Sans',
    headingFont: 'outfit',
    bodyFont: 'dm-sans',
  },
  {
    id: 'klasik-editorial',
    name: 'Klasik Editorial',
    description: 'Judul Lora + isi Plus Jakarta Sans',
    headingFont: 'lora',
    bodyFont: 'plus-jakarta',
  },
  {
    id: 'ramah-dinamis',
    name: 'Ramah & Dinamis',
    description: 'Poppins menyeluruh',
    headingFont: 'poppins',
    bodyFont: 'poppins',
  },
  {
    id: 'jurnal-sekolah',
    name: 'Jurnal Sekolah',
    description: 'Judul Merriweather + isi Manrope',
    headingFont: 'merriweather',
    bodyFont: 'manrope',
  },
];

export const FONT_SCALE_OPTIONS = [
  { value: 90, label: 'Kecil' },
  { value: 95, label: 'Agak Kecil' },
  { value: 100, label: 'Normal' },
  { value: 105, label: 'Agak Besar' },
  { value: 110, label: 'Besar' },
  { value: 115, label: 'Ekstra' },
] as const;

export const DEFAULT_FONT_SETTINGS: PortalFontSettings = {
  headingFont: 'inter',
  bodyFont: 'inter',
  fontScale: 100,
};

export const SITE_FONT_STORAGE_KEY = 'smkn6_kurikulum_site_font_v1';
export const USER_FONT_STORAGE_KEY = 'smkn6_kurikulum_user_font_v1';

const VALID_FONT_IDS = new Set<FontId>(FONT_OPTIONS.map((f) => f.id));

export function isValidFontId(value: unknown): value is FontId {
  return typeof value === 'string' && VALID_FONT_IDS.has(value as FontId);
}

export function getFontOption(id: FontId): FontOption {
  return FONT_OPTIONS.find((f) => f.id === id) || FONT_OPTIONS[0];
}

export function normalizeFontSettings(
  raw?: Partial<PortalFontSettings> | null
): PortalFontSettings {
  const headingFont = isValidFontId(raw?.headingFont)
    ? raw!.headingFont
    : DEFAULT_FONT_SETTINGS.headingFont;
  const bodyFont = isValidFontId(raw?.bodyFont)
    ? raw!.bodyFont
    : DEFAULT_FONT_SETTINGS.bodyFont;
  const rawScale = Number(raw?.fontScale);
  const clampedScale = Number.isFinite(rawScale)
    ? Math.max(85, Math.min(120, Math.round(rawScale)))
    : DEFAULT_FONT_SETTINGS.fontScale;

  return {
    headingFont,
    bodyFont,
    fontScale: clampedScale,
  };
}

const loadedFontSet = new Set<FontId>(['inter']);

export function ensureGoogleFontsLoaded(fontIds: FontId[]): void {
  if (typeof document === 'undefined') return;
  const missing = fontIds.filter(
    (id) => id !== 'inter' && !loadedFontSet.has(id)
  );
  if (missing.length === 0) return;

  fontIds.forEach((id) => loadedFontSet.add(id));

  const queries = Array.from(loadedFontSet)
    .filter((id) => id !== 'inter')
    .map((id) => getFontOption(id).googleQuery);

  if (queries.length === 0) return;

  const href = `https://fonts.googleapis.com/css2?${queries
    .map((q) => `family=${q}`)
    .join('&')}&display=swap`;

  let linkEl = document.getElementById(
    'portal-dynamic-google-fonts'
  ) as HTMLLinkElement | null;
  if (!linkEl) {
    linkEl = document.createElement('link');
    linkEl.id = 'portal-dynamic-google-fonts';
    linkEl.rel = 'stylesheet';
    document.head.appendChild(linkEl);
  }
  if (linkEl.href !== href) {
    linkEl.href = href;
  }
}

export function loadAllPreviewGoogleFonts(): void {
  ensureGoogleFontsLoaded(FONT_OPTIONS.map((f) => f.id));
}

export function applyFontSettingsToDocument(
  settings: PortalFontSettings
): void {
  if (typeof document === 'undefined') return;
  const normalized = normalizeFontSettings(settings);
  ensureGoogleFontsLoaded([normalized.headingFont, normalized.bodyFont]);

  const headingOpt = getFontOption(normalized.headingFont);
  const bodyOpt = getFontOption(normalized.bodyFont);
  const root = document.documentElement;

  root.style.setProperty('--app-font-heading', headingOpt.cssFamily);
  root.style.setProperty('--app-font-body', bodyOpt.cssFamily);
  root.style.fontSize = `${normalized.fontScale}%`;
}
