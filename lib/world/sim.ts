import { createCollider, type Collider } from "./collision";
import { BOOST_SPEED, createCraft, damp, stepCraft } from "./craft";
import { combineInput, createInput } from "./input";
import type { CityLayout, Stop } from "./layout";
import { createPose, planRoute, sampleRoute, type Route } from "./route";
import { useWorld } from "./store";

const FOLD_SPEED = 46;
const STOP_RADIUS = 13;

/**
 * Everything that changes every frame. There is one canvas, so there is one of
 * these, mutated in place and read by the scene without React re-renders.
 */
export const sim = {
  time: 0,
  craft: createCraft(),
  input: createInput(),
  /** Height above hover level, used by the autopilot. */
  lift: 0,
  /** 0 is flat, 1 is the street bent right over the craft. */
  fold: 0,
  foldHeading: 0,
  /** 0 is parked, 1 is full boost. */
  rush: 0,
  fps: 0,
  layout: null as CityLayout | null,
  collider: null as Collider | null,
  route: null as Route | null,
  routeProgress: 0,
  target: null as Stop | null,
};

const pose = createPose();

export function loadCity(layout: CityLayout, towerCount: number) {
  if (sim.layout !== layout) {
    const [start] = layout.stops;
    Object.assign(sim.craft, createCraft(), {
      x: start.x,
      z: start.z,
      heading: start.heading,
    });
    sim.layout = layout;
    sim.foldHeading = start.heading;
    sim.route = null;
  }
  sim.collider = createCollider(
    layout.towers,
    Math.min(towerCount, layout.towerCount),
    layout.bounds,
  );
}

export function startTour(stop: Stop) {
  if (!sim.layout) return;
  sim.route = planRoute(sim.craft, stop, sim.layout.arms);
  sim.routeProgress = 0;
  sim.target = stop;
  useWorld.setState({ tourStop: stop.id, atStop: false });
}

function endTour() {
  sim.route = null;
  sim.target = null;
  useWorld.setState({ tourStop: null });
}

/** Shortest signed turn between two headings. */
export function turnBetween(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function tick(delta: number, driving: boolean, reducedMotion: boolean) {
  const { craft, layout, collider } = sim;
  if (!layout || !collider) return;
  const dt = Math.min(delta, 0.1);
  if (dt <= 0) return;
  sim.time += dt;

  const input = combineInput(sim.input, sim.time);
  let boosting = false;

  if (driving) {
    if (sim.route && (input.throttle !== 0 || input.steer !== 0 || input.boost)) {
      // Any control takes over from the autopilot.
      endTour();
    }
    if (sim.route) {
      followRoute(dt);
    } else {
      stepCraft(craft, input, dt, collider);
      sim.lift = damp(sim.lift, 0, 2.5, dt);
      boosting = input.boost;
    }
    noticeStop(layout);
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

function followRoute(dt: number) {
  const { craft, route, target } = sim;
  if (!route) return;
  sim.routeProgress = Math.min(sim.routeProgress + dt / route.duration, 1);
  sampleRoute(route, sim.routeProgress, pose);

  const moved = Math.hypot(pose.x - craft.x, pose.z - craft.z);
  const turn = turnBetween(craft.heading, pose.heading);
  craft.heading += turn * (1 - Math.exp(-7 * dt));
  craft.steer = damp(craft.steer, Math.max(-1, Math.min(turn * 2, 1)), 6, dt);
  craft.x = pose.x;
  craft.z = pose.z;
  craft.speed = moved / dt;
  craft.impact = 0;
  sim.lift = pose.lift;

  if (sim.routeProgress >= 1) {
    craft.vx = 0;
    craft.vz = 0;
    craft.speed = 0;
    if (target) useWorld.setState({ lastStop: target.id, atStop: true });
    endTour();
  } else {
    craft.vx = Math.sin(craft.heading) * craft.speed;
    craft.vz = -Math.cos(craft.heading) * craft.speed;
  }
}

/** Tells the HUD when the craft reaches or leaves a stop. */
function noticeStop(layout: CityLayout) {
  if (sim.route) return;
  let nearest: Stop | null = null;
  let best = STOP_RADIUS;
  for (let i = 0; i < layout.stops.length; i++) {
    const stop = layout.stops[i];
    const distance = Math.hypot(stop.x - sim.craft.x, stop.z - sim.craft.z);
    if (distance < best) {
      best = distance;
      nearest = stop;
    }
  }
  const state = useWorld.getState();
  if (nearest) {
    if (!state.atStop || state.lastStop !== nearest.id) {
      useWorld.setState({ lastStop: nearest.id, atStop: true });
    }
  } else if (state.atStop) {
    useWorld.setState({ atStop: false });
  }
}
