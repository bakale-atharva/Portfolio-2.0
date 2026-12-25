import { describe, expect, it } from "vitest";
import { BOOST_SPEED, CRAFT_RADIUS, createCraft, CRUISE_SPEED, stepCraft } from "./craft";

const open = { halfWidth: Infinity, south: Infinity };
const street = { halfWidth: 13, south: 20 };

function drive(
  input: { throttle: number; steer: number; boost: boolean },
  seconds: number,
  dt = 1 / 60,
  kerbs = open,
  craft = createCraft(),
) {
  for (let t = 0; t < seconds - 1e-9; t += dt) stepCraft(craft, input, dt, kerbs);
  return craft;
}

describe("stepCraft", () => {
  it("stays put without input", () => {
    const craft = drive({ throttle: 0, steer: 0, boost: false }, 2);
    expect([craft.x, craft.z, craft.heading]).toEqual([0, 0, 0]);
  });

  it("drives north and settles at cruise speed", () => {
    const craft = drive({ throttle: 1, steer: 0, boost: false }, 6);
    expect(craft.z).toBeLessThan(-50);
    expect(craft.x).toBeCloseTo(0);
    expect(craft.speed).toBeCloseTo(CRUISE_SPEED, 0);
  });

  it("boosts past cruise speed, even with no throttle", () => {
    const craft = drive({ throttle: 0, steer: 0, boost: true }, 6);
    expect(craft.speed).toBeGreaterThan(CRUISE_SPEED * 1.4);
    expect(craft.speed).toBeLessThanOrEqual(BOOST_SPEED + 0.01);
  });

  it("steers right towards +x and reverses steering when backing up", () => {
    const forward = drive({ throttle: 1, steer: 1, boost: false }, 0.8);
    expect(forward.heading).toBeGreaterThan(0.2);
    expect(forward.x).toBeGreaterThan(0);
    const back = drive({ throttle: -1, steer: 1, boost: false }, 1.5);
    expect(back.speed).toBeLessThan(0);
    expect(back.heading).toBeLessThan(0);
  });

  it("straightens a slight angle when nobody steers, but not a real turn", () => {
    const ahead = { throttle: 1, steer: 0, boost: false };
    const slight = drive(ahead, 4, 1 / 60, open, { ...createCraft(), heading: 0.2 });
    expect(Math.abs(slight.heading)).toBeLessThan(0.01);
    const turned = drive(ahead, 4, 1 / 60, open, { ...createCraft(), heading: 0.8 });
    expect(turned.heading).toBe(0.8);
  });

  it("glides to a stop", () => {
    const moving = drive({ throttle: 1, steer: 0, boost: false }, 3);
    const stopped = drive({ throttle: 0, steer: 0, boost: false }, 8, 1 / 60, open, moving);
    expect(Math.abs(stopped.speed)).toBeLessThan(0.2);
  });

  it("feels the same at 30 and 120 frames a second", () => {
    const input = { throttle: 1, steer: 0.4, boost: false };
    const slow = drive(input, 3, 1 / 30);
    const fast = drive(input, 3, 1 / 120);
    expect(Math.hypot(slow.x - fast.x, slow.z - fast.z)).toBeLessThan(0.5);
    expect(slow.heading).toBeCloseTo(fast.heading, 2);
  });

  it("never jumps a kerb, even on a dropped frame at full boost", () => {
    const craft = Object.assign(createCraft(), { heading: Math.PI / 2, vx: BOOST_SPEED });
    for (let i = 0; i < 30; i++) {
      stepCraft(craft, { throttle: 1, steer: 0, boost: true }, 0.1, street);
      expect(Math.abs(craft.x)).toBeLessThan(street.halfWidth);
    }
  });

  it("turns itself along a kerb instead of getting stuck against it", () => {
    for (const heading of [Math.PI / 2, -Math.PI / 2, 1.2, 2]) {
      const craft = Object.assign(createCraft(), { heading });
      drive({ throttle: 1, steer: 0, boost: false }, 6, 1 / 60, street, craft);
      expect(Math.abs(craft.speed)).toBeGreaterThan(CRUISE_SPEED * 0.6);
      // It has let go of the kerb rather than grinding along it.
      expect(Math.abs(craft.x)).toBeLessThan(street.halfWidth - CRAFT_RADIUS - 0.5);
    }
  });
});
