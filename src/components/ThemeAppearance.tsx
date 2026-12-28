import React, { useEffect, useId, useRef, useState } from "react";
import { Check, Palette } from "lucide-react";
import { PALETTES, normalizeHex, type PaletteId } from "../theme/brand";
import { useTheme } from "../context/ThemeContext";

const SWATCHES: {
  id: Exclude<PaletteId, "custom">;
  name: string;
  accent: string;
}[] = PALETTES.map((palette) => ({
  id: palette.id,
  name: palette.name,
  accent: palette.accent,
}));

interface ThemeControlsProps {
  compact?: boolean;
}

export const ThemeControls: React.FC<ThemeControlsProps> = ({
  compact = false,
}) => {
  const { paletteId, accent, setPalette, setCustomAccent } = useTheme();
  const customId = useId();
  const [draft, setDraft] = useState(accent);
  const [draftError, setDraftError] = useState(false);

  useEffect(() => {
    setDraft(accent);
    setDraftError(false);
  }, [accent]);

  const commitDraft = (value: string) => {
    const next = normalizeHex(value);
    if (!next) {
      setDraftError(true);
      return;
    }
    setDraftError(false);
    setDraft(next);
    setCustomAccent(next);
  };

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <div
        className="flex flex-wrap gap-2"
        role="listbox"
        aria-label="Accent presets"
      >
        {SWATCHES.map((swatch) => {
          const selected = paletteId === swatch.id;
          return (
            <button
              key={swatch.id}
              type="button"
              role="option"
              aria-selected={selected}
              title={swatch.name}
              onClick={() => setPalette(swatch.id)}
              className={`flex items-center gap-2 rounded-sm border px-2.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-brand-ring ${
                selected
                  ? "border-brand bg-brand-tint text-brand-tintText"
                  : "border-divider bg-surface text-ink-primary hover:bg-surface-hover"
              }`}
            >
              <span
                className="h-4 w-4 rounded-sm border border-black/10"
                style={{ backgroundColor: swatch.accent }}
              />
              {swatch.name}
              {selected && <Check size={12} aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={customId}
          className="text-xs font-semibold text-ink-secondary"
        >
          Custom accent
        </label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            aria-label="Pick a custom accent"
            value={normalizeHex(draft) ?? accent}
            onChange={(event) => {
              const next = normalizeHex(event.target.value);
              if (!next) return;
              setDraft(next);
              setDraftError(false);
              setCustomAccent(next);
            }}
            className="h-10 w-12 cursor-pointer rounded-sm border border-divider bg-surface p-1"
          />
          <input
            id={customId}
            value={draft}
            spellCheck={false}
            autoCapitalize="characters"
            onChange={(event) => {
              setDraft(event.target.value.toUpperCase());
              setDraftError(false);
            }}
            onBlur={() => commitDraft(draft)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitDraft(draft);
              }
            }}
            placeholder="#059669"
            className="w-full rounded-sm border border-divider bg-surface px-3 py-2 font-mono text-sm text-ink-primary outline-none focus:border-brand focus:ring-2 focus:ring-brand-ring"
          />
        </div>
        {draftError && (
          <p className="text-[11px] text-status-dangerText">
            Use a hex color like #059669.
          </p>
        )}
        {!compact && (
          <p className="text-[11px] text-ink-secondary">
            Buttons, links, and focus rings follow this color. Light and dark
            mode keep their own surfaces.
          </p>
        )}
      </div>
    </div>
  );
};

export const ThemePaletteMenu: React.FC = () => {
  const { paletteId, accent } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointer = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label =
    paletteId === "custom"
      ? "Custom accent"
      : (PALETTES.find((palette) => palette.id === paletteId)?.name ?? "Green");

  return (
    <div className="sm:relative" ref={rootRef}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Accent color, ${label}`}
        title={`Accent color: ${label}`}
        onClick={() => setOpen((current) => !current)}
        className="flex h-8 items-center gap-1.5 rounded-sm border border-divider bg-canvas px-2 text-ink-secondary hover:bg-surface-hover hover:text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand-ring"
      >
        <Palette size={14} />
        <span
          className="h-3.5 w-3.5 rounded-sm border border-black/10"
          style={{ backgroundColor: accent }}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Accent color"
          className="absolute right-4 top-full z-50 mt-1.5 w-72 max-w-[calc(100vw-2rem)] sm:right-0 rounded-sm border border-divider bg-surface p-3 shadow-xl"
        >
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-secondary">
            Accent color
          </p>
          <ThemeControls compact />
        </div>
      )}
    </div>
  );
};
