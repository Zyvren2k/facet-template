import type { HeatStop, RGB } from "./color";

export type Palette = {
  ground: string;
  card: string;
  well: string;
  line: string;
  lineStrong: string;
  press: string;
  ink: string;
  quiet: string;
  accent: string;
  edge: string;
  thumb: string;
  shadowSource: string;
  shadowRest: string;
  shadowChart: string;
  shadowThumb: string;
  shadowTip: string;
  tipBg: string;
  tipFg: string;
  tipNote: string;
  columnShadow: string;
  stops: HeatStop[];
  shade: RGB;
  topMix: number;
  rightMix: number;
};

export type ThemeId = "amber" | "ember" | "noir" | "teal" | "cobalt-yellow" | "cobalt-white";

export const DEFAULT_THEME: ThemeId = "amber";

export type ThemeDef = {
  id: ThemeId;
  label: string;
    swatch: [string, string];
    mode: "light" | "dark";
  palette: Palette;
};

const EMBER_STOPS: HeatStop[] = [
  { t: 0, color: { r: 247, g: 244, b: 242 } },
  { t: 0.16, color: { r: 255, g: 226, b: 206 } },
  { t: 0.4, color: { r: 255, g: 148, b: 82 } },
  { t: 0.68, color: { r: 226, g: 78, b: 10 } },
  { t: 1, color: { r: 142, g: 36, b: 6 } },
];

const EMBER_DARK_STOPS: HeatStop[] = [
  { t: 0, color: { r: 90, g: 74, b: 62 } },
  { t: 0.16, color: { r: 138, g: 78, b: 50 } },
  { t: 0.4, color: { r: 226, g: 104, b: 42 } },
  { t: 0.68, color: { r: 255, g: 138, b: 61 } },
  { t: 1, color: { r: 255, g: 168, b: 110 } },
];

const NOIR_STOPS: HeatStop[] = [
  { t: 0, color: { r: 44, g: 44, b: 44 } },
  { t: 0.16, color: { r: 92, g: 18, b: 18 } },
  { t: 0.4, color: { r: 176, g: 16, b: 16 } },
  { t: 0.68, color: { r: 224, g: 20, b: 20 } },
  { t: 1, color: { r: 255, g: 26, b: 26 } },
];

const TEAL_STOPS: HeatStop[] = [
  { t: 0, color: { r: 20, g: 96, b: 108 } },
  { t: 0.16, color: { r: 58, g: 90, b: 62 } },
  { t: 0.4, color: { r: 196, g: 106, b: 34 } },
  { t: 0.68, color: { r: 255, g: 138, b: 42 } },
  { t: 1, color: { r: 255, g: 154, b: 46 } },
];

const COBALT_YELLOW_STOPS: HeatStop[] = [
  { t: 0, color: { r: 36, g: 60, b: 200 } },
  { t: 0.16, color: { r: 106, g: 100, b: 32 } },
  { t: 0.4, color: { r: 198, g: 168, b: 0 } },
  { t: 0.68, color: { r: 240, g: 208, b: 0 } },
  { t: 1, color: { r: 255, g: 229, b: 0 } },
];

const COBALT_WHITE_STOPS: HeatStop[] = [
  { t: 0, color: { r: 36, g: 60, b: 196 } },
  { t: 0.16, color: { r: 90, g: 108, b: 212 } },
  { t: 0.4, color: { r: 138, g: 152, b: 228 } },
  { t: 0.68, color: { r: 200, g: 208, b: 244 } },
  { t: 1, color: { r: 255, g: 255, b: 255 } },
];

const PAPER: Pick<
  Palette,
  | "shadowSource"
  | "shadowRest"
  | "shadowChart"
  | "shadowThumb"
  | "shadowTip"
> = {
  shadowSource: "rgba(60, 30, 10, 0.3)",
  shadowRest: "rgba(60, 30, 10, 0.08)",
  shadowChart: "rgba(60, 30, 10, 0.35)",
  shadowThumb: "rgba(60, 30, 10, 0.14)",
  shadowTip: "rgba(31, 25, 21, 0.5)",
};

const INK_SHADOW: Pick<
  Palette,
  | "shadowSource"
  | "shadowRest"
  | "shadowChart"
  | "shadowThumb"
  | "shadowTip"
> = {
  shadowSource: "rgba(0, 0, 0, 0.45)",
  shadowRest: "rgba(0, 0, 0, 0.28)",
  shadowChart: "rgba(0, 0, 0, 0.55)",
  shadowThumb: "rgba(0, 0, 0, 0.35)",
  shadowTip: "rgba(0, 0, 0, 0.55)",
};

const emberLight: Palette = {
  ground: "#e9e3d9",
  card: "#fffdf9",
  well: "#f3eee6",
  line: "#e3dccf",
  lineStrong: "#d3c9b9",
  press: "#eae2d4",
  ink: "#1f1915",
  quiet: "#5b5047",
  accent: "#9a3412",
  edge: "rgba(90, 50, 30, 0.22)",
  thumb: "#ffffff",
  ...PAPER,
  tipBg: "#1f1915",
  tipFg: "#ffffff",
  tipNote: "#f3d2c4",
  columnShadow: "rgba(120, 72, 40, 0.16)",
  stops: EMBER_STOPS,
  shade: { r: 90, g: 32, b: 8 },
  topMix: 0.22,
  rightMix: 0.48,
};

