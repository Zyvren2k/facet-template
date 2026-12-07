import { contrastRatio, hexRgb, rampRgb } from "../src/lib/color.ts";
import { THEMES, THEME_ORDER } from "../src/lib/themes.ts";

const palettes = THEME_ORDER.map((id) => [id, THEMES[id].palette] as const);

let failed = 0;

for (const [name, palette] of palettes) {
  const card = hexRgb(palette.card);
  const stage = hexRgb(palette.stage);
  const checks: [string, ReturnType<typeof hexRgb>, ReturnType<typeof hexRgb>, number][] = [
    ["ink on card", hexRgb(palette.ink), card, 4.5],
    ["quiet on card", hexRgb(palette.quiet), card, 4.5],
    ["ink on stage", hexRgb(palette.ink), stage, 4.5],
    ["quiet on stage", hexRgb(palette.quiet), stage, 4.5],
    ["hottest on card", rampRgb(palette.stops, 12), card, 3],
    ["hottest on stage", rampRgb(palette.stops, 12), stage, 3],
  ];
  for (const [label, color, ground, minimum] of checks) {
    const ratio = contrastRatio(color, ground);
    const ok = ratio + 1e-6 >= minimum;
    if (!ok) failed += 1;
    console.log(`${ok ? "ok  " : "FAIL"} ${name} ${label} ${ratio.toFixed(2)}:1 (min ${minimum})`);
  }
}

if (failed > 0) {
  console.error(`${failed} contrast check(s) failed`);
  process.exit(1);
}
