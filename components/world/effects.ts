import {
  FramebufferTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MirroredRepeatWrapping,
  ShaderMaterial,
  Vector2,
  type WebGLRenderer,
} from "three";
import { HOLE, SHADE, SIGN_VERTEX, holeUniforms, uniforms } from "./materials";

const size = new Vector2();

/**
 * A copy of what has been drawn so far, for effects that read the picture.
 * Copying keeps the canvas's own smooth edges, and costs nothing until used.
 */
function createScreenCopy({ blurred }: { blurred: boolean }) {
  const shared = {
    uPicture: { value: null as FramebufferTexture | null },
    uScreen: { value: new Vector2(1, 1) },
  };

  return {
    uniforms: shared,
    take(renderer: WebGLRenderer) {
      renderer.getDrawingBufferSize(size);
      let picture = shared.uPicture.value;
      if (!picture || !shared.uScreen.value.equals(size)) {
        picture?.dispose();
        picture = new FramebufferTexture(size.x, size.y);
        picture.wrapS = picture.wrapT = MirroredRepeatWrapping;
        picture.magFilter = LinearFilter;
        picture.minFilter = blurred ? LinearMipmapLinearFilter : LinearFilter;
        shared.uPicture.value = picture;
        shared.uScreen.value.copy(size);
      }
      renderer.copyFramebufferToTexture(picture);
      if (!blurred) return;
      // Smaller and smaller copies, which is what makes the glow soft.
      const gl = renderer.getContext();
      const { __webglTexture } = renderer.properties.get(picture) as {
        __webglTexture: WebGLTexture;
      };
      renderer.state.bindTexture(gl.TEXTURE_2D, __webglTexture);
      gl.generateMipmap(gl.TEXTURE_2D);
      renderer.state.unbindTexture();
    },
    release() {
      shared.uPicture.value?.dispose();
      shared.uPicture.value = null;
    },
  };
}

/** Width of the bent area, in radii of the shadow. */
export const LENS_SPAN = 9;

const LENS_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform sampler2D uPicture;
  uniform vec2 uScreen;
  ${SHADE}
  ${HOLE}

  void main() {
    vec2 p = (vUv - 0.5) * LENS_SPAN;
    float r = max(length(p), 0.001);
    vec2 hole = blackHole(p, r);

    // Light passing close is pulled round, so each point shows what lies
    // further in, and on the far side once it is inside the ring.
    float haze = vDepth * uFog;
    float pull = 1.9 / r * (1.0 - smoothstep(1.8, LENS_SPAN * 0.5, r)) * exp(-haze * haze);
    mat2 perPixel = mat2(dFdx(p), dFdy(p));
    vec2 pixels = inverse(perPixel) * (-p / r * pull);
    vec3 bent = textureLod(uPicture, (gl_FragCoord.xy + pixels) / uScreen, 0.0).rgb;

    gl_FragColor = vec4(mix(bent, shade(hole.y).rgb, max(hole.x, hole.y)), 1.0);
  }
`;

export const lensCopy = createScreenCopy({ blurred: false });

export const lensMaterial = new ShaderMaterial({
  uniforms: { ...holeUniforms, ...lensCopy.uniforms },
  defines: { LENS_SPAN: LENS_SPAN.toFixed(1) },
  vertexShader: SIGN_VERTEX,
  fragmentShader: LENS_FRAGMENT,
  transparent: true,
  depthWrite: false,
});

const FINISH_VERTEX = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** Glow and grain, both as more or less ink, so they suit either theme. */
const FINISH_FRAGMENT = /* glsl */ `
  uniform vec3 uBackground;
  uniform vec3 uInk;
  uniform sampler2D uPicture;
  uniform vec2 uScreen;
  uniform float uGrain;

  float ink(vec2 at, float level) {
    vec3 away = abs(textureLod(uPicture, at, level).rgb - uBackground);
    return dot(away, vec3(1.0 / 3.0));
  }

  // Four taps hide the squares of the smaller copies.
  float glow(vec2 at, float level) {
    vec2 reach = exp2(level) * 0.5 / uScreen;
    return 0.25 * (
      ink(at + reach, level) + ink(at - reach, level) +
      ink(at + vec2(reach.x, -reach.y), level) + ink(at + vec2(-reach.x, reach.y), level)
    );
  }

  void main() {
    vec2 at = gl_FragCoord.xy / uScreen;
    float light = glow(at, 2.0) * 0.2 + glow(at, 4.0) * 0.45 + glow(at, 6.0) * 0.35;
    // Only what is properly bright glows, or the whole city turns to fog.
    light = smoothstep(0.2, 0.95, light) * 0.3;
    float noise = fract(sin(dot(floor(gl_FragCoord.xy) + uGrain, vec2(12.9898, 78.233))) * 43758.5453);
    float amount = light + (noise - 0.5) * 0.07;
    gl_FragColor = vec4(amount > 0.0 ? uInk : uBackground, abs(amount));
  }
`;

export const finishCopy = createScreenCopy({ blurred: true });

export const finishUniforms = {
  ...uniforms,
  ...finishCopy.uniforms,
  uGrain: { value: 0 },
};

export const finishMaterial = new ShaderMaterial({
  uniforms: finishUniforms,
  vertexShader: FINISH_VERTEX,
  fragmentShader: FINISH_FRAGMENT,
  transparent: true,
  depthTest: false,
  depthWrite: false,
});
