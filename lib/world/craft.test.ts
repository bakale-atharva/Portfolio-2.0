import { describe, expect, it } from "vitest";
import { createCollider } from "./collision";
import { BOOST_SPEED, createCraft, CRUISE_SPEED, stepCraft } from "./craft";

const bounds = { minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 };
const open = createCollider(new Float32Array(), 0, bounds);

function drive(
  input: { throttle: number; steer: number; boost: boolean },
  seconds: number,
  dt = 1 / 60,
  collider = open,
  craft = createCraft(),
) {
  for (let t = 0; t < seconds - 1e-9; t += dt) stepCraft(craft, input, dt, collider);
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

  it("never tunnels through a tower, even on a dropped frame at full boost", () => {
    // Thin wall across the road, 60 m ahead.
    const wall = createCollider(new Float32Array([0, -60, 40, 2.5, 20, 0]), 1, bounds);
    const craft = createCraft();
    craft.vz = -BOOST_SPEED;
    for (let i = 0; i < 30; i++) {
      stepCraft(craft, { throttle: 1, steer: 0, boost: true }, 0.1, wall);
      const inside = Math.abs(craft.x) < 20 && Math.abs(craft.z + 60) < 1.25;
      expect(inside).toBe(false);
      if (Math.abs(craft.x) < 20) expect(craft.z).toBeGreaterThan(-58.75);
    }
  });

  it("turns itself along a wall instead of getting stuck head-on", () => {
    const wall = createCollider(new Float32Array([0, -40, 80, 6, 20, 0]), 1, bounds);
    const craft = drive({ throttle: 1, steer: 0, boost: false }, 5, 1 / 60, wall);
    expect(Math.abs(craft.x)).toBeGreaterThan(15);
  });
});
