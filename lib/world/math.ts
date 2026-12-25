/** Frame-rate independent smoothing. */
export function damp(from: number, to: number, rate: number, dt: number) {
  return to + (from - to) * Math.exp(-rate * dt);
}

/** Shortest signed turn between two headings. */
export function turnBetween(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
