import { tipText } from "../lib/data";
import { heatHex } from "../lib/heat";
import type { Cell } from "../lib/grid";

export type TipAnchor = { cell: Cell; x: number; y: number };

const EDGE = 104;

export function anchorOf(cell: Cell, node: Element): TipAnchor {
  const rect = node.getBoundingClientRect();
  return { cell, x: rect.left + rect.width / 2, y: rect.top };
}

export function Tip({ tip }: { tip: TipAnchor }) {
  const text = tipText(tip.cell);
  const flip = tip.y < 112;
  return (
    <div
      className="tip"
      role="tooltip"
      style={{
        left: Math.min(Math.max(tip.x, EDGE), window.innerWidth - EDGE),
        top: tip.y,
        transform: flip ? "translate(-50%, 14px)" : "translate(-50%, calc(-100% - 12px))",
      }}
    >
      <p className="tip-when">{text.title}</p>
      <p className="tip-count"><i style={{ background: heatHex(text.value) }} aria-hidden="true" />{text.level}</p>
      <p className="tip-note">{text.note}</p>
    </div>
  );
}
