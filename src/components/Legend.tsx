import type { CSSProperties } from "react";
import { copy } from "../copy";
import { heatHex } from "../lib/heat";
import { LEGEND_STEPS, MAX_LEVEL } from "../lib/grid";

export function Legend({ sized = false }: { sized?: boolean }) {
  return (
    <div className="legend" aria-hidden="true">
      <span>0</span>
      {LEGEND_STEPS.map((value) => (
        <i
          key={value}
          className={sized ? "sized" : undefined}
          style={{ background: heatHex(value), "--lv": value / MAX_LEVEL } as CSSProperties}
        />
      ))}
      <span>{copy.legendMax}</span>
    </div>
  );
}
