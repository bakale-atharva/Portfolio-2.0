import type { CraftInput } from "./craft";

/** Pixels from the first touch to full deflection. */
export const JOYSTICK_RADIUS = 56;
/** Seconds of boost from one tap, so a single thumb can boost then steer. */
export const BOOST_TAP_SECONDS = 1.8;

const DEAD_ZONE = 0.12;

export interface Stick {
  active: boolean;
  steer: number;
  throttle: number;
}

export interface WorldInput {
  /** `KeyboardEvent.code` values, so layouts other than QWERTY still work. */
  keys: Set<string>;
  stick: Stick;
  boostHeld: boolean;
  /** World clock time when a tapped boost ends. */
  boostUntil: number;
  /** Reused result, so reading input never allocates. */
  result: CraftInput;
}

export const DRIVE_KEYS: ReadonlySet<string> = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ShiftLeft",
  "ShiftRight",
  "Space",
]);

export function createInput(): WorldInput {
  return {
    keys: new Set(),
    stick: { active: false, steer: 0, throttle: 1 },
    boostHeld: false,
    boostUntil: 0,
    result: { throttle: 0, steer: 0, boost: false },
  };
}

export function resetInput(input: WorldInput) {
  input.keys.clear();
  input.stick.active = false;
  input.stick.steer = 0;
  input.stick.throttle = 1;
  input.boostHeld = false;
  input.boostUntil = 0;
}

/** Offset in pixels from where the finger first landed. */
export function readJoystick(stick: Stick, dx: number, dy: number) {
  const x = Math.max(-1, Math.min(dx / JOYSTICK_RADIUS, 1));
  const size = Math.max(0, Math.abs(x) - DEAD_ZONE) / (1 - DEAD_ZONE);
  // Gentle near the centre, full lock at the edge.
  stick.steer = Math.sign(x) * size ** 1.4 || 0;
  const pulledBack = dy > JOYSTICK_RADIUS * 0.7 && dy > Math.abs(dx);
  stick.throttle = pulledBack ? -1 : 1;
}

export function combineInput(input: WorldInput, now: number): CraftInput {
  const { keys, stick, result } = input;
  const held = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);

  const throttle =
    held("KeyW", "ArrowUp") -
    held("KeyS", "ArrowDown") +
    (stick.active ? stick.throttle : 0);
  const steer =
    held("KeyD", "ArrowRight") -
    held("KeyA", "ArrowLeft") +
    (stick.active ? stick.steer : 0);

  result.throttle = Math.max(-1, Math.min(throttle, 1));
  result.steer = Math.max(-1, Math.min(steer, 1));
  result.boost =
    input.boostHeld ||
    now < input.boostUntil ||
    keys.has("Space") ||
    keys.has("ShiftLeft") ||
    keys.has("ShiftRight");
  return result;
}
