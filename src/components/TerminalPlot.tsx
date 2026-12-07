import { useState, type CSSProperties, type RefObject } from "react";
import { copy } from "../copy";
import { readableOn } from "../lib/color";
import { MONTH_LABELS, STATS, VALUES, tipText } from "../lib/data";
import { MAX_COUNT, WEEKS, stepCell, type Cell } from "../lib/grid";
import { heatHex, heatRgb } from "../lib/heat";
import { prefersReducedMotion } from "../lib/motion";
import { readStored, writeStored } from "../lib/storage";
import { anchorOf, type TipAnchor } from "./Tip";

const CHAR_KEY = "cadence-charset";

const CHARSETS = {
  block: ["·", "░", "▒", "▓", "█"],
  ascii: [".", ":", "o", "O", "#"],
} as const;

type Charset = keyof typeof CHARSETS;

const loadCharset = (): Charset => (readStored(CHAR_KEY) === "ascii" ? "ascii" : "block");

function glyphIndex(value: number) {
  if (value <= 0) return 0;
  return Math.min(4, Math.ceil((value / MAX_COUNT) * 4));
}

type Props = {
  active: boolean;
  selected: Cell;
  onSelect: (cell: Cell) => void;
  onTip: (tip: TipAnchor | null) => void;
  onEnter: () => void;
  onEscape: () => void;
  termRef: RefObject<HTMLDivElement | null>;
};

export function TerminalPlot({ active, selected, onSelect, onTip, onEnter, onEscape, termRef }: Props) {
  const [charset, setCharset] = useState<Charset>(loadCharset);
  const [calm] = useState(prefersReducedMotion);
  const typing = active && !calm;
  const glyphs = CHARSETS[charset];
  const busiest = STATS.busiest.when.replace(/^[A-Za-z]+, /, `${copy.dayShort[STATS.busiest.cell.day]} `);

  const move = (key: string) => {
    const cell = stepCell(selected, key);
    onSelect(cell);
    const node = termRef.current?.querySelector<HTMLElement>(`[data-week="${cell.week}"][data-day="${cell.day}"]`);
    if (node) onTip(anchorOf(cell, node));
  };

  const chooseCharset = () => {
    const next: Charset = charset === "block" ? "ascii" : "block";
    setCharset(next);
    writeStored(CHAR_KEY, next);
  };

  return (
    <div className={typing ? "term booting" : "term"}>
      <div className="term-bar">
        <span className="term-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="term-title">{copy.term.title}</span>
        <button
          type="button"
          className="term-charset"
          aria-pressed={charset === "ascii"}
          aria-label={charset === "block" ? copy.term.charsetBlocks : copy.term.charsetAscii}
          onClick={chooseCharset}
        >
          {charset === "block" ? "▓" : "Aa"}
        </button>
      </div>
      <div
        ref={termRef}
        className="term-body"
        role="grid"
        tabIndex={0}
        aria-label={copy.term.label}
        onKeyDown={(event) => {
          if (event.key.startsWith("Arrow")) {
            event.preventDefault();
            move(event.key);
          } else if (event.key === "Enter") {
            event.preventDefault();
            onEnter();
          } else if (event.key === "Escape") {
            event.preventDefault();
            onEscape();
          }
        }}
        onPointerLeave={() => onTip(null)}
      >
        <p className="term-prompt"><span className="term-ps">$</span>{copy.term.prompt(WEEKS)}</p>
        <div className="term-grid">
          <div className="term-months" aria-hidden="true">
            <span />
            {MONTH_LABELS.map((label, week) => <span key={week}>{label}</span>)}
          </div>
          {copy.dayShort.map((name, day) => (
            <div key={name} className="term-row" role="row">
              <span className="term-day" role="rowheader">{name}</span>
              {Array.from({ length: WEEKS }, (_, week) => {
                const value = VALUES[week][day];
                const cell = { week, day };
                const on = selected.week === week && selected.day === day;
                const cross = !on && (selected.week === week || selected.day === day);
                const label = tipText(cell);
                const ink = heatHex(value);
                return (
                  <span
                    key={week}
                    role="gridcell"
                    aria-selected={on}
                    aria-label={`${label.when}, ${label.count}`}
                    data-week={week}
                    data-day={day}
                    className={["term-cell", typing ? "typing" : "", on ? "on" : "", cross ? "cross" : ""].filter(Boolean).join(" ")}
                    style={{
                      "--w": week,
                      "--d": day,
                      color: on ? readableOn(heatRgb(value)) : value === 0 ? undefined : ink,
                      background: on ? ink : undefined,
                    } as CSSProperties}
                    onPointerEnter={(event) => {
                      onSelect(cell);
                      onTip(anchorOf(cell, event.currentTarget));
                    }}
                  >
                    {glyphs[glyphIndex(value)]}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        <p className="term-summary">
          {copy.term.summary(STATS.total.toLocaleString("en-US"), busiest, STATS.longest)}
          <i className="term-caret" aria-hidden="true" />
        </p>
      </div>
    </div>
  );
}
