import {
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  BoxGeometry,
  DoubleSide,
  ShaderMaterial,
  type Texture,
  Vector2,
  Vector3,
} from "three";
import { BILLBOARD_HEIGHT, BILLBOARD_WIDTH } from "@/lib/world/layout";

/** One set of uniforms, shared by every material and updated once a frame. */
export const uniforms = {
  uBackground: { value: new Color(0, 0, 0) },
  uInk: { value: new Color(1, 1, 1) },
  uFold: { value: 0 },
  uOrigin: { value: new Vector3() },
  uDirection: { value: new Vector2(0, -1) },
  uFog: { value: 0.0032 },
};

/**
 * Bends the world ahead of the craft up and back over its head. Distance along
 * the street becomes distance around a circle, then carries on upside down.
 */
const FOLD = /* glsl */ `
  uniform float uFold;
  uniform vec3 uOrigin;
  uniform vec2 uDirection;
  const float FOLD_START = 46.0;
  const float FOLD_RADIUS = 125.0;
  const float HALF_TURN = 3.14159265;

  vec3 foldWorld(vec3 p) {
    if (uFold <= 0.0) return p;
    vec2 offset = p.xz - uOrigin.xz;
    float ahead = dot(offset, uDirection);
    float along = ahead - FOLD_START;
    if (along <= 0.0) return p;
    float radius = FOLD_RADIUS / uFold;
    float angle = min(along / radius, HALF_TURN);
    float rest = along - angle * radius;
    float arm = radius - p.y;
    float forward = sin(angle) * arm + cos(angle) * rest;
    float up = radius - cos(angle) * arm + sin(angle) * rest;
    vec2 side = offset - uDirection * ahead;
    vec2 ground = uOrigin.xz + side + uDirection * (FOLD_START + forward);
    return vec3(ground.x, up, ground.y);
  }
`;

export const SHADE = /* glsl */ `
  uniform vec3 uBackground;
  uniform vec3 uInk;
  uniform float uFog;
  varying float vDepth;

  vec4 shade(float amount) {
    float haze = vDepth * uFog;
    float light = clamp(amount, 0.0, 1.0) * exp(-haze * haze);
    return vec4(mix(uBackground, uInk, light), 1.0);
  }

  float hash(float n) {
    return fract(sin(n * 127.1) * 43758.5453);
  }
`;

const BOX_VERTEX = /* glsl */ `
  attribute vec3 iPosition;
  attribute vec3 iSize;
  attribute float iSeed;
  varying vec2 vFace;
  varying vec2 vExtent;
  varying float vSide;
  varying float vSeed;
  varying float vDepth;
  varying float vDim;
  ${FOLD}

  void main() {
    vDim = iSeed;
    vec3 local = position * iSize;
    vSide = 1.0 - abs(normal.y);
    vFace = local.xz;
    vExtent = iSize.xz;
    if (abs(normal.x) > 0.5) {
      vFace = local.zy;
      vExtent = iSize.zy;
    } else if (abs(normal.z) > 0.5) {
      vFace = local.xy;
      vExtent = iSize.xy;
    }
    // Faces are centred across, and measured up from the ground on the sides.
    vFace.x += vExtent.x * 0.5;
    if (vSide < 0.5) vFace.y += vExtent.y * 0.5;
    vSeed = iSeed + dot(normal, vec3(3.0, 5.0, 7.0));

    vec4 world = modelMatrix * vec4(iPosition + local, 1.0);
    vec4 view = viewMatrix * vec4(foldWorld(world.xyz), 1.0);
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

/** Hairline edges with barcode bars running up the sides. */
const TOWER_FRAGMENT = /* glsl */ `
  varying vec2 vFace;
  varying vec2 vExtent;
  varying float vSide;
  varying float vSeed;
  ${SHADE}

  void main() {
    // Dissolve towers that come between the camera and the craft.
    if (vDepth < 11.0) {
      float grain = hash(dot(floor(gl_FragCoord.xy), vec2(0.129, 0.782)));
      if (grain > smoothstep(4.0, 11.0, vDepth)) discard;
    }

    vec2 pixel = max(fwidth(vFace), vec2(1e-4));
    vec2 border = min(vFace, vExtent - vFace) / pixel;
    float edge = 1.0 - smoothstep(0.6, 1.6, min(border.x, border.y));
    // Thin out edges on faces only a few pixels wide, or the horizon turns solid.
    edge *= clamp(min(vExtent.x / pixel.x, vExtent.y / pixel.y) / 9.0, 0.12, 1.0);

    float slot = floor(vFace.x / 0.42);
    float roll = hash(slot + floor(vSeed * 97.0));
    float width = roll > 0.8 ? 0.62 : 0.24;
    float inSlot = fract(vFace.x / 0.42);
    float blur = pixel.x / 0.42;
    float bar = smoothstep(0.0, blur, inSlot) - smoothstep(width, width + blur, inSlot);
    float reach = vExtent.y * (0.25 + 0.75 * hash(slot * 1.7 + vSeed * 31.0));
    bar *= step(0.5, roll) * step(vFace.y, reach) * vSide;
    float average = 0.12 * vSide;
    float bars = mix(bar, average, smoothstep(0.3, 1.0, blur));

    gl_FragColor = shade(max(edge * 0.9, bars * 0.42));
  }
