import type { PortfolioContent, Project } from "@/lib/content";

/**
 * Turns projects into one short street. Pure and deterministic, so the same
 * content always builds the same city.
 *
 * The street runs north from the origin, past a billboard for each of the
 * first few projects, and ends in a black hole. North is -z. A heading of 0
 * faces north and grows clockwise. Distances are in metres.
 */
export interface CityContent {
  /** Shown in the contact form when sending fails. */
  email: string;
  /** Titles, for the contact form. */
  services: string[];
  projects: Pick<
    Project,
    "slug" | "title" | "image" | "summary" | "role" | "year" | "liveUrl" | "githubUrl"
  >[];
}

/** Case studies first, then featured projects, then the rest, each in order. */
function pickProjects(projects: Project[], caseStudySlugs: string[]) {
  const rank = ({ slug, categories = [] }: Project) => {
    if (caseStudySlugs.includes(slug)) return 0;
    return categories.some((name) => name.toLowerCase() === "featured") ? 1 : 2;
  };
  return [...projects]
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX_BILLBOARDS);
}

/** Only what the city shows, so the page stays light. */
export function pickCityContent({
  profile,
  projects,
  caseStudySlugs = [],
  services,
}: Pick<
  PortfolioContent,
  "profile" | "projects" | "caseStudySlugs" | "services"
>): CityContent {
  return {
    services: services.map(({ title }) => title),
    email: profile.email,
    projects: pickProjects(projects, caseStudySlugs)
      .map(({ slug, title, image, summary, role, year, liveUrl, githubUrl }) => ({
        slug,
        title,
        image,
        summary,
        role,
        year,
        liveUrl,
        githubUrl,
      })),
  };
}

export type StopKind = "project" | "contact";

export interface Point {
  x: number;
  z: number;
}

/** Somewhere the autopilot can go. */
export interface Stop extends Point {
  id: string;
  kind: StopKind;
  label: string;
}

export interface Billboard extends Point {
  slug: string;
  title: string;
  /** Empty when the project has no screenshot. */
  image: string;
}

/** Where the craft may go. The black hole closes the north end. */
export interface Street {
  halfWidth: number;
  south: number;
}

export interface CityLayout {
  /** Packed x, z, width, depth, height, seed. Any prefix is a valid city. */
  towers: Float32Array;
  towerCount: number;
  street: Street;
  stops: Stop[];
  billboards: Billboard[];
  blackHole: Point & { radius: number };
}

export const TOWER_STRIDE = 6;
export const MAX_TOWERS = 4000;
export const MAX_BILLBOARDS = 4;
export const ROAD_HALF_WIDTH = 13;
export const BILLBOARD_WIDTH = 17;
export const BILLBOARD_HEIGHT = 9.6;
export const BILLBOARD_BASE = 0.6;
/** Where the autopilot parks to look at a billboard. */
export const VIEWING_DISTANCE = 20;

const CELL = 9;
/** Room behind the start for the camera that looks over the headline. */
const SOUTH_EDGE = 162;
const SIDE_EDGE = 270;
const FIRST_BILLBOARD = 160;
const SPACING = 170;
const HOLE_RADIUS = 30;
/** City beyond the black hole, so it never ends in sight. */
const BEYOND = 270;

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

export function buildCity({ projects }: Pick<CityContent, "projects">): CityLayout {
  const billboards = projects.slice(0, MAX_BILLBOARDS).map(
    ({ slug, title, image }, i): Billboard => ({
      slug,
      title,
      image,
      // Wide enough that driving down the middle meets every one.
      x: i % 2 === 0 ? 2.5 : -2.5,
      z: -(FIRST_BILLBOARD + i * SPACING),
    }),
  );
  const blackHole = {
    x: 0,
    z: -(FIRST_BILLBOARD + Math.max(billboards.length, 1) * SPACING + 40),
    radius: HOLE_RADIUS,
  };
  const stops = billboards.map(
    ({ slug, title, x, z }): Stop => ({
      id: `project:${slug}`,
      kind: "project",
      label: title,
      x,
      z: z + VIEWING_DISTANCE,
    }),
  );
  stops.push({ id: "contact", kind: "contact", label: "Contact", x: 0, z: blackHole.z });

  return {
    street: { halfWidth: ROAD_HALF_WIDTH, south: 24 },
    stops,
    billboards,
    blackHole,
    ...placeTowers(blackHole),
  };
}

/**
 * Towers are sorted by distance to the street with some jitter. Weaker devices
 * draw only the first few hundred and still see a full street.
 */
function placeTowers(blackHole: CityLayout["blackHole"]) {
  const random = createRandom(20261225);
  const candidates: { rank: number; tower: number[] }[] = [];
  const north = blackHole.z - BEYOND;

  for (let left = -SIDE_EDGE; left < SIDE_EDGE; left += CELL) {
    for (let top = north; top < SOUTH_EDGE; top += CELL) {
      const x = left + CELL / 2;
      const z = top + CELL / 2;
      const w = 2.5 + random() * 4;
      const d = 2.5 + random() * 4;
      const reach = Math.max(w, d) / 2;

      const toHole = Math.hypot(x - blackHole.x, z - blackHole.z);
      if (toHole < blackHole.radius + 16) continue;
      const aside = Math.max(Math.abs(x) - ROAD_HALF_WIDTH, 0);
      const beyond = Math.max(blackHole.z - z, 0);
      const road = Math.hypot(aside, beyond);
      // Billboards reach a little past the kerb.
      if (road < reach + 3.5) continue;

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
