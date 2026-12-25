import { describe, expect, it } from "vitest";
import { createAutopilot, nextStop, steerAutopilot } from "./autopilot";
import { createCraft, stepCraft, type Craft } from "./craft";
import { sampleContent } from "./fixture";
import { buildCity, ROAD_HALF_WIDTH, type Stop } from "./layout";
import { turnBetween } from "./math";

// No kerbs, so staying on the road is down to the steering.
const open = { halfWidth: Infinity, south: Infinity };
const input = { throttle: 0, steer: 0, boost: false };

function fly(craft: Craft, stop: Stop) {
  const pilot = createAutopilot(craft, stop);
  const trip = { seconds: 0, widest: 0, sharpest: 0, furthestSouth: craft.z };
  for (; trip.seconds < 60; trip.seconds += 1 / 60) {
    const { heading } = craft;
    if (steerAutopilot(pilot, craft, input)) break;
    stepCraft(craft, input, 1 / 60, open);
    trip.sharpest = Math.max(trip.sharpest, Math.abs(craft.heading - heading));
    trip.widest = Math.max(trip.widest, Math.abs(craft.x));
    trip.furthestSouth = Math.max(trip.furthestSouth, craft.z);
  }
  return trip;
}

describe.each([0, 1, 4, 50])("autopilot with %i projects", (count) => {
  const { stops } = buildCity(sampleContent(count));

  it("reaches the end from the start without leaving the road", () => {
    const craft = createCraft();
    let seconds = 0;
    for (const stop of stops) {
      const trip = fly(craft, stop);
      seconds += trip.seconds;
      expect(trip.widest).toBeLessThan(ROAD_HALF_WIDTH);
      expect(Math.hypot(craft.x - stop.x, craft.z - stop.z)).toBeLessThan(4);
    }
    expect(seconds).toBeLessThan(45);
  });

  it("goes between any two billboards, forwards or back", () => {
    const billboards = stops.filter((stop) => stop.kind === "project");
    for (const from of billboards) {
      for (const to of billboards) {
        const craft = Object.assign(createCraft(), { x: from.x, z: from.z });
        const trip = fly(craft, to);
        const name = `${from.id} to ${to.id}`;
        expect(trip.seconds, name).toBeLessThan(35);
        expect(trip.widest, name).toBeLessThan(ROAD_HALF_WIDTH);
        expect(trip.furthestSouth, name).toBeLessThan(0);
        // Steered like a visitor would, so there is never a sudden twist.
        expect(trip.sharpest, name).toBeLessThan(0.06);
        expect(Math.hypot(craft.x - to.x, craft.z - to.z), name).toBeLessThan(4);
        // Facing the billboard.
        expect(Math.abs(turnBetween(craft.heading, 0)), name).toBeLessThan(0.4);
      }
    }
  });
});

describe("autopilot", () => {
  const { stops } = buildCity(sampleContent(4));

  it("recovers from any heading beside the kerb", () => {
    for (const heading of [0, 1.5, 3.1, -1.5]) {
      for (const x of [-11, 11]) {
        const craft = Object.assign(createCraft(), { x, z: -30, heading });
        const trip = fly(craft, stops[1]);
        expect(trip.seconds).toBeLessThan(20);
        expect(Math.hypot(craft.x - stops[1].x, craft.z - stops[1].z)).toBeLessThan(4);
      }
    }
  });
});

describe("nextStop", () => {
  const { stops } = buildCity(sampleContent(2));

  it("visits everything in order, then starts again", () => {
    expect(nextStop(stops, null).id).toBe("project:p0");
    expect(nextStop(stops, "project:p0").id).toBe("project:p1");
    expect(nextStop(stops, "project:p1").id).toBe("contact");
    expect(nextStop(stops, "contact").id).toBe("project:p0");
  });

  it("starts from the beginning when the last stop no longer exists", () => {
    expect(nextStop(stops, "project:gone").id).toBe("project:p0");
  });
});