`;

const SOLID_FRAGMENT = /* glsl */ `
  varying float vSide;
  varying float vDim;
  ${SHADE}

  void main() {
    // For solid boxes the seed is how dim they are, from 0 to 1.
    gl_FragColor = shade(mix(1.0, 0.62, vSide) * (1.0 - vDim * 0.85));
  }
`;

const GROUND_VERTEX = /* glsl */ `
  varying vec2 vGround;
  varying float vDepth;
  ${FOLD}

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vGround = world.xz;
    vec4 view = viewMatrix * vec4(foldWorld(world.xyz), 1.0);
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const GROUND_FRAGMENT = /* glsl */ `
  varying vec2 vGround;
  // Where the street stops at the black hole.
  uniform float uEnd;
  uniform float uRoad;
  ${SHADE}

  float grid(float at, float period) {
    float pixel = fwidth(at);
    float distance = abs(fract(at / period - 0.5) - 0.5) * period;
    float line = 1.0 - smoothstep(pixel * 0.5, pixel * 1.5, distance);
    return line * (1.0 - smoothstep(period * 0.08, period * 0.35, pixel));
  }

  float strip(float at, float centre, float halfWidth) {
    float pixel = fwidth(at);
    return 1.0 - smoothstep(halfWidth, halfWidth + pixel, abs(at - centre));
  }

  // Kerb lines, barcode rumble strips and a dashed centre line.
  float road(float across, float along) {
    float side = abs(across);
    float pixel = fwidth(along);
    float kerb = strip(side, uRoad, 0.09);
    float slot = floor(along / 1.5);
    float tick = step(0.45, hash(slot)) * step(fract(along / 1.5), 0.5);
    float far = smoothstep(0.3, 1.2, pixel);
    float rumble = mix(tick, 0.28, far) * strip(side, uRoad - 1.0, 0.7) * 0.55;
    float dash = mix(step(fract(along / 9.0), 0.4), 0.4, smoothstep(2.0, 6.0, pixel));
    return max(max(kerb, rumble), dash * strip(side, 0.0, 0.12) * 0.8);
  }

  void main() {
    vec2 p = vGround;
    // Derivatives are undefined inside branches, so work everything out first.
    float street = road(p.x, p.y);
    float blocks = max(grid(p.x, 9.0), grid(p.y, 9.0)) * 0.17;
    blocks = max(blocks, max(grid(p.x, 54.0), grid(p.y, 54.0)) * 0.32);

    float light = abs(p.x) < uRoad + 0.3 && p.y > uEnd ? street : blocks;
    gl_FragColor = shade(light);
  }
`;

