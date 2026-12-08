import { BANDS, FRAMES, HOLD_LEVEL, MAX_LEVEL } from "./lib/grid";

export const copy = {
  title: "Facet",
  unit: "total level",
  range: `Sample data, ${FRAMES} frames × ${BANDS} bands`,
  insight: (band: string, average: number, value: number, where: string) =>
    `${band} has the highest average, ${average} per frame. The peak cell is ${where}, at ${value}.`,
  openHint: "Select a cell to open its chart.",
  legendMax: `${MAX_LEVEL}`,

  level: (n: number) => `Level ${n} of ${MAX_LEVEL}`,
  highestNote: "Highest cell in this sample",
  bandNote: (band: number) => `Band ${band} of ${BANDS}`,

  problems: {
    empty: "No levels in this sample yet. Add frames to src/lib/sample.ts.",
    frames: (found: number) => `Expected ${FRAMES} frames of data, found ${found}.`,
    bands: (found: number) => `A frame has ${found} bands. Each frame needs ${BANDS}.`,
    range: `Levels must be whole numbers from 0 to ${MAX_LEVEL}.`,
  },

  grid: {
    label: "Level per band and frame. Arrow keys move, Enter opens the chart.",
    avg: "avg",
    total: "total",
  },
  iso: {
    columns: "Levels as 3D columns. Arrow keys move, Enter switches view, Escape goes back.",
    dots: "Levels as dots. Arrow keys move, Enter switches view, Escape closes.",
    axis: "Frames run left to right. Bands start at the top row.",
  },
  term: {
    title: "~/facet",
    prompt: (frames: number) => `levels --frames ${frames}`,
    label: "Level per band and frame as terminal characters. Arrow keys move, Enter switches view, Escape goes back.",
    charsetBlocks: "Character set: blocks. Switch to ASCII.",
    charsetAscii: "Character set: ASCII. Switch to blocks.",
    summary: (total: string, peak: string, run: number) =>
      `# total ${total} · peak ${peak} · run ${run}f`,
  },

  chart: {
    close: "Close",
    closeLabel: "Close chart",
    viewLabel: "View",
    columns: "Columns",
    dots: "Dots",
    terminal: "Terminal",
    total: "Total",
    totalNote: (frames: number) => `across all ${frames} frames`,
    highest: "Highest cell",
    hold: "Longest run",
    holdUnit: "frames",
    holdNote: (band: string, from: string, to: string) =>
      `${band}, ${from} to ${to}, level ${HOLD_LEVEL}+`,
    hints: {
      "3d": [
        { keys: ["[", "]"], label: "or drag to turn" },
        { keys: ["←", "→", "↑", "↓"], label: "move" },
        { keys: ["Enter"], label: "next view" },
        { keys: ["Esc"], label: "back" },
      ],
      grid: [
        { keys: [], label: "Hover for details" },
        { keys: ["←", "→", "↑", "↓"], label: "move" },
        { keys: ["Enter"], label: "next view" },
        { keys: ["Esc"], label: "close" },
      ],
      term: [
        { keys: [], label: "Hover for details" },
        { keys: ["←", "→", "↑", "↓"], label: "move" },
        { keys: ["Enter"], label: "next view" },
        { keys: ["Esc"], label: "back" },
      ],
    },
  },

  themeLabel: "Color theme",
} as const;
