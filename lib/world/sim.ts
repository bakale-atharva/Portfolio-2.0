import { createAutopilot, steerAutopilot, type Autopilot } from "./autopilot";
import { BOOST_SPEED, createCraft, stepCraft, type CraftInput } from "./craft";
import { combineInput, createInput } from "./input";
import { BILLBOARD_WIDTH, type CityLayout, type Stop } from "./layout";
import { damp } from "./math";
import { useWorld } from "./store";

const FOLD_SPEED = 46;
/** Driving this far from a stop counts as leaving it, and puts it away. */
const LEAVE_DISTANCE = 110;
/**
 * Everything that changes every frame. There is one canvas, so there is one of
 * these, mutated in place and read by the scene without React re-renders.
 */
export const sim = {
  time: 0,
  craft: createCraft(),
  input: createInput(),
  /** 0 is flat, 1 is the street bent right over the craft. */
  fold: 0,
  foldHeading: 0,
  /** 0 is parked, 1 is full boost. */
  rush: 0,
  fps: 0,
  /** In the black hole, until the contact form is closed. */
  fallen: false,
  /** 0 is on the street, 1 is all the way in. */
  swallow: 0,
  /** Goes up when the craft jumps, so nothing is drawn across the gap. */
  jumps: 0,
  layout: null as CityLayout | null,
  pilot: null as Autopilot | null,
  target: null as Stop | null,
};

const pilotInput: CraftInput = { throttle: 0, steer: 0, boost: false };

export function loadCity(layout: CityLayout) {
  if (sim.layout === layout) return;
  sim.layout = layout;
  returnToStart();
}

function returnToStart() {
  endTour();
  Object.assign(sim.craft, createCraft());
  sim.foldHeading = 0;
  sim.fallen = false;
  sim.swallow = 0;
  sim.jumps++;
}

export function startTour(stop: Stop) {
  if (!sim.layout) return;
  if (sim.fallen) returnToStart();
  sim.pilot = createAutopilot(sim.craft, stop);
  sim.target = stop;
  useWorld.setState({ tourStop: stop.id, atStop: false, panel: null });
}

/** Goes straight to a stop, without driving there. */
export function visit(stop: Stop) {
  returnToStart();
  sim.craft.x = stop.x;
  sim.craft.z = stop.z;
  sim.fallen = stop.kind === "contact";
  sim.swallow = sim.fallen ? 1 : 0;
  arrive(stop);
}

/** Closing the contact form is the way out of the black hole. */
export function closePanel() {
  if (sim.fallen) {
    returnToStart();
    useWorld.setState({ atStop: false });
  }
  useWorld.setState({ panel: null });
}

function endTour() {
  sim.pilot = null;
  sim.target = null;
  if (useWorld.getState().tourStop) useWorld.setState({ tourStop: null });
}

function arrive(stop: Stop) {
  useWorld.setState({
    lastStop: stop.id,
    atStop: true,
    panel: stop.id,
  });
}

export function tick(delta: number, driving: boolean, reducedMotion: boolean) {
  const { craft, layout } = sim;
  const dt = Math.min(delta, 0.1);
  if (!layout || dt <= 0) return;
  sim.time += dt;

  const input = combineInput(sim.input, sim.time);
  let boosting = false;

  if (sim.fallen) {
    sink(layout, dt);
  } else if (driving) {
    if (sim.pilot && (input.throttle !== 0 || input.steer !== 0 || input.boost)) {
      // Any control takes over from the autopilot.
      endTour();
    }
    const fromZ = craft.z;
    if (sim.pilot) {
      const arrived = steerAutopilot(sim.pilot, craft, pilotInput);
      stepCraft(craft, pilotInput, dt, layout.street);
      if (arrived && sim.target) {
        arrive(sim.target);
        endTour();
      }
    } else {
      stepCraft(craft, input, dt, layout.street);
      boosting = input.boost;
      passBillboards(layout, fromZ);
      noticeLeaving(layout);
    }
    fallIn(layout);
  }

  const pace = Math.abs(craft.speed);
  sim.rush = damp(sim.rush, Math.min(pace / BOOST_SPEED, 1), 4, dt);
  const folding = boosting && pace > FOLD_SPEED && !reducedMotion;
  sim.fold = damp(sim.fold, folding ? 1 : 0, folding ? 1 : 1.9, dt);
  if (sim.fold < 0.002) {
    sim.fold = 0;
    sim.foldHeading = craft.heading;
  } else {
    sim.foldHeading = damp(sim.foldHeading, craft.heading, 3.5, dt);
  }
}

/** Going through a billboard opens its project. */
function passBillboards({ billboards, stops }: CityLayout, fromZ: number) {
  const { x, z } = sim.craft;
  const { atStop, lastStop } = useWorld.getState();
  for (let i = 0; i < billboards.length; i++) {
    const board = billboards[i];
    const crossed = fromZ > board.z !== z > board.z;
    if (!crossed || Math.abs(x - board.x) > BILLBOARD_WIDTH / 2) continue;
    // Parked here a moment ago, so its details were already shown. Stops are
    // in the same order as the billboards.
    if (atStop && lastStop === stops[i].id) continue;
    arrive(stops[i]);
  }
}

function noticeLeaving({ stops }: CityLayout) {
  const { atStop, lastStop, panel } = useWorld.getState();
  if (!atStop) return;
  for (let i = 0; i < stops.length; i++) {
    if (stops[i].id !== lastStop) continue;
    if (Math.abs(stops[i].z - sim.craft.z) < LEAVE_DISTANCE) return;
  }
  useWorld.setState({ atStop: false, panel: panel === lastStop ? null : panel });
}

/** Over the edge. The contact form opens while the craft sinks. */
function fallIn({ blackHole, stops }: CityLayout) {
  if (sim.craft.z > blackHole.z + blackHole.radius * 0.5) return;
  endTour();
  sim.fallen = true;
  arrive(stops[stops.length - 1]);
}

function sink({ blackHole }: CityLayout, dt: number) {
  const { craft } = sim;
  sim.swallow = damp(sim.swallow, 1, 1.6, dt);
  craft.x = damp(craft.x, blackHole.x, 2, dt);
  craft.z = damp(craft.z, blackHole.z, 2, dt);
  craft.vx = craft.vz = 0;
  craft.speed = damp(craft.speed, 0, 3, dt);
  craft.steer = damp(craft.steer, 0, 3, dt);
}
