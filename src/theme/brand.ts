export type PaletteId =
  | "green"
  | "teal"
  | "blue"
  | "copper"
  | "carbon"
  | "custom";

export type BrandVarName =
  | "--brand-primary"
  | "--brand-hover"
  | "--brand-tint"
  | "--brand-tint-text"
  | "--brand-ring"
  | "--text-on-primary";

export type BrandModeVars = Record<BrandVarName, string>;

export interface BrandScheme {
  light: BrandModeVars;
  dark: BrandModeVars;
}

export interface PalettePreset {
  id: Exclude<PaletteId, "custom">;
  name: string;
  accent: string;
  /** Green keeps the stylesheet tokens. Other presets replace them. */
  scheme: BrandScheme | null;
}

export const BRAND_KEYS: BrandVarName[] = [
  "--brand-primary",
  "--brand-hover",
  "--brand-tint",
  "--brand-tint-text",
  "--brand-ring",
  "--text-on-primary",
];

const channels = (r: number, g: number, b: number) => `${r} ${g} ${b}`;

const scheme = (
  light: {
    primary: [number, number, number];
    hover: [number, number, number];
    tint: [number, number, number];
    tintText: [number, number, number];
    ring: [number, number, number];
    on?: [number, number, number];
  },
  dark: {
    primary: [number, number, number];
    hover: [number, number, number];
    tint: [number, number, number];
    tintText: [number, number, number];
    ring: [number, number, number];
    on?: [number, number, number];
  },
): BrandScheme => {
  const pack = (mode: typeof light): BrandModeVars => ({
    "--brand-primary": channels(...mode.primary),
    "--brand-hover": channels(...mode.hover),
    "--brand-tint": channels(...mode.tint),
    "--brand-tint-text": channels(...mode.tintText),
    "--brand-ring": channels(...mode.ring),
    "--text-on-primary": channels(...(mode.on ?? [255, 255, 255])),
  });
  return { light: pack(light), dark: pack(dark) };
};

export const PALETTES: PalettePreset[] = [
  {
    id: "green",
    name: "Green",
    accent: "#059669",
    scheme: null,
  },
  {
    id: "teal",
    name: "Teal",
    accent: "#0F766E",
    scheme: scheme(
      {
        primary: [15, 118, 110],
        hover: [17, 94, 89],
        tint: [240, 253, 250],
        tintText: [15, 118, 110],
        ring: [153, 246, 228],
      },
      {
        primary: [15, 118, 110],
        hover: [17, 94, 89],
        tint: [19, 78, 74],
        tintText: [153, 246, 228],
        ring: [45, 212, 191],
      },
    ),
  },
  {
    id: "blue",
    name: "Blue",
    accent: "#1D4ED8",
    scheme: scheme(
      {
        primary: [29, 78, 216],
        hover: [30, 64, 175],
        tint: [239, 246, 255],
        tintText: [29, 78, 216],
        ring: [191, 219, 254],
      },
      {
        primary: [29, 78, 216],
        hover: [30, 64, 175],
        tint: [30, 58, 138],
        tintText: [191, 219, 254],
        ring: [96, 165, 250],
      },
    ),
  },
  {
    id: "copper",
    name: "Copper",
    accent: "#C2410C",
    scheme: scheme(
      {
        primary: [194, 65, 12],
        hover: [154, 52, 18],
        tint: [255, 247, 237],
        tintText: [194, 65, 12],
        ring: [254, 215, 170],
      },
      {
        primary: [194, 65, 12],
        hover: [154, 52, 18],
        tint: [124, 45, 18],
        tintText: [254, 215, 170],
        ring: [251, 146, 60],
      },
    ),
  },
  {
    id: "carbon",
    name: "Carbon",
    accent: "#111827",
    scheme: scheme(
      {
        primary: [17, 24, 39],
        hover: [31, 41, 55],
        tint: [243, 244, 246],
        tintText: [17, 24, 39],
        ring: [209, 213, 219],
      },
      {
        primary: [229, 231, 235],
        hover: [243, 244, 246],
        tint: [55, 65, 81],
        tintText: [229, 231, 235],
        ring: [156, 163, 175],
        on: [17, 24, 39],
      },
    ),
  },
];

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const WHITE_RGB: Rgb = { r: 255, g: 255, b: 255 };
const INK_RGB: Rgb = { r: 17, g: 24, b: 39 };
const DARK_CANVAS: Rgb = { r: 11, g: 17, b: 15 };

export const parseHex = (input: string): Rgb | null => {
  const raw = input.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(raw)) return null;
  const hex =
    raw.length === 3
      ? raw
          .split("")
          .map((char) => char + char)
          .join("")
      : raw;
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
};

export const toHex = (color: Rgb): string => {
  const part = (value: number) =>
    Math.round(Math.min(255, Math.max(0, value)))
      .toString(16)
      .padStart(2, "0");
  return `#${part(color.r)}${part(color.g)}${part(color.b)}`.toUpperCase();
};

