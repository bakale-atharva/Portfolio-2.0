import { describe, expect, it } from "vitest";
import { createCollider, resolveCollision } from "./collision";
import { createCraft } from "./craft";

const bounds = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
// One 10 x 10 tower at (20, 0).
const towers = new Float32Array([20, 0, 10, 10, 30, 0.5]);

function craftAt(x: number, z: number, vx = 0, vz = 0) {
  return Object.assign(createCraft(), { x, z, vx, vz });
}

describe("resolveCollision", () => {
  const collider = createCollider(towers, 1, bounds);

  it("leaves a craft alone in open space", () => {
    const craft = craftAt(0, 0, 10, 0);
    expect(resolveCollision(collider, craft, 1.6)).toBe(0);
    expect(craft.x).toBe(0);
    expect(craft.vx).toBe(10);
  });

  it("pushes out of a wall and slides along it", () => {
    const craft = craftAt(14, 2, 30, 12);
    const impact = resolveCollision(collider, craft, 1.6);
    expect(impact).toBeCloseTo(30);
    expect(craft.x).toBeCloseTo(15 - 1.6);
    expect(craft.vx).toBeCloseTo(0);
    expect(craft.vz).toBeCloseTo(12);
  });

  it("escapes from inside a tower", () => {
    const craft = craftAt(16, 0);
    resolveCollision(collider, craft, 1.6);
    expect(craft.x).toBeLessThanOrEqual(15 - 1.6 + 1e-6);
  });

  it("keeps the craft inside the city", () => {
    const craft = craftAt(120, -130, 40, -40);
    resolveCollision(collider, craft, 1.6);
    expect(craft.x).toBeCloseTo(98.4);
    expect(craft.z).toBeCloseTo(-98.4);
    expect(craft.vx).toBeCloseTo(0);
    expect(craft.vz).toBeCloseTo(0);
  });

  it("ignores towers that are not drawn", () => {
    const empty = createCollider(towers, 0, bounds);
    expect(resolveCollision(empty, craftAt(18, 0, 5, 0), 1.6)).toBe(0);
  });
});
