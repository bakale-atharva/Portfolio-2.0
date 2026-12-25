import { describe, expect, it } from "vitest";
import { resolveCollision } from "./collision";
import { createCraft } from "./craft";

const street = { halfWidth: 13, south: 20 };

function craftAt(x: number, z: number, vx = 0, vz = 0) {
  return Object.assign(createCraft(), { x, z, vx, vz });
}

describe("resolveCollision", () => {
  it("leaves a craft on the street alone", () => {
    const craft = craftAt(5, -300, 10, -30);
    expect(resolveCollision(street, craft, 1.5)).toBe(0);
    expect(craft).toMatchObject({ x: 5, z: -300, vx: 10, vz: -30 });
  });

  it.each([-1, 1])("slides along the kerb on side %i", (side) => {
    const craft = craftAt(side * 14, -50, side * 30, -12);
    expect(resolveCollision(street, craft, 1.5)).toBeCloseTo(30);
    expect(craft.x).toBeCloseTo(side * 11.5);
    expect(craft.vx).toBeCloseTo(0);
    expect(craft.vz).toBeCloseTo(-12);
  });

  it("holds the craft in the south corner", () => {
    const craft = craftAt(20, 40, 25, 25);
    resolveCollision(street, craft, 1.5);
    expect(craft).toMatchObject({ x: 11.5, z: 18.5, vx: 0, vz: 0 });
  });

  it("never blocks the way north", () => {
    const craft = craftAt(0, -5000, 0, -78);
    expect(resolveCollision(street, craft, 1.5)).toBe(0);
  });
});