const toChannels = (color: Rgb) =>
  `${Math.round(color.r)} ${Math.round(color.g)} ${Math.round(color.b)}`;

const lin = (channel: number) => {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

const luminance = (color: Rgb) =>
  0.2126 * lin(color.r) + 0.7152 * lin(color.g) + 0.0722 * lin(color.b);

const contrast = (a: Rgb, b: Rgb) => {
  const left = luminance(a);
  const right = luminance(b);
  const hi = Math.max(left, right);
  const lo = Math.min(left, right);
  return (hi + 0.05) / (lo + 0.05);
};

const mix = (a: Rgb, b: Rgb, amount: number): Rgb => ({
  r: a.r + (b.r - a.r) * amount,
  g: a.g + (b.g - a.g) * amount,
  b: a.b + (b.b - a.b) * amount,
});

const readableOn = (fill: Rgb): Rgb | null => {
  const onWhite = contrast(fill, WHITE_RGB);
  const onInk = contrast(fill, INK_RGB);
  // White labels stay on fills that already clear a large-text bar, which
  // keeps emerald-style buttons on white text.
  if (onWhite >= 4.4 && onWhite + 0.35 >= onInk) return WHITE_RGB;
  if (onInk >= 4.5) return INK_RGB;
  if (onWhite >= 4.5) return WHITE_RGB;
  return null;
};

/** Keep the chosen hue. Only mix toward ink or white when the fill would disappear. */
const readableFill = (source: Rgb, against: Rgb): { fill: Rgb; on: Rgb } => {
  const accept = (fill: Rgb) => {
    const on = readableOn(fill);
    if (!on) return null;
    if (contrast(fill, against) < 2.2) return null;
    return { fill, on };
  };

  const direct = accept(source);
  if (direct) return direct;

  const toward = luminance(against) > 0.4 ? INK_RGB : WHITE_RGB;
  for (let step = 1; step <= 24; step += 1) {
    const next = accept(mix(source, toward, step / 24));
    if (next) return next;
  }

  const fallback = mix(source, toward, 0.72);
  return { fill: fallback, on: readableOn(fallback) ?? INK_RGB };
};

const tintText = (fill: Rgb, tint: Rgb): Rgb => {
  if (contrast(fill, tint) >= 4.5) return fill;
  let best = fill;
  for (let step = 1; step <= 10; step += 1) {
    const towardInk = mix(fill, INK_RGB, step / 10);
    const towardWhite = mix(fill, WHITE_RGB, step / 10);
    if (contrast(towardInk, tint) >= contrast(towardWhite, tint)) best = towardInk;
    else best = towardWhite;
    if (contrast(best, tint) >= 4.5) return best;
  }
  return contrast(INK_RGB, tint) >= contrast(WHITE_RGB, tint) ? INK_RGB : WHITE_RGB;
};

const packMode = (
  fill: Rgb,
  on: Rgb,
  tint: Rgb,
  text: Rgb,
  ring: Rgb,
): BrandModeVars => ({
  "--brand-primary": toChannels(fill),
  "--brand-hover": toChannels(
    mix(fill, on.r > 200 ? INK_RGB : WHITE_RGB, 0.12),
  ),
  "--brand-tint": toChannels(tint),
  "--brand-tint-text": toChannels(text),
  "--brand-ring": toChannels(ring),
  "--text-on-primary": toChannels(on),
});

export const deriveBrand = (source: Rgb): BrandScheme => {
  const lightFill = readableFill(source, WHITE_RGB);
  const darkFill = readableFill(source, DARK_CANVAS);
  const lightTint = mix(WHITE_RGB, lightFill.fill, 0.1);
  const darkTint = mix(DARK_CANVAS, darkFill.fill, 0.42);
  return {
    light: packMode(
      lightFill.fill,
      lightFill.on,
      lightTint,
      tintText(lightFill.fill, lightTint),
      mix(WHITE_RGB, lightFill.fill, 0.42),
    ),
    dark: packMode(
      darkFill.fill,
      darkFill.on,
      darkTint,
      tintText(mix(darkFill.fill, WHITE_RGB, 0.45), darkTint),
      mix(darkFill.fill, WHITE_RGB, 0.35),
    ),
  };
};

export const presetById = (id: string): PalettePreset | undefined =>
  PALETTES.find((palette) => palette.id === id);

export const normalizeHex = (input: string): string | null => {
  const parsed = parseHex(input);
  return parsed ? toHex(parsed) : null;
};

export const schemeForChoice = (
  id: PaletteId,
  accent: string | null,
): BrandScheme | null => {
  if (id === "custom") {
    const parsed = accent ? parseHex(accent) : null;
    return parsed ? deriveBrand(parsed) : null;
  }
  return presetById(id)?.scheme ?? null;
};

export const accentForChoice = (id: PaletteId, accent: string | null): string => {
  if (id === "custom" && accent) {
    return normalizeHex(accent) ?? PALETTES[0].accent;
  }
  return presetById(id)?.accent ?? PALETTES[0].accent;
};
