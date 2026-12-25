import { expect, it } from "vitest";
import { nextSpeed } from "./motion";

it("follows the scroll speed without jumping, and comes to rest", () => {
  const first = nextSpeed(0, 16, 16, 1000);
  expect(first).toBeGreaterThan(0);
  expect(first).toBeLessThan(1);

  let speed = 0;
  for (let i = 0; i < 60; i++) speed = nextSpeed(speed, 16, 16, 1000);
  expect(speed).toBeCloseTo(1, 1);
  for (let i = 0; i < 60; i++) speed = nextSpeed(speed, 0, 16, 1000);
  expect(speed).toBe(0);
});

it("is negative going up, and ignores impossible readings", () => {
  expect(nextSpeed(0, -50, 16, 800)).toBeLessThan(0);
  expect(nextSpeed(0.4, 50, 0, 800)).toBe(0.4);
});
