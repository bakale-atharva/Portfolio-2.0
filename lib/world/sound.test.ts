import { expect, it } from "vitest";
import { mixSound } from "./sound";

it("gets louder, higher and windier with speed", () => {
  const parked = mixSound({ rush: 0, swallow: 0 });
  const boosting = mixSound({ rush: 1, swallow: 0 });
  expect(parked.windGain).toBe(0);
  expect(parked.engineGain).toBeGreaterThan(0);
  for (const part of ["engineHz", "engineGain", "brightnessHz", "windGain"] as const) {
    expect(boosting[part]).toBeGreaterThan(parked[part]);
  }
});

it("leaves only the rumble inside the black hole, and never gets loud", () => {
  expect(mixSound({ rush: 1, swallow: 1 })).toMatchObject({
    engineGain: 0,
    windGain: 0,
  });
  for (const rush of [0, 0.5, 1]) {
    for (const swallow of [0, 0.5, 1]) {
      const mix = mixSound({ rush, swallow });
      const total = mix.engineGain * 3 + mix.windGain + mix.rumbleGain;
      expect(total).toBeLessThan(1);
      expect(mix.engineHz).toBeGreaterThan(20);
    }
  }
});
