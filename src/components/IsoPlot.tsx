import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { copy } from "../copy";
import { BAND_DEFS, FRAME_MARKS, STATS, VALUES } from "../lib/data";
import { BANDS, FRAMES, cellIndex, clamp01, stepCell, type Cell } from "../lib/grid";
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
  ORDER_VERSION,
  anchorAt,
  cellPaths,
  easeInOutCubic,
  easeOutQuint,
  faceRGB,
  gridPoint,
  riseDelay,
  setYaw,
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

const AUTO_SPEED = 0.14;
const IDLE_MS = 3000;
const DRAG_RAD = 0.009;
const TURN_STEP = 0.35;
const THEME_MS = 650;
const THEME_STAGGER = 120;

type Frame = { x: number; y: number; w: number; h: number };

function contentFrame(heights: number[]): Frame {
  let minY = Infinity;
  let maxY = -Infinity;
  for (let index = 0; index < heights.length; index++) {
    const frame = Math.floor(index / BANDS);
    const band = index % BANDS;
    const anchor = anchorAt(index, 0);
    const topY = anchor.y - shownHeight(heights[index], VALUES[frame][band]) - DOT_R;
    minY = Math.min(minY, topY);
    maxY = Math.max(maxY, anchor.y + DOT_R);
  }
  const y = Math.max(0, minY - 38);
  const bottom = Math.min(LAYOUT.height, maxY + 36);
  return { x: 0, y, w: LAYOUT.width, h: Math.max(72, bottom - y) };
}

/** The iso view's box for the current view angle. The aspect ratio stays fixed so the page never jumps while turning. */
function turnedFrame(): Frame {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let index = 0; index < FRAMES * BANDS; index++) {
    const anchor = anchorAt(index, 0);
    const topY = anchor.y - shownHeight(1, VALUES[Math.floor(index / BANDS)][index % BANDS]) - DOT_R;
    minX = Math.min(minX, anchor.x - DOT_R - 12);
    maxX = Math.max(maxX, anchor.x + DOT_R + 12);
    minY = Math.min(minY, topY - 26);
    maxY = Math.max(maxY, anchor.y + DOT_R + 34);
  }
  const aspect = ISO_FRAME.w / ISO_FRAME.h;
  const contentW = maxX - minX + 56;
  const contentH = maxY - minY;
  const w = Math.max(contentW, contentH * aspect);
  const h = w / aspect;
  return { x: (minX + maxX) / 2 - w / 2, y: (minY + maxY) / 2 - h / 2, w, h };
}

function flatFrame(): Frame {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let index = 0; index < FRAMES * BANDS; index++) {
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

const HIGHEST_INDEX = cellIndex(STATS.highest.cell);
const smoothUnit = (u: number) => {
  const x = clamp01((u - 0.85) / 0.15);
  return x * x * (3 - 2 * x);
};

const ISO_FRAME = contentFrame(Array.from({ length: FRAMES * BANDS }, () => 1));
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
  for (let frame = 0; frame < FRAMES; frame++) {
    for (let band = 0; band < BANDS; band++) {
      faces.push(faceRGB(VALUES[frame][band], stops, shade));
    }
  }
  return faces;
}

