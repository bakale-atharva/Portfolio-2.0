export declare const SIDE: readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface BloomController {
  set(g: number, flash?: number): void;
  point(x: number, y: number, pressed: boolean): void;
  render(time: number, dt: number): void;
  resize(): void;
  dispose(): void;
}

export declare function createBloom(
  canvas: HTMLCanvasElement
): Promise<BloomController>;
