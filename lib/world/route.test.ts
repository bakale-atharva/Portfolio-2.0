import { describe, expect, it } from "vitest";
import { buildCity, distanceToRoad, PLAZA_RADIUS } from "./layout";
import { createPose, nextStop, planRoute, sampleRoute } from "./route";

const city = buildCity({
  projects: Array.from({ length: 11 }, (_, i) => ({ slug: `p${i}`, title: `P${i}` })),
  services: [
    { id: "a", title: "A" },
    { id: "b", title: "B" },
  ],
  skillGroups: [{ category: "Web", skills: ["one", "two"] }],
});

function walk(route: ReturnType<typeof planRoute>) {
  const poses = [];
  for (let i = 0; i <= 200; i++) {
    poses.push({ ...sampleRoute(route, i / 200, createPose()) });
  }
  return poses;
}

describe("planRoute", () => {
  it("joins every pair of stops along the roads", () => {
    for (const from of city.stops) {
      for (const to of city.stops) {
        const route = planRoute(from, to, city.arms);
        const poses = walk(route);
        const end = poses[poses.length - 1];
        expect(Math.hypot(end.x - to.x, end.z - to.z)).toBeLessThan(0.01);
        expect(Math.cos(end.heading - to.heading)).toBeCloseTo(1, 3);
        for (const pose of poses) {
          const onRoad = distanceToRoad(pose.x, pose.z, city.arms) < 0.01;
          const inPlaza = Math.hypot(pose.x, pose.z) < PLAZA_RADIUS;
          expect(onRoad || inPlaza).toBe(true);
          expect(pose.lift).toBeCloseTo(0);
        }
      }
    }
  });

  it("flies over the towers when starting off the road", () => {
    const route = planRoute({ x: 70, z: -120, heading: 1 }, city.stops[1], city.arms);
    expect(Math.max(...walk(route).map((p) => p.lift))).toBeGreaterThan(80);
    expect(sampleRoute(route, 0, createPose()).lift).toBe(0);
    expect(sampleRoute(route, 1, createPose()).lift).toBe(0);
  });

  it("copes with a craft already at the stop", () => {
    const route = planRoute(city.stops[0], city.stops[0], city.arms);
    expect(Number.isFinite(sampleRoute(route, 0.5, createPose()).x)).toBe(true);
    expect(route.duration).toBeGreaterThan(0);
  });
});

describe("nextStop", () => {
  it("visits every stop in order and wraps", () => {
    expect(nextStop(city.stops, null)).toBe(city.stops[1]);
    expect(nextStop(city.stops, city.stops[1].id)).toBe(city.stops[2]);
    expect(nextStop(city.stops, city.stops.at(-1)!.id)).toBe(city.stops[0]);
  });
});
