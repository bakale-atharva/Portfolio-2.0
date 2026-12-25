import type { CSSProperties } from "react";
import { BRAND_BARS } from "@/components/datamatics/Marks";
import { createRandom } from "@/lib/world/layout";

const WIDTH = 1200;
const HEIGHT = 400;
/** One part of the skyline for each bar of the logo. */
const PARTS = BRAND_BARS.length;
const PART_WIDTH = WIDTH / PARTS;
/**
 * Where the logo stands at first, in the drawing's own units: below the
 * headline, or faintly behind it where there is no room below.
 */
const LOGO = { below: { size: 100, y: 280 }, behind: { size: 110, y: 20 } };

function buildSkyline() {
  const random = createRandom(11);
  const parts = BRAND_BARS.map(() => ({ outlines: "", bars: "" }));
  for (const { count, floor, tall } of [
    { count: 60, floor: 330, tall: 130 },
    { count: 34, floor: 400, tall: 250 },
  ]) {
    for (let i = 0; i < count; i++) {
      const width = Math.round((WIDTH / count) * (0.5 + random() * 0.4));
      const x = Math.round((i / count) * WIDTH);
      const top = Math.round(floor - tall * (0.25 + random() * 0.75));
      const part = parts[Math.floor((i / count) * PARTS)];
      part.outlines += `M${x} ${floor}V${top}H${x + width}V${floor}`;
      for (let bar = x + 4; bar < x + width - 2; bar += 4) {
        if (random() > 0.5) {
          part.bars += `M${bar} ${floor}V${Math.round(top + (floor - top) * random())}`;
        }
      }
    }
  }
  return parts;
}

const SKYLINE = buildSkyline();

/** Squeezes a part of the skyline into its bar of the logo. */
function insideLogo(part: number, logo: { size: number; y: number }) {
  const { x, y, w, h } = BRAND_BARS[part];
  const unit = logo.size / 20;
  const across = (w * unit) / PART_WIDTH;
  const down = (h * unit) / HEIGHT;
  const left = WIDTH / 2 + (x - 10) * unit - part * PART_WIDTH * across;
  const top = logo.y + y * unit;
  return `translate(${left.toFixed(2)}px, ${top.toFixed(2)}px) scale(${across.toFixed(4)}, ${down.toFixed(4)})`;
}

const FOLDED = BRAND_BARS.map(
  (_, part) =>
    ({
      "--below": insideLogo(part, LOGO.below),
      "--behind": insideLogo(part, LOGO.behind),
    }) as CSSProperties,
);

/**
 * The city as a drawing. Shown before, or instead of, the 3D version. On the
 * first visit it unfolds out of the logo, in CSS, so it never waits for code.
 */
export function CityStill() {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMax slice"
      className="city-still absolute inset-0 size-full text-foreground"
      fill="none"
      stroke="currentColor"
    >
      {SKYLINE.map(({ outlines, bars }, part) => (
        <g key={part} className="city-part" style={FOLDED[part]}>
          <path d={bars} opacity={0.3} />
          <path d={outlines} opacity={0.7} />
          <rect
            className="city-bar"
            x={part * PART_WIDTH}
            width={PART_WIDTH}
            height={HEIGHT}
            fill="currentColor"
            stroke="none"
            opacity={0}
          />
        </g>
      ))}
    </svg>
  );
}
