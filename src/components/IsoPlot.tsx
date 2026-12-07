import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { copy } from "../copy";
import { MONTH_MARKS, VALUES } from "../lib/data";
import { DAYS, WEEKS, clamp01, stepCell, type Cell } from "../lib/grid";
import { prefersReducedMotion } from "../lib/motion";
import { Legend } from "./Legend";
import { anchorOf, type TipAnchor } from "./Tip";
import {
  CELL_MS,
  DOT_R,
  DRAW_ORDER,
  LAYOUT,
  INTRO_MS,
  SINK_CELL,
  SLIDE_MS,
  anchorAt,
  cellPaths,
  easeInOutCubic,
  easeOutQuint,
  faceRGB,
  riseDelay,
  shownHeight,
  sinkDelay,
  type FaceRGB,
} from "../lib/iso";
import { lerpRgb, rgbHex, type HeatStop, type ShadeOpts } from "../lib/color";

type Props = {
  mode: "grid" | "3d";
  selected: Cell;
  onSelect: (cell: Cell) => void;
  onTip: (tip: TipAnchor | null) => void;
  onEnter: () => void;
  onEscape: () => void;
  plotRef: RefObject<SVGSVGElement | null>;
  themeKey: string;
  stops: HeatStop[];
  shade: ShadeOpts;
};

const THEME_MS = 650;
const THEME_STAGGER = 120;

type Frame = { x: number; y: number; w: number; h: number };

function contentFrame(heights: number[]): Frame {
  let minY = Infinity;
  let maxY = -Infinity;
  for (let index = 0; index < heights.length; index++) {
    const week = Math.floor(index / DAYS);
    const day = index % DAYS;
    const anchor = anchorAt(index, 0);
    const topY = anchor.y - shownHeight(heights[index], VALUES[week][day]) - DOT_R;
    minY = Math.min(minY, topY);
    maxY = Math.max(maxY, anchor.y + DOT_R);
  }
  const y = Math.max(0, minY - 20);
  const bottom = Math.min(LAYOUT.height, maxY + 36);
  return { x: 0, y, w: LAYOUT.width, h: Math.max(72, bottom - y) };
}

function flatFrame(): Frame {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let index = 0; index < WEEKS * DAYS; index++) {
    const anchor = anchorAt(index, 1);
    minX = Math.min(minX, anchor.x - DOT_R);
    maxX = Math.max(maxX, anchor.x + DOT_R);
    minY = Math.min(minY, anchor.y - DOT_R);
    maxY = Math.max(maxY, anchor.y + DOT_R);
  }
  minX -= 50;
  minY -= 30;
  maxX += 22;
  maxY += 18;
  const pad = 28;
  return {
    x: minX - pad,
    y: minY - pad,
    w: maxX - minX + pad * 2,
    h: maxY - minY + pad * 2,
  };
}

const ISO_FRAME = contentFrame(Array.from({ length: WEEKS * DAYS }, () => 1));
const FLAT_FRAME = flatFrame();

function lerpFrame(a: Frame, b: Frame, t: number): Frame {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    w: a.w + (b.w - a.w) * t,
    h: a.h + (b.h - a.h) * t,
  };
}

function cloneFace(face: FaceRGB): FaceRGB {
  return {
    body: { ...face.body },
    top: { ...face.top },
    right: { ...face.right },
  };
}

function facesFor(stops: HeatStop[], shade: ShadeOpts) {
  const faces: FaceRGB[] = [];
  for (let week = 0; week < WEEKS; week++) {
    for (let day = 0; day < DAYS; day++) {
      faces.push(faceRGB(VALUES[week][day], stops, shade));
    }
  }
  return faces;
}

