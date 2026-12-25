import { describe, expect, it } from "vitest";
import { combineInput, createInput, JOYSTICK_RADIUS, readJoystick } from "./input";

describe("combineInput", () => {
  it("reads arrows and WASD", () => {
    const input = createInput();
    input.keys.add("KeyW").add("ArrowRight");
    expect(combineInput(input, 0)).toMatchObject({ throttle: 1, steer: 1, boost: false });
    input.keys.add("KeyA");
    expect(combineInput(input, 0).steer).toBe(0);
  });

  it("accelerates by itself while a finger steers", () => {
    const input = createInput();
    input.stick.active = true;
    expect(combineInput(input, 0).throttle).toBe(1);
    input.stick.active = false;
    expect(combineInput(input, 0).throttle).toBe(0);
  });

  it("keeps boosting for a moment after a tap", () => {
    const input = createInput();
    input.boostUntil = 5;
    expect(combineInput(input, 4.9).boost).toBe(true);
    expect(combineInput(input, 5.1).boost).toBe(false);
  });
});

describe("readJoystick", () => {
  it("has a dead zone, a limit, and reverse when pulled down", () => {
    const stick = createInput().stick;
    readJoystick(stick, 3, 0);
    expect(stick.steer).toBe(0);
    readJoystick(stick, JOYSTICK_RADIUS * 4, 0);
    expect(stick.steer).toBe(1);
    expect(stick.throttle).toBe(1);
    readJoystick(stick, 0, JOYSTICK_RADIUS);
    expect(stick.throttle).toBe(-1);
    readJoystick(stick, -JOYSTICK_RADIUS / 2, -5);
    expect(stick.steer).toBeLessThan(0);
    expect(stick.steer).toBeGreaterThan(-0.6);
  });
});
