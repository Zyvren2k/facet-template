import { copy } from "../copy";
import { BANDS, FRAMES, HOLD_LEVEL, MAX_LEVEL, type Cell } from "./grid";
import { SAMPLE } from "./sample";

export const VALUES = SAMPLE.frames;

export type BandDef = { name: string };

export const BAND_DEFS: BandDef[] = Array.from({ length: BANDS }, (_, index) => ({
  name: `B${index + 1}`,
}));

export const frameLabel = (frame: number) => `F${String(frame + 1).padStart(2, "0")}`;

export const cellName = ({ frame, band }: Cell) => `${BAND_DEFS[band].name}, ${frameLabel(frame)}`;

export type Stats = {
  total: number;
  highest: { cell: Cell; value: number; title: string };
  hold: { band: number; start: number; length: number };
  byBand: number[];
  peakBand: number;
  frameTotals: number[];
  bandPeaks: Cell[];
};

function buildStats(): Stats {
  const bandSums = Array.from({ length: BANDS }, () => 0);
  const frameTotals = Array.from({ length: FRAMES }, () => 0);
  const bandPeaks: Cell[] = Array.from({ length: BANDS }, () => ({ frame: 0, band: 0 }));
  const bandPeakValue = Array.from({ length: BANDS }, () => -1);
  let total = 0;
  let highestCell: Cell = { frame: 0, band: 0 };
  let highestValue = -1;

  for (let frame = 0; frame < FRAMES; frame++) {
    for (let band = 0; band < BANDS; band++) {
      const value = VALUES[frame][band];
      total += value;
      bandSums[band] += value;
      frameTotals[frame] += value;
      if (value > highestValue) {
        highestValue = value;
        highestCell = { frame, band };
      }
      if (value > bandPeakValue[band]) {
        bandPeakValue[band] = value;
        bandPeaks[band] = { frame, band };
      }
    }
  }

  const hold = { band: 0, start: 0, length: 0 };
  for (let band = 0; band < BANDS; band++) {
    let start = 0;
    let run = 0;
    for (let frame = 0; frame < FRAMES; frame++) {
      if (VALUES[frame][band] >= HOLD_LEVEL) {
        if (run === 0) start = frame;
        run += 1;
        if (run > hold.length) {
          hold.band = band;
          hold.start = start;
          hold.length = run;
        }
      } else {
        run = 0;
      }
    }
  }

  const byBand = bandSums.map((sum) => Math.round((sum / FRAMES) * 10) / 10);
  const peakBand = bandSums.indexOf(Math.max(...bandSums));

  return {
    total,
    highest: { cell: highestCell, value: highestValue, title: cellName(highestCell) },
    hold,
    byBand,
    peakBand,
    frameTotals,
    bandPeaks,
  };
}

export const STATS = buildStats();

export function tipText(cell: Cell) {
  const value = VALUES[cell.frame][cell.band];
  const isHighest = value > 0 && cell.frame === STATS.highest.cell.frame && cell.band === STATS.highest.cell.band;
  return {
    title: cellName(cell),
    level: copy.level(value),
    note: isHighest ? copy.highestNote : copy.bandNote(cell.band + 1),
    value,
  };
}

export const FRAME_MARK_STEP = 4;

export const FRAME_MARKS: { frame: number; label: string }[] = Array.from(
  { length: Math.ceil(FRAMES / FRAME_MARK_STEP) },
  (_, index) => ({ frame: index * FRAME_MARK_STEP, label: frameLabel(index * FRAME_MARK_STEP) }),
);

export const FRAME_LABELS: string[] = Array.from(
  { length: FRAMES },
  (_, frame) => FRAME_MARKS.find((mark) => mark.frame === frame)?.label ?? "",
);

export function dataProblem(): string | null {
  if (VALUES.length === 0) return copy.problems.empty;
  if (VALUES.length !== FRAMES) return copy.problems.frames(VALUES.length);
  for (const frame of VALUES) {
    if (frame.length !== BANDS) return copy.problems.bands(frame.length);
    if (frame.some((value) => !Number.isInteger(value) || value < 0 || value > MAX_LEVEL)) {
      return copy.problems.range;
    }
  }
  return null;
}
