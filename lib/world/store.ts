import { create } from "zustand";
import { markPlace, returnToPlace } from "../keepPlace";
import { stepDown, type Tier, type WorldSupport } from "./quality";

/**
 * Shared state between the page, the canvas and the HUD. Only things that
 * change rarely live here. Per-frame values live in `sim.ts`.
 */
interface WorldState {
  /** `page` is the backdrop behind the headline, `world` is full screen. */
  mode: "page" | "world";
  /** `unknown` until the device is checked, and on pages without a world. */
  support: WorldSupport | "unknown";
  /** The first frame has been drawn. */
  ready: boolean;
  /** The world stopped working after it was offered. */
  failed: boolean;
  tier: Tier;
  reducedMotion: boolean;
  /** Stop the autopilot is flying to. */
  tourStop: string | null;
  /** Stop the craft is at, or was at last. */
  lastStop: string | null;
  atStop: boolean;
  /** Details on show: a stop's id, `stops` for the list, or nothing. */
  panel: string | null;
}

export const useWorld = create<WorldState>(() => ({
  mode: "page",
  support: "unknown",
  ready: false,
  failed: false,
  tier: "medium",
  reducedMotion: false,
  tourStop: null,
  lastStop: null,
  atStop: false,
  panel: null,
}));

const HISTORY_FLAG = "barcodeWorld";

function historyFlag(state: unknown) {
  return Boolean((state as Record<string, unknown> | null)?.[HISTORY_FLAG]);
}

/** Adds a history entry, so the phone's Back button leaves the world. */
export function enterWorld() {
  const { mode, support } = useWorld.getState();
  if (mode === "world" || support === "unknown" || support === "off") return;
  markPlace();
  window.history.pushState({ ...window.history.state, [HISTORY_FLAG]: true }, "");
  useWorld.setState({ mode: "world" });
}

export function exitWorld() {
  if (useWorld.getState().mode !== "world") return;
  if (historyFlag(window.history.state)) window.history.back();
  else useWorld.setState({ mode: "page" });
}

/** Keeps the world in step with Back and Forward. Returns a cleanup. */
export function followHistory() {
  // A reload inside the world starts on the page, so drop the old marker.
  if (historyFlag(window.history.state)) {
    window.history.replaceState(
      { ...window.history.state, [HISTORY_FLAG]: false },
      "",
    );
  }
  const onPopState = (event: PopStateEvent) => {
    const { mode, support } = useWorld.getState();
    const inside = historyFlag(event.state) && support !== "off";
    if (mode === "world" && !inside) returnToPlace();
    useWorld.setState({ mode: inside ? "world" : "page" });
  };
  window.addEventListener("popstate", onPopState);
  return () => window.removeEventListener("popstate", onPopState);
}

/** Lost graphics context, failed download or crash: back to the normal page. */
export function failWorld() {
  exitWorld();
  useWorld.setState({ support: "off", failed: true, ready: false });
}

export function lowerTier() {
  useWorld.setState(({ tier }) => ({ tier: stepDown(tier) }));
}
