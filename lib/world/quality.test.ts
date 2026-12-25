import { describe, expect, it } from "vitest";
import {
  chooseMode,
  chooseTier,
  stepDown,
  TIERS,
  type DeviceHints,
} from "./quality";

const desktop: DeviceHints = {
  webgl2: true,
  software: false,
  coarsePointer: false,
  cores: 10,
  memory: 8,
  saveData: false,
  reducedMotion: false,
};

describe("chooseTier", () => {
  it("matches the device", () => {
    expect(chooseTier(desktop)).toBe("high");
    expect(chooseTier({ ...desktop, memory: undefined })).toBe("high");
    expect(chooseTier({ ...desktop, cores: 4 })).toBe("medium");
    expect(chooseTier({ ...desktop, cores: 2 })).toBe("low");
    expect(chooseTier({ ...desktop, coarsePointer: true })).toBe("medium");
    expect(chooseTier({ ...desktop, coarsePointer: true, memory: 2 })).toBe("low");
    // iPhones hide their memory and under-report cores.
    expect(
      chooseTier({ ...desktop, coarsePointer: true, cores: 4, memory: undefined }),
    ).toBe("medium");
  });

  it("only ever steps down", () => {
    expect(stepDown("high")).toBe("medium");
    expect(stepDown("medium")).toBe("low");
    expect(stepDown("low")).toBe("low");
  });
});

it("keeps the costly effects to devices that can carry them", () => {
  expect(TIERS.high).toMatchObject({ lens: true, finish: true });
  expect(TIERS.medium).toMatchObject({ lens: true, finish: false });
  expect(TIERS.low).toMatchObject({ lens: false, finish: false });
});

describe("chooseMode", () => {
  it("shows a still image when asked to save data or motion", () => {
    expect(chooseMode(desktop)).toBe("live");
    expect(chooseMode({ ...desktop, saveData: true })).toBe("still");
    expect(chooseMode({ ...desktop, reducedMotion: true })).toBe("still");
  });

  it("turns the world off when it cannot run", () => {
    expect(chooseMode({ ...desktop, webgl2: false })).toBe("off");
    expect(chooseMode({ ...desktop, software: true })).toBe("off");
  });
});
