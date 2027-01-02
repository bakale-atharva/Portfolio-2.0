export interface BeltController {
  /** 0 the belt comes in, 0.5 it's tied, 1 it lies flat across the top. */
  set(p: number): void;
  /** Cursor, -1 to 1 on both axes, y up. */
  point(x: number, y: number): void;
  /** Top and bottom of the flat belt in pixels from the top of the canvas. Right once p is 1. */
  edge(): { top: number; bottom: number };
  render(time: number, dt: number): void;
  resize(): void;
  dispose(): void;
}
export function createBelt(canvas: HTMLCanvasElement): BeltController;