export function IsoPlot({ mode, selected, onSelect, onTip, onEnter, onEscape, plotRef, themeKey, stops, shade }: Props) {
  const leftRefs = useRef<(SVGPathElement | null)[]>([]);
  const rightRefs = useRef<(SVGPathElement | null)[]>([]);
  const topRefs = useRef<(SVGPathElement | null)[]>([]);
  const hitRefs = useRef<(SVGCircleElement | null)[]>([]);
  const monthRefs = useRef<(SVGTextElement | null)[]>([]);
  const dayRefs = useRef<(SVGTextElement | null)[]>([]);
  const notesRef = useRef<HTMLDivElement | null>(null);
  const focusRef = useRef<SVGCircleElement | null>(null);
  const shadowRef = useRef<SVGEllipseElement | null>(null);
  const selectedRef = useRef(selected);
  const uRef = useRef<number[]>(Array.from({ length: WEEKS * DAYS }, () => 0));
  const layoutRef = useRef(0);
  const rafRef = useRef(0);
  const colorRafRef = useRef(0);
  const colorRef = useRef<FaceRGB[] | null>(null);
  const themeKeyRef = useRef(themeKey);
  const stopsRef = useRef(stops);
  const shadeRef = useRef(shade);
  const mountedAt = useRef(performance.now());
  selectedRef.current = selected;
  stopsRef.current = stops;
  shadeRef.current = shade;

  const paint = (heights: number[]) => {
    const layoutT = layoutRef.current;
    const mark = markOpacity(layoutT);
    for (let index = 0; index < heights.length; index++) {
      const u = heights[index];
      const week = Math.floor(index / DAYS);
      const day = index % DAYS;
      const paths = cellPaths(index, u, VALUES[week][day], layoutT);
      const anchor = anchorAt(index, layoutT);
      const left = leftRefs.current[index];
      const right = rightRefs.current[index];
      const top = topRefs.current[index];
      const hit = hitRefs.current[index];
      const face = colorRef.current?.[index];
      if (left) {
        left.setAttribute("d", paths.left);
        if (face) left.setAttribute("fill", rgbHex(face.body));
      }
      if (right) {
        right.setAttribute("d", paths.right);
        if (face) right.setAttribute("fill", rgbHex(face.right));
      }
      if (top) {
        top.setAttribute("d", paths.top);
        if (face) top.setAttribute("fill", rgbHex(paths.raised ? face.top : face.body));
      }
      if (hit) {
        hit.setAttribute("cx", anchor.x.toFixed(1));
        hit.setAttribute("cy", anchor.y.toFixed(1));
      }
    }
    const frame = layoutT > 0 ? lerpFrame(ISO_FRAME, FLAT_FRAME, layoutT) : ISO_FRAME;
    plotRef.current?.setAttribute(
      "viewBox",
      `${frame.x.toFixed(1)} ${frame.y.toFixed(1)} ${frame.w.toFixed(1)} ${frame.h.toFixed(1)}`,
    );
    if (plotRef.current) plotRef.current.style.aspectRatio = `${frame.w} / ${frame.h}`;
    const shadow = shadowRef.current;
    if (shadow) {
      shadow.setAttribute("cx", String(LAYOUT.shadowIso.cx));
      shadow.setAttribute("cy", String(LAYOUT.shadowIso.cy));
      shadow.setAttribute("rx", String(LAYOUT.shadowIso.rx));
      shadow.setAttribute("ry", String(LAYOUT.shadowIso.ry));
      shadow.setAttribute("opacity", (1 - layoutT).toFixed(3));
    }
    MONTH_MARKS.forEach((item, markIndex) => {
      const node = monthRefs.current[markIndex];
      if (!node) return;
      const isoSunday = anchorAt(item.week * DAYS + DAYS - 1, 0);
      const flatHead = anchorAt(item.week * DAYS, 1);
      const x = isoSunday.x + (flatHead.x - isoSunday.x) * layoutT;
      const y = isoSunday.y + 20 + (flatHead.y - 16 - (isoSunday.y + 20)) * layoutT;
      node.setAttribute("x", x.toFixed(1));
      node.setAttribute("y", y.toFixed(1));
      node.setAttribute("opacity", mark.toFixed(3));
    });
    for (let day = 0; day < DAYS; day++) {
      const node = dayRefs.current[day];
      if (!node) continue;
      const row = anchorAt(day, layoutT);
      node.setAttribute("x", (row.x - 18).toFixed(1));
      node.setAttribute("y", (row.y + 3).toFixed(1));
      node.setAttribute("opacity", mark.toFixed(3));
    }
    const notes = notesRef.current;
    if (notes) {
      notes.style.opacity = mark.toFixed(3);
      notes.style.maxHeight = `${Math.round(mark * 36)}px`;
    }
    const current = selectedRef.current;
    const focusAt = anchorAt(current.week * DAYS + current.day, layoutT);
    focusRef.current?.setAttribute("cx", focusAt.x.toFixed(1));
    focusRef.current?.setAttribute("cy", focusAt.y.toFixed(1));
  };

  const paintRef = useRef(paint);
  paintRef.current = paint;

  useLayoutEffect(() => {
    if (!colorRef.current) colorRef.current = facesFor(stopsRef.current, shadeRef.current);
    const target = mode === "3d" && prefersReducedMotion() ? 1 : 0;
    const next = uRef.current.map(() => target);
    uRef.current = next;
    paintRef.current(next);
  }, []);

  useEffect(() => {
    const next = facesFor(stopsRef.current, shadeRef.current);
    const previousKey = themeKeyRef.current;
    if (!colorRef.current || previousKey === themeKey || prefersReducedMotion()) {
      colorRef.current = next;
      themeKeyRef.current = themeKey;
      paintRef.current(uRef.current);
      return;
    }
    const from = colorRef.current.map(cloneFace);
    let stop = false;
    cancelAnimationFrame(colorRafRef.current);
    const started = performance.now();
    const tick = (now: number) => {
      if (stop) return;
      let pending = false;
      colorRef.current = from.map((start, index) => {
        const week = Math.floor(index / DAYS);
        const delay = (week / (WEEKS - 1)) * THEME_STAGGER;
        const local = Math.min(1, Math.max(0, (now - started - delay) / THEME_MS));
        if (local < 1) pending = true;
        const t = easeInOutCubic(local);
        return {
          body: lerpRgb(start.body, next[index].body, t),
          top: lerpRgb(start.top, next[index].top, t),
          right: lerpRgb(start.right, next[index].right, t),
        };
      });
      paintRef.current(uRef.current);
      if (!pending) themeKeyRef.current = themeKey;
      else colorRafRef.current = requestAnimationFrame(tick);
    };
    colorRafRef.current = requestAnimationFrame(tick);
    return () => {
      stop = true;
      cancelAnimationFrame(colorRafRef.current);
    };
  }, [themeKey]);

  useLayoutEffect(() => {
    paintRef.current(uRef.current);
  });

  useEffect(() => {
    let stop = false;
    let cancelWait = () => {};
    cancelAnimationFrame(rafRef.current);
    const paintNow = () => paintRef.current(uRef.current);

    const animateHeights = (target: number, kind: "rise" | "sink") =>
      new Promise<void>((resolve) => {
        const from = uRef.current.slice();
        const cell = kind === "rise" ? CELL_MS : SINK_CELL;
        const started = performance.now();
        const tick = (now: number) => {
          if (stop) return;
          let pending = false;
          const next = from.map((start, index) => {
            const week = Math.floor(index / DAYS);
            const day = index % DAYS;
            const delay = kind === "rise" ? riseDelay(week, day) : sinkDelay(week, day);
            const local = Math.min(1, Math.max(0, (now - started - delay) / cell));
            if (local < 1) pending = true;
            return start + (target - start) * easeOutQuint(local);
          });
          uRef.current = next;
          paintNow();
          if (pending) rafRef.current = requestAnimationFrame(tick);
          else resolve();
        };
        rafRef.current = requestAnimationFrame(tick);
      });

    const animateLayout = (target: number) =>
      new Promise<void>((resolve) => {
        const from = layoutRef.current;
        const started = performance.now();
        const tick = (now: number) => {
          if (stop) return;
          const t = Math.min(1, (now - started) / SLIDE_MS);
          layoutRef.current = from + (target - from) * easeInOutCubic(t);
          paintNow();
          if (t < 1) rafRef.current = requestAnimationFrame(tick);
          else resolve();
        };
        rafRef.current = requestAnimationFrame(tick);
      });

    const run = async () => {
      const wait = INTRO_MS - (performance.now() - mountedAt.current);
      if (wait > 0 && !prefersReducedMotion()) {
        await new Promise<void>((resolve) => {
          const id = window.setTimeout(resolve, wait);
          cancelWait = () => window.clearTimeout(id);
        });
        if (stop) return;
      }
      if (prefersReducedMotion()) {
        uRef.current = uRef.current.map(() => (mode === "3d" ? 1 : 0));
        layoutRef.current = mode === "3d" ? 0 : 1;
        paintNow();
        return;
      }
      if (mode === "grid") {
        if (uRef.current.some((u) => u > 0.02)) {
          await animateHeights(0, "sink");
          if (stop) return;
        }
        if (layoutRef.current < 0.995) await animateLayout(1);
      } else {
        if (layoutRef.current > 0.005) {
          await animateLayout(0);
          if (stop) return;
        }
        if (uRef.current.some((u) => u < 0.995)) await animateHeights(1, "rise");
      }
    };
    void run();
    return () => {
      stop = true;
      cancelWait();
      cancelAnimationFrame(rafRef.current);
    };
  }, [mode]);

  const showTip = (cell: Cell) => {
    const hit = hitRefs.current[cell.week * DAYS + cell.day];
    if (hit) onTip(anchorOf(cell, hit));
  };

  const move = (key: string) => {
    const cell = stepCell(selected, key);
    onSelect(cell);
    showTip(cell);
  };

  const selectedIndex = selected.week * DAYS + selected.day;
  const focus = anchorAt(selectedIndex, layoutRef.current);

  return (
    <>
    <svg
      ref={plotRef}
      className="iso"
      viewBox={`0 0 ${LAYOUT.width} ${LAYOUT.height}`}
      role="grid"
      aria-label={mode === "3d" ? copy.iso.columns : copy.iso.dots}
      tabIndex={0}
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
      <defs>
        <filter id="ground-shadow" x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <ellipse
        ref={shadowRef}
        cx={LAYOUT.shadowIso.cx}
        cy={LAYOUT.shadowIso.cy}
        rx={LAYOUT.shadowIso.rx}
        ry={LAYOUT.shadowIso.ry}
        fill="var(--column-shadow)"
        filter="url(#ground-shadow)"
      />
      {DRAW_ORDER.map((item) => (
        <g key={item.index} pointerEvents="none">
          <path ref={(node) => { leftRefs.current[item.index] = node; }} />
          <path ref={(node) => { rightRefs.current[item.index] = node; }} />
          <path
            ref={(node) => { topRefs.current[item.index] = node; }}
            stroke="var(--edge)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ))}
      {MONTH_MARKS.map((mark, markIndex) => {
        const sunday = LAYOUT.iso[mark.week * DAYS + DAYS - 1];
        return (
          <text
            key={mark.label + mark.week}
            ref={(node) => { monthRefs.current[markIndex] = node; }}
            x={sunday.x}
            y={sunday.y + 20}
            className="iso-month"
            textAnchor="middle"
            opacity={0}
          >
            {mark.label}
          </text>
        );
      })}
      {copy.dayShort.map((name, day) => {
        const row = LAYOUT.flat[day];
        return (
          <text
            key={name}
            ref={(node) => { dayRefs.current[day] = node; }}
            x={row.x - 18}
            y={row.y + 3}
            className="iso-day"
            textAnchor="end"
            opacity={0}
          >
            {name}
          </text>
        );
      })}
      <circle
        ref={focusRef}
        cx={focus.x}
        cy={focus.y}
        r={DOT_R + 3.5}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        pointerEvents="none"
      />
      {LAYOUT.iso.map((center, index) => {
        const week = Math.floor(index / DAYS);
        const day = index % DAYS;
        return (
          <circle
            key={index}
            ref={(node) => { hitRefs.current[index] = node; }}
            cx={center.x}
            cy={center.y}
            r={DOT_R + 3}
            fill="transparent"
            role="gridcell"
            aria-selected={index === selectedIndex}
            onPointerEnter={() => {
              const cell = { week, day };
              onSelect(cell);
              showTip(cell);
            }}
          />
        );
      })}
    </svg>
    <div className="grid-notes" ref={notesRef}>
      <p className="quiet axis">{copy.iso.axis}</p>
      <Legend />
    </div>
    </>
  );
}

function markOpacity(layoutT: number) {
  const x = clamp01((layoutT - 0.28) / 0.62);
  return x * x * (3 - 2 * x);
}
