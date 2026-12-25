import { describe, expect, it } from "vitest";
import { sampleContent } from "./fixture";
import {
  BILLBOARD_WIDTH,
  buildCity,
  MAX_BILLBOARDS,
  MAX_TOWERS,
  pickCityContent,
  ROAD_HALF_WIDTH,
  TOWER_STRIDE,
} from "./layout";

describe.each([0, 1, 4, 50])("buildCity with %i projects", (count) => {
  const city = buildCity(sampleContent(count));
  const shown = Math.min(count, MAX_BILLBOARDS);

  it("has a billboard and a stop per project, then the black hole", () => {
    expect(city.billboards).toHaveLength(shown);
    expect(city.stops.map((stop) => stop.kind)).toEqual([
      ...Array(shown).fill("project"),
      "contact",
    ]);
    expect(new Set(city.stops.map((stop) => stop.id)).size).toBe(shown + 1);
  });

  it("puts everything in order along one street", () => {
    const along = city.stops.map((stop) => stop.z);
    expect(along).toEqual([...along].sort((a, b) => b - a));
    for (const { x, z } of city.billboards) {
      expect(z).toBeGreaterThan(city.blackHole.z + city.blackHole.radius + 50);
      // Driving straight down the middle goes through it.
      expect(Math.abs(x)).toBeLessThan(BILLBOARD_WIDTH / 2 - 2);
    }
  });

  it("has enough towers for the low tier and never exceeds the cap", () => {
    expect(city.towerCount).toBeGreaterThanOrEqual(600);
    expect(city.towerCount).toBeLessThanOrEqual(MAX_TOWERS);
    expect(city.towers).toHaveLength(city.towerCount * TOWER_STRIDE);
    expect(city.towers.every(Number.isFinite)).toBe(true);
  });

  it("keeps towers off the street, the billboards and the black hole", () => {
    const { blackHole, billboards } = city;
    const edge = Math.max(
      ROAD_HALF_WIDTH,
      ...billboards.map(({ x }) => Math.abs(x) + BILLBOARD_WIDTH / 2),
    );
    let inTheWay = 0;
    for (let i = 0; i < city.towerCount; i++) {
      const [x, z, w, d] = city.towers.subarray(i * TOWER_STRIDE);
      const nearX = Math.max(Math.abs(x) - w / 2, 0);
      const toHole = Math.hypot(nearX, Math.max(Math.abs(z - blackHole.z) - d / 2, 0));
      if (nearX < edge && z > blackHole.z) inTheWay++;
      if (toHole < blackHole.radius) inTheWay++;
    }
    expect(inTheWay).toBe(0);
  });

  it("lines both sides of the whole street, even on the low tier", () => {
    const near = { left: 0, right: 0 };
    let furthest = 0;
    for (let i = 0; i < 600; i++) {
      const [x, z] = city.towers.subarray(i * TOWER_STRIDE);
      if (Math.abs(x) < 40) near[x < 0 ? "left" : "right"]++;
      furthest = Math.min(furthest, z);
    }
    expect(near.left).toBeGreaterThan(100);
    expect(near.right).toBeGreaterThan(100);
    expect(furthest).toBeLessThan(city.blackHole.z + 60);
  });
});

describe("pickCityContent", () => {
  const pick = (projects: [string, string[]?][], caseStudySlugs?: string[]) =>
    pickCityContent({
      profile: { email: "" },
      services: [],
      caseStudySlugs,
      projects: projects.map(([slug, categories]) => ({ slug, categories })),
    } as unknown as Parameters<typeof pickCityContent>[0]).projects.map(
      ({ slug }) => slug,
    );

  it("shows case studies, topped up with featured projects", () => {
    const projects: [string, string[]?][] = [
      ["a"],
      ["b", ["Featured"]],
      ["c"],
      ["d", ["Convex", "featured"]],
      ["e", ["Featured"]],
      ["f", ["Featured"]],
    ];
    expect(pick(projects, ["c", "f"])).toEqual(["c", "f", "b", "d"]);
    expect(pick(projects)).toEqual(["b", "d", "e", "f"]);
    expect(pick(projects, ["a", "b", "c", "d", "e"])).toEqual(["a", "b", "c", "d"]);
  });

  it("uses any project rather than leave the street empty", () => {
    expect(pick([["a"], ["b", ["Featured"]]])).toEqual(["b", "a"]);
  });
});

describe("buildCity", () => {
  it("is the same city every time", () => {
    const content = sampleContent(4);
    expect(buildCity(content)).toEqual(buildCity(content));
  });
});
