import type { Bounds } from "./layout";
import { TOWER_STRIDE } from "./layout";

const CELL = 16;
/** Largest body radius the grid supports. */
const REACH = 3;

export interface Collider {
  towers: Float32Array;
  bounds: Bounds;
  columns: number;
  cells: (number[] | undefined)[];
}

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

/** Grid lookup over the first `count` towers, so only drawn towers are solid. */
export function createCollider(
  towers: Float32Array,
  count: number,
  bounds: Bounds,
): Collider {
  const columns = Math.ceil((bounds.maxX - bounds.minX) / CELL) + 1;
  const cells: (number[] | undefined)[] = [];
  for (let i = 0; i < count; i++) {
    const at = i * TOWER_STRIDE;
    const halfW = towers[at + 2] / 2 + REACH;
    const halfD = towers[at + 3] / 2 + REACH;
    const x = towers[at] - bounds.minX;
    const z = towers[at + 1] - bounds.minZ;
    for (let row = Math.floor((z - halfD) / CELL); row <= (z + halfD) / CELL; row++) {
      for (let col = Math.floor((x - halfW) / CELL); col <= (x + halfW) / CELL; col++) {
        if (row < 0 || col < 0 || col >= columns) continue;
        (cells[row * columns + col] ??= []).push(at);
      }
    }
  }
  return { towers, bounds, columns, cells };
}

/** Moves a body out of towers and walls. Returns the speed lost to impact. */
export function resolveCollision(collider: Collider, body: Body, radius: number) {
  const { towers, bounds, columns, cells } = collider;
  let impact = 0;

  if (body.x < bounds.minX + radius) {
    body.x = bounds.minX + radius;
    impact = Math.max(impact, push(body, 1, 0));
  } else if (body.x > bounds.maxX - radius) {
    body.x = bounds.maxX - radius;
    impact = Math.max(impact, push(body, -1, 0));
  }
  if (body.z < bounds.minZ + radius) {
    body.z = bounds.minZ + radius;
    impact = Math.max(impact, push(body, 0, 1));
  } else if (body.z > bounds.maxZ - radius) {
    body.z = bounds.maxZ - radius;
    impact = Math.max(impact, push(body, 0, -1));
  }

  const column = Math.floor((body.x - bounds.minX) / CELL);
  const row = Math.floor((body.z - bounds.minZ) / CELL);
  const nearby = cells[row * columns + column];
  if (!nearby) return impact;

  for (let i = 0; i < nearby.length; i++) {
    const at = nearby[i];
    const dx = body.x - towers[at];
    const dz = body.z - towers[at + 1];
    const halfW = towers[at + 2] / 2;
    const halfD = towers[at + 3] / 2;
    const outX = Math.abs(dx) - halfW;
    const outZ = Math.abs(dz) - halfD;
    if (outX >= radius || outZ >= radius) continue;

    if (outX > 0 && outZ > 0) {
      // Rounded corner.
      const distance = Math.hypot(outX, outZ);
      if (distance >= radius) continue;
      const nx = (Math.sign(dx) * outX) / distance;
      const nz = (Math.sign(dz) * outZ) / distance;
      body.x += nx * (radius - distance);
      body.z += nz * (radius - distance);
      impact = Math.max(impact, push(body, nx, nz));
    } else if (outX > outZ) {
      const nx = dx < 0 ? -1 : 1;
      body.x = towers[at] + nx * (halfW + radius);
      impact = Math.max(impact, push(body, nx, 0));
    } else {
      const nz = dz < 0 ? -1 : 1;
      body.z = towers[at + 1] + nz * (halfD + radius);
      impact = Math.max(impact, push(body, 0, nz));
    }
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