const emberDark: Palette = {
  ground: "#17120e",
  card: "#241c16",
  well: "#2e261f",
  line: "#43382e",
  lineStrong: "#5a4c40",
  press: "#3a3128",
  ink: "#f4ede4",
  quiet: "#b8a898",
  accent: "#fb923c",
  edge: "rgba(255, 214, 186, 0.28)",
  thumb: "#3a3128",
  ...INK_SHADOW,
  tipBg: "#f4ede4",
  tipFg: "#1f1915",
  tipNote: "#9a3412",
  columnShadow: "rgba(0, 0, 0, 0.45)",
  stops: EMBER_DARK_STOPS,
  shade: { r: 20, g: 10, b: 6 },
  topMix: 0.16,
  rightMix: 0.42,
};

export const THEMES: Record<ThemeId, ThemeDef> = {
  amber: {
    id: "amber",
    label: "Amber",
    swatch: ["#17120e", "#ffa86e"],
    mode: "dark",
    palette: emberDark,
  },
  ember: {
    id: "ember",
    label: "Ember",
    swatch: ["#e9e3d9", "#8e2406"],
    mode: "light",
    palette: emberLight,
  },
  noir: {
    id: "noir",
    label: "Noir Red",
    swatch: ["#0a0a0a", "#ff1a1a"],
    mode: "dark",
    palette: {
      ground: "#0a0a0a",
      card: "#101010",
      well: "#1a1a1a",
      line: "#2a2a2a",
      lineStrong: "#3a3a3a",
      press: "#242424",
      ink: "#f5f5f5",
      quiet: "#a8a8a8",
      accent: "#ff1a1a",
      edge: "rgba(255, 255, 255, 0.22)",
      thumb: "#2a2a2a",
      ...INK_SHADOW,
      tipBg: "#f5f5f5",
      tipFg: "#0a0a0a",
      tipNote: "#c41212",
      columnShadow: "rgba(0, 0, 0, 0.55)",
      stops: NOIR_STOPS,
      shade: { r: 0, g: 0, b: 0 },
      topMix: 0.2,
      rightMix: 0.4,
    },
  },
  teal: {
    id: "teal",
    label: "Teal Amber",
    swatch: ["#01424c", "#ff9a2e"],
    mode: "dark",
    palette: {
      ground: "#01424c",
      card: "#02353e",
      well: "#012a32",
      line: "#0c5560",
      lineStrong: "#14707c",
      press: "#014854",
      ink: "#f3fbfc",
      quiet: "#a8d0d6",
      accent: "#ff9a2e",
      edge: "rgba(255, 220, 180, 0.28)",
      thumb: "#04505c",
      ...INK_SHADOW,
      tipBg: "#f3fbfc",
      tipFg: "#012a32",
      tipNote: "#c45e00",
      columnShadow: "rgba(0, 20, 24, 0.45)",
      stops: TEAL_STOPS,
      shade: { r: 0, g: 16, b: 18 },
      topMix: 0.16,
      rightMix: 0.4,
    },
  },
  "cobalt-yellow": {
    id: "cobalt-yellow",
    label: "Cobalt Yellow",
    swatch: ["#051daa", "#ffe500"],
    mode: "dark",
    palette: {
      ground: "#051daa",
      card: "#081ea0",
      well: "#041888",
      line: "#2a45d0",
      lineStrong: "#4a62e0",
      press: "#0c28c0",
      ink: "#ffffff",
      quiet: "#c6d0ff",
      accent: "#ffe500",
      edge: "rgba(255, 255, 255, 0.28)",
      thumb: "#1a36c8",
      ...INK_SHADOW,
      tipBg: "#ffe500",
      tipFg: "#051daa",
      tipNote: "#3a2e00",
      columnShadow: "rgba(0, 0, 20, 0.4)",
      stops: COBALT_YELLOW_STOPS,
      shade: { r: 2, g: 8, b: 50 },
      topMix: 0.12,
      rightMix: 0.45,
    },
  },
  "cobalt-white": {
    id: "cobalt-white",
    label: "Cobalt White",
    swatch: ["#051daa", "#ffffff"],
    mode: "dark",
    palette: {
      ground: "#051daa",
      card: "#081ea0",
      well: "#041888",
      line: "#2a45d0",
      lineStrong: "#4a62e0",
      press: "#0c28c0",
      ink: "#ffffff",
      quiet: "#c6d0ff",
      accent: "#ffffff",
      edge: "rgba(255, 255, 255, 0.28)",
      thumb: "#1a36c8",
      ...INK_SHADOW,
      tipBg: "#ffffff",
      tipFg: "#051daa",
      tipNote: "#3340a0",
      columnShadow: "rgba(0, 0, 20, 0.4)",
      stops: COBALT_WHITE_STOPS,
      shade: { r: 8, g: 16, b: 80 },
      topMix: 0.05,
      rightMix: 0.35,
    },
  },
};

export const THEME_ORDER: ThemeId[] = ["amber", "ember", "noir", "teal", "cobalt-yellow", "cobalt-white"];
