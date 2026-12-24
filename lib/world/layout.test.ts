import { describe, expect, it } from "vitest";
import {
  buildCity,
  MAX_TOWERS,
  PLAZA_RADIUS,
  ROAD_HALF_WIDTH,
  TOWER_STRIDE,
  type CityContent,
} from "./layout";

function content(projects: number, services = 4, groups = 5): CityContent {
  return {
    projects: Array.from({ length: projects }, (_, i) => ({
      slug: `p${i}`,
      title: `Project ${i}`,
    })),
    services: Array.from({ length: services }, (_, i) => ({
      id: `s${i}`,
      title: `Service ${i}`,
    })),
    skillGroups: Array.from({ length: groups }, (_, i) => ({
      category: `Group ${i}`,
      skills: Array.from({ length: 4 + i * 3 }, (_, j) => `skill ${j}`),
    })),
  };
}

describe.each([0, 1, 11, 50])("buildCity with %i projects", (count) => {
  const city = buildCity(content(count));

  it("gives every project a billboard and a stop", () => {
    expect(city.billboards).toHaveLength(count);
    expect(city.stops.filter((s) => s.kind === "project")).toHaveLength(count);
    expect(new Set(city.stops.map((s) => s.id)).size).toBe(city.stops.length);
  });

  it("has enough towers for the low tier and never exceeds the cap", () => {
    expect(city.towerCount).toBeGreaterThanOrEqual(600);
    expect(city.towerCount).toBeLessThanOrEqual(MAX_TOWERS);
    expect(city.towers).toHaveLength(city.towerCount * TOWER_STRIDE);
    expect(city.towers.every(Number.isFinite)).toBe(true);
  });

  it("keeps towers off roads, the plaza and every stop", () => {
    for (let i = 0; i < city.towerCount; i++) {
      const [x, z, w, d] = city.towers.subarray(i * TOWER_STRIDE);
      const gapX = Math.abs(x) - w / 2;
      const gapZ = Math.abs(z) - d / 2;
      const onNorthSouth =
        gapX < ROAD_HALF_WIDTH && z > -city.arms.north && z < city.arms.south;
      const onEastWest =
        gapZ < ROAD_HALF_WIDTH && x > -city.arms.west && x < city.arms.east;
      expect(onNorthSouth || onEastWest).toBe(false);
      expect(Math.hypot(Math.max(gapX, 0), Math.max(gapZ, 0))).toBeGreaterThan(
        PLAZA_RADIUS - 1,
      );
      for (const stop of city.stops) {
        const dx = Math.max(Math.abs(stop.x - x) - w / 2, 0);
        const dz = Math.max(Math.abs(stop.z - z) - d / 2, 0);
        expect(Math.hypot(dx, dz)).toBeGreaterThan(3);
      }
    }
  });

  it("puts everything inside the bounds", () => {
    for (const { x, z } of [...city.stops, ...city.billboards, ...city.gates]) {
      expect(x).toBeGreaterThan(city.bounds.minX);
      expect(x).toBeLessThan(city.bounds.maxX);
      expect(z).toBeGreaterThan(city.bounds.minZ);
      expect(z).toBeLessThan(city.bounds.maxZ);
    }
  });
});

describe("buildCity", () => {
  it("is the same city every time", () => {
    expect(buildCity(content(11)).towers).toEqual(buildCity(content(11)).towers);
  });

  it("handles a completely empty portfolio", () => {
    const city = buildCity({ projects: [], services: [], skillGroups: [] });
    expect(city.stops.map((s) => s.kind)).toEqual(["plaza", "contact"]);
    expect(city.towerCount).toBeGreaterThanOrEqual(600);
  });

  it("gives every skill a place in its group", () => {
    const input = content(3);
    const city = buildCity(input);
    const total = input.skillGroups.reduce((n, g) => n + g.skills.length, 0);
    expect(city.skillTowers).toHaveLength(total);
  });
});
