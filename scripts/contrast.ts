import { contrastRatio, hexRgb, rampRgb } from "../src/lib/color.ts";
import { THEMES, THEME_ORDER } from "../src/lib/themes.ts";

const palettes = THEME_ORDER.map((id) => [id, THEMES[id].palette] as const);

let failed = 0;

for (const [name, palette] of palettes) {
  const card = hexRgb(palette.card);
  const checks: [string, ReturnType<typeof hexRgb>, number][] = [
    ["ink", hexRgb(palette.ink), 4.5],
    ["quiet", hexRgb(palette.quiet), 4.5],
    ["hottest", rampRgb(palette.stops, 12), 3],
  ];
  for (const [label, color, minimum] of checks) {
    const ratio = contrastRatio(color, card);
    const ok = ratio + 1e-6 >= minimum;
    if (!ok) failed += 1;
    console.log(`${ok ? "ok  " : "FAIL"} ${name} ${label} ${ratio.toFixed(2)}:1 (min ${minimum})`);
  }
}

if (failed > 0) {
  console.error(`${failed} contrast check(s) failed`);
  process.exit(1);
}
