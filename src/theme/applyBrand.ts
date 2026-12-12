import {
  BRAND_KEYS,
  accentForChoice,
  schemeForChoice,
  type PaletteId,
} from "./brand";

export const PALETTE_STORAGE_KEY = "cashier_palette";
export const ACCENT_STORAGE_KEY = "cashier_accent";
export const BRAND_STORAGE_KEY = "cashier_brand";

export interface PaletteChoice {
  id: PaletteId;
  accent: string | null;
}

const isPaletteId = (value: string | null): value is PaletteId =>
  value === "green" ||
  value === "teal" ||
  value === "blue" ||
  value === "copper" ||
  value === "carbon" ||
  value === "custom";

export const readPaletteChoice = (): PaletteChoice => {
  try {
    const id = localStorage.getItem(PALETTE_STORAGE_KEY);
    const accent = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (!isPaletteId(id) || id === "green") return { id: "green", accent: null };
    if (id === "custom") {
      return accent ? { id: "custom", accent } : { id: "green", accent: null };
    }
    return { id, accent: null };
  } catch {
    return { id: "green", accent: null };
  }
};

export const applyPaletteChoice = (
  choice: PaletteChoice,
  mode: "light" | "dark",
) => {
  const root = document.documentElement;
  const scheme = schemeForChoice(choice.id, choice.accent);
  const resolved: PaletteChoice = scheme
    ? choice
    : { id: "green", accent: null };

  try {
    if (!scheme) {
      localStorage.removeItem(PALETTE_STORAGE_KEY);
      localStorage.removeItem(ACCENT_STORAGE_KEY);
      localStorage.removeItem(BRAND_STORAGE_KEY);
    } else {
      localStorage.setItem(PALETTE_STORAGE_KEY, resolved.id);
      if (resolved.id === "custom" && resolved.accent) {
        localStorage.setItem(ACCENT_STORAGE_KEY, resolved.accent);
      } else {
        localStorage.removeItem(ACCENT_STORAGE_KEY);
      }
      localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(scheme));
    }
  } catch {
    // Storage can be blocked. The live colors still apply for this visit.
  }

  if (!scheme) {
    for (const key of BRAND_KEYS) root.style.removeProperty(key);
    root.removeAttribute("data-palette");
    return;
  }

  root.setAttribute("data-palette", resolved.id);
  const vars = scheme[mode];
  for (const key of BRAND_KEYS) root.style.setProperty(key, vars[key]);
};

export const currentAccent = (choice: PaletteChoice) =>
  accentForChoice(choice.id, choice.accent);
