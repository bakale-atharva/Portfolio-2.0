"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import {
  CanvasTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  TextureLoader,
  type Texture,
} from "three";
import {
  BILLBOARD_BASE,
  BILLBOARD_HEIGHT,
  BILLBOARD_WIDTH,
  type Billboard,
  type CityLayout,
} from "@/lib/world/layout";
import { damp } from "@/lib/world/math";
import { sim } from "@/lib/world/sim";
import { createBoardMaterial, createLabelMaterial } from "./materials";

const LOAD_WITHIN = 400;
const BURST_DISTANCE = 15;
const LABEL_HEIGHT = 1.7;
/** Texture pixels per metre. */
const LABEL_DETAIL = 60;
const loader = new TextureLoader();

/** The site's own image service, at a size the page already uses. */
function pictureUrl(source: string) {
  return `/_next/image?url=${encodeURIComponent(source)}&w=828&q=75`;
}

function smooth(texture: Texture) {
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/** White text on black. The material turns that into the theme's colours. */
function drawText(text: string, width: number, height: number, size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * LABEL_DETAIL);
  canvas.height = Math.round(height * LABEL_DETAIL);
  const context = canvas.getContext("2d");
  if (context) {
    const family = getComputedStyle(document.body).fontFamily;
    const room = canvas.width * 0.94;
    let pixels = size * LABEL_DETAIL;
    context.font = `600 ${pixels}px ${family}`;
    // Long names shrink to fit instead of running off the edge.
    pixels *= Math.min(1, room / context.measureText(text).width);
    context.font = `600 ${pixels}px ${family}`;
    context.fillStyle = "#000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#fff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, canvas.width / 2, canvas.height * 0.53);
  }
  return smooth(new CanvasTexture(canvas));
}

interface Sign {
  board: Billboard;
  group: Group;
  material: ReturnType<typeof createBoardMaterial>;
  picture: "waiting" | "loading" | "done";
}

function createSigns(billboards: Billboard[]) {
  const face = new PlaneGeometry(BILLBOARD_WIDTH, BILLBOARD_HEIGHT);
  const strip = new PlaneGeometry(BILLBOARD_WIDTH, LABEL_HEIGHT);
  const signs = billboards.map((board, i): Sign => {
    const { image, title } = board;
    const card = drawText(title, BILLBOARD_WIDTH, BILLBOARD_HEIGHT, 3.4);
    const material = createBoardMaterial(card, i * 7.3);
    const front = new Mesh(face, material);
    front.position.y = BILLBOARD_BASE + BILLBOARD_HEIGHT / 2;
    const group = new Group();
    group.position.set(board.x, 0, board.z);
    group.add(front);
    // The name is already on the front when there is no screenshot.
    if (image) {
      const text = drawText(title, BILLBOARD_WIDTH, LABEL_HEIGHT, 1.25);
      const label = new Mesh(strip, createLabelMaterial(text));
      label.position.y = BILLBOARD_BASE + BILLBOARD_HEIGHT + 0.3 + LABEL_HEIGHT / 2;
      group.add(label);
    }
    group.children.forEach((child) => {
      child.frustumCulled = false;
      child.renderOrder = 1;
    });
    return { board, group, material, picture: image ? "waiting" : "done" };
  });

  return {
    signs,
    dispose() {
      face.dispose();
      strip.dispose();
      for (const { group } of signs) {
        for (const child of group.children) {
          const { material } = child as Mesh<PlaneGeometry, Sign["material"]>;
          (material.uniforms.uText.value as Texture).dispose();
          (material.uniforms.uMap?.value as Texture | null)?.dispose();
          material.dispose();
        }
      }
    },
  };
}

/** Projects along the street. Screenshots are the only colour in the city. */
export function Billboards({ layout }: { layout: CityLayout }) {
  const root = useRef<Group>(null);
  const latest = useRef<Sign[]>([]);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    const parent = root.current;
    let built: ReturnType<typeof createSigns> | null = null;
    let cancelled = false;
    // Drawn too early, the names would use a fallback font.
    void document.fonts.ready.then(() => {
      if (cancelled || !parent) return;
      built = createSigns(layout.billboards);
      latest.current = built.signs;
      const groups = built.signs.map(({ group }) => group);
      groups.forEach((group) => {
        group.visible = false;
        parent.add(group);
      });
      void gl.compileAsync(parent, camera, scene).then(() => {
        groups.forEach((group) => (group.visible = true));
      });
    });
    return () => {
      cancelled = true;
      latest.current = [];
      parent?.clear();
      built?.dispose();
    };
  }, [layout, gl, scene, camera]);

  useFrame((_, delta) => updateSigns(latest.current, delta));

  return <group ref={root} />;
}

function updateSigns(signs: Sign[], delta: number) {
  const { craft } = sim;
  let next: Sign | null = null;
  let nearest = LOAD_WITHIN;
  let loading = false;

  for (const sign of signs) {
    const { board, material, picture } = sign;
    const { uniforms } = material;
    const beside = Math.max(0, Math.abs(board.x - craft.x) - BILLBOARD_WIDTH / 2);
    const distance = Math.hypot(beside, board.z - craft.z);
    uniforms.uBurst.value = Math.max(0, 1 - distance / BURST_DISTANCE) * 1.25;
    if (uniforms.uMap.value) {
      uniforms.uLoaded.value = damp(uniforms.uLoaded.value, 1, 5, Math.min(delta, 0.1));
    }
    if (picture === "loading") loading = true;
    if (picture === "waiting" && distance < nearest) {
      nearest = distance;
      next = sign;
    }
  }
  // One at a time, nearest first.
  if (next && !loading) loadPicture(next);
}

function loadPicture(sign: Sign) {
  sign.picture = "loading";
  loader.load(
    pictureUrl(sign.board.image),
    (texture) => {
      sign.picture = "done";
      // The city may have been taken down while this was loading.
      if (!sign.group.parent) {
        texture.dispose();
        return;
      }
      const image = texture.image as HTMLImageElement;
      sign.material.uniforms.uImageAspect.value = image.width / image.height;
      sign.material.uniforms.uMap.value = smooth(texture);
    },
    undefined,
    // The name stays on the billboard.
    () => (sign.picture = "done"),
  );
}
