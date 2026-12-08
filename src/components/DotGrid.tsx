import type { CSSProperties, MutableRefObject } from "react";
import { copy } from "../copy";
import { BAND_DEFS, FRAME_LABELS, STATS, VALUES, tipText } from "../lib/data";
import { BANDS, FRAMES, MAX_LEVEL, stepCell, type Cell } from "../lib/grid";
import { heatHex } from "../lib/heat";
import { anchorOf, type TipAnchor } from "./Tip";

type Props = {
  selected: Cell;
  lit: boolean;
  cellRefs: MutableRefObject<Map<string, HTMLButtonElement>>;
  onPick: (cell: Cell) => void;
  onReveal: (cell: Cell) => void;
  onTip: (tip: TipAnchor | null) => void;
};

export const cellKey = ({ frame, band }: Cell) => `${frame}-${band}`;

const MAX_FRAME_TOTAL = Math.max(...STATS.frameTotals);
const MAX_BAND_AVERAGE = Math.max(...STATS.byBand);

const isCell = (a: Cell, b: Cell) => a.frame === b.frame && a.band === b.band;

export function DotGrid({ selected, lit, cellRefs, onPick, onReveal, onTip }: Props) {
  const showTip = (cell: Cell) => {
    const node = cellRefs.current.get(cellKey(cell));
    if (node) onTip(anchorOf(cell, node));
  };

  const { hold, highest, bandPeaks } = STATS;

  return (
    <div className="picture">
      <div className="picture-body">
        <div className="frame-row" aria-hidden="true">
          {FRAME_LABELS.map((label, frame) => <span key={frame}>{label}</span>)}
        </div>
        <div className="band-labels" aria-hidden="true">
          {BAND_DEFS.map((band) => <span key={band.name}>{band.name}</span>)}
        </div>
        <div className="dotwrap">
          <div
            className="dotgrid"
            role="grid"
            aria-label={copy.grid.label}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onReveal(selected);
                return;
              }
              if (!event.key.startsWith("Arrow")) return;
              event.preventDefault();
              const next = stepCell(selected, event.key);
              onPick(next);
              showTip(next);
              cellRefs.current.get(cellKey(next))?.focus();
            }}
            onPointerLeave={() => onTip(null)}
          >
            {Array.from({ length: FRAMES }, (_, frame) => (
              <div key={frame} className="dotcol" role="row">
                {Array.from({ length: BANDS }, (_, band) => {
                  const cell = { frame, band };
                  const value = VALUES[frame][band];
                  const on = lit && isCell(selected, cell);
                  const cross = lit && !on && (selected.frame === frame || selected.band === band);
                  const text = tipText(cell);
                  const classes = ["dot"];
                  if (on) classes.push("on");
                  if (cross) classes.push("cross");
                  if (isCell(highest.cell, cell)) classes.push("peak");
                  else if (isCell(bandPeaks[band], cell)) classes.push("top");
                  return (
                    <button
                      key={band}
                      type="button"
                      role="gridcell"
                      aria-selected={on}
                      aria-label={`${text.title}, ${text.level}`}
                      className={classes.join(" ")}
                      style={{
                        "--c": heatHex(value),
                        "--lv": value / MAX_LEVEL,
                        "--f": frame,
                        "--b": band,
                      } as CSSProperties}
                      tabIndex={selected.frame === frame && selected.band === band ? 0 : -1}
                      ref={(node) => {
                        if (node) cellRefs.current.set(cellKey(cell), node);
                        else cellRefs.current.delete(cellKey(cell));
                      }}
                      onPointerEnter={() => {
                        onPick(cell);
                        showTip(cell);
                      }}
                      onClick={() => onReveal(cell)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <i
            className="run-line"
            aria-hidden="true"
            style={{ "--s": hold.start, "--n": hold.length, "--b": hold.band } as CSSProperties}
          />
        </div>
        <div className="band-avgs" aria-hidden="true">
          {STATS.byBand.map((average, band) => (
            <i
              key={band}
              className={lit && selected.band === band ? "on" : undefined}
              style={{ "--v": average / MAX_BAND_AVERAGE } as CSSProperties}
            />
          ))}
        </div>
        <div className="frame-totals" aria-hidden="true">
          {STATS.frameTotals.map((total, frame) => (
            <i
              key={frame}
              className={lit && selected.frame === frame ? "on" : undefined}
              style={{ "--v": total / MAX_FRAME_TOTAL } as CSSProperties}
            />
          ))}
        </div>
        <span className="cap cap-avg" aria-hidden="true">{copy.grid.avg}</span>
        <span className="cap cap-total" aria-hidden="true">{copy.grid.total}</span>
      </div>
    </div>
  );
}
