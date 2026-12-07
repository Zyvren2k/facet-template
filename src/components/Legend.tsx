import { copy } from "../copy";
import { heatHex } from "../lib/heat";
import { LEGEND_STEPS } from "../lib/grid";

export function Legend() {
  return (
    <div className="legend" aria-hidden="true">
      <span>0</span>
      {LEGEND_STEPS.map((value) => <i key={value} style={{ background: heatHex(value) }} />)}
      <span>{copy.legendMax}</span>
    </div>
  );
}
