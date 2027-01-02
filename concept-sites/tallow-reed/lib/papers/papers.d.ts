export const STACKS: readonly string[];
export interface PapersController {
  /** 0 is the pile, 1 is the eight finished stacks. */
  set(p: number): void;
  /** Cursor, -1 to 1 on both axes, y up. */
  point(x: number, y: number): void;
  /** Lower edge of each stack on screen, in pixels. Right once p is 1. */
  anchors(): { name: string; x: number; y: number; width: number }[];
  render(time: number, dt: number): void;
  resize(): void;
  dispose(): void;
}
export function createPapers(canvas: HTMLCanvasElement): Promise<PapersController>;
