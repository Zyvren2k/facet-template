export const WEEKS = 22;
export const DAYS = 7;
export const MAX_COUNT = 12;
export const LEGEND_STEPS = [0, 3, 6, 9, 12] as const;

export type Cell = { week: number; day: number };

export const cellIndex = (cell: Cell) => cell.week * DAYS + cell.day;

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const clamp01 = (value: number) => clamp(value, 0, 1);

export function stepCell(cell: Cell, key: string): Cell {
  let { week, day } = cell;
  if (key === "ArrowLeft") week = Math.max(0, week - 1);
  if (key === "ArrowRight") week = Math.min(WEEKS - 1, week + 1);
  if (key === "ArrowUp") day = Math.max(0, day - 1);
  if (key === "ArrowDown") day = Math.min(DAYS - 1, day + 1);
  return { week, day };
}
