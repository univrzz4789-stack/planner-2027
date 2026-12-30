import type {
  BackgroundKind,
  BackgroundSettings,
  SceneId,
  ScenePalette,
  ThemeMode,
} from '@/types';

export interface ScenePreset {
  id: SceneId;
  label: string;
  blurb: string;
  dark: ScenePalette;
  light: ScenePalette;
}

/** Curated scenes. Dusk is the original Quiet Ledger mesh; the rest shift the light pools. */
export const SCENE_PRESETS: ScenePreset[] = [
  {
    id: 'dusk',
    label: 'Dusk',
    blurb: 'Cool graphite twilight',
    dark: { base: '#0a0c11', glowA: '#bed0f2', glowB: '#e4eeff' },
    light: { base: '#e8eaee', glowA: '#ffffff', glowB: '#ffffff' },
  },
  {
    id: 'mist',
    label: 'Mist',
    blurb: 'Soft neutral fog',
    dark: { base: '#14161a', glowA: '#c8cdd6', glowB: '#f1f3f6' },
    light: { base: '#ebedef', glowA: '#ffffff', glowB: '#ffffff' },
  },
  {
    id: 'tide',
    label: 'Tide',
    blurb: 'Deep blue current',
    dark: { base: '#081119', glowA: '#4f9bd0', glowB: '#9fdcf2' },
    light: { base: '#e0ebf2', glowA: '#f7fdff', glowB: '#ffffff' },
  },
  {
    id: 'grove',
    label: 'Grove',
    blurb: 'Quiet moss green',
    dark: { base: '#0a1310', glowA: '#5fb18c', glowB: '#b4e6cb' },
    light: { base: '#e5efe8', glowA: '#f7fff9', glowB: '#ffffff' },
  },
  {
    id: 'ember',
    label: 'Ember',
    blurb: 'Warm copper evening',
    dark: { base: '#130e0b', glowA: '#d08a52', glowB: '#f6cc9c' },
    light: { base: '#f0eae2', glowA: '#fffbf5', glowB: '#ffffff' },
  },
  {
    id: 'rose',
    label: 'Rose',
    blurb: 'Dusty mauve calm',
    dark: { base: '#140e13', glowA: '#c07ea8', glowB: '#f2c4de' },
    light: { base: '#f0e8ee', glowA: '#fffaff', glowB: '#ffffff' },
  },
];

export const SCENE_IDS = SCENE_PRESETS.map((preset) => preset.id);

export function defaultBackground(): BackgroundSettings {
  const dusk = SCENE_PRESETS[0];
  return {
    kind: 'preset',
    scene: 'dusk',
    image: '',
    veil: 55,
    customDark: { ...dusk.dark },
    customLight: { ...dusk.light },
  };
}

type Rgb = [number, number, number];

