import React, { createContext, useContext, useEffect, useState } from "react";
import { normalizeHex, type PaletteId } from "../theme/brand";
import {
  applyPaletteChoice,
  currentAccent,
  readPaletteChoice,
  type PaletteChoice,
} from "../theme/applyBrand";

export type Theme = "light" | "dark";

const THEME_STORAGE_KEY = "cashier_theme";

const getInitialTheme = (): Theme => {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  paletteId: PaletteId;
  accent: string;
  setPalette: (id: Exclude<PaletteId, "custom">) => void;
  setCustomAccent: (hex: string) => boolean;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [choice, setChoice] = useState<PaletteChoice>(readPaletteChoice);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    applyPaletteChoice(choice, theme);
  }, [theme, choice]);

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "light" ? "dark" : "light"));
  };

  const setPalette = (id: Exclude<PaletteId, "custom">) => {
    setChoice({ id, accent: null });
  };

  const setCustomAccent = (hex: string) => {
    const next = normalizeHex(hex);
    if (!next) return false;
    setChoice({ id: "custom", accent: next });
    return true;
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        paletteId: choice.id,
        accent: currentAccent(choice),
        setPalette,
        setCustomAccent,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
};
