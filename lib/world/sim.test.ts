import { beforeEach, describe, expect, it } from "vitest";
import { sampleContent } from "./fixture";
import { buildCity } from "./layout";
import { closePanel, loadCity, sim, startTour, tick, visit } from "./sim";
import { useWorld } from "./store";

const run = (seconds: number, until = () => false) => {
  for (let t = 0; t < seconds && !until(); t += 1 / 60) tick(1 / 60, true, false);
};

describe("the drive", () => {
  const layout = buildCity(sampleContent(4));

  beforeEach(() => {
    sim.layout = null;
    sim.input.keys.clear();
    useWorld.setState(useWorld.getInitialState());
    loadCity(layout);
  });

  it("visits a project by driving through its billboard", () => {
    sim.input.keys.add("KeyW");
    run(10, () => useWorld.getState().atStop);
    expect(useWorld.getState()).toMatchObject({
      lastStop: "project:p0",
      panel: "project:p0",
    });
    expect(sim.craft.z).toBeLessThan(layout.billboards[0].z);
    run(3);
    expect(useWorld.getState()).toMatchObject({ atStop: false, panel: null });
  });

  it("shows a project once when parking at it and then driving on", () => {
    startTour(layout.stops[0]);
    run(20, () => useWorld.getState().atStop);
    expect(useWorld.getState().panel).toBe("project:p0");
    closePanel();
    sim.input.keys.add("KeyW");
    run(4, () => useWorld.getState().panel !== null);
    expect(sim.craft.z).toBeLessThan(layout.billboards[0].z);
    expect(useWorld.getState().panel).toBeNull();
  });

  it("meets the next billboard when driving straight on from a stop", () => {
    for (let i = 0; i < 3; i++) {
      startTour(layout.stops[i]);
      run(20, () => useWorld.getState().atStop);
      sim.input.keys.add("KeyW");
      run(12, () => useWorld.getState().lastStop !== layout.stops[i].id);
      sim.input.keys.clear();
      expect(useWorld.getState().panel).toBe(layout.stops[i + 1].id);
    }
  });

  it("goes straight to a stop picked from the list", () => {
    visit(layout.stops[2]);
    expect(sim.craft).toMatchObject({ x: layout.stops[2].x, z: layout.stops[2].z });
    expect(useWorld.getState()).toMatchObject({ atStop: true, panel: "project:p2" });

    visit(layout.stops[4]);
    expect(useWorld.getState().panel).toBe("contact");
    startTour(layout.stops[0]);
    expect(useWorld.getState().panel).toBeNull();
    run(20, () => useWorld.getState().atStop);
    expect(useWorld.getState().panel).toBe("project:p0");
  });

  it("drives the whole street holding one key, then falls in", () => {
    sim.input.keys.add("KeyW");
    const seen = new Set<string | null>();
    run(40, () => {
      seen.add(useWorld.getState().lastStop);
      return seen.has("contact");
    });
    expect([...seen]).toEqual([null, ...layout.stops.map((stop) => stop.id)]);
    expect(useWorld.getState().panel).toBe("contact");

    // Nothing moves it until the form is closed.
    run(5);
    expect(sim.craft.z).toBeCloseTo(layout.blackHole.z, 1);
    expect(useWorld.getState().panel).toBe("contact");

    closePanel();
    expect(sim.craft).toMatchObject({ x: 0, z: 0, heading: 0, speed: 0 });
    expect(useWorld.getState()).toMatchObject({ panel: null, atStop: false });
    run(2);
    expect(sim.craft.z).toBeLessThan(-20);
  });

  it("parks at a stop on its own, and hands over on any input", () => {
    startTour(layout.stops[1]);
    run(20, () => useWorld.getState().atStop);
    expect(useWorld.getState()).toMatchObject({ lastStop: "project:p1", tourStop: null });

    startTour(layout.stops[2]);
    run(0.5);
    sim.input.keys.add("KeyA");
    run(0.1);
    expect(useWorld.getState().tourStop).toBeNull();
  });

  it("comes to rest where the billboard can still be read", () => {
    for (const [i, board] of layout.billboards.entries()) {
      startTour(layout.stops[i]);
      run(20, () => useWorld.getState().atStop);
      run(5);
      const gap = sim.craft.z - board.z;
      expect(gap).toBeGreaterThan(16);
      expect(gap).toBeLessThan(24);
      expect(Math.abs(sim.craft.heading)).toBeLessThan(0.02);
    }
  });

  it("does nothing while the page is showing", () => {
    sim.input.keys.add("KeyW");
    for (let i = 0; i < 60; i++) tick(1 / 60, false, false);
    expect(sim.craft.z).toBe(0);
  });
});
