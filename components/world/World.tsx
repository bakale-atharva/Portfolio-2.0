"use client";

import { PerformanceMonitor } from "@react-three/drei/core/PerformanceMonitor";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Group } from "three";
import { getTheme } from "@/lib/theme";
import { damp } from "@/lib/world/math";
import { buildCity, type CityContent } from "@/lib/world/layout";
import { TIERS } from "@/lib/world/quality";
import { loadCity, sim, tick } from "@/lib/world/sim";
import { failWorld, lowerTier, useWorld } from "@/lib/world/store";
import { CameraRig } from "./CameraRig";
import { City } from "./City";
import { Craft } from "./Craft";
import { Finish } from "./Finish";
import { Hud } from "./hud/Hud";
import { uniforms } from "./materials";

/** Loaded on demand by `WorldGate`. Nothing else may import this file. */
export default function World({
  content,
  active,
}: {
  content: CityContent;
  active: boolean;
}) {
  const layout = useMemo(() => buildCity(content), [content]);
  const mode = useWorld((state) => state.mode);
  const tier = useWorld((state) => state.tier);
  const reducedMotion = useWorld((state) => state.reducedMotion);
  // Fixed when the context is created, so it cannot follow the tier down.
  const [antialias] = useState(TIERS[tier].antialias);
  const { maxPixelRatio, towers, lens, finish } = TIERS[tier];

  useEffect(() => loadCity(layout), [layout]);

  return (
    <>
      <Canvas
        aria-hidden="true"
        frameloop={active ? "always" : "never"}
        dpr={[1, maxPixelRatio]}
        gl={{ antialias, alpha: false, powerPreference: "high-performance" }}
        camera={{ near: 0.4, far: 1500 }}
        // The HUD handles input, so the page behind the headline still scrolls.
        style={{ pointerEvents: "none" }}
      >
        <PerformanceMonitor bounds={() => [42, 60]} onDecline={lowerTier}>
          <Driver reducedMotion={reducedMotion} />
          <CameraRig reducedMotion={reducedMotion} />
          <Compiled>
            <City layout={layout} towers={towers} lens={lens} />
            <Craft reducedMotion={reducedMotion} />
            {finish && <Finish reducedMotion={reducedMotion} />}
          </Compiled>
        </PerformanceMonitor>
      </Canvas>
      {mode === "world" && <Hud layout={layout} content={content} />}
    </>
  );
}

/**
 * Builds every shader before anything is drawn, the black hole's included, so
 * nothing stutters when it first comes into view.
 */
function Compiled({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const drawn = useRef(0);

  useEffect(() => {
    const parts = group.current;
    let cancelled = false;
    void gl.compileAsync(scene, camera).then(() => {
      if (!cancelled && parts) parts.visible = true;
    });
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera]);

  useFrame(() => {
    if (!group.current?.visible || drawn.current > 2) return;
    // Show the canvas once it has something on it.
    if (++drawn.current === 3) useWorld.setState({ ready: true });
  });

  return (
    <group ref={group} visible={false}>
      {children}
    </group>
  );
}

/** Moves the simulation on, then copies it into the shared uniforms. */
function Driver({ reducedMotion }: { reducedMotion: boolean }) {
  const gl = useThree((state) => state.gl);
  const light = useRef<number | null>(null);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", failWorld);
    return () => canvas.removeEventListener("webglcontextlost", failWorld);
  }, [gl]);

  useFrame((_, delta) => {
    tick(delta, useWorld.getState().mode === "world", reducedMotion);
    if (delta > 0) sim.fps = damp(sim.fps, 1 / delta, 2, Math.min(delta, 0.1));

    const wanted = getTheme() === "light" ? 1 : 0;
    light.current = damp(light.current ?? wanted, wanted, 10, Math.min(delta, 0.1));
    if (Math.abs(light.current - wanted) < 0.004) light.current = wanted;
    uniforms.uBackground.value.setScalar(light.current);
    uniforms.uInk.value.setScalar(1 - light.current);
    gl.setClearColor(uniforms.uBackground.value);

    uniforms.uFold.value = sim.fold;
    uniforms.uFog.value = 0.0033 - sim.fold * 0.0011;
    uniforms.uOrigin.value.set(sim.craft.x, 0, sim.craft.z);
    uniforms.uDirection.value.set(
      Math.sin(sim.foldHeading),
      -Math.cos(sim.foldHeading),
    );
  });

  return null;
}
