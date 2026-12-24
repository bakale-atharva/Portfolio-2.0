import { createRandom } from "@/lib/world/layout";

const WIDTH = 1200;
const HEIGHT = 400;

function buildSkyline() {
  const random = createRandom(11);
  let outlines = "";
  let bars = "";
  for (const { count, floor, tall } of [
    { count: 60, floor: 330, tall: 130 },
    { count: 34, floor: 400, tall: 250 },
  ]) {
    for (let i = 0; i < count; i++) {
      const width = Math.round((WIDTH / count) * (0.5 + random() * 0.4));
      const x = Math.round((i / count) * WIDTH);
      const top = Math.round(floor - tall * (0.25 + random() * 0.75));
      outlines += `M${x} ${floor}V${top}H${x + width}V${floor}`;
      for (let bar = x + 4; bar < x + width - 2; bar += 4) {
        if (random() > 0.5) {
          bars += `M${bar} ${floor}V${Math.round(top + (floor - top) * random())}`;
        }
      }
    }
  }
  return { outlines, bars };
}

const SKYLINE = buildSkyline();

/** The city as a drawing. Shown before, or instead of, the 3D version. */
export function CityStill() {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 size-full text-foreground"
      fill="none"
      stroke="currentColor"
    >
      <path d={SKYLINE.bars} opacity={0.3} />
      <path d={SKYLINE.outlines} opacity={0.7} />
    </svg>
  );
}
