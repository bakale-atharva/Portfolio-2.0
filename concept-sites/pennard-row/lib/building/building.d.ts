export interface BuildingUnit {
  id: string;
  side: 0 | 1 | 2 | 3;
  floor: number;
  bay: number;
  plan: "studio" | "one" | "two";
}
export interface BuildingController {
  turn(radians: number): void;
  /** Turn by a horizontal drag, in pixels. */
  drag(dx: number): void;
  /** Step into a home, or back out with null. */
  goTo(id: string | null): void;
  /** Light up a home. With turnTo, the building turns until its window faces you. */
  hover(id: string | null, turnTo?: boolean): void;
  /** Cursor, -1 to 1 on both axes, y up. */
  point(x: number, y: number): void;
  /** A click or tap. Calls onPick when it lands on a lit window. */
  press(x: number, y: number): void;
  labels(): { id: string; x: number; y: number; seen: boolean }[];
  /** jump puts the camera at its goal at once, for reduced motion. */
  render(time: number, dt: number, jump?: boolean): void;
  resize(): void;
  dispose(): void;
}
export function createBuilding(
  canvas: HTMLCanvasElement,
  units: readonly BuildingUnit[],
  on?: { onHover?: (id: string | null) => void; onPick?: (id: string) => void },
): BuildingController;
