import { useRef, type CSSProperties } from "react";
import { copy } from "../copy";
import { THEME_ORDER, THEMES, type ThemeId } from "../lib/themes";

type Props = {
  themeId: ThemeId;
  onTheme: (id: ThemeId) => void;
};

export function ThemeSwitcher({ themeId, onTheme }: Props) {
  const swatchRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const moveTheme = (key: string) => {
    const index = THEME_ORDER.indexOf(themeId);
    const step = key === "ArrowRight" || key === "ArrowDown" ? 1 : key === "ArrowLeft" || key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    const nextIndex = Math.min(THEME_ORDER.length - 1, Math.max(0, index + step));
    onTheme(THEME_ORDER[nextIndex]);
    swatchRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="theme-row">
      <div
        className="swatches"
        role="radiogroup"
        aria-label={copy.themeLabel}
        onKeyDown={(event) => {
          if (!event.key.startsWith("Arrow")) return;
          event.preventDefault();
          moveTheme(event.key);
        }}
      >
        {THEME_ORDER.map((id, index) => {
          const theme = THEMES[id];
          const checked = id === themeId;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={theme.label}
              title={theme.label}
              tabIndex={checked ? 0 : -1}
              className="swatch"
              ref={(node) => { swatchRefs.current[index] = node; }}
              onClick={() => onTheme(id)}
            >
              <i style={{ "--sw-a": theme.swatch[0], "--sw-b": theme.swatch[1] } as CSSProperties} />
            </button>
          );
        })}
      </div>
      <span className="theme-name quiet" aria-live="polite">{THEMES[themeId].label}</span>
    </div>
  );
}
