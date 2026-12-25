"use client";

import { useEffect, useMemo } from "react";
import {
  BILLBOARD_BASE,
  BILLBOARD_HEIGHT,
  BILLBOARD_WIDTH,
  createRandom,
  type CityLayout,
} from "@/lib/world/layout";
import { createBoxes, frontMaterial, solidMaterial, type Box } from "./materials";

/** Short enough to follow the curve when the street folds. */
const RAIL_LENGTH = 9;

/** Kerb rails, billboard frames and the bars round the black hole. */
export function StreetFurniture({ layout }: { layout: CityLayout }) {
  const [behind, inFront] = useMemo(
    () =>
      [[...rails(layout), ...ring(layout)], frames(layout)].map((boxes) =>
        createBoxes(boxes.length, (i) => boxes[i]),
      ),
    [layout],
  );
  useEffect(
    () => () => {
      behind.dispose();
      inFront.dispose();
    },
    [behind, inFront],
  );

  return (
    <>
      <mesh geometry={behind} material={solidMaterial} frustumCulled={false} />
      <mesh
        geometry={inFront}
        material={frontMaterial}
        frustumCulled={false}
        renderOrder={1}
      />
    </>
  );
}

/** The craft cannot cross the kerb, so there has to be something to see. */
function rails({ street, blackHole }: CityLayout): Box[] {
  const boxes: Box[] = [];
  const north = blackHole.z + blackHole.radius;
  for (const side of [-1, 1]) {
    const x = side * (street.halfWidth + 0.15);
    for (let z = street.south; z > north; z -= RAIL_LENGTH) {
      boxes.push(
        { x, y: 0.95, z: z - RAIL_LENGTH / 2, w: 0.12, h: 0.12, d: RAIL_LENGTH, seed: 0.25 },
        { x, y: 0, z, w: 0.14, h: 1, d: 0.14, seed: 0.5 },
      );
    }
  }
  return boxes;
}

function frames({ billboards }: CityLayout): Box[] {
  const half = BILLBOARD_WIDTH / 2;
  const top = BILLBOARD_BASE + BILLBOARD_HEIGHT;
  return billboards.flatMap(({ x, z }) => [
    { x: x - half, y: 0, z, w: 0.3, h: top, d: 0.3 },
    { x: x + half, y: 0, z, w: 0.3, h: top, d: 0.3 },
    { x, y: top, z, w: BILLBOARD_WIDTH + 0.3, h: 0.3, d: 0.3 },
  ]);
}

function ring({ blackHole }: CityLayout): Box[] {
  const random = createRandom(7);
  const bars = 110;
  return Array.from({ length: bars }, (_, i) => {
    const angle = (i / bars) * Math.PI * 2;
    const radius = blackHole.radius * (1.05 + random() * 0.12);
    return {
      x: blackHole.x + Math.sin(angle) * radius,
      y: 0,
      z: blackHole.z + Math.cos(angle) * radius,
      w: 0.3,
      h: 0.6 + random() * 5,
      d: 0.3,
      seed: 0.3,
    };
  });
}
