// The studio round the flower: its wall colour at each point of the journey, and where the flower rests on each page.
const ROOM: readonly [number, string][] = [
  [-1, "#060707"],
  [0, "#0d1010"],
  [0.3, "#0b0405"],
  [0.75, "#03060f"],
  [1.2, "#15120f"],
  [2.3, "#1b1614"],
  [3.4, "#120605"],
  [4.3, "#1a1613"],
  [5.3, "#07090a"],
  [5.9, "#07090a"],
  [6.5, "#EEF2F1"],
];

export const sat = (x: number) => Math.min(1, Math.max(0, x));
export const ramp = (a: number, b: number, x: number) => {
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hex = (c: string) =>
  [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

export function roomAt(g: number): string {
  let i = 0;
  while (i < ROOM.length - 2 && g > ROOM[i + 1][0]) i++;
  const t = sat((g - ROOM[i][0]) / (ROOM[i + 1][0] - ROOM[i][0]));
  const a = hex(ROOM[i][1]);
  const b = hex(ROOM[i + 1][1]);
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(",")})`;
}

// How far through its scene each treatment rests on the list and its own page.
// LED light and the light pulse avoid 0.5: it falls between the two colours, and in the middle of a flash.
export const REST: readonly number[] = [0.3, 0.5, 0.59, 0.5, 0.5, 0.5];
