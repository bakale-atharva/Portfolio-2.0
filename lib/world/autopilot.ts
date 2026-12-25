import { CRUISE_SPEED, type Craft, type CraftInput } from "./craft";
import type { Point, Stop } from "./layout";
import { turnBetween } from "./math";

/**
 * Drives the craft with the same controls a visitor has. It never moves the
 * craft directly, so taking over and arriving are always smooth.
 */
export interface Autopilot {
  /** Places to pass. The last one is the stop. */
  path: Point[];
  next: number;
}

/** Room to turn round before lining up with a stop that was passed. */
const TURN_ROOM = 46;
const ARRIVED = 1.2;

/** The stop after `lastStop`, back to the first after the last. */
export function nextStop(stops: Stop[], lastStop: string | null) {
  return stops[(stops.findIndex((stop) => stop.id === lastStop) + 1) % stops.length];
}

export function createAutopilot(craft: Point, stop: Stop): Autopilot {
  // Billboards are read facing north, so come back round if it's behind.
  const behind = craft.z < stop.z + ARRIVED;
  const path = behind
    ? [{ x: stop.x > 0 ? -7 : 7, z: stop.z + TURN_ROOM }, stop]
    : [stop];
  return { path, next: 0 };
}

/** Sets the controls for this frame. Returns true on arrival. */
export function steerAutopilot(
  pilot: Autopilot,
  craft: Craft,
  controls: CraftInput,
): boolean {
  const { path } = pilot;
  const last = path.length - 1;
  if (
    pilot.next < last &&
    Math.hypot(path[pilot.next].x - craft.x, path[pilot.next].z - craft.z) < 8
  ) {
    pilot.next++;
  }

  const target = path[pilot.next];
  const dx = target.x - craft.x;
  const dz = target.z - craft.z;
  const distance = Math.hypot(dx, dz);

  controls.boost = false;
  let reach = 1;
  if (pilot.next === last) {
    // Get in line early, so it parks facing straight up the street.
    reach = 0.5;
    const ahead = dx * Math.sin(craft.heading) - dz * Math.cos(craft.heading);
    if (distance < ARRIVED || (ahead <= 0 && distance < 10)) {
      controls.throttle = 0;
      controls.steer = 0;
      return true;
    }
  }

  const turn = turnBetween(craft.heading, Math.atan2(dx, -dz * reach));
  // Slow down to park, to turn round, and while facing the wrong way.
  let speed = Math.min(CRUISE_SPEED, 1 + distance);
  speed *= Math.max(0.22, 1 - Math.abs(turn) * 0.85);
  controls.steer = Math.max(-1, Math.min(turn * 2.2, 1));
  // Letting go of the throttle would roll on, past the stop.
  const excess = craft.speed - speed;
  controls.throttle =
    excess > 1 ? Math.max(-1, -excess * 0.25) : speed / CRUISE_SPEED;
  return false;
}
