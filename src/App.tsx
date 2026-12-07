import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { IsoPlot } from "./components/IsoPlot";
import { Legend } from "./components/Legend";
import { TerminalPlot } from "./components/TerminalPlot";
import { ThemeSwitcher } from "./components/ThemeSwitcher";
import { Tip, anchorOf, type TipAnchor } from "./components/Tip";
import { copy } from "./copy";
import { MONTH_LABELS, STATS, VALUES, dataProblem, tipText } from "./lib/data";
import { DAYS, WEEKS, stepCell, type Cell } from "./lib/grid";
import { heatHex, setHeatStops } from "./lib/heat";
import { prefersReducedMotion } from "./lib/motion";
import { applyTheme, loadThemeId, saveThemeId } from "./lib/theme";
import { THEMES, type ThemeId } from "./lib/themes";

type Mode = "grid" | "3d" | "term";

const CYCLE: Mode[] = ["3d", "grid", "term"];
const CLOSE_MS = 960;
const MORPH_MS = 1000;

const cellKey = ({ week, day }: Cell) => `${week}-${day}`;
const reveal = (k: number) => ({ "--k": k }) as CSSProperties;

export function App() {
  const problem = dataProblem();
  const [themeId, setThemeId] = useState<ThemeId>(loadThemeId);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<Mode>("grid");
  const [selected, setSelected] = useState<Cell>({ week: 20, day: 0 });
  const [lit, setLit] = useState(false);
  const [tip, setTip] = useState<TipAnchor | null>(null);
  const plotRef = useRef<SVGSVGElement>(null);
  const termRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const heldPlot = useRef<"grid" | "3d">("3d");
  const pairRef = useRef<HTMLDivElement>(null);
  const sourceRef = useRef<HTMLElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const isoPaneRef = useRef<HTMLDivElement>(null);
  const termPaneRef = useRef<HTMLDivElement>(null);
  const wasTerm = useRef(mode === "term");
  const morphTimer = useRef(0);

  if (mode !== "term") heldPlot.current = mode;

  const palette = THEMES[themeId].palette;
  setHeatStops(palette.stops);

  const closeChart = () => {
    setOpen(false);
    setTip(null);
    cellRefs.current.get(cellKey(selected))?.focus();
  };

  const stepBack = () => {
    if (mode !== "grid") setMode("grid");
    else closeChart();
  };

  useLayoutEffect(() => {
    applyTheme(themeId);
    saveThemeId(themeId);
  }, [themeId]);

  useEffect(() => {
    document.documentElement.classList.add("theme-ready");
  }, []);

  useLayoutEffect(() => {
    const pair = pairRef.current;
    const source = sourceRef.current;
    if (!pair || !source) return;
    const fit = () => pair.style.setProperty("--source-h", `${source.offsetHeight}px`);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(source);
    return () => observer.disconnect();
  }, [problem]);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (!mounted) {
      wrap.style.height = "";
      return;
    }
    const isTerm = mode === "term";
    const fit = () => {
      const pane = isTerm ? termPaneRef.current : isoPaneRef.current;
      if (pane) wrap.style.height = `${pane.offsetHeight}px`;
    };
    if (wasTerm.current !== isTerm && wrap.style.height) {
      wrap.classList.add("morph");
      window.clearTimeout(morphTimer.current);
      morphTimer.current = window.setTimeout(() => wrap.classList.remove("morph"), MORPH_MS);
    }
    wasTerm.current = isTerm;
    fit();
    const observer = new ResizeObserver(fit);
    if (isoPaneRef.current) observer.observe(isoPaneRef.current);
    if (termPaneRef.current) observer.observe(termPaneRef.current);
    return () => observer.disconnect();
  }, [mounted, mode, problem]);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const id = window.setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : CLOSE_MS);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) stepBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, mode, selected]);

  useEffect(() => {
    setTip(null);
  }, [mode, themeId]);

  useEffect(() => {
    if (!open || !mounted) return;
    if (mode === "term") termRef.current?.focus();
    else plotRef.current?.focus();
  }, [open, mounted, mode]);

  const showCardTip = (cell: Cell) => {
    const node = cellRefs.current.get(cellKey(cell));
    if (node) setTip(anchorOf(cell, node));
  };

  const pick = (cell: Cell) => {
    setLit(true);
    setSelected(cell);
  };

  const reveal3d = (cell: Cell) => {
    pick(cell);
    setTip(null);
    if (!open) setMode("3d");
    setOpen(true);
    setMounted(true);
  };

  const toggleMode = () => setMode((current) => CYCLE[(CYCLE.indexOf(current) + 1) % CYCLE.length]);

  const picked = tipText(selected);
  const total = STATS.total.toLocaleString("en-US");
  const plotProps = { selected, onSelect: pick, onTip: setTip, onEnter: toggleMode, onEscape: stepBack };

  return (
    <main className="page">
      <div className={open ? "pair open" : "pair"} ref={pairRef}>
        <article className="stage source" aria-labelledby="picture-title" ref={sourceRef}>
          <header className="stage-head">
            <div>
              <h1 id="picture-title">{copy.title}</h1>
              <p className="quiet">{copy.range(STATS.rangeLabel, WEEKS)}</p>
            </div>
            <p className="total">
              <strong>{total}</strong>
              <span>{copy.unit}</span>
            </p>
          </header>
          <ThemeSwitcher themeId={themeId} onTheme={setThemeId} />
          {problem ? <p className="state" role="alert">{problem}</p> : (
            <>
              <p className="insight">
                {copy.insight(copy.dayNames[STATS.peakDay], STATS.byDay[STATS.peakDay], STATS.weekendShare)}
              </p>
              <div className="picture">
                <div className="picture-body">
                  <div className="month-row" aria-hidden="true">
                    {MONTH_LABELS.map((label, week) => <span key={week}>{label}</span>)}
                  </div>
                  <div className="day-labels" aria-hidden="true">
                    {copy.dayShort.map((name, day) => <span key={name}>{day % 2 === 0 && day < 6 ? name : ""}</span>)}
                  </div>
                  <div
                    className="dotgrid"
                    role="grid"
                    aria-label={copy.grid.label}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        reveal3d(selected);
                        return;
                      }
                      if (!event.key.startsWith("Arrow")) return;
                      event.preventDefault();
                      const next = stepCell(selected, event.key);
                      pick(next);
                      showCardTip(next);
                      cellRefs.current.get(cellKey(next))?.focus();
                    }}
                    onPointerLeave={() => setTip(null)}
                  >
                    {Array.from({ length: WEEKS }, (_, week) => (
                      <div key={week} className="dotcol" role="row">
                        {Array.from({ length: DAYS }, (_, day) => {
                          const cell = { week, day };
                          const on = lit && selected.week === week && selected.day === day;
                          const label = tipText(cell);
                          return (
                            <button
                              key={day}
                              type="button"
                              role="gridcell"
                              aria-selected={on}
                              aria-label={`${label.when}, ${label.count}`}
                              className={on ? "dot on" : "dot"}
                              style={{ background: heatHex(VALUES[week][day]), "--w": week, "--d": day } as CSSProperties}
                              tabIndex={selected.week === week && selected.day === day ? 0 : -1}
                              ref={(node) => {
                                if (node) cellRefs.current.set(cellKey(cell), node);
                                else cellRefs.current.delete(cellKey(cell));
                              }}
                              onPointerEnter={() => {
                                pick(cell);
                                showCardTip(cell);
                              }}
                              onClick={() => reveal3d(cell)}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
                <Legend />
              </div>
              <footer className="foot">
                <p className="quiet">{copy.openHint}</p>
              </footer>
            </>
          )}
        </article>

        <div className="chart-slot" inert={!open} aria-hidden={!open}>
          <article className="stage chart-card" aria-labelledby="chart-title">
            <header className="stage-head reveal" style={reveal(0)}>
              <div>
                <h2 id="chart-title">{picked.when}</h2>
                <p className="day-count">
                  <i style={{ background: heatHex(picked.value) }} aria-hidden="true" />
                  {picked.count}
                </p>
                <p className="quiet week-note">{picked.note}</p>
              </div>
              <button type="button" className="text-btn" aria-label={copy.chart.closeLabel} onClick={closeChart}>
                {copy.chart.close}
              </button>
            </header>
            <div
              className="segment reveal"
              style={{ ...reveal(1), "--n": 3, "--i": CYCLE.indexOf(mode) } as CSSProperties}
              role="group"
              aria-label={copy.chart.viewLabel}
            >
              <button type="button" aria-pressed={mode === "3d"} onClick={() => setMode("3d")}>{copy.chart.columns}</button>
              <button type="button" aria-pressed={mode === "grid"} onClick={() => setMode("grid")}>{copy.chart.dots}</button>
              <button type="button" aria-pressed={mode === "term"} onClick={() => setMode("term")}>{copy.chart.terminal}</button>
            </div>
            <div className="plot-wrap reveal" style={reveal(2)} ref={wrapRef}>
              {mounted && !problem ? (
                <>
                  <div className={mode === "term" ? "pane" : "pane is-active"} ref={isoPaneRef} inert={mode === "term"}>
                    <IsoPlot
                      {...plotProps}
                      mode={mode === "term" ? heldPlot.current : mode}
                      plotRef={plotRef}
                      themeKey={themeId}
                      stops={palette.stops}
                      shade={{ shade: palette.shade, topMix: palette.topMix, rightMix: palette.rightMix }}
                    />
                  </div>
                  <div
                    className={mode === "term" ? "pane pane-term is-active" : "pane pane-term"}
                    ref={termPaneRef}
                    inert={mode !== "term"}
                  >
                    <TerminalPlot {...plotProps} active={mode === "term"} termRef={termRef} />
                  </div>
                </>
              ) : null}
            </div>
            <dl className="facts">
              <div className="reveal" style={reveal(3)}>
                <dt>{copy.chart.total}</dt>
                <dd>{total}<span>{copy.chart.totalNote(WEEKS)}</span></dd>
              </div>
              <div className="reveal" style={reveal(4)}>
                <dt>{copy.chart.busiest}</dt>
                <dd>{STATS.busiest.value}<span>{STATS.busiest.when}</span></dd>
              </div>
              <div className="reveal" style={reveal(5)}>
                <dt>{copy.chart.streak}</dt>
                <dd>{STATS.longest}<span>{copy.chart.streakNote}</span></dd>
              </div>
            </dl>
            <p className="quiet hint reveal" style={reveal(6)}>{copy.chart.hints[mode]}</p>
          </article>
        </div>
      </div>
      {tip ? <Tip tip={tip} /> : null}
    </main>
  );
}
