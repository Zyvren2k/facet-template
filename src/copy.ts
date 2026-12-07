import { MAX_COUNT, WEEKS } from "./lib/grid";

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const copy = {
  title: "Delivery cadence",
  unit: "deliveries",
  dayNames: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  dayShort: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],

  range: (range: string, weeks: number) => `${range}, ${weeks} weeks`,
  insight: (day: string, average: number, weekendShare: number) =>
    `${day}s average ${average} deliveries, the most of any day. Weekends account for ${weekendShare}%.`,
  openHint: "Select a day to open the 3D view.",
  legendMax: `${MAX_COUNT} deliveries`,

  count: (n: number) => (n === 0 ? "No deliveries" : `${n} ${plural(n, "delivery", "deliveries")}`),
  busiestNote: "Busiest day in this range",
  weekNote: (week: number) => `Week ${week} of ${WEEKS}`,

  problems: {
    empty: "No deliveries in this range yet.",
    weeks: (found: number) => `Expected ${WEEKS} weeks of data, found ${found}.`,
    days: (found: number) => `A week has ${found} days. Each week needs seven.`,
    range: `Counts must be whole numbers from 0 to ${MAX_COUNT}.`,
  },

  grid: {
    label: "Deliveries per day. Arrow keys move between days, Enter opens the 3D view.",
  },
  iso: {
    columns: "Deliveries per day as 3D columns. Arrow keys move, Enter shows dots, Escape goes back.",
    dots: "Deliveries per day as dots. Arrow keys move, Enter shows the terminal, Escape closes.",
    axis: "Weeks run left to right. Monday is the top row.",
  },
  term: {
    title: "~/cadence",
    prompt: (weeks: number) => `deliveries --weeks ${weeks}`,
    label: "Deliveries per day as terminal characters. Arrow keys move, Enter shows columns, Escape goes back.",
    charsetBlocks: "Character set: blocks. Switch to ASCII.",
    charsetAscii: "Character set: ASCII. Switch to blocks.",
    summary: (total: string, busiest: string, streak: number) =>
      `# ${total} deliveries · busiest ${busiest} · streak ${streak}d`,
  },

  chart: {
    close: "Close",
    closeLabel: "Close chart",
    viewLabel: "View",
    columns: "Columns",
    dots: "Dots",
    terminal: "Terminal",
    total: "Total delivered",
    totalNote: (weeks: number) => `deliveries in ${weeks} weeks`,
    busiest: "Busiest day",
    streak: "Longest streak",
    streakNote: "days in a row",
    hints: {
      "3d": "Hover a column for its day and count. Arrow keys move, Enter shows dots, Escape goes back.",
      grid: "Hover a dot for its day and count. Arrow keys move, Enter shows the terminal, Escape closes.",
      term: "Hover a character for its day and count. Arrow keys move, Enter shows columns, Escape goes back.",
    },
  },

  themeLabel: "Color theme",
} as const;
