import type { Street } from "./layout";

/** The part of the craft that collisions change. */
export interface Body {
  x: number;
  z: number;
  vx: number;
  vz: number;
  /** Direction of the last push, for sliding and effects. */
  normalX: number;
  normalZ: number;
}

/**
 * Keeps a body between the kerbs, and stops it backing out of the south end.
 * Returns the speed lost to the impact.
 */
export function resolveCollision(street: Street, body: Body, radius: number) {
  const side = street.halfWidth - radius;
  const south = street.south - radius;
  let impact = 0;
  if (body.x < -side) {
    body.x = -side;
    impact = push(body, 1, 0);
  } else if (body.x > side) {
    body.x = side;
    impact = push(body, -1, 0);
  }
  if (body.z > south) {
    body.z = south;
    impact = Math.max(impact, push(body, 0, -1));
  }
  return impact;
}

/** Removes the velocity going into a surface and keeps the rest. */
function push(body: Body, nx: number, nz: number) {
  body.normalX = nx;
  body.normalZ = nz;
  const into = body.vx * nx + body.vz * nz;
  if (into >= 0) return 0;
  body.vx -= into * nx;
  body.vz -= into * nz;
  return -into;
}