const TRAIL_VERTEX = /* glsl */ `
  attribute float aFade;
  varying float vFade;
  varying float vDepth;

  void main() {
    vFade = aFade;
    vec4 view = viewMatrix * vec4(position, 1.0);
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const TRAIL_FRAGMENT = /* glsl */ `
  varying float vFade;
  uniform float uStrength;
  ${SHADE}

  void main() {
    gl_FragColor = vec4(shade(1.0).rgb, vFade * uStrength);
  }
`;

export const SIGN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vDepth;
  ${FOLD}

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec4 view = viewMatrix * vec4(foldWorld(world.xyz), 1.0);
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

/** Shows the name until the screenshot is there. Breaks into pixels up close. */
const BOARD_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform sampler2D uText;
  uniform float uLoaded;
  uniform float uImageAspect;
  uniform float uBurst;
  uniform float uSeed;
  ${SHADE}

  void main() {
    // Readable from behind too.
    vec2 at = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);
    vec2 cells = vec2(68.0, 38.0);
    vec2 cell = floor(at * cells);
    if (hash(dot(cell, vec2(0.317, 1.713)) + uSeed) < uBurst) discard;

    vec2 from = uBurst > 0.0 ? (cell + 0.5) / cells : at;
    vec2 cover = uImageAspect > BOARD_ASPECT
      ? vec2(BOARD_ASPECT / uImageAspect, 1.0)
      : vec2(1.0, uImageAspect / BOARD_ASPECT);
    // Tall screenshots keep their top, where the page begins.
    vec2 crop = vec2((from.x - 0.5) * cover.x + 0.5, 1.0 - (1.0 - from.y) * cover.y);
    // Sampled at the original position's scale, so cell edges stay clean.
    vec3 image = textureGrad(uMap, crop, dFdx(at) * cover, dFdy(at) * cover).rgb;

    // Until then: the name over a faint barcode.
    float slot = floor(from.x * 60.0);
    float bar = step(0.5, hash(slot + uSeed)) * 0.14;
    float text = textureGrad(uText, from, dFdx(at), dFdy(at)).r;
    vec3 card = mix(uBackground, uInk, max(bar, text));

    float haze = vDepth * uFog;
    vec3 light = mix(card, image, uLoaded);
    gl_FragColor = vec4(mix(uBackground, light, exp(-haze * haze)), 1.0);
  }
`;

/** Text knocked out of a solid block, like the labels on the page. */
const LABEL_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uText;
  ${SHADE}

  void main() {
    vec2 at = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);
    gl_FragColor = shade(1.0 - texture2D(uText, at).r);
  }
`;

/** Width of the drawing, in radii of the shadow. */
export const HOLE_SPAN = 5;

/** Needs `uTime` and `hash`. Returns how solid and how bright a point is. */
export const HOLE = /* glsl */ `
  // At r = 1 is the edge of the shadow.
  vec2 blackHole(vec2 p, float r) {
    float shadow = 1.0 - smoothstep(1.0, 1.0 + fwidth(r), r);

    // Light bent into a ring just outside the shadow.
    float ring = smoothstep(0.98, 1.02, r) * exp(-max(r - 1.02, 0.0) * 9.0);
    // The far side of the disc, lifted over the top and under the bottom.
    float slot = floor((atan(p.y, p.x) + uTime * 0.12) * 26.0);
    float halo = smoothstep(1.08, 1.14, r) * (1.0 - smoothstep(1.2, 1.62, r));
    halo *= 0.25 + 0.75 * step(0.45, hash(slot));

    // The near side, seen almost edge on, passing in front.
    float d = length(vec2(p.x, (p.y + 0.12) * 7.5));
    float lane = floor(d * 16.0 - uTime * 1.6);
    float disc = smoothstep(1.15, 1.25, d) * (1.0 - smoothstep(1.7, 2.45, d));
    disc *= 0.2 + 0.8 * step(0.4, hash(lane));
    if (p.y > -0.12 && r < 1.0) disc = 0.0;

    return vec2(shadow, max(max(ring, halo * 0.75), disc));
  }
