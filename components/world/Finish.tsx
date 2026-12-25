"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, type Mesh } from "three";
import { sim } from "@/lib/world/sim";
import { useWorld } from "@/lib/world/store";
import { finishCopy, finishMaterial, finishUniforms } from "./effects";

/** Film-like, and slow enough not to buzz. */
const GRAIN_PER_SECOND = 18;

/**
 * Bloom and grain over the finished picture, on strong devices. Left off
 * behind the headline, where the city should be as crisp as the page.
 */
export function Finish({ reducedMotion }: { reducedMotion: boolean }) {
  const mesh = useRef<Mesh>(null);
  // One triangle that covers the screen.
  const geometry = useMemo(
    () =>
      new BufferGeometry().setAttribute(
        "position",
        new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
      ),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      finishCopy.release();
    },
    [geometry],
  );

  useFrame(() => {
    if (!mesh.current) return;
    mesh.current.visible = useWorld.getState().mode === "world";
    if (reducedMotion) return;
    finishUniforms.uGrain.value = Math.floor(sim.time * GRAIN_PER_SECOND) % 61;
  });

  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={finishMaterial}
      frustumCulled={false}
      renderOrder={10}
      onBeforeRender={(renderer) => finishCopy.take(renderer)}
    />
  );
}
