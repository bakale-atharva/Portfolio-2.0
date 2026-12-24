import type { Arms, Stop } from "./layout";
import { distanceToRoad } from "./layout";

export interface Pose {
  x: number;
  z: number;
  heading: number;
  /** Height above the ground, for hopping over towers. */
  lift: number;
}

export interface Route {
  /** Packed x, z, cumulative distance. */
  points: Float32Array;
  length: number;
  duration: number;
  /** Share of the route spent in the air. 0 when starting on a road. */
  airborne: number;
}

const STRIDE = 3;
const FLIGHT_HEIGHT = 92;
const CORNER = 22;

export function createPose(): Pose {
  return { x: 0, z: 0, heading: 0, lift: 0 };
}

/** Closest point on the centre lines of the road cross. */
function nearestRoadPoint(x: number, z: number, arms: Arms): [number, number] {
  const northSouth: [number, number] = [0, Math.max(-arms.north, Math.min(z, arms.south))];
  const eastWest: [number, number] = [Math.max(-arms.west, Math.min(x, arms.east)), 0];
  const toNorthSouth = Math.hypot(x - northSouth[0], z - northSouth[1]);
  const toEastWest = Math.hypot(x - eastWest[0], z - eastWest[1]);
  return toNorthSouth <= toEastWest ? northSouth : eastWest;
}

/**
 * Autopilot path: onto the road, along it, round the plaza corner if needed,
 * then square up to the stop.
 */
export function planRoute(
  from: { x: number; z: number; heading: number },
  to: Stop,
  arms: Arms,
): Route {
  const corners: [number, number][] = [[from.x, from.z]];
  const add = (x: number, z: number) => {
    const last = corners[corners.length - 1];
    if (Math.hypot(last[0] - x, last[1] - z) > 1) corners.push([x, z]);
  };

  const offRoad = distanceToRoad(from.x, from.z, arms) > 0;
  const [startX, startZ] = nearestRoadPoint(from.x, from.z, arms);
  add(startX, startZ);

  // Line up with the stop from a little way out, facing the way it faces.
  const runX = to.x - Math.sin(to.heading) * 12;
  const runZ = to.z + Math.cos(to.heading) * 12;
  const [endX, endZ] = nearestRoadPoint(runX, runZ, arms);
  const turnsCorner = startX !== 0 ? endX === 0 : endX !== 0;
  if (turnsCorner) add(0, 0);
  add(endX, endZ);
  add(runX, runZ);
  corners.push([to.x, to.z]);

  const path = roundCorners(corners);
  const points = new Float32Array(path.length * STRIDE);
  let length = 0;
  path.forEach(([x, z], i) => {
    if (i > 0) length += Math.hypot(x - path[i - 1][0], z - path[i - 1][1]);
    points.set([x, z, length], i * STRIDE);
  });

  const hop = Math.hypot(startX - from.x, startZ - from.z);
  return {
    points,
    length,
    duration: 1.4 + length / 46,
    airborne: offRoad && length > 0 ? Math.min((hop + 40) / length, 1) : 0,
  };
}

/** Replaces each corner with a short curve, so the camera never snaps. */
function roundCorners(corners: [number, number][]) {
  const path: [number, number][] = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const [ax, az] = corners[i - 1];
    const [bx, bz] = corners[i];
    const [cx, cz] = corners[i + 1];
    const before = Math.hypot(ax - bx, az - bz);
    const after = Math.hypot(cx - bx, cz - bz);
    const cut = Math.min(CORNER, before / 2, after / 2);
    const inX = bx + ((ax - bx) / before) * cut;
    const inZ = bz + ((az - bz) / before) * cut;
    const outX = bx + ((cx - bx) / after) * cut;
    const outZ = bz + ((cz - bz) / after) * cut;
    for (let step = 0; step <= 8; step++) {
      const t = step / 8;
      const a = (1 - t) * (1 - t);
      const b = 2 * t * (1 - t);
      const c = t * t;
      path.push([a * inX + b * bx + c * outX, a * inZ + b * bz + c * outZ]);
    }
  }
  path.push(corners[corners.length - 1]);
  return path;
}

function smooth(t: number) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Writes the pose at `progress` (0 to 1) into `out`, without allocating. */
export function sampleRoute(route: Route, progress: number, out: Pose): Pose {
  const { points, length } = route;
  const share = smooth(Math.max(0, Math.min(progress, 1)));
  const distance = share * length;
  const last = points.length / STRIDE - 1;

  let i = 1;
  while (i < last && points[i * STRIDE + 2] < distance) i++;
  // Skip zero-length pieces so the heading is always defined.
  while (i > 1 && points[i * STRIDE + 2] - points[(i - 1) * STRIDE + 2] < 1e-4) i--;

  const a = (i - 1) * STRIDE;
  const b = i * STRIDE;
  const span = points[b + 2] - points[a + 2];
  const t = span > 0 ? Math.max(0, Math.min((distance - points[a + 2]) / span, 1)) : 1;
  const dx = points[b] - points[a];
  const dz = points[b + 1] - points[a + 1];
  out.x = points[a] + dx * t;
  out.z = points[a + 1] + dz * t;
  if (span > 0) out.heading = Math.atan2(dx, -dz);
  out.lift =
    share < route.airborne
      ? Math.sin((share / route.airborne) * Math.PI) ** 0.6 * FLIGHT_HEIGHT
      : 0;
  return out;
}

export function nextStop(stops: Stop[], currentId: string | null): Stop {
  const index = Math.max(
    stops.findIndex((stop) => stop.id === currentId),
    0,
  );
  return stops[(index + 1) % stops.length];
}
