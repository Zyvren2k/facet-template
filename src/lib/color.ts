import { MAX_LEVEL, clamp01 } from "./grid";

export type RGB = { r: number; g: number; b: number };

export type HeatStop = { t: number; color: RGB };

export type ShadeOpts = { shade: RGB; topMix: number; rightMix: number };

export function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

export function rgbHex(color: RGB) {
  const channel = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");
  return `#${channel(color.r)}${channel(color.g)}${channel(color.b)}`;
}

export function hexRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  return {
    r: Number.parseInt(h.slice(0, 2), 16),
    g: Number.parseInt(h.slice(2, 4), 16),
    b: Number.parseInt(h.slice(4, 6), 16),
  };
}

export function rampRgb(stops: HeatStop[], value: number): RGB {
  const t = clamp01(value / MAX_LEVEL);
  let upper = stops[stops.length - 1];
  let lower = stops[0];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i].t) {
      upper = stops[i];
      lower = stops[i - 1];
      break;
    }
  }
  const span = upper.t - lower.t || 1;
  return lerpRgb(lower.color, upper.color, (t - lower.t) / span);
}

function channelLin(channel: number) {
  const x = channel / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}

const luminance = (color: RGB) =>
  0.2126 * channelLin(color.r) + 0.7152 * channelLin(color.g) + 0.0722 * channelLin(color.b);

export function contrastRatio(a: RGB, b: RGB) {
  const left = luminance(a);
  const right = luminance(b);
  return (Math.max(left, right) + 0.05) / (Math.min(left, right) + 0.05);
}

const INK: RGB = { r: 31, g: 25, b: 21 };
const PAPER: RGB = { r: 255, g: 253, b: 249 };

export function readableOn(bg: RGB) {
  return contrastRatio(bg, INK) >= contrastRatio(bg, PAPER) ? rgbHex(INK) : rgbHex(PAPER);
}
