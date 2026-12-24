import { type Body, type Collider, resolveCollision } from "./collision";

export interface CraftInput {
  /** -1 brakes and reverses, 1 is full ahead. */
  throttle: number;
  /** -1 is left, 1 is right. */
  steer: number;
  boost: boolean;
}

export interface Craft extends Body {
  heading: number;
  /** Speed along the heading. Negative when reversing. */
  speed: number;
  /** Smoothed steering, also used to bank the model. */
  steer: number;
  /** Speed lost in the last collision, decays to 0. */
  impact: number;
}

export const CRUISE_SPEED = 38;
export const BOOST_SPEED = 78;
export const CRAFT_RADIUS = 1.7;

const REVERSE_SPEED = 14;
const MAX_STEP = 1 / 120;
const MAX_FRAME = 0.1;

export function createCraft(): Craft {
  return {
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    normalX: 0,
    normalZ: 0,
    heading: 0,
    speed: 0,
    steer: 0,
    impact: 0,
  };
}

/** Frame-rate independent smoothing. */
export function damp(from: number, to: number, rate: number, dt: number) {
  return to + (from - to) * Math.exp(-rate * dt);
}

/**
 * Advances the craft in place. Long frames are split so it moves less than its
 * own radius per step and cannot pass through a tower.
 */
export function stepCraft(
  craft: Craft,
  input: CraftInput,
  dt: number,
  collider: Collider,
) {
  const frame = Math.min(dt, MAX_FRAME);
  if (frame <= 0) return;
  const steps = Math.ceil(frame / MAX_STEP);
  for (let i = 0; i < steps; i++) advance(craft, input, frame / steps, collider);
}

function advance(craft: Craft, input: CraftInput, h: number, collider: Collider) {
  const throttle = input.boost ? 1 : input.throttle;

  craft.steer = damp(craft.steer, input.steer, 9, h);
  // Tighter at low speed, calmer at high speed, and nothing when parked.
  const pace = Math.abs(craft.speed);
  const turnRate = 2.5 - 1.1 * Math.min(pace / BOOST_SPEED, 1);
  const grip = Math.max(-1, Math.min(craft.speed / 9, 1));
  craft.heading += craft.steer * turnRate * grip * h;

  const forwardX = Math.sin(craft.heading);
  const forwardZ = -Math.cos(craft.heading);
  const rightX = -forwardZ;
  const rightZ = forwardX;

  let along = craft.vx * forwardX + craft.vz * forwardZ;
  let across = craft.vx * rightX + craft.vz * rightZ;

  let target = 0;
  let rate = 0.95;
  if (throttle > 0) {
    target = input.boost ? BOOST_SPEED : CRUISE_SPEED * throttle;
    rate = input.boost ? 1.5 : 1.7;
  } else if (throttle < 0) {
    target = REVERSE_SPEED * throttle;
    rate = along > 0 ? 3 : 1.8;
  }
  along = damp(along, target, rate, h);
  // Sideways grip. Looser under boost, so fast corners drift.
  across = damp(across, 0, input.boost ? 3.2 : 5, h);

  craft.vx = forwardX * along + rightX * across;
  craft.vz = forwardZ * along + rightZ * across;
  craft.x += craft.vx * h;
  craft.z += craft.vz * h;

  craft.normalX = 0;
  craft.normalZ = 0;
  const impact = resolveCollision(collider, craft, CRAFT_RADIUS);
  craft.impact = Math.max(damp(craft.impact, 0, 5, h), impact);

  // Nose into a wall: turn along it, so nobody gets stuck.
  const facing = forwardX * craft.normalX + forwardZ * craft.normalZ;
  if (facing < -0.15 && throttle > 0) {
    const side = forwardX * craft.normalZ - forwardZ * craft.normalX;
    craft.heading += (side > 0 ? 1 : -1) * -facing * 3.2 * h;
  }

  craft.speed =
    craft.vx * Math.sin(craft.heading) - craft.vz * Math.cos(craft.heading);
}