function parseHex(hex: string): Rgb {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function mixRgb(a: string | Rgb, b: string | Rgb, amount: number): Rgb {
  const from = typeof a === 'string' ? parseHex(a) : a;
  const to = typeof b === 'string' ? parseHex(b) : b;
  return [
    Math.round(from[0] + (to[0] - from[0]) * amount),
    Math.round(from[1] + (to[1] - from[1]) * amount),
    Math.round(from[2] + (to[2] - from[2]) * amount),
  ];
}

const rgb = (color: Rgb) => `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
const rgba = (color: Rgb, alpha: number) => `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;

/**
 * Builds the scene layer (a full CSS `background` shorthand value) from a three-colour
 * palette. Dark palettes use luminous colour pools over deep graphite; light palettes use
 * near-white pools over paper with a darker shadow pool for depth.
 */
export function buildSceneMesh(palette: ScenePalette, mode: ThemeMode): string {
  const { base, glowA, glowB } = palette;

  if (mode === 'light') {
    const a = parseHex(glowA);
    const b = parseHex(glowB);
    const shade = mixRgb(base, [0, 0, 0], 0.42);
    const top = mixRgb(base, [255, 255, 255], 0.55);
    const mid = mixRgb(base, [255, 255, 255], 0.1);
    const bottom = mixRgb(base, [20, 30, 48], 0.14);
    return [
      `radial-gradient(620px 560px at 73% 26%, ${rgba(a, 0.92)}, transparent 64%)`,
      `radial-gradient(460px 460px at 96% 6%, ${rgba(b, 0.82)}, transparent 62%)`,
      `radial-gradient(580px 540px at 2% 94%, ${rgba(shade, 0.42)}, transparent 62%)`,
      `radial-gradient(480px 460px at 98% 78%, ${rgba(shade, 0.26)}, transparent 64%)`,
      `radial-gradient(460px 420px at 45% 108%, ${rgba(shade, 0.22)}, transparent 66%)`,
      `linear-gradient(156deg, ${rgb(top)} 0%, ${rgb(mid)} 52%, ${rgb(bottom)} 100%)`,
    ].join(', ');
  }

  const a = parseHex(glowA);
  const b = parseHex(glowB);
  const top = mixRgb(base, [255, 255, 255], 0.045);
  const bottom = mixRgb(base, [0, 0, 0], 0.32);
  return [
    `radial-gradient(620px 560px at 73% 26%, ${rgba(a, 0.4)}, transparent 64%)`,
    `radial-gradient(460px 460px at 96% 6%, ${rgba(b, 0.34)}, transparent 62%)`,
    `radial-gradient(580px 540px at 2% 94%, ${rgba(a, 0.36)}, transparent 62%)`,
    `radial-gradient(480px 460px at 98% 78%, ${rgba(b, 0.22)}, transparent 64%)`,
    `radial-gradient(460px 420px at 45% 108%, ${rgba(a, 0.26)}, transparent 66%)`,
    `linear-gradient(158deg, ${rgb(top)} 0%, ${rgb(parseHex(base))} 55%, ${rgb(bottom)} 100%)`,
  ].join(', ');
}

/** Percentage-sized version of the mesh so small picker swatches show the whole scene. */
export function buildSceneSwatch(palette: ScenePalette, mode: ThemeMode): string {
  const { base, glowA, glowB } = palette;
  const a = parseHex(glowA);
  const b = parseHex(glowB);

  if (mode === 'light') {
    const shade = mixRgb(base, [0, 0, 0], 0.42);
    const top = mixRgb(base, [255, 255, 255], 0.55);
    const mid = mixRgb(base, [255, 255, 255], 0.1);
    const bottom = mixRgb(base, [20, 30, 48], 0.14);
    return [
      `radial-gradient(72% 88% at 73% 26%, ${rgba(a, 0.92)}, transparent 72%)`,
      `radial-gradient(56% 70% at 96% 6%, ${rgba(b, 0.82)}, transparent 72%)`,
      `radial-gradient(66% 82% at 2% 94%, ${rgba(shade, 0.46)}, transparent 72%)`,
      `radial-gradient(56% 70% at 98% 78%, ${rgba(shade, 0.28)}, transparent 72%)`,
      `radial-gradient(52% 66% at 45% 108%, ${rgba(shade, 0.24)}, transparent 72%)`,
      `linear-gradient(156deg, ${rgb(top)} 0%, ${rgb(mid)} 52%, ${rgb(bottom)} 100%)`,
    ].join(', ');
  }

  const top = mixRgb(base, [255, 255, 255], 0.045);
  const bottom = mixRgb(base, [0, 0, 0], 0.32);
  return [
    `radial-gradient(72% 88% at 73% 26%, ${rgba(a, 0.42)}, transparent 72%)`,
    `radial-gradient(56% 70% at 96% 6%, ${rgba(b, 0.36)}, transparent 72%)`,
    `radial-gradient(66% 82% at 2% 94%, ${rgba(a, 0.4)}, transparent 72%)`,
    `radial-gradient(56% 70% at 98% 78%, ${rgba(b, 0.24)}, transparent 72%)`,
    `radial-gradient(52% 66% at 45% 108%, ${rgba(a, 0.28)}, transparent 72%)`,
    `linear-gradient(158deg, ${rgb(top)} 0%, ${rgb(parseHex(base))} 55%, ${rgb(bottom)} 100%)`,
  ].join(', ');
}

export function buildImageScene(image: string, veil: number, mode: ThemeMode): string {
  const v = Math.max(0, Math.min(90, veil)) / 100;
  const tint = mode === 'light' ? '244, 246, 249' : '7, 9, 12';
  const top = (v * 0.78).toFixed(2);
  const mid = v.toFixed(2);
  const bottom = Math.min(0.95, v * 1.12).toFixed(2);
  return `linear-gradient(165deg, rgba(${tint}, ${top}) 0%, rgba(${tint}, ${mid}) 52%, rgba(${tint}, ${bottom}) 100%), url("${image}") center / cover no-repeat`;
}

export function scenePalette(background: BackgroundSettings, mode: ThemeMode): ScenePalette {
  if (background.kind === 'custom') {
    return mode === 'dark' ? background.customDark : background.customLight;
  }
  const preset = SCENE_PRESETS.find((item) => item.id === background.scene) ?? SCENE_PRESETS[0];
  return mode === 'dark' ? preset.dark : preset.light;
}

/** The CSS `background` shorthand applied to the scene layer for the active theme. */
export function resolveSceneCss(
  background: BackgroundSettings,
  mode: ThemeMode,
): { mesh: string; isImage: boolean } {
  if (background.kind === 'image' && background.image) {
    return { mesh: buildImageScene(background.image, background.veil, mode), isImage: true };
  }
  return { mesh: buildSceneMesh(scenePalette(background, mode), mode), isImage: false };
}

export function isDefaultBackground(background: BackgroundSettings): boolean {
  const base = defaultBackground();
  return (
    background.kind === base.kind &&
    background.scene === base.scene &&
    background.image === base.image &&
    background.veil === base.veil &&
    JSON.stringify(background.customDark) === JSON.stringify(base.customDark) &&
    JSON.stringify(background.customLight) === JSON.stringify(base.customLight)
  );
}

const HEX = /^#[0-9a-f]{6}$/i;
const IMAGE_DATA = /^data:image\/(?:png|jpeg|webp|gif|avif);base64,[a-z0-9+/=]+$/i;

function cleanPalette(raw: unknown, fallback: ScenePalette): ScenePalette {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const value = raw as Partial<ScenePalette>;
  return {
    base: typeof value.base === 'string' && HEX.test(value.base) ? value.base : fallback.base,
    glowA: typeof value.glowA === 'string' && HEX.test(value.glowA) ? value.glowA : fallback.glowA,
    glowB: typeof value.glowB === 'string' && HEX.test(value.glowB) ? value.glowB : fallback.glowB,
  };
}

/** Fills in defaults for older saved planners, backups, or synced copies missing a backdrop. */
export function ensureBackground(raw: unknown): BackgroundSettings {
  const fallback = defaultBackground();
  if (!raw || typeof raw !== 'object') return fallback;
  const value = raw as Partial<BackgroundSettings>;
  const kind: BackgroundKind =
    value.kind === 'custom' || value.kind === 'image' || value.kind === 'preset' ? value.kind : fallback.kind;
  const scene: SceneId = SCENE_IDS.includes(value.scene as SceneId)
    ? (value.scene as SceneId)
    : fallback.scene;
  const image = typeof value.image === 'string' && IMAGE_DATA.test(value.image) ? value.image : '';
  const veil =
    typeof value.veil === 'number' && Number.isFinite(value.veil)
      ? Math.max(0, Math.min(90, Math.round(value.veil)))
      : fallback.veil;
  return {
    kind,
    scene,
    image,
    veil,
    customDark: cleanPalette(value.customDark, fallback.customDark),
    customLight: cleanPalette(value.customLight, fallback.customLight),
  };
}

/** Keeps uploaded photos comfortably inside localStorage and sync payload limits. */
const MAX_IMAGE_CHARS = 700_000;
const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

const shrinkAttempts = [
  { max: 1920, quality: 0.82 },
  { max: 1600, quality: 0.78 },
  { max: 1440, quality: 0.74 },
  { max: 1280, quality: 0.68 },
  { max: 1080, quality: 0.6 },
  { max: 900, quality: 0.55 },
];

/** Reads a photo, crops it to cover a wide frame, and yields a compact data URL. */
export async function prepareBackdropImage(file: File): Promise<string> {
  const type = file.type.toLowerCase();
  if (!type.startsWith('image/') || type === 'image/svg+xml') {
    throw new Error('Choose a JPG, PNG, WebP, GIF, or AVIF image.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('That image is over 25 MB. Try a smaller one.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = 'async';
    image.src = objectUrl;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('That image could not be read.');

    let lastSize = 0;
    for (const attempt of shrinkAttempts) {
      const scale = Math.min(1, attempt.max / Math.max(image.naturalWidth, image.naturalHeight));
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Your browser could not prepare that image.');
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.fillStyle = '#0b0d11';
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);
      let data = canvas.toDataURL('image/webp', attempt.quality);
      if (!data.startsWith('data:image/webp')) data = canvas.toDataURL('image/jpeg', attempt.quality);
      lastSize = data.length;
      if (data.length <= MAX_IMAGE_CHARS) return data;
    }
    throw new Error(
      `That image is still too large after shrinking (${Math.round(lastSize / 1024)} KB). Try a simpler or smaller photo.`,
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
