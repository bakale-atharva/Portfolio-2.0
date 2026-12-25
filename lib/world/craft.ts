import { type Body, resolveCollision } from "./collision";
import type { Street } from "./layout";
import { damp, turnBetween } from "./math";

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

/** Angles larger than this are on purpose. */
const LANE_ASSIST = 0.3;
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

/**
 * Advances the craft in place. Long frames are split so it moves less than its
 * own radius per step and cannot jump over a kerb.
 */
export function stepCraft(
  craft: Craft,
  input: CraftInput,
  dt: number,
  street: Street,
) {
  const frame = Math.min(dt, MAX_FRAME);
  if (frame <= 0) return;
  const steps = Math.ceil(frame / MAX_STEP);
  for (let i = 0; i < steps; i++) advance(craft, input, frame / steps, street);
}

function advance(craft: Craft, input: CraftInput, h: number, street: Street) {
  const throttle = input.boost ? 1 : input.throttle;

  craft.steer = damp(craft.steer, input.steer, 9, h);
  // Tighter at low speed, calmer at high speed, and nothing when parked.
  const pace = Math.abs(craft.speed);
  const turnRate = 2.5 - 1.1 * Math.min(pace / BOOST_SPEED, 1);
  const grip = Math.max(-1, Math.min(craft.speed / 9, 1));
  craft.heading += craft.steer * turnRate * grip * h;

  if (input.steer === 0 && throttle > 0) {
    // Hands off: ease a slight angle back to straight along the street.
    const lane = Math.cos(craft.heading) > 0 ? 0 : Math.PI;
    const off = turnBetween(craft.heading, lane);
    if (Math.abs(off) < LANE_ASSIST) craft.heading += off * (1 - Math.exp(-1.2 * h));
  }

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
  const impact = resolveCollision(street, craft, CRAFT_RADIUS);
  craft.impact = Math.max(damp(craft.impact, 0, 5, h), impact);

  // Close to a kerb and not steering away: turn along the street, slightly
  // inwards, so nobody gets stuck. North is the way on, unless the craft is
  // clearly heading back.
  const inwards = -Math.sign(craft.x);
  const atKerb = Math.abs(craft.x) > street.halfWidth - CRAFT_RADIUS - 0.4;
  const atEnd = craft.normalZ !== 0;
  if (throttle > 0 && (atEnd || (atKerb && forwardX * inwards < 0.08))) {
    const back = forwardZ > 0.5 && !atEnd;
    const lean = atKerb ? inwards * 0.1 : 0;
    const turn = turnBetween(craft.heading, back ? Math.PI - lean : lean);
    craft.heading += Math.max(-1, Math.min(turn * 4, 1)) * 3.2 * h;
  }

  craft.speed =
    craft.vx * Math.sin(craft.heading) - craft.vz * Math.cos(craft.heading);
}
