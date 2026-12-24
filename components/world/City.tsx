"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { PlaneGeometry, type Mesh } from "three";
import {
  BILLBOARD_WIDTH,
  createRandom,
  ROAD_HALF_WIDTH,
  TOWER_STRIDE,
  type CityLayout,
} from "@/lib/world/layout";
import { sim } from "@/lib/world/sim";
import {
  createBoxes,
  groundMaterial,
  groundUniforms,
  solidMaterial,
  towerMaterial,
  type Box,
} from "./materials";

const GROUND_SIZE = 1500;
const GROUND_SEGMENTS = 150;
const GROUND_STEP = GROUND_SIZE / GROUND_SEGMENTS;

export function City({ layout, towers }: { layout: CityLayout; towers: number }) {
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
  const landmarkGeometry = useMemo(() => {
    const boxes = buildLandmarks(layout);
    return createBoxes(boxes.length, (i) => boxes[i]);
  }, [layout]);

  useEffect(() => () => towerGeometry.dispose(), [towerGeometry]);
  useEffect(() => () => landmarkGeometry.dispose(), [landmarkGeometry]);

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
      <mesh
        geometry={landmarkGeometry}
        material={solidMaterial}
        frustumCulled={false}
      />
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
    const { north, south, east, west } = layout.arms;
    groundUniforms.uArms.value = [north, south, east, west];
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

/** Outlines that mark each stop until the districts are built. */
function buildLandmarks(layout: CityLayout): Box[] {
  const boxes: Box[] = [];

  for (const stop of layout.stops) {
    boxes.push({ x: stop.x, y: 14, z: stop.z, w: 0.16, h: 120, d: 0.16 });
  }

  const half = BILLBOARD_WIDTH / 2;
  for (const { x, z } of layout.billboards) {
    boxes.push(
      { x: x - half, y: 0, z, w: 0.25, h: 9, d: 0.25 },
      { x: x + half, y: 0, z, w: 0.25, h: 9, d: 0.25 },
      { x, y: 9, z, w: BILLBOARD_WIDTH + 0.25, h: 0.25, d: 0.25 },
    );
  }

  const post = ROAD_HALF_WIDTH - 0.6;
  for (const { x, z } of layout.gates) {
    boxes.push(
      { x, y: 0, z: z - post, w: 0.5, h: 17, d: 0.5 },
      { x, y: 0, z: z + post, w: 0.5, h: 17, d: 0.5 },
      { x, y: 17, z, w: 0.5, h: 0.5, d: post * 2 + 0.5 },
    );
  }

  const { blackHole } = layout;
  const random = createRandom(7);
  const bars = 96;
  for (let i = 0; i < bars; i++) {
    const angle = (i / bars) * Math.PI * 2;
    boxes.push({
      x: blackHole.x + Math.sin(angle) * blackHole.radius,
      y: 0,
      z: blackHole.z + Math.cos(angle) * blackHole.radius,
      w: 0.3,
      h: 1 + random() * 11,
      d: 0.3,
    });
  }
  return boxes;
}
