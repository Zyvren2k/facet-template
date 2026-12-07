import { BANDS, FRAMES, HOLD_LEVEL, MAX_LEVEL } from "./lib/grid";

export const copy = {
  title: "Facet",
  unit: "total level",
  range: `Sample data, ${FRAMES} frames × ${BANDS} bands`,
  insight: (band: string, average: number, value: number, where: string) =>
    `${band} averages ${average} per frame, the highest of any band. The highest cell is ${value}, at ${where}.`,
  openHint: "Select a cell to open the 3D view.",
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
    label: "Level per band and frame. Arrow keys move between cells, Enter opens the 3D view.",
  },
  iso: {
    columns: "Levels as 3D columns. Arrow keys move, Enter shows dots, Escape goes back.",
    dots: "Levels as dots. Arrow keys move, Enter shows the terminal, Escape closes.",
    axis: "Frames run left to right. Bands start at the top row.",
  },
  term: {
    title: "~/facet",
    prompt: (frames: number) => `levels --frames ${frames}`,
    label: "Level per band and frame as terminal characters. Arrow keys move, Enter shows columns, Escape goes back.",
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
    total: "Total level",
    totalNote: (frames: number) => `across ${frames} frames`,
    highest: "Highest cell",
    hold: "Longest run",
    holdNote: (band: string) => `frames at level ${HOLD_LEVEL}+ in ${band}`,
    hints: {
      "3d": "Drag to turn the view, or press [ and ]. It turns slowly on its own when idle. Arrow keys move, Enter shows dots, Escape goes back.",
      grid: "Hover a dot for its band and level. Arrow keys move, Enter shows the terminal, Escape closes.",
      term: "Hover a character for its level. Arrow keys move, Enter shows columns, Escape goes back.",
    },
  },

  themeLabel: "Color theme",
} as const;
