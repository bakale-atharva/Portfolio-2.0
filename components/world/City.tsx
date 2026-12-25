"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { PlaneGeometry, type Mesh } from "three";
import {
  ROAD_HALF_WIDTH,
  TOWER_STRIDE,
  type CityLayout,
} from "@/lib/world/layout";
import { sim } from "@/lib/world/sim";
import { BlackHole } from "./BlackHole";
import { Billboards } from "./Billboards";
import {
  createBoxes,
  groundMaterial,
  groundUniforms,
  towerMaterial,
} from "./materials";
import { StreetFurniture } from "./StreetFurniture";

const GROUND_SIZE = 1500;
const GROUND_SEGMENTS = 150;
const GROUND_STEP = GROUND_SIZE / GROUND_SEGMENTS;

export function City({
  layout,
  towers,
  lens,
}: {
  layout: CityLayout;
  towers: number;
  lens: boolean;
}) {
  const towerGeometry = useMemo(
    () =>
      createBoxes(layout.towerCount, (i) => {
        const [x, z, w, d, h, seed] = layout.towers.subarray(
          i * TOWER_STRIDE,
          (i + 1) * TOWER_STRIDE,
        );
        return { x, y: 0, z, w, d, h, seed };
      }),
    [layout],
  );

  useEffect(() => () => towerGeometry.dispose(), [towerGeometry]);

  const drawn = Math.min(towers, layout.towerCount);

  return (
    <>
      <Ground layout={layout} />
      <mesh material={towerMaterial} frustumCulled={false}>
        <primitive
          object={towerGeometry}
          attach="geometry"
          instanceCount={drawn}
          dispose={null}
        />
      </mesh>
      <Billboards layout={layout} />
      <BlackHole layout={layout} lens={lens} />
      <StreetFurniture layout={layout} />
    </>
  );
}

/** Follows the craft in whole steps, so its vertices never swim. */
function Ground({ layout }: { layout: CityLayout }) {
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(
    () =>
      new PlaneGeometry(
        GROUND_SIZE,
        GROUND_SIZE,
        GROUND_SEGMENTS,
        GROUND_SEGMENTS,
      ).rotateX(-Math.PI / 2),
    [],
  );

  useEffect(() => {
    const { blackHole } = layout;
    groundUniforms.uEnd.value = blackHole.z + blackHole.radius;
    groundUniforms.uRoad.value = ROAD_HALF_WIDTH;
  }, [layout]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    mesh.current?.position.set(
      Math.round(sim.craft.x / GROUND_STEP) * GROUND_STEP,
      0,
      Math.round(sim.craft.z / GROUND_STEP) * GROUND_STEP,
    );
  });

  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={groundMaterial}
      frustumCulled={false}
    />
  );
}
