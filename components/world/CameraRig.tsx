"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { damp } from "@/lib/world/math";
import { sim } from "@/lib/world/sim";
import { useWorld } from "@/lib/world/store";

const DIVE_SECONDS = 1.9;
/** Same as the `sm` breakpoint, where the details move to the side. */
const SIDE_PANEL_FROM = 640;

const heroPosition = new Vector3();
const heroTarget = new Vector3();
const chasePosition = new Vector3();
const chaseTarget = new Vector3();
const target = new Vector3();

function smooth(t: number) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** High and slow behind the headline, low and close behind the craft. */
export function CameraRig({ reducedMotion }: { reducedMotion: boolean }) {
  const dive = useRef(0);
  const follow = useRef<number | null>(null);
  const jumps = useRef(0);
  const shift = useRef({ x: 0, y: 0 });

  useFrame(({ camera, size }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const dt = Math.min(delta, 0.1);
    const { craft, time, rush, fold, swallow } = sim;
    const { mode, panel } = useWorld.getState();
    const inWorld = mode === "world";

    if (!inWorld) dive.current = 0;
    else if (reducedMotion) dive.current = 1;
    else dive.current = Math.min(dive.current + dt / DIVE_SECONDS, 1);
    const blend = smooth(dive.current);

    // Portrait sees less to the sides, so sit higher, further and wider.
    const portrait = Math.max(0, Math.min((1.25 - size.width / size.height) / 0.75, 1));

    const drift = reducedMotion ? 0 : time * 0.06;
    heroPosition.set(Math.sin(drift) * 34, 40 + Math.sin(drift * 0.7) * 5, 104);
    heroTarget.set(Math.sin(drift) * -12, 26 + portrait * 6, -60);

    if (follow.current === null || jumps.current !== sim.jumps) {
      follow.current = craft.heading;
      jumps.current = sim.jumps;
    }
    // Heading lags a little, which shows the craft turning.
    follow.current = damp(follow.current, craft.heading, reducedMotion ? 14 : 5.5, dt);
    const sin = Math.sin(follow.current);
    const cos = Math.cos(follow.current);
    // Falling in, stay back far enough to see the whole hole.
    const distance = 12 + portrait * (5 + swallow * 45) + rush * 2.5 + swallow * 72;
    const height = 4.6 + portrait * 3.6 - rush * 0.8 + swallow * 10;
    chasePosition.set(craft.x - sin * distance, height, craft.z + cos * distance);
    const lead = 16;
    chaseTarget.set(
      craft.x + sin * lead,
      2.4 + fold * 9 + swallow * 21,
      craft.z - cos * lead,
    );

    camera.position.lerpVectors(heroPosition, chasePosition, blend);
    target.lerpVectors(heroTarget, chaseTarget, blend);
    if (!reducedMotion && craft.impact > 4) {
      const shake = Math.min(craft.impact / 60, 0.5);
      camera.position.x += Math.sin(time * 71) * shake;
      camera.position.y += Math.sin(time * 83) * shake * 0.6;
    }
    camera.lookAt(target);

    // Keep the craft and the billboard clear of the details.
    const open = inWorld && panel !== null;
    const beside = size.width >= SIDE_PANEL_FROM;
    const rate = reducedMotion ? 30 : 4;
    const { current: view } = shift;
    view.x = damp(view.x, open && beside ? 0.5 : 0, rate, dt);
    view.y = damp(view.y, open && !beside ? 0.21 : 0, rate, dt);
    if (view.x + view.y > 0.001) {
      camera.setViewOffset(
        size.width,
        size.height,
        view.x * Math.min(400, size.width * 0.5),
        view.y * size.height,
        size.width,
        size.height,
      );
    } else if (camera.view?.enabled) {
      camera.clearViewOffset();
    }

    const wide = reducedMotion ? 0 : rush * 14 + fold * 10;
    const fov = 50 + blend * (12 + portrait * 10 + wide);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