`;

const HOLE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  ${SHADE}
  ${HOLE}

  void main() {
    vec2 p = (vUv - 0.5) * HOLE_SPAN;
    vec2 hole = blackHole(p, length(p));
    gl_FragColor = vec4(shade(hole.y).rgb, max(hole.x, hole.y));
  }
`;

export const holeUniforms = { ...uniforms, uTime: { value: 0 } };

export const holeMaterial = new ShaderMaterial({
  uniforms: holeUniforms,
  defines: { HOLE_SPAN: HOLE_SPAN.toFixed(1) },
  vertexShader: SIGN_VERTEX,
  fragmentShader: HOLE_FRAGMENT,
  transparent: true,
  depthWrite: false,
});

export const towerMaterial = new ShaderMaterial({
  uniforms,
  vertexShader: BOX_VERTEX,
  fragmentShader: TOWER_FRAGMENT,
});

export const solidMaterial = new ShaderMaterial({
  uniforms,
  vertexShader: BOX_VERTEX,
  fragmentShader: SOLID_FRAGMENT,
});

/**
 * For the craft and the billboards. They always stand in front of the black
 * hole, so they are drawn after it and never appear a second time in its ring.
 */
export const frontMaterial = new ShaderMaterial({
  uniforms,
  vertexShader: BOX_VERTEX,
  fragmentShader: SOLID_FRAGMENT,
  transparent: true,
});

export const groundUniforms = {
  ...uniforms,
  uEnd: { value: -1000 },
  uRoad: { value: 13 },
};

export const groundMaterial = new ShaderMaterial({
  uniforms: groundUniforms,
  vertexShader: GROUND_VERTEX,
  fragmentShader: GROUND_FRAGMENT,
});

export const trailUniforms = { ...uniforms, uStrength: { value: 0 } };

export const trailMaterial = new ShaderMaterial({
  uniforms: trailUniforms,
  vertexShader: TRAIL_VERTEX,
  fragmentShader: TRAIL_FRAGMENT,
  transparent: true,
  depthWrite: false,
});

export function createBoardMaterial(text: Texture, seed: number) {
  return new ShaderMaterial({
    uniforms: {
      ...uniforms,
      uText: { value: text },
      uMap: { value: null as Texture | null },
      uLoaded: { value: 0 },
      uImageAspect: { value: 1.6 },
      uBurst: { value: 0 },
      uSeed: { value: seed },
    },
    defines: { BOARD_ASPECT: (BILLBOARD_WIDTH / BILLBOARD_HEIGHT).toFixed(4) },
    vertexShader: SIGN_VERTEX,
    fragmentShader: BOARD_FRAGMENT,
    side: DoubleSide,
    transparent: true,
  });
}

export function createLabelMaterial(text: Texture) {
  return new ShaderMaterial({
    uniforms: { ...uniforms, uText: { value: text } },
    vertexShader: SIGN_VERTEX,
    fragmentShader: LABEL_FRAGMENT,
    side: DoubleSide,
    transparent: true,
  });
}

export interface Box {
  /** Centre of the base. */
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  seed?: number;
}

/** Many boxes in one draw call. */
export function createBoxes(count: number, read: (index: number) => Box) {
  const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const geometry = new InstancedBufferGeometry();
  geometry.index = box.index;
  geometry.setAttribute("position", box.getAttribute("position"));
  geometry.setAttribute("normal", box.getAttribute("normal"));

  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const { x, y, z, w, h, d, seed = 0 } = read(i);
    positions.set([x, y, z], i * 3);
    sizes.set([w, h, d], i * 3);
    seeds[i] = seed;
  }
  geometry.setAttribute("iPosition", new InstancedBufferAttribute(positions, 3));
  geometry.setAttribute("iSize", new InstancedBufferAttribute(sizes, 3));
  geometry.setAttribute("iSeed", new InstancedBufferAttribute(seeds, 1));
  geometry.instanceCount = count;
  return geometry;
}
