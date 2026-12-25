"use client";

import { ChevronsUp, List, Navigation } from "lucide-react";
import { useEffect, useRef, type PointerEvent } from "react";
import {
  BOOST_TAP_SECONDS,
  DRIVE_KEYS,
  JOYSTICK_RADIUS,
  readJoystick,
  resetInput,
} from "@/lib/world/input";
import type { CityContent, CityLayout } from "@/lib/world/layout";
import { nextStop } from "@/lib/world/autopilot";
import { closePanel, sim, startTour } from "@/lib/world/sim";
import { exitWorld, useWorld } from "@/lib/world/store";
import { Panel } from "./Panel";
import { SoundButton } from "./SoundButton";

const SHOW_FPS = process.env.NODE_ENV === "development";

const CONTROL =
  "pointer-events-auto inline-flex min-h-11 items-center gap-2 border border-foreground bg-background px-3 text-foreground cursor-pointer select-none touch-manipulation hover:bg-primary hover:text-primary-foreground active:bg-primary active:text-primary-foreground transition-colors";

/** Typing, or a dialog such as the AI Twin, keeps the keyboard. */
function keyboardIsBusy(event: KeyboardEvent) {
  const target = event.target instanceof HTMLElement ? event.target : null;
  return (
    event.defaultPrevented ||
    Boolean(target?.closest("input, textarea, select, [contenteditable]")) ||
    document.querySelector('[role="dialog"]') !== null
  );
}

export function Hud({
  layout,
  content,
}: {
  layout: CityLayout;
  content: CityContent;
}) {
  const panel = useWorld((state) => state.panel);
  const tourStop = useWorld((state) => state.tourStop);
  const lastStop = useWorld((state) => state.lastStop);
  const atStop = useWorld((state) => state.atStop);

  const next = nextStop(layout.stops, lastStop);
  const current = layout.stops.find((stop) => stop.id === (tourStop ?? lastStop));
  let place = "";
  if (current && tourStop) place = `Flying to ${current.label}`;
  else if (current && atStop) place = current.label;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || keyboardIsBusy(event)) {
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        if (useWorld.getState().panel) closePanel();
        else exitWorld();
        return;
      }
      if (event.code === "KeyT") {
        if (!event.repeat) {
          startTour(nextStop(layout.stops, useWorld.getState().lastStop));
        }
        return;
      }
      if (!DRIVE_KEYS.has(event.code)) return;
      // Space on a focused button still presses it.
      const onButton = (event.target as HTMLElement).closest("button, a");
      if (event.code === "Space" && onButton) return;
      event.preventDefault();
      sim.input.keys.add(event.code);
    };
    const onKeyUp = (event: KeyboardEvent) => sim.input.keys.delete(event.code);
    // A key released in another window would otherwise stay down.
    const release = () => resetInput(sim.input);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
      release();
      closePanel();
    };
  }, [layout]);

  return (
    <div className="absolute inset-0 text-foreground">
      <Joystick />

      <div
        className="world-hud pointer-events-none absolute inset-0 flex flex-col justify-between"
        data-panel={panel ? "" : undefined}
      >
        <div className="flex justify-end gap-3">
          <Readout />
          <SoundButton className={`${CONTROL} min-w-11 justify-center`} />
          <button
            type="button"
            className={`${CONTROL} text-[13px] font-medium`}
            aria-expanded={panel === "stops"}
            onClick={() =>
              panel === "stops" ? closePanel() : useWorld.setState({ panel: "stops" })
            }
          >
            <List className="size-4" aria-hidden="true" />
            Stops
          </button>
        </div>

        <div className="world-controls flex flex-col gap-3">
          <p
            role="status"
            className="min-h-8 self-start text-[20px] sm:text-[28px] font-semibold leading-tight tracking-[-0.03em]"
          >
            {place && !panel && <span className="inverted inline-block px-2 pb-0.5">{place}</span>}
          </p>
          <div className="flex items-end justify-between gap-3">
            <button
              type="button"
              className={`${CONTROL} min-w-0`}
              onClick={() => startTour(next)}
            >
              <Navigation className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 text-left">
                <span className="block data text-[10px] uppercase opacity-70">
                  Fly to
                </span>
                <span className="block truncate text-[13px] font-medium">
                  {next.label}
                </span>
              </span>
              <kbd className="data ml-1 text-[11px] opacity-60 pointer-coarse:hidden">
                T
              </kbd>
            </button>

            <p className="data hidden text-[11px] text-muted-foreground lg:block pointer-coarse:hidden">
              <span className="bg-background px-1.5 py-1">
                WASD or arrows to drive / Shift to boost / Esc to exit
              </span>
            </p>

            {/* There is nowhere to drive inside the black hole. */}
            {panel !== "contact" && <BoostButton />}
          </div>
        </div>
      </div>

      {panel && (
        <Panel id={panel} stops={layout.stops} content={content} next={next} />
      )}
    </div>
  );
}

