"use client";

import dynamic from "next/dynamic";
import { X } from "lucide-react";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import type { CityContent } from "@/lib/world/layout";
import { chooseMode, chooseTier, readDeviceHints } from "@/lib/world/quality";
import { exitWorld, failWorld, followHistory, useWorld } from "@/lib/world/store";

const World = dynamic(() => import("./World"), { ssr: false });

/** A crash or a failed download in the world must never take the page down. */
class WorldBoundary extends Component<{ children: ReactNode }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch() {
    failWorld();
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}

/** Runs once the page has loaded and gone quiet, so text always comes first. */
function whenIdle(run: () => void) {
  let cancel = () => {};
  const wait = () => {
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 2500 });
      cancel = () => window.cancelIdleCallback(id);
    } else {
      const id = setTimeout(run, 600);
      cancel = () => clearTimeout(id);
    }
  };
  if (document.readyState === "complete") wait();
  else window.addEventListener("load", wait, { once: true });
  return () => {
    window.removeEventListener("load", wait);
    cancel();
  };
}

const SKIP_ON = ["pointerdown", "keydown", "wheel", "touchmove"] as const;

/**
 * Runs `done` once the logo has opened into the skyline, or straight away when
 * it already has. Any press, key or scroll skips it. Returns a cleanup.
 */
function whenArrived(inside: HTMLElement, done: () => void) {
  const root = document.documentElement;
  if ("arrived" in root.dataset) {
    done();
    return () => {};
  }
  const moving = inside.getAnimations({ subtree: true });
  const skip = () => moving.forEach((animation) => animation.finish());
  const settle = () =>
    SKIP_ON.forEach((type) => window.removeEventListener(type, skip));
  let cancelled = false;
  SKIP_ON.forEach((type) =>
    window.addEventListener(type, skip, { passive: true }),
  );
  void Promise.allSettled(moving.map(({ finished }) => finished)).then(() => {
    if (cancelled) return;
    settle();
    // Coming back from another page is not arriving again.
    root.dataset.arrived = "";
    done();
  });
  return () => {
    cancelled = true;
    settle();
  };
}

/** Makes everything outside `inside` unreachable. Returns an undo. */
function isolate(inside: HTMLElement) {
  const changed: HTMLElement[] = [];
  for (
    let node: HTMLElement | null = inside;
    node && node !== document.body;
    node = node.parentElement
  ) {
    for (const sibling of node.parentElement?.children ?? []) {
      if (
        sibling === node ||
        !(sibling instanceof HTMLElement) ||
        sibling.inert ||
        sibling.closest("[data-world-keep]")
      ) {
        continue;
      }
      sibling.inert = true;
      changed.push(sibling);
    }
  }
  return () => changed.forEach((element) => (element.inert = false));
}

/**
 * The backdrop behind the headline, and the full-screen world after Enter. It
 * is one element that changes size, so the canvas is never rebuilt.
 */
export function WorldGate({
  content,
  still,
}: {
  content: CityContent;
  still: ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mode = useWorld((state) => state.mode);
  const support = useWorld((state) => state.support);
  const ready = useWorld((state) => state.ready);
  const [idle, setIdle] = useState(false);
  const [entered, setEntered] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const inWorld = mode === "world";
  if (inWorld && !entered) setEntered(true);

  useEffect(() => {
    const hints = readDeviceHints();
    useWorld.setState({
      support: chooseMode(hints),
      tier: chooseTier(hints),
      reducedMotion: hints.reducedMotion,
      failed: false,
    });
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => useWorld.setState({ reducedMotion: motion.matches });
    motion.addEventListener("change", onMotion);
    const unfollow = followHistory();
    // Starting 3D is heavy work, and would make the arrival stutter.
    let cancelIdle = () => {};
    const cancelArrival = whenArrived(container.current!, () => {
      cancelIdle = whenIdle(() => setIdle(true));
    });
    return () => {
      motion.removeEventListener("change", onMotion);
      unfollow();
      cancelArrival();
      cancelIdle();
      useWorld.setState({ mode: "page", support: "unknown", ready: false });
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(entry.isIntersecting),
    );
    if (container.current) observer.observe(container.current);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!inWorld || !container.current) return;
    const opener = document.activeElement as HTMLElement | null;
    const release = isolate(container.current);
    document.documentElement.dataset.world = "";
    container.current.focus({ preventScroll: true });
    return () => {
      delete document.documentElement.dataset.world;
      release();
      opener?.focus({ preventScroll: true });
    };
  }, [inWorld]);

  const mounted =
    support !== "off" && (entered || (idle && support === "live"));

  return (
    <div
      ref={container}
      tabIndex={-1}
      {...(inWorld
        ? { role: "region", "aria-label": "Barcode City, a playable 3D world" }
        : {})}
      className={
        inWorld
          ? "world-full fixed inset-0 z-50 bg-background outline-none"
          : "world-backdrop pointer-events-none absolute inset-0 overflow-hidden"
      }
    >
      {still}
      {mounted && (
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: ready ? 1 : 0 }}
        >
          <WorldBoundary>
            <World content={content} active={tabVisible && (inWorld || onScreen)} />
          </WorldBoundary>
        </div>
      )}
      {inWorld && (
        <div className="world-hud pointer-events-none absolute inset-0 flex items-start gap-3">
          <button
            type="button"
            onClick={exitWorld}
            className="pointer-events-auto inline-flex h-11 items-center gap-2 border border-foreground bg-background px-3 text-[13px] font-medium text-foreground hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
          >
            <X className="size-4" aria-hidden="true" />
            Exit
          </button>
          {!ready && (
            <p
              role="status"
              className="data flex h-11 items-center bg-background px-2 text-[12px]"
            >
              LOADING THE CITY
            </p>
          )}
        </div>
      )}
    </div>
  );
}
