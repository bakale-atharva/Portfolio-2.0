"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { PlaneGeometry, type Mesh } from "three";
import type { CityLayout } from "@/lib/world/layout";
import { sim } from "@/lib/world/sim";
import { HOLE_SPAN, holeMaterial, holeUniforms } from "./materials";

/** Height of the centre and size of the shadow, as shares of the radius. */
const CENTRE = 0.95;
const SHADOW = 0.72;

/** The end of the street. A flat disc that always faces the camera. */
export function BlackHole({ layout }: { layout: CityLayout }) {
  const mesh = useRef<Mesh>(null);
  const { x, z, radius } = layout.blackHole;
  const geometry = useMemo(() => {
    const size = radius * SHADOW * HOLE_SPAN;
    return new PlaneGeometry(size, size);
  }, [radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ camera }) => {
    if (!mesh.current) return;
    mesh.current.rotation.y = Math.atan2(
      camera.position.x - x,
      camera.position.z - z,
    );
    holeUniforms.uTime.value = sim.time % 1000;
  });

  return (
    <mesh
      ref={mesh}
      position={[x, radius * CENTRE, z]}
      geometry={geometry}
      material={holeMaterial}
      frustumCulled={false}
    />
  );
}
