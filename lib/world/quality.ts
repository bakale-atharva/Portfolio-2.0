export type Tier = "high" | "medium" | "low";
/** `still` shows an image until the visitor enters. `off` has no world at all. */
export type WorldSupport = "live" | "still" | "off";

export interface TierSettings {
  maxPixelRatio: number;
  towers: number;
  antialias: boolean;
  /** The black hole bends what is behind it. */
  lens: boolean;
  /** Bloom and grain. */
  finish: boolean;
}

export const TIERS: Record<Tier, TierSettings> = {
  high: { maxPixelRatio: 2, towers: 4000, antialias: true, lens: true, finish: true },
  medium: { maxPixelRatio: 1.5, towers: 1500, antialias: true, lens: true, finish: false },
  low: { maxPixelRatio: 1, towers: 600, antialias: false, lens: false, finish: false },
};

export interface DeviceHints {
  webgl2: boolean;
  /** The browser is drawing on the CPU. */
  software: boolean;
  coarsePointer: boolean;
  cores: number;
  /** Gigabytes. Only Chromium reports it. */
  memory: number | undefined;
  saveData: boolean;
  reducedMotion: boolean;
}

export function chooseMode(hints: DeviceHints): WorldSupport {
  if (!hints.webgl2 || hints.software) return "off";
  return hints.saveData || hints.reducedMotion ? "still" : "live";
}

export function chooseTier({ coarsePointer, cores, memory }: DeviceHints): Tier {
  if (memory !== undefined && memory <= 3) return "low";
  if (coarsePointer) {
    return memory !== undefined && cores <= 4 ? "low" : "medium";
  }
  if (cores <= 2) return "low";
  return cores >= 8 ? "high" : "medium";
}

export function stepDown(tier: Tier): Tier {
  return tier === "high" ? "medium" : "low";
}

export function readDeviceHints(): DeviceHints {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };

  let webgl2 = false;
  let software = false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (gl) {
      webgl2 = true;
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      software = /swiftshader|llvmpipe|software|basic render/i.test(
        String(
          gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
        ),
      );
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    // Treated as unsupported.
  }

  return {
    webgl2,
    software,
    coarsePointer: matchMedia("(pointer: coarse)").matches,
    cores: nav.hardwareConcurrency || 4,
    memory: nav.deviceMemory,
    saveData: nav.connection?.saveData ?? false,
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
}
