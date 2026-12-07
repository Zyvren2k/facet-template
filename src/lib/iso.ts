import { lerpRgb, rampRgb, type HeatStop, type RGB, type ShadeOpts } from "./color";
import { BANDS, MAX_LEVEL, FRAMES, clamp01 } from "./grid";

const COS = Math.cos(Math.PI / 6);
const SIN = Math.sin(Math.PI / 6);
const BX = { x: COS, y: SIN };
const BY = { x: -COS, y: SIN };

export const STEP = 15;
export const HALF = 5.6;
export const DOT_R = 6.5;
export const MAX_H = 118;
export const SLAB = 2;
export const SAMPLES = 32;
export const CELL_MS = 640;
export const COL_GAP = 38;
export const ROW_GAP = 14;
export const SINK_CELL = 720;
export const SINK_COL = 34;
export const SINK_ROW = 14;
export const SLIDE_MS = 900;
export const INTRO_MS = 560;

const WHITE: RGB = { r: 255, g: 255, b: 255 };

export function easeOutQuint(t: number) {
  return 1 - (1 - t) ** 5;
}

export function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
}

export function riseDelay(frame: number, band: number) {
  return frame * COL_GAP + band * ROW_GAP;
}

export function sinkDelay(frame: number, band: number) {
  return (FRAMES - 1 - frame) * SINK_COL + (BANDS - 1 - band) * SINK_ROW;
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function columnHeight(value: number) {
  if (value <= 0) return SLAB;
  return Math.pow(value / MAX_LEVEL, 1.22) * MAX_H;
}

export type FaceRGB = { body: RGB; top: RGB; right: RGB };

export function faceRGB(value: number, stops: HeatStop[], opts: ShadeOpts): FaceRGB {
  const base = rampRgb(stops, value);
  return {
    body: base,
    top: lerpRgb(base, WHITE, opts.topMix),
    right: lerpRgb(base, opts.shade, opts.rightMix),
  };
}

export type Point = { x: number; y: number };

type Sample = { x: number; y: number };

/** View angle around the vertical axis, in radians. 0 is the default isometric view. */
let YAW = 0;
let footprint: Sample[] | null = null;
function squareFootprint(): Sample[] {
  if (footprint) return footprint;
  const pts: Sample[] = [];
  for (let k = 0; k < SAMPLES; k++) {
    const theta = (k / SAMPLES) * Math.PI * 2 - Math.PI / 4;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const e = 2 / 24;
    const sx = Math.sign(c) * Math.abs(c) ** e * HALF;
    const sy = Math.sign(s) * Math.abs(s) ** e * HALF;
    const gx = sx * Math.cos(YAW) - sy * Math.sin(YAW);
    const gy = sx * Math.sin(YAW) + sy * Math.cos(YAW);
    pts.push({
      x: gx * BX.x + gy * BY.x,
      y: gx * BX.y + gy * BY.y,
    });
  }
  pts.sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
  footprint = pts;
  return pts;
}

export function shownHeight(u: number, value: number) {
  return smoothstep(0.05, 1, u) * columnHeight(value);
}

function rings(u: number, height: number) {
  const shape = smoothstep(0, 0.3, u);
  const rise = height <= 0 ? 0 : 1;
  const h = rise * height;
  const square = squareFootprint();
  const bottom: Point[] = [];
  const top: Point[] = [];
  for (const point of square) {
    const len = Math.hypot(point.x, point.y) || 1;
    const cx = (point.x / len) * DOT_R;
    const cy = (point.y / len) * DOT_R;
    const x = cx * (1 - shape) + point.x * shape;
    const y = cy * (1 - shape) + point.y * shape;
    bottom.push({ x, y });
    top.push({ x, y: y - h });
  }
  return { bottom, top, h };
}

function moved(points: Point[], origin: Point) {
  return points.map((point) => ({ x: point.x + origin.x, y: point.y + origin.y }));
}

function poly(points: Point[]) {
  let d = "";
  for (let i = 0; i < points.length; i++) {
    d += `${i === 0 ? "M" : "L"}${points[i].x.toFixed(1)},${points[i].y.toFixed(1)}`;
  }
  return `${d}Z`;
}

export type CellPaths = { left: string; right: string; top: string; raised: boolean };

export function anchorAt(index: number, layoutT = 0): Point {
  const t = clamp01(layoutT);
  const iso = LAYOUT.iso[index];
  const flat = LAYOUT.flat[index];
  return {
    x: iso.x + (flat.x - iso.x) * t,
    y: iso.y + (flat.y - iso.y) * t,
  };
}

export function cellPaths(index: number, u: number, value: number, layoutT = 0): CellPaths {
  const origin = anchorAt(index, layoutT);
  const { bottom, top, h } = rings(u, shownHeight(u, value));
  const base = moved(bottom, origin);
  const cap = moved(top, origin);
  const left: string[] = [];
  const right: string[] = [];
  if (h > 0.35) {
    for (let k = 0; k < SAMPLES; k++) {
      const n = (k + 1) % SAMPLES;
      const edgeX = base[n].x - base[k].x;
      const edgeY = base[n].y - base[k].y;
      const midX = (base[k].x + base[n].x) / 2 - origin.x;
      const midY = (base[k].y + base[n].y) / 2 - origin.y;
      let outX = edgeY;
      let outY = -edgeX;
      if (outX * midX + outY * midY < 0) {
        outX = -outX;
        outY = -outY;
      }
      if (outY <= 0) continue;
      const quad = `M${base[k].x.toFixed(1)},${base[k].y.toFixed(1)}L${base[n].x.toFixed(1)},${base[n].y.toFixed(1)}L${cap[n].x.toFixed(1)},${cap[n].y.toFixed(1)}L${cap[k].x.toFixed(1)},${cap[k].y.toFixed(1)}Z`;
      (outX < 0 ? left : right).push(quad);
    }
  }
  return { left: left.join(""), right: right.join(""), top: poly(cap), raised: h > 3 };
}

export type PlotLayout = {
  width: number;
  height: number;
  iso: Point[];
  flat: Point[];
  center: Point;
  shadowIso: { cx: number; cy: number; rx: number; ry: number };
};

function buildLayout(): PlotLayout {
  const raw: Point[] = [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let frame = 0; frame < FRAMES; frame++) {
    for (let band = 0; band < BANDS; band++) {
      const x = frame * STEP * BX.x + band * STEP * BY.x;
      const y = frame * STEP * BX.y + band * STEP * BY.y;
      raw.push({ x, y });
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  const padX = DOT_R + HALF * COS + 28;
  const padTop = MAX_H + 36;
  const padBottom = 36;
  const shiftX = padX - minX;
  const shiftY = padTop - minY;
  const iso = raw.map((point) => ({ x: point.x + shiftX, y: point.y + shiftY }));
  const width = maxX - minX + padX * 2;
  const height = maxY - minY + padTop + padBottom;
  let midX = 0;
  let midY = 0;
  for (const point of iso) {
    midX += point.x;
    midY += point.y;
  }
  midX /= iso.length;
  midY /= iso.length;
  const pitch = 16;
  const gridW = (FRAMES - 1) * pitch;
  const gridH = (BANDS - 1) * pitch;
  const originX = Math.max(78, midX - gridW / 2);
  const originY = midY - gridH / 2;
  const flat: Point[] = [];
  for (let frame = 0; frame < FRAMES; frame++) {
    for (let band = 0; band < BANDS; band++) {
      flat.push({ x: originX + frame * pitch, y: originY + band * pitch });
    }
  }
  const front = iso[FRAMES * BANDS - 1];
  return {
    width,
    height,
    iso,
    flat,
    center: { x: midX, y: midY },
    shadowIso: { cx: midX, cy: (iso[0].y + front.y) / 2 + 16, rx: width * 0.32, ry: 14 },
  };
}

export const LAYOUT = buildLayout();

export const DRAW_ORDER: { frame: number; band: number; index: number }[] = (() => {
  const order: { frame: number; band: number; index: number }[] = [];
  for (let frame = 0; frame < FRAMES; frame++) {
    for (let band = 0; band < BANDS; band++) {
      order.push({ frame, band, index: frame * BANDS + band });
    }
  }
  order.sort((a, b) => a.frame + a.band - (b.frame + b.band) || a.frame - b.frame);
  return order;
})();

const CENTER_U = ((FRAMES - 1) / 2) * STEP;
const CENTER_V = ((BANDS - 1) / 2) * STEP;

/** Screen position of a (possibly fractional) frame and band under the current view angle. */
export function gridPoint(frame: number, band: number): Point {
  const du = frame * STEP - CENTER_U;
  const dv = band * STEP - CENTER_V;
  const u = du * Math.cos(YAW) - dv * Math.sin(YAW);
  const v = du * Math.sin(YAW) + dv * Math.cos(YAW);
  return { x: LAYOUT.center.x + (u * BX.x + v * BY.x), y: LAYOUT.center.y + (u * BX.y + v * BY.y) };
}

let orderSignature = "";
export let ORDER_VERSION = 0;

/** Turns the iso view. Updates cell positions, column footprints and the back-to-front draw order. */
export function setYaw(yaw: number) {
  if (yaw === YAW) return;
  YAW = yaw;
  footprint = null;
  for (let frame = 0; frame < FRAMES; frame++) {
    for (let band = 0; band < BANDS; band++) {
      const point = gridPoint(frame, band);
      const slot = LAYOUT.iso[frame * BANDS + band];
      slot.x = point.x;
      slot.y = point.y;
    }
  }
  DRAW_ORDER.sort((a, b) => LAYOUT.iso[a.index].y - LAYOUT.iso[b.index].y || LAYOUT.iso[a.index].x - LAYOUT.iso[b.index].x);
  const signature = DRAW_ORDER.map((item) => item.index).join(",");
  if (signature !== orderSignature) {
    orderSignature = signature;
    ORDER_VERSION += 1;
  }
}
