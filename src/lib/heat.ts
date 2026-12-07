import { rampRgb, rgbHex, type HeatStop } from "./color";
import { THEMES } from "./themes";

let stops: HeatStop[] = THEMES.amber.palette.stops;

export function setHeatStops(next: HeatStop[]) {
  stops = next;
}

export const heatRgb = (value: number) => rampRgb(stops, value);

export const heatHex = (value: number) => rgbHex(heatRgb(value));
