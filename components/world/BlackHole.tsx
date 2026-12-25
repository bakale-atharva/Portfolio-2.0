"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { PlaneGeometry, type Group, type Mesh } from "three";
import type { CityLayout } from "@/lib/world/layout";
import { sim } from "@/lib/world/sim";
import { LENS_SPAN, lensCopy, lensMaterial } from "./effects";
import { HOLE_SPAN, holeMaterial, holeUniforms } from "./materials";

/** Height of the centre and size of the shadow, as shares of the radius. */
const CENTRE = 0.95;
const SHADOW = 0.72;
/** Further away it is lost in the haze, so there is nothing to bend. */
const LENS_WITHIN = 560;

/**
 * The end of the street. A flat disc that always faces the camera. With
 * `lens`, it also bends whatever has been drawn behind it.
 */
export function BlackHole({ layout, lens }: { layout: CityLayout; lens: boolean }) {
  const group = useRef<Group>(null);
  const disc = useRef<Mesh>(null);
  const bent = useRef<Mesh>(null);
  const { x, z, radius } = layout.blackHole;
  const [discShape, lensShape] = useMemo(
    () =>
      [HOLE_SPAN, LENS_SPAN].map((span) => {
        const size = radius * SHADOW * span;
        return new PlaneGeometry(size, size);
      }),
    [radius],
  );
  useEffect(
    () => () => {
      discShape.dispose();
      lensShape.dispose();
    },
    [discShape, lensShape],
  );
  useEffect(() => {
    if (lens) return lensCopy.release;
  }, [lens]);

  useFrame(({ camera }) => {
    if (!group.current || !disc.current) return;
    const dx = camera.position.x - x;
    const dz = camera.position.z - z;
    group.current.rotation.y = Math.atan2(dx, dz);
    holeUniforms.uTime.value = sim.time % 1000;
    const bending = lens && Math.hypot(dx, dz) < LENS_WITHIN;
    disc.current.visible = !bending;
    if (bent.current) bent.current.visible = bending;
  });

  return (
    <group ref={group} position={[x, radius * CENTRE, z]}>
      <mesh
        ref={disc}
        geometry={discShape}
        material={holeMaterial}
        frustumCulled={false}
      />
      {lens && (
        <mesh
          ref={bent}
          geometry={lensShape}
          material={lensMaterial}
          frustumCulled={false}
          onBeforeRender={(renderer) => lensCopy.take(renderer)}
        />
      )}
    </group>
  );
}
