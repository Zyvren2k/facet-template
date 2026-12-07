export const FRAMES = 22;
export const BANDS = 7;
export const MAX_LEVEL = 12;
export const HOLD_LEVEL = 6;
export const LEGEND_STEPS = [0, 3, 6, 9, 12] as const;

export type Cell = { frame: number; band: number };

export const cellIndex = (cell: Cell) => cell.frame * BANDS + cell.band;

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const clamp01 = (value: number) => clamp(value, 0, 1);

export function stepCell(cell: Cell, key: string): Cell {
  let { frame, band } = cell;
  if (key === "ArrowLeft") frame = Math.max(0, frame - 1);
  if (key === "ArrowRight") frame = Math.min(FRAMES - 1, frame + 1);
  if (key === "ArrowUp") band = Math.max(0, band - 1);
  if (key === "ArrowDown") band = Math.min(BANDS - 1, band + 1);
  return { frame, band };
}
