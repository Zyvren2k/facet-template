import { copy } from "../copy";
import { DAYS, MAX_COUNT, WEEKS, type Cell } from "./grid";
import { SAMPLE } from "./sample";

export const VALUES = SAMPLE.weeks;

const [startYear, startMonth, startDay] = SAMPLE.start.split("-").map(Number);
const GRID_START = new Date(startYear, startMonth - 1, startDay);

const shortMonth = (date: Date) => date.toLocaleDateString("en-US", { month: "short" });

export function cellDate({ week, day }: Cell) {
  const date = new Date(GRID_START);
  date.setDate(date.getDate() + week * 7 + day);
  return date;
}

export function formatWhen(cell: Cell) {
  const date = cellDate(cell);
  return `${copy.dayNames[cell.day]}, ${shortMonth(date)} ${date.getDate()}`;
}

export type Stats = {
  total: number;
  busiest: { cell: Cell; value: number; when: string };
  longest: number;
  byDay: number[];
  peakDay: number;
  weekendShare: number;
  rangeLabel: string;
};

function buildStats(): Stats {
  const byDay = Array.from({ length: DAYS }, () => 0);
  let total = 0;
  let longest = 0;
  let run = 0;
  let best: Cell = { week: 0, day: 0 };
  let bestValue = -1;

  for (let week = 0; week < WEEKS; week++) {
    for (let day = 0; day < DAYS; day++) {
      const value = VALUES[week][day];
      total += value;
      byDay[day] += value;
      if (value >= bestValue) {
        bestValue = value;
        best = { week, day };
      }
      run = value > 0 ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
  }

  const peakDay = byDay.indexOf(Math.max(...byDay));
  const rangeDate = (cell: Cell) =>
    cellDate(cell).toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return {
    total,
    busiest: { cell: best, value: bestValue, when: formatWhen(best) },
    longest,
    byDay: byDay.map((sum) => Math.round((sum / WEEKS) * 10) / 10),
    peakDay,
    weekendShare: total === 0 ? 0 : Math.round(((byDay[5] + byDay[6]) / total) * 100),
    rangeLabel: `${rangeDate({ week: 0, day: 0 })} to ${rangeDate({ week: WEEKS - 1, day: DAYS - 1 })}`,
  };
}

export const STATS = buildStats();

export function tipText(cell: Cell) {
  const value = VALUES[cell.week][cell.day];
  const isPeak = value > 0 && cell.week === STATS.busiest.cell.week && cell.day === STATS.busiest.cell.day;
  return {
    when: formatWhen(cell),
    count: copy.count(value),
    note: isPeak ? copy.busiestNote : copy.weekNote(cell.week + 1),
    value,
  };
}

export const MONTH_MARKS: { week: number; label: string }[] = (() => {
  const marks: { week: number; label: string }[] = [];
  let previous = "";
  for (let week = 0; week < WEEKS; week++) {
    const label = shortMonth(cellDate({ week, day: 0 }));
    if (label !== previous) marks.push({ week, label });
    previous = label;
  }
  return marks;
})();

export const MONTH_LABELS: string[] = Array.from(
  { length: WEEKS },
  (_, week) => MONTH_MARKS.find((mark) => mark.week === week)?.label ?? "",
);

export function dataProblem(): string | null {
  if (VALUES.length === 0) return copy.problems.empty;
  if (VALUES.length !== WEEKS) return copy.problems.weeks(VALUES.length);
  for (const week of VALUES) {
    if (week.length !== DAYS) return copy.problems.days(week.length);
    if (week.some((value) => !Number.isInteger(value) || value < 0 || value > MAX_COUNT)) {
      return copy.problems.range;
    }
  }
  return null;
}
