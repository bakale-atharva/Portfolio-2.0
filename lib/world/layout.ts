import type { PortfolioContent } from "@/lib/content";

/**
 * Turns portfolio content into city positions. Pure and deterministic, so the
 * same content always builds the same city.
 *
 * The plan is a cross. The plaza is at the origin, Work Avenue runs north,
 * Service Gates east, Skill Field west, and the black hole is south.
 * Units are metres. North is -z. A heading of 0 faces north and grows clockwise.
 */
export type CityContent = {
  projects: Pick<PortfolioContent["projects"][number], "slug" | "title">[];
  services: Pick<PortfolioContent["services"][number], "id" | "title">[];
  skillGroups: PortfolioContent["skillGroups"];
};

export type StopKind = "plaza" | "project" | "service" | "skills" | "contact";

export interface Stop {
  id: string;
  kind: StopKind;
  label: string;
  x: number;
  z: number;
  heading: number;
}

export interface Placed {
  id: string;
  x: number;
  z: number;
}

export interface Arms {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface Bounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CityLayout {
  /** Packed x, z, width, depth, height, seed. Any prefix is a valid city. */
  towers: Float32Array;
  towerCount: number;
  arms: Arms;
  bounds: Bounds;
  stops: Stop[];
  billboards: Placed[];
  gates: Placed[];
  skillTowers: Placed[];
  blackHole: { x: number; z: number; radius: number };
}

export const TOWER_STRIDE = 6;
export const MAX_TOWERS = 4000;
export const ROAD_HALF_WIDTH = 13;
export const PLAZA_RADIUS = 46;
export const BILLBOARD_WIDTH = 13;

const CELL = 9;
const STREET_EVERY = 6;
const CITY_MARGIN = 130;
const BILLBOARD_GAP = 46;
const GATE_GAP = 42;
const SKILL_GROUP_GAP = 40;
const SKILL_SPACING = 9;
const HOLE_RADIUS = 34;

/** Small seeded generator (mulberry32). */
export function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Distance from a point to the nearest edge of the road cross. 0 when on it. */
export function distanceToRoad(x: number, z: number, arms: Arms) {
  const alongZ = Math.max(-arms.north - z, z - arms.south, 0);
  const alongX = Math.max(-arms.west - x, x - arms.east, 0);
  return Math.min(
    Math.hypot(Math.max(Math.abs(x) - ROAD_HALF_WIDTH, 0), alongZ),
    Math.hypot(alongX, Math.max(Math.abs(z) - ROAD_HALF_WIDTH, 0)),
  );
}

interface Rect {
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
}

export function buildCity(content: CityContent): CityLayout {
  const { projects, services, skillGroups } = content;

  // A long project list pairs billboards up so the avenue stays drivable.
  const perRow = projects.length > 12 ? 2 : 1;
  const projectRows = Math.ceil(projects.length / perRow);
  const blackHole = { x: 0, z: 190, radius: HOLE_RADIUS };
  const arms: Arms = {
    north: Math.max(160, 70 + projectRows * BILLBOARD_GAP + 40),
    south: blackHole.z - HOLE_RADIUS,
    east: Math.max(140, 70 + services.length * GATE_GAP + 30),
    west: Math.max(140, 70 + skillGroups.length * SKILL_GROUP_GAP + 20),
  };
  const bounds: Bounds = {
    minX: -arms.west - CITY_MARGIN,
    maxX: arms.east + CITY_MARGIN,
    minZ: -arms.north - CITY_MARGIN,
    maxZ: blackHole.z + CITY_MARGIN,
  };

  const stops: Stop[] = [
    { id: "plaza", kind: "plaza", label: "Signal Plaza", x: 0, z: 34, heading: 0 },
  ];

  const billboards = projects.map((project, index): Placed => {
    const row = Math.floor(index / perRow);
    const side = index % 2 === 0 ? 1 : -1;
    return { id: project.slug, x: side * 6.5, z: -(84 + row * BILLBOARD_GAP) };
  });
  billboards.forEach((board, index) =>
    stops.push({
      id: `project:${board.id}`,
      kind: "project",
      label: projects[index].title,
      x: board.x * 0.6,
      z: board.z + 17,
      heading: 0,
    }),
  );

  const gates = services.map(
    (service, index): Placed => ({
      id: service.id,
      x: 84 + index * GATE_GAP,
      z: 0,
    }),
  );
  gates.forEach((gate, index) =>
    stops.push({
      id: `service:${gate.id}`,
      kind: "service",
      label: services[index].title,
      x: gate.x - 16,
      z: 0,
      heading: Math.PI / 2,
    }),
  );

  const skillTowers: Placed[] = [];
  let fieldHalfDepth = 30;
  skillGroups.forEach((group, index) => {
    const centerX = -(84 + index * SKILL_GROUP_GAP);
    const rows = Math.ceil(group.skills.length / 3);
    fieldHalfDepth = Math.max(fieldHalfDepth, (rows * SKILL_SPACING) / 2 + 12);
    group.skills.forEach((skill, i) =>
      skillTowers.push({
        id: `${index}:${i}:${skill}`,
        x: centerX + ((i % 3) - 1) * SKILL_SPACING,
        z: (Math.floor(i / 3) - (rows - 1) / 2) * SKILL_SPACING,
      }),
    );
    stops.push({
      id: `skills:${index}`,
      kind: "skills",
      label: group.category,
      x: centerX + 19,
      z: 0,
      heading: -Math.PI / 2,
    });
  });

  stops.push({
    id: "contact",
    kind: "contact",
    label: "Contact",
    x: 0,
    z: blackHole.z - HOLE_RADIUS - 18,
    heading: Math.PI,
  });

  const clearings: Rect[] = [];
  if (skillGroups.length > 0) {
    clearings.push({
      x: -(84 + ((skillGroups.length - 1) * SKILL_GROUP_GAP) / 2),
      z: 0,
      halfX: (skillGroups.length * SKILL_GROUP_GAP) / 2,
      halfZ: fieldHalfDepth,
    });
  }

  const { towers, towerCount } = placeTowers(arms, bounds, clearings, blackHole);
  return {
    towers,
    towerCount,
    arms,
    bounds,
    stops,
    billboards,
    gates,
    skillTowers,
    blackHole,
  };
}

/**
 * Towers are sorted by distance to the road with some jitter. Weaker devices
 * draw only the first few hundred and still see full streets.
 */
function placeTowers(
  arms: Arms,
  bounds: Bounds,
  clearings: Rect[],
  hole: CityLayout["blackHole"],
) {
  const random = createRandom(20261224);
  const candidates: { rank: number; tower: number[] }[] = [];

  const columns = Math.floor((bounds.maxX - bounds.minX) / CELL);
  const rows = Math.floor((bounds.maxZ - bounds.minZ) / CELL);

  for (let column = 0; column < columns; column++) {
    if (column % STREET_EVERY === 0) continue;
    for (let row = 0; row < rows; row++) {
      if (row % STREET_EVERY === 0) continue;

      const x = bounds.minX + (column + 0.5) * CELL;
      const z = bounds.minZ + (row + 0.5) * CELL;
      const w = 2.5 + random() * 4;
      const d = 2.5 + random() * 4;
      const reach = Math.max(w, d) / 2;

      const road = distanceToRoad(x, z, arms);
      if (road < reach + 0.5) continue;
      if (Math.hypot(x, z) < PLAZA_RADIUS + reach * 1.5) continue;
      if (Math.hypot(x - hole.x, z - hole.z) < hole.radius + 14) continue;
      const cleared = clearings.some(
        (rect) =>
          Math.abs(x - rect.x) < rect.halfX + reach &&
          Math.abs(z - rect.z) < rect.halfZ + reach,
      );
      if (cleared) continue;

      // Low at the kerb, rising away from it, with the odd spike.
      const rise = Math.min(road / 90, 1);
      const spike = random() > 0.93 ? 26 : 0;
      const h = 7 + random() * 16 + rise * (14 + random() * 34) + spike;
      candidates.push({
        rank: road + random() * 45,
        tower: [x, z, w, d, h, random()],
      });
    }
  }

  candidates.sort((a, b) => a.rank - b.rank);
  const towerCount = Math.min(candidates.length, MAX_TOWERS);
  const towers = new Float32Array(towerCount * TOWER_STRIDE);
  for (let i = 0; i < towerCount; i++) {
    towers.set(candidates[i].tower, i * TOWER_STRIDE);
  }
  return { towers, towerCount };
}