export function IsoPlot({ mode, selected, onSelect, onTip, onEnter, onEscape, plotRef, themeKey, stops, shade }: Props) {
  const leftRefs = useRef<(SVGPathElement | null)[]>([]);
  const rightRefs = useRef<(SVGPathElement | null)[]>([]);
  const topRefs = useRef<(SVGPathElement | null)[]>([]);
  const hitRefs = useRef<(SVGCircleElement | null)[]>([]);
  const frameMarkRefs = useRef<(SVGTextElement | null)[]>([]);
  const bandRefs = useRef<(SVGTextElement | null)[]>([]);
  const notesRef = useRef<HTMLDivElement | null>(null);
  const focusRef = useRef<SVGCircleElement | null>(null);
  const flagRef = useRef<SVGTextElement | null>(null);
  const cellsRef = useRef<SVGGElement | null>(null);
  const groupRefs = useRef<(SVGGElement | null)[]>([]);
  const orderRef = useRef(ORDER_VERSION);
  const frameRef = useRef<Frame | null>(null);
  const frameYawRef = useRef(Number.NaN);
  const yawRef = useRef(0);
  const velRef = useRef(0);
  const dragRef = useRef<{ x: number; t: number } | null>(null);
  const hoverRef = useRef(false);
  const idleRef = useRef(performance.now());
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const shadowRef = useRef<SVGEllipseElement | null>(null);
  const selectedRef = useRef(selected);
  const uRef = useRef<number[]>(Array.from({ length: FRAMES * BANDS }, () => 0));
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
    setYaw(yawRef.current);
    if (orderRef.current !== ORDER_VERSION && cellsRef.current) {
      orderRef.current = ORDER_VERSION;
      cellsRef.current.append(...DRAW_ORDER.map((item) => groupRefs.current[item.index]).filter((node): node is SVGGElement => !!node));
    }
    if (frameYawRef.current !== yawRef.current) {
      frameYawRef.current = yawRef.current;
      frameRef.current = turnedFrame();
    }
    for (let index = 0; index < heights.length; index++) {
      const u = heights[index];
      const frame = Math.floor(index / BANDS);
      const band = index % BANDS;
      const paths = cellPaths(index, u, VALUES[frame][band], layoutT);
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
    const isoFrame = frameRef.current ?? ISO_FRAME;
    const frame = layoutT > 0 ? lerpFrame(isoFrame, FLAT_FRAME, layoutT) : isoFrame;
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
    FRAME_MARKS.forEach((item, markIndex) => {
      const node = frameMarkRefs.current[markIndex];
      if (!node) return;
      // Put the frame label on whichever long edge is nearer the viewer.
      const farEnd = gridPoint(item.frame, BANDS - 1 + 1.5);
      const nearEnd = gridPoint(item.frame, -1.5);
      const edge = farEnd.y >= nearEnd.y ? farEnd : nearEnd;
      const flatHead = anchorAt(item.frame * BANDS, 1);
      const x = edge.x + (flatHead.x - edge.x) * layoutT;
      const y = edge.y + 14 + (flatHead.y - 16 - (edge.y + 14)) * layoutT;
      node.setAttribute("x", x.toFixed(1));
      node.setAttribute("y", y.toFixed(1));
      node.setAttribute("opacity", "1");
    });
    for (let band = 0; band < BANDS; band++) {
      const node = bandRefs.current[band];
      if (!node) continue;
      const row = anchorAt(band, layoutT);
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
    const focusAt = anchorAt(current.frame * BANDS + current.band, layoutT);
    focusRef.current?.setAttribute("cx", focusAt.x.toFixed(1));
    focusRef.current?.setAttribute("cy", focusAt.y.toFixed(1));
    const flag = flagRef.current;
    if (flag) {
      const top = anchorAt(HIGHEST_INDEX, layoutT);
      const rise = shownHeight(heights[HIGHEST_INDEX], STATS.highest.value);
      flag.setAttribute("x", top.x.toFixed(1));
      flag.setAttribute("y", (top.y - rise - 12).toFixed(1));
      flag.setAttribute("opacity", ((1 - layoutT) * smoothUnit(heights[HIGHEST_INDEX])).toFixed(3));
    }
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
        const frame = Math.floor(index / BANDS);
        const delay = (frame / (FRAMES - 1)) * THEME_STAGGER;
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
            const frame = Math.floor(index / BANDS);
            const band = index % BANDS;
            const delay = kind === "rise" ? riseDelay(frame, band) : sinkDelay(frame, band);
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

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const before = yawRef.current;
      let yaw = before;
      if (modeRef.current === "3d" && layoutRef.current < 0.01) {
        if (!dragRef.current) {
          if (Math.abs(velRef.current) > 0.02) {
            yaw += velRef.current * dt;
            velRef.current *= Math.pow(0.04, dt);
            idleRef.current = now;
          } else if (!hoverRef.current && now - idleRef.current > IDLE_MS && !prefersReducedMotion()) {
            yaw += AUTO_SPEED * dt;
          }
        }
      } else if (!dragRef.current) {
        const turn = Math.PI * 2;
        const home = Math.round(yaw / turn) * turn;
        yaw += (home - yaw) * Math.min(1, dt * 6);
        velRef.current = 0;
      }
      if (Math.abs(yaw - before) > 1e-6) {
        yawRef.current = yaw;
        paintRef.current(uRef.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const turnBy = (radians: number) => {
    yawRef.current += radians;
    velRef.current = 0;
    idleRef.current = performance.now();
    paintRef.current(uRef.current);
  };

  const showTip = (cell: Cell) => {
    const hit = hitRefs.current[cell.frame * BANDS + cell.band];
    if (hit) onTip(anchorOf(cell, hit));
  };

  const move = (key: string) => {
    const cell = stepCell(selected, key);
    onSelect(cell);
    showTip(cell);
  };

  const selectedIndex = selected.frame * BANDS + selected.band;
  const focus = anchorAt(selectedIndex, layoutRef.current);

  return (
    <>
    <svg
      ref={plotRef}
      className={mode === "3d" ? "iso rotatable" : "iso"}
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
        } else if (event.key === "[" || event.key === "]") {
          event.preventDefault();
          if (mode === "3d") turnBy(event.key === "[" ? -TURN_STEP : TURN_STEP);
        }
      }}
      onPointerEnter={() => { hoverRef.current = true; }}
      onPointerLeave={() => {
        hoverRef.current = false;
        idleRef.current = performance.now();
        onTip(null);
      }}
      onPointerDown={(event) => {
        if (mode !== "3d" || layoutRef.current > 0.01) return;
        dragRef.current = { x: event.clientX, t: event.timeStamp };
        velRef.current = 0;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Capture is only a convenience; dragging still works without it.
        }
        onTip(null);
      }}
      onPointerMove={(event) => {
        const drag = dragRef.current;
        if (!drag) return;
        const dx = event.clientX - drag.x;
        const dt = Math.max(1, event.timeStamp - drag.t) / 1000;
        drag.x = event.clientX;
        drag.t = event.timeStamp;
        const radians = dx * DRAG_RAD;
        yawRef.current += radians;
        velRef.current = Math.max(-4, Math.min(4, radians / dt));
        paintRef.current(uRef.current);
      }}
      onPointerUp={() => {
        dragRef.current = null;
        idleRef.current = performance.now();
      }}
      onPointerCancel={() => {
        dragRef.current = null;
        idleRef.current = performance.now();
      }}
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
      <g ref={cellsRef}>
      {DRAW_ORDER.map((item) => (
        <g key={item.index} pointerEvents="none" ref={(node) => { groupRefs.current[item.index] = node; }}>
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
      </g>
      {FRAME_MARKS.map((mark, markIndex) => {
        const frameEdge = LAYOUT.iso[mark.frame * BANDS + BANDS - 1];
        return (
          <text
            key={mark.label + mark.frame}
            ref={(node) => { frameMarkRefs.current[markIndex] = node; }}
            x={frameEdge.x}
            y={frameEdge.y + 20}
            className="iso-frame"
            textAnchor="middle"
            opacity={0}
          >
            {mark.label}
          </text>
        );
      })}
      {BAND_DEFS.map(({ name }, band) => {
        const row = LAYOUT.flat[band];
        return (
          <text
            key={name}
            ref={(node) => { bandRefs.current[band] = node; }}
            x={row.x - 18}
            y={row.y + 3}
            className="iso-band"
            textAnchor="end"
            opacity={0}
          >
            {name}
          </text>
        );
      })}
      <text
        ref={flagRef}
        x={LAYOUT.iso[HIGHEST_INDEX].x}
        y={LAYOUT.iso[HIGHEST_INDEX].y}
        className="iso-flag"
        textAnchor="middle"
        opacity={0}
      >
        {`${STATS.highest.value} · ${STATS.highest.title}`}
      </text>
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
        const frame = Math.floor(index / BANDS);
        const band = index % BANDS;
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
              if (dragRef.current) return;
              const cell = { frame, band };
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