/** Drag anywhere. The stick appears under the thumb. */
function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);

  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
    const { stick } = sim.input;
    stick.active = true;
    readJoystick(stick, 0, 0);
    if (base.current && knob.current) {
      base.current.style.transform = `translate(${event.clientX - box.left}px, ${event.clientY - box.top}px)`;
      base.current.style.visibility = "visible";
      knob.current.style.transform = "";
    }
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const origin = pointer.current;
    if (!origin || origin.id !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    readJoystick(sim.input.stick, dx, dy);
    if (knob.current) {
      const pull = Math.min(1, JOYSTICK_RADIUS / Math.max(Math.hypot(dx, dy), 1));
      knob.current.style.transform = `translate(${dx * pull}px, ${dy * pull}px)`;
    }
  };

  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    sim.input.stick.active = false;
    if (base.current) base.current.style.visibility = "hidden";
  };

  return (
    <div
      className="absolute inset-0 touch-none select-none overflow-hidden"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div
        ref={base}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0"
        style={{ visibility: "hidden" }}
      >
        <div
          className="absolute rounded-full border border-foreground/60"
          style={{
            width: JOYSTICK_RADIUS * 2,
            height: JOYSTICK_RADIUS * 2,
            left: -JOYSTICK_RADIUS,
            top: -JOYSTICK_RADIUS,
          }}
        />
        <div
          ref={knob}
          className="absolute -left-5 -top-5 size-10 rounded-full bg-foreground"
        />
      </div>
    </div>
  );
}

/** Hold to boost, or tap for a short burst that leaves the thumb free. */
function BoostButton() {
  const stop = () => {
    sim.input.boostHeld = false;
  };
  const burst = () => {
    sim.input.boostUntil = sim.time + BOOST_TAP_SECONDS;
  };

  return (
    <button
      type="button"
      className={`${CONTROL} size-20 shrink-0 flex-col justify-center gap-1 px-0 touch-none`}
      onPointerDown={() => {
        sim.input.boostHeld = true;
        burst();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(event) => event.preventDefault()}
      // Keyboard and screen-reader presses arrive with no pointer detail.
      onClick={(event) => event.detail === 0 && burst()}
    >
      <ChevronsUp className="size-5" aria-hidden="true" />
      <span className="data text-[11px]">BOOST</span>
    </button>
  );
}

/** Writes straight to the DOM, so the HUD never re-renders per frame. */
function Readout() {
  const speed = useRef<HTMLSpanElement>(null);
  const fps = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      if (speed.current) {
        const value = Math.round(Math.abs(sim.craft.speed) * 3.6);
        speed.current.textContent = String(value).padStart(3, "0");
      }
      if (fps.current) {
        fps.current.textContent = `${Math.round(sim.fps)} FPS / ${useWorld.getState().tier.toUpperCase()}`;
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <p
      aria-hidden="true"
      className="data flex min-h-11 flex-col items-end max-[359px]:hidden justify-center bg-background px-2 text-[12px]"
    >
      <span>
        <span ref={speed}>000</span> KM/H
      </span>
      {SHOW_FPS && <span ref={fps} className="text-[10px] text-muted-foreground" />}
    </p>
  );
}
