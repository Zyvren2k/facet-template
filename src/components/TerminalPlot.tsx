import { useState, type CSSProperties, type RefObject } from "react";
import { copy } from "../copy";
import { readableOn } from "../lib/color";
import { BAND_DEFS, FRAME_LABELS, STATS, VALUES, frameLabel, tipText } from "../lib/data";
import { FRAMES, MAX_LEVEL, stepCell, type Cell } from "../lib/grid";
import { heatHex, heatRgb } from "../lib/heat";
import { prefersReducedMotion } from "../lib/motion";
import { readStored, writeStored } from "../lib/storage";
import { anchorOf, type TipAnchor } from "./Tip";

const CHAR_KEY = "facet-charset";

const CHARSETS = {
  block: ["·", "░", "▒", "▓", "█"],
  ascii: [".", ":", "o", "O", "#"],
} as const;

type Charset = keyof typeof CHARSETS;

const loadCharset = (): Charset => (readStored(CHAR_KEY) === "ascii" ? "ascii" : "block");

function glyphIndex(value: number) {
  if (value <= 0) return 0;
  return Math.min(4, Math.ceil((value / MAX_LEVEL) * 4));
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
  const peak = `${STATS.highest.value} ${BAND_DEFS[STATS.highest.cell.band].name} ${frameLabel(STATS.highest.cell.frame)}`;

  const move = (key: string) => {
    const cell = stepCell(selected, key);
    onSelect(cell);
    const node = termRef.current?.querySelector<HTMLElement>(`[data-frame="${cell.frame}"][data-band="${cell.band}"]`);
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
        <p className="term-prompt"><span className="term-ps">$</span>{copy.term.prompt(FRAMES)}</p>
        <div className="term-grid">
          <div className="term-frames" aria-hidden="true">
            <span />
            {FRAME_LABELS.map((label, frame) => <span key={frame}>{label}</span>)}
          </div>
          {BAND_DEFS.map((def, band) => (
            <div key={def.name} className="term-row" role="row">
              <span className="term-band" role="rowheader">{def.name}</span>
              {Array.from({ length: FRAMES }, (_, frame) => {
                const value = VALUES[frame][band];
                const cell = { frame, band };
                const on = selected.frame === frame && selected.band === band;
                const cross = !on && (selected.frame === frame || selected.band === band);
                const label = tipText(cell);
                const ink = heatHex(value);
                return (
                  <span
                    key={frame}
                    role="gridcell"
                    aria-selected={on}
                    aria-label={`${label.title}, ${label.level}`}
                    data-frame={frame}
                    data-band={band}
                    className={["term-cell", typing ? "typing" : "", on ? "on" : "", cross ? "cross" : ""].filter(Boolean).join(" ")}
                    style={{
                      "--frame": frame,
                      "--band": band,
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
          {copy.term.summary(STATS.total.toLocaleString("en-US"), peak, STATS.hold.length)}
          <i className="term-caret" aria-hidden="true" />
        </p>
      </div>
    </div>
  );
}
