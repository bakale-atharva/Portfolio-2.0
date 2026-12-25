"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, type Group, type Mesh } from "three";
import { BRAND_BARS } from "@/components/datamatics/Marks";
import { sim } from "@/lib/world/sim";
import { createBoxes, frontMaterial, trailMaterial, trailUniforms } from "./materials";

const SCALE = 0.22;
const HOVER = 0.9;
const TRAIL_SAMPLES = 44;
const TRAIL_SPACING = 0.9;

/** The "A" from the logo, laid flat with its peak pointing forward. */
export function Craft({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<Group>(null);
  const geometry = useMemo(
    () =>
      createBoxes(BRAND_BARS.length, (i) => {
        const bar = BRAND_BARS[i];
        return {
          x: (bar.x + bar.w / 2 - 10) * SCALE,
          // The middle bars ride higher, like a hull.
          y: 0.28 * (1 - Math.abs(i - 3) / 3),
          z: (bar.y + bar.h / 2 - 10) * SCALE,
          w: bar.w * SCALE,
          h: 0.42,
          d: bar.h * SCALE,
        };
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    if (!group.current) return;
    const { craft, time, rush, swallow } = sim;
    const bob = reducedMotion ? 0 : Math.sin(time * 2.1) * 0.09 * (1 - rush);
    group.current.position.set(craft.x, HOVER + bob + swallow * 14, craft.z);
    group.current.scale.setScalar(1 - swallow * swallow);
    group.current.visible = swallow < 0.98;
    group.current.rotation.set(
      -rush * 0.05,
      -craft.heading,
      -craft.steer * (0.12 + rush * 0.4),
      "YXZ",
    );
  });

  return (
    <>
      <group ref={group}>
        <mesh
          geometry={geometry}
          material={frontMaterial}
          frustumCulled={false}
          renderOrder={3}
        />
      </group>
      {!reducedMotion && <Trail />}
    </>
  );
}

/** One ribbon per bar, laid down as the craft moves. */
function Trail() {
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(() => {
    const bars = BRAND_BARS.length;
    const positions = new Float32Array(bars * TRAIL_SAMPLES * 2 * 3);
    const fades = new Float32Array(bars * TRAIL_SAMPLES * 2);
    const indices: number[] = [];
    for (let bar = 0; bar < bars; bar++) {
      for (let i = 0; i < TRAIL_SAMPLES; i++) {
        const at = (bar * TRAIL_SAMPLES + i) * 2;
        const fade = (1 - i / (TRAIL_SAMPLES - 1)) ** 2;
        fades[at] = fade;
        fades[at + 1] = fade;
        if (i < TRAIL_SAMPLES - 1) {
          indices.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
          // Both windings, so it shows from above and below.
          indices.push(at + 2, at + 1, at, at + 3, at + 1, at + 2);
        }
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("aFade", new BufferAttribute(fades, 1));
    geometry.setIndex(indices);
    return geometry;
  }, []);
  /** x, y, z, heading per sample, newest first. */
  const history = useRef<Float32Array | null>(null);
  const jumps = useRef(0);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    const attribute = mesh.current?.geometry.getAttribute("position");
    if (!attribute) return;
    const positions = attribute.array;
    const { craft, rush } = sim;
    let samples = history.current;
    if (!samples || jumps.current !== sim.jumps) {
      jumps.current = sim.jumps;
      samples = history.current ??= new Float32Array(TRAIL_SAMPLES * 4);
      for (let i = 0; i < TRAIL_SAMPLES; i++) {
        samples[i * 4] = craft.x;
        samples[i * 4 + 1] = HOVER;
        samples[i * 4 + 2] = craft.z;
        samples[i * 4 + 3] = craft.heading;
      }
    }
    // The first sample is pinned to the craft. A new one starts once it has
    // moved far enough, so the length does not depend on the frame rate.
    const gap = Math.hypot(samples[4] - craft.x, samples[6] - craft.z);
    if (gap > TRAIL_SPACING) samples.copyWithin(4, 0, (TRAIL_SAMPLES - 1) * 4);
    samples[0] = craft.x;
    samples[1] = HOVER;
    samples[2] = craft.z;
    samples[3] = craft.heading;

    let at = 0;
    for (let bar = 0; bar < BRAND_BARS.length; bar++) {
      const shape = BRAND_BARS[bar];
      const across = (shape.x + shape.w / 2 - 10) * SCALE;
      const back = (shape.y + shape.h - 10) * SCALE;
      const half = shape.w * SCALE * 0.22;
      for (let i = 0; i < TRAIL_SAMPLES; i++) {
        const x = samples[i * 4];
        const z = samples[i * 4 + 2];
        const sin = Math.sin(samples[i * 4 + 3]);
        const cos = Math.cos(samples[i * 4 + 3]);
        for (let edge = -1; edge <= 1; edge += 2) {
          const offset = across + edge * half;
          positions[at++] = x + cos * offset - sin * back;
          positions[at++] = samples[i * 4 + 1];
          positions[at++] = z + sin * offset + cos * back;
        }
      }
    }
    attribute.needsUpdate = true;
    trailUniforms.uStrength.value = Math.min(rush * 1.3, 0.85);
  });

  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={trailMaterial}
      frustumCulled={false}
      renderOrder={2}
    />
  );
}
