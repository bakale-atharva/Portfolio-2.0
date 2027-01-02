// Tallow & Reed: a loose pile of papers becomes eight squared-up stacks. Everything is made in code, so there are no image or model files.
// createPapers(canvas) returns { set(p), point(x, y), anchors(), render(time, dt), resize(), dispose() }.
// p is the scroll: 0 the pile, 0.15 to 0.85 the sheets in the air, 1 the finished stacks seen square on.
import * as THREE from "three";

const sat = (x) => Math.min(1, Math.max(0, x));
const ease = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const INK = "#111827", BLUE = "#2438D6", YELLOW = "#F5D547", W = 1.0, H = 1.414, N = 168;
export const STACKS = ["Income", "Bank statements", "Expenses", "Payroll", "Home office", "Vehicle", "Last return", "Letters"];

// Eight printed faces in one texture. They are made-up forms: no real form numbers, names or figures.
function atlas() {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1448; const x = c.getContext("2d"), r = mulberry(7), cw = 512, ch = 724;
  for (let i = 0; i < 8; i++) {
    const ox = (i % 4) * cw, oy = Math.floor(i / 4) * ch, m = 44; x.save(); x.translate(ox, oy); x.fillStyle = "#fff"; x.fillRect(0, 0, cw, ch); x.fillStyle = INK; x.strokeStyle = INK;
    const bar = (a, b, w, h, o = 1) => { x.globalAlpha = o; x.fillRect(a, b, w, h); x.globalAlpha = 1; };
    x.font = "800 42px 'Libre Franklin', Arial, sans-serif"; x.textBaseline = "top"; x.fillText(STACKS[i], m, 42, cw - 2 * m); bar(m, 100, cw - 2 * m, 5);
    if (i === 1 || i === 2 || i === 5) for (let k = 0; k < 17; k++) { const y = 136 + k * 32; bar(m, y, 50, 8, 0.75); bar(m + 74, y, 90 + r() * 130, 8, 0.4); bar(cw - m - 42 - r() * 30, y, 42 + r() * 20, 8, 0.85); bar(m, y + 20, cw - 2 * m, 1.5, 0.22); }
    else if (i === 0 || i === 3) { x.lineWidth = 2.5; for (let a = 0; a < 2; a++) for (let b = 0; b < 6; b++) { const bx = m + a * 214, by = 136 + b * 92; x.strokeRect(bx, by, 210, 84); bar(bx + 12, by + 13, 70 + r() * 70, 7, 0.45); bar(bx + 12, by + 48, 60 + r() * 90, 14, 0.9); } }
    else if (i === 4) { x.lineWidth = 5; x.strokeRect(m, 140, 424, 300); x.beginPath(); x.moveTo(m + 180, 140); x.lineTo(m + 180, 290); x.moveTo(m, 330); x.lineTo(m + 250, 330); x.moveTo(m + 310, 330); x.lineTo(m + 424, 330); x.stroke(); x.fillStyle = BLUE; x.globalAlpha = 0.16; x.fillRect(m + 183, 143, 238, 184); x.globalAlpha = 1; x.fillStyle = INK; for (let k = 0; k < 6; k++) bar(m, 482 + k * 30, 190 + r() * 200, 8, 0.45); }
    else { bar(m, 136, 120, 9, 0.8); bar(m, 158, 160, 9, 0.5); for (let k = 0; k < 15; k++) bar(m, 222 + k * 25, k % 5 === 4 ? 150 : 360 + r() * 64, 8, 0.45); x.strokeStyle = BLUE; x.lineWidth = 4; x.beginPath(); x.moveTo(m, 655); x.bezierCurveTo(m + 40, 590, m + 50, 700, m + 90, 640); x.bezierCurveTo(m + 110, 610, m + 120, 690, m + 190, 630); x.stroke(); }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

const BEND = /* glsl */ `
attribute vec4 aCurl; attribute vec2 aCell; attribute float aTone; uniform float uTime; varying vec2 vCell; varying float vTone;
vec3 bend(vec3 p){ float flap=aCurl.w; float d=p.x*aCurl.x+p.z*aCurl.y; float k=aCurl.z; p.y+=k*d*d*.62; p.y+=flap*(sin(uTime*5.+aCurl.x*9.+p.x*3.4+p.z*2.)*.045*(.3+length(p.xz))); return p; }
vec3 bendN(vec3 p){ float e=.02; vec3 a=bend(p+vec3(e,0,0))-bend(p-vec3(e,0,0)),b=bend(p+vec3(0,0,e))-bend(p-vec3(0,0,e)); return normalize(cross(b,a)); }
`;

export async function createPapers(canvas) {
  await document.fonts?.load("800 42px 'Libre Franklin'").catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0xffffff);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80), U = { uTime: { value: 0 } }, rnd = mulberry(20270102);

  // ---------- sheets
  const geo = new THREE.PlaneGeometry(W, H, 12, 16); geo.rotateX(-Math.PI / 2);
  const curl = new Float32Array(N * 4), cell = new Float32Array(N * 2), tone = new Float32Array(N);
  const S = []; for (let i = 0; i < N; i++) {
    const slot = i % 8, level = Math.floor(i / 8), top = level === Math.ceil(N / 8) - 1 || i >= N - 8, a = rnd() * 6.283, rad = Math.pow(rnd(), 0.62) * 2.5;
    const height = 0.02 + (i / N) * 1.25 * Math.exp(-rad * rad * 0.16), turn = a;
    S.push({ slot, level, top, from: new THREE.Vector3(Math.cos(a) * rad * 1.25, height, Math.sin(a) * rad * 0.9), fq: new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.34 * (0.3 + height), turn, (rnd() - 0.5) * 0.34 * (0.3 + height), "YXZ")), spin: (rnd() < 0.5 ? -1 : 1) * (1 + Math.floor(rnd() * 2)), tilt: (rnd() - 0.5) * 2.4, lift: 1.5 + rnd() * 2.7, orbit: 0.8 + rnd() * 1.3, delay: 0.30 * (1 - i / N) + rnd() * 0.10, curl: (rnd() - 0.35) * 0.5, jx: (rnd() - 0.5) * 0.022, jz: (rnd() - 0.5) * 0.022, jr: (rnd() - 0.5) * 0.02 });
    const d = rnd() * 6.283; curl.set([Math.cos(d), Math.sin(d), 0, 0], i * 4); cell.set([slot % 4, 1 - Math.floor(slot / 4)], i * 2); tone[i] = 0.955 + rnd() * 0.045;
  }
  geo.setAttribute("aCurl", new THREE.InstancedBufferAttribute(curl, 4)); geo.setAttribute("aCell", new THREE.InstancedBufferAttribute(cell, 2)); geo.setAttribute("aTone", new THREE.InstancedBufferAttribute(tone, 1)); geo.attributes.aCurl.setUsage(THREE.DynamicDrawUsage);
  const tex = atlas(), mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.92 });
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = BEND + s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal=bendN(position); vCell=aCell; vTone=aTone;").replace("#include <begin_vertex>", "vec3 transformed=bend(position);");
    s.fragmentShader = "varying vec2 vCell; varying float vTone;\n" + s.fragmentShader.replace("#include <map_fragment>", "vec2 cu=(vCell+clamp(vMapUv,.004,.996))*vec2(.25,.5); vec4 face_=texture2D(map,cu); if(!gl_FrontFacing) face_=vec4(vec3(mix(.975,face_.r,.05)),1.); diffuseColor.rgb*=face_.rgb*vTone;");
  };
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = BEND + s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed=bend(position);"); }; mesh.customDepthMaterial = depth;

  // ---------- yellow tabs that slide out when a stack is done, and a blue tick on each
  const tabGeo = new THREE.BoxGeometry(0.34, 0.012, 0.15), tabMat = new THREE.MeshStandardMaterial({ color: YELLOW, roughness: 0.8 });
  const tick = new THREE.Shape(); [[-0.5, 0], [-0.36, 0.15], [-0.14, -0.08], [0.36, 0.44], [0.5, 0.3], [-0.14, -0.38]].forEach(([a, b], i) => (i ? tick.lineTo(a, b) : tick.moveTo(a, b)));
  const tickGeo = new THREE.ShapeGeometry(tick), tickMat = new THREE.MeshBasicMaterial({ color: BLUE, side: THREE.DoubleSide });
  const tabs = [], ticks = []; for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(tabGeo, tabMat); t.castShadow = t.receiveShadow = true; scene.add(t); tabs.push(t); const k = new THREE.Mesh(tickGeo, tickMat); k.rotation.x = -Math.PI / 2; scene.add(k); ticks.push(k); }

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.2, color: 0x111827 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xeef1fa, 2.45)); const key = new THREE.DirectionalLight(0xffffff, 1.35); key.position.set(-5, 9, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.normalBias = 0.012; Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 }); scene.add(key);

  // ---------- where the camera is: low in the pile, out as it lifts, then square on
  const A = { pos: new THREE.Vector3(), look: new THREE.Vector3() }, m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), qt = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), mouse = new THREE.Vector2(9, 9), soft = new THREE.Vector2(0, 0), ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.8), at = new THREE.Vector3(99, 0, 99), goal = new THREE.Vector3(99, 0, 99);
  let p = 0, w = 0, h = 0, phone = false; const levels = Math.ceil(N / 8), thick = 0.0085;
  const slotAt = (i, o) => { const cols = phone ? 2 : 4, c = i % cols, r = Math.floor(i / cols), rows = 8 / cols; return o.set((c - (cols - 1) / 2) * 1.5, 0, (r - (rows - 1) / 2) * 1.96); };
  const lerp3 = (out, a, b, t) => out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  const api = {
    set(x) { p = sat(x); },
    point(x, y) { mouse.set(x, y); ray.setFromCamera(mouse, camera); if (!ray.ray.intersectPlane(ground, goal)) goal.set(99, 0, 99); },
    /** Screen position in pixels of each stack's lower left corner and width, for labels. Right once p is 1. */
    anchors() { return STACKS.map((name, i) => { slotAt(i, v); const a = v.clone().add(new THREE.Vector3(-W / 2, 0.15, H / 2)).project(camera), b = v.clone().add(new THREE.Vector3(W / 2, 0.15, H / 2)).project(camera); return { name, x: (a.x * 0.5 + 0.5) * w, y: (0.5 - a.y * 0.5) * h, width: (b.x - a.x) * 0.5 * w }; }); },
    resize() { const r = canvas.getBoundingClientRect(); if (!r.width || (r.width === w && r.height === h)) return; w = r.width; h = r.height; phone = w < 768; renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    render(time, dt) {
      U.uTime.value = time; soft.lerp(mouse.x > 5 ? v.set(0, 0, 0) : mouse, 1 - Math.exp(-dt * 3)); at.lerp(goal, 1 - Math.exp(-dt * 7));
      const out = ease(0, 0.45, p), sq = ease(0.5, 0.97, p), far = phone ? 1 : 0;
      // start low beside the pile, rise with the sheets, finish straight above
      const P0 = phone ? [0.6, 2.9, 9.6] : [-2.3, 2.0, 6.9], P1 = phone ? [0, 6.4, 12.5] : [1.2, 5.4, 10.8], P2 = phone ? [0, 19, -0.98] : [0, 10.1, -0.43], L0 = phone ? [0, 0.9, 0] : [-1.5, 0.75, 0], L1 = [0, 1.5, 0], L2 = phone ? [0, 0, -1] : [0, 0, -0.45];
      lerp3(A.pos, P0, P1, out); lerp3(v, P1, P2, sq); if (sq > 0) A.pos.lerp(v, sq); lerp3(A.look, L0, L1, out); lerp3(v, L1, L2, sq); if (sq > 0) A.look.lerp(v, sq);
      camera.position.copy(A.pos); camera.position.x += soft.x * 0.35 * (1 - sq); camera.position.y += soft.y * 0.2 * (1 - sq); camera.up.set(0, 1 - sq * 0.999, -sq).normalize(); camera.lookAt(A.look); camera.updateMatrixWorld();
      const breathe = 1 - ease(0.05, 0.2, p);
      for (let i = 0; i < N; i++) {
        const s = S[i], t = sat((p - 0.06 - s.delay) / 0.48), k = ease(0, 1, t), air = Math.sin(Math.PI * k), lvl = s.level * thick;
        slotAt(s.slot, v); const ang = s.orbit * air * 1.5, x = s.from.x + (v.x + s.jx * (s.top ? 0.2 : 1) - s.from.x) * k, z = s.from.z + (v.z + s.jz * (s.top ? 0.2 : 1) - s.from.z) * k, c = Math.cos(ang), n = Math.sin(ang);
        pos.set(x * c - z * n, s.from.y * (1 - k) + lvl * k + air * s.lift + 0.006, x * n + z * c);
        // sheets near the cursor lift their edge
        const dx = pos.x - at.x, dz = pos.z - at.z, near = Math.exp(-(dx * dx + dz * dz) * 1.6) * breathe; pos.y += near * 0.16 * (0.3 + i / N);
        qt.setFromEuler(e.set(0, s.jr, 0)); q.copy(s.fq).slerp(qt, k); qt.setFromEuler(e.set(s.tilt * air, s.spin * air * 1.2, s.tilt * 0.6 * air, "YXZ")); q.premultiply(qt);
        mesh.setMatrixAt(i, m4.compose(pos, q, one)); curl[i * 4 + 2] = s.curl * (1 - k) * 0.55 + air * 0.55 * Math.sign(s.curl) + near * 0.5; curl[i * 4 + 3] = air;
      }
      mesh.instanceMatrix.needsUpdate = true; geo.attributes.aCurl.needsUpdate = true;
      for (let i = 0; i < 8; i++) { const d = ease(0.80 + i * 0.012, 0.9 + i * 0.012, p), t2 = ease(0.84 + i * 0.014, 0.91 + i * 0.014, p); slotAt(i, v); const y = levels * thick + 0.012; tabs[i].visible = d > 0.01; tabs[i].position.set(v.x + 0.28, y * 0.6, v.z - H / 2 + 0.1 - d * 0.14); ticks[i].visible = t2 > 0.01; ticks[i].position.set(v.x + 0.27, y + 0.012, v.z + 0.5); ticks[i].scale.setScalar(0.3 * t2 * (1 + Math.sin(t2 * Math.PI) * 0.35)); }
      renderer.render(scene, camera);
    },
    dispose() { geo.dispose(); mat.dispose(); depth.dispose(); tex.dispose(); tabGeo.dispose(); tabMat.dispose(); tickGeo.dispose(); tickMat.dispose(); floor.geometry.dispose(); floor.material.dispose(); key.dispose(); mesh.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
  api.resize(); return api;
}
