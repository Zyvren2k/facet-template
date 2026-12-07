import { DEFAULT_THEME, THEMES, type Palette, type ThemeId } from "./themes";
import { readStored, writeStored } from "./storage";

// The inline script in index.html reads this same key before the app loads.
const STORAGE_KEY = "facet-theme";

const CSS_VARS: [keyof Palette, string][] = [
  ["ground", "--ground"],
  ["card", "--card"],
  ["well", "--well"],
  ["line", "--line"],
  ["lineStrong", "--line-strong"],
  ["press", "--press"],
  ["ink", "--ink"],
  ["quiet", "--quiet"],
  ["accent", "--accent"],
  ["edge", "--edge"],
  ["thumb", "--thumb"],
  ["shadowCard", "--shadow-card"],
  ["columnShadow", "--column-shadow"],
  ["shadowThumb", "--shadow-thumb"],
  ["shadowTip", "--shadow-tip"],
  ["tipBg", "--tip-bg"],
  ["tipFg", "--tip-fg"],
  ["tipNote", "--tip-note"],
  ["stage", "--stage"],
];

function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && value in THEMES;
}

export function loadThemeId(): ThemeId {
  const raw = readStored(STORAGE_KEY);
  if (!raw) return DEFAULT_THEME;
  try {
    const parsed = JSON.parse(raw) as { id?: unknown } | null;
    return isThemeId(parsed?.id) ? parsed.id : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveThemeId(id: ThemeId) {
  writeStored(STORAGE_KEY, JSON.stringify({ id }));
}

export function applyTheme(id: ThemeId) {
  const { palette, mode } = THEMES[id];
  const root = document.documentElement;
  root.dataset.theme = id;
  root.dataset.mode = mode;
  root.style.colorScheme = mode;
  for (const [key, name] of CSS_VARS) {
    const value = palette[key];
    if (typeof value === "string") root.style.setProperty(name, value);
  }
}
