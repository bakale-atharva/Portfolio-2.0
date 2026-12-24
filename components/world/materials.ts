import {
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  BoxGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";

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
  const float FOLD_RADIUS = 150.0;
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

const SHADE = /* glsl */ `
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
  ${FOLD}

  void main() {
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
  ${SHADE}

  void main() {
    gl_FragColor = shade(mix(1.0, 0.62, vSide));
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
  // North, south, east, west road lengths.
  uniform vec4 uArms;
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
    bool northSouth = abs(p.x) < uRoad + 0.3 && p.y > -uArms.x && p.y < uArms.y;
    bool eastWest = abs(p.y) < uRoad + 0.3 && p.x > -uArms.w && p.x < uArms.z;
    // Derivatives are undefined inside branches, so work everything out first.
    float avenue = road(p.x, p.y);
    float street = road(p.y, p.x);
    float blocks = max(grid(p.x, 9.0), grid(p.y, 9.0)) * 0.17;
    blocks = max(blocks, max(grid(p.x, 54.0), grid(p.y, 54.0)) * 0.32);

    float light = blocks;
    if (northSouth && eastWest) light = 0.0;
    else if (northSouth) light = avenue;
    else if (eastWest) light = street;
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

export const groundUniforms = {
  ...uniforms,
  uArms: { value: [0, 0, 0, 0] as number[] },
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
