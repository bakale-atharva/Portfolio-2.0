// Northgate Jiu Jitsu: a belt slides in, ties itself, then runs out flat as the top edge of the week's timetable.
// createBelt(canvas) returns { set(p), point(x, y), edge(), render(time, dt), resize(), dispose() }.
// p: 0 the belt comes in, 0.5 the knot is tied, 0.55 to 1 it slides out and lies flat. The belt never cuts through itself, because it always follows one fixed path.
import * as THREE from "three";

const sat = (x) => Math.min(1, Math.max(0, x));
const ease = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SEG = 900, WIDTH = 1.0, THICK = 0.11, LEN = 37, YF = 16.4;

// The path: in from the right, through an open overhand knot, out to the left, then a wide turn into a straight run that faces the camera.
// The knot is the classic one-piece trefoil: x = t^3 - 3t, y = t^4 - 4t^2, z = t^5 - 10t.
const knot = (t) => V((t ** 3 - 3 * t) * 1.3, (t ** 4 - 4 * t * t) * 0.78 + 1.3, 2.1 * Math.tanh(((t ** 5 - 10 * t) * 0.2) / 2.1));
function makeCurve() {
  const p = [V(19, 17, -3), V(12.5, 11.6, 0.6), V(8.2, 7.7, 1.8)]; for (let i = 0; i <= 40; i++) p.push(knot(2.16 - (4.32 * i) / 40));
  p.push(V(-8.1, 7.7, -2), V(-10.8, 11.8, -1.6), V(-9.4, 15.2, -0.6)); for (let x = -5; x <= 41; x += 2) p.push(V(x, YF, 0));
  return new THREE.CatmullRomCurve3(p, false, "centripetal");
}

// Cotton weave, rows of stitching and one black bar at the end. All drawn here.
function cloth() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1024, 256);
  for (let a = 0; a < 1024; a += 8) for (let b = 0; b < 256; b += 8) { const o = ((a + b) / 8) % 2; x.fillStyle = o ? "rgba(0,0,0,.06)" : "rgba(255,255,255,.25)"; x.fillRect(a, b, 7, 4); x.fillStyle = "rgba(0,0,0,.05)"; x.fillRect(a, b + 4, 8, 1.2); }
  for (let r = 0; r < 9; r++) { const y = 18 + r * 27.5; x.fillStyle = "rgba(0,0,0,.17)"; x.fillRect(0, y - 2.5, 1024, 5); for (let a = 0; a < 1024; a += 16) { x.fillStyle = "rgba(255,255,255,.7)"; x.fillRect(a + 2, y - 2, 11, 3); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export function createBelt(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120), curve = makeCurve(), M = 2400, total = curve.getLength();
  // ---------- one fixed frame for every point of the path: carried along, then turned to face the camera on the straight
  const P = curve.getSpacedPoints(M), T = P.map((_, i) => P[Math.min(M, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize()), B = []; let b = V(0, 1, 0.25).addScaledVector(T[0], -T[0].dot(V(0, 1, 0.25))).normalize();
  for (let i = 0; i <= M; i++) { if (i) { const ax = T[i - 1].clone().cross(T[i]), s = ax.length(); if (s > 1e-7) b.applyAxisAngle(ax.divideScalar(s), Math.asin(Math.min(1, s))); b.addScaledVector(T[i], -T[i].dot(b)).normalize(); } B.push(b.clone()); }
  const flat = P.findIndex((q, i) => i > M * 0.45 && q.y > YF - 0.01 && q.x > -4.6), turnFrom = Math.round(flat - (M * 9) / total); const end = B[flat].clone(), want = V(0, 1, 0); let miss = Math.atan2(end.clone().cross(want).dot(T[flat]), end.dot(want)); if (miss > Math.PI / 2) miss -= Math.PI; if (miss < -Math.PI / 2) miss += Math.PI;
  for (let i = turnFrom; i <= M; i++) B[i].applyAxisAngle(T[i], miss * ease(turnFrom, flat, i));
  const sAt = (i) => (i / M) * total, flatS = sAt(flat);
  const near = (t) => { const k = knot(t); let best = 0, d0 = 1e9; for (let i = 0; i < M * 0.7; i++) { const d = P[i].distanceTo(k); if (d < d0) { d0 = d; best = i; } } return sAt(best); }, tiedAt = near(-2.16) + 1.2, startAt = near(1.3);

  // ---------- belt: a flat strap with thickness, four faces
  const ring = [[-1, 1], [1, 1], [1, 1], [1, -1], [1, -1], [-1, -1], [-1, -1], [-1, 1]], R = ring.length, geo = new THREE.BufferGeometry(), pa = new Float32Array((SEG + 1) * R * 3), na = new Float32Array((SEG + 1) * R * 3), ua = new Float32Array((SEG + 1) * R * 2), idx = [];
  for (let i = 0; i <= SEG; i++) for (let j = 0; j < R; j++) ua.set([(i / SEG) * LEN / 2.5, j < 2 ? j : j === 4 || j === 5 ? 5 - j : j === 2 || j === 7 ? 0.02 : 0.05], (i * R + j) * 2);
  for (let i = 0; i < SEG; i++) for (let j = 0; j < R; j += 2) { const a = i * R + j, c = a + R; idx.push(a, a + 1, c, a + 1, c + 1, c); } idx.push(0, 3, 1, 0, 5, 3); const z = SEG * R; idx.push(z, z + 1, z + 3, z, z + 3, z + 5);
  geo.setIndex(idx); geo.setAttribute("position", new THREE.BufferAttribute(pa, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("normal", new THREE.BufferAttribute(na, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("uv", new THREE.BufferAttribute(ua, 2));
  const tex = cloth(), mat = new THREE.MeshStandardMaterial({ color: 0xffc814, map: tex, bumpMap: tex, bumpScale: 1.1, roughness: 0.82, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>\n float L_=${(LEN / 2.5).toFixed(3)}; float e_=L_-vMapUv.x; float bar=step(.34,e_)*(1.-step(.98,e_)); vec3 w_=texture2D(map,vMapUv).rgb; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012)*w_+.004,bar);`); };
  const belt = new THREE.Mesh(geo, mat); belt.castShadow = belt.receiveShadow = true; belt.frustumCulled = false; const rig = new THREE.Group(); rig.add(belt); scene.add(rig);

  // ---------- light: one hard key, a cool edge
  const key = new THREE.SpotLight(0xfff1d6, 3.9, 0, 0.9, 0.5, 0); key.position.set(-5, 10, 13); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 5; scene.add(key, key.target);
  const edge = new THREE.DirectionalLight(0xbcd2ff, 1.5); edge.position.set(6, 3, -7); const hemi = new THREE.HemisphereLight(0xffffff, 0xd8c49a, 2.1); scene.add(edge, hemi);

  // a wall the colour of the page, so the belt throws a shadow on it
  const wallMat = new THREE.ShadowMaterial({ color: 0x041a47, opacity: 0.55 }), wall = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), wallMat); wall.position.z = -5.2; wall.receiveShadow = true; scene.add(wall);

  let p = 0, w = 0, h = 0; const mouse = new THREE.Vector2(), soft = new THREE.Vector2(), look = V(0, 0, 0), q = new THREE.Vector3(), up = new THREE.Vector3(), nn = new THREE.Vector3(), tt = new THREE.Vector3();
  const sample = (arr, s, o) => { const f = Math.min(M - 1e-3, Math.max(0, (s / total) * M)), i = Math.floor(f); return o.copy(arr[i]).lerp(arr[i + 1], f - i); };
  const api = {
    set(x) { p = sat(x); },
    point(x, y) { mouse.set(x, y); },
    /** Once p is 1: the flat belt's top and bottom in pixels from the top of the canvas. */
    edge() { const a = V(4, YF + WIDTH / 2, 0).project(camera), c = V(4, YF - WIDTH / 2, 0).project(camera); return { top: (0.5 - a.y * 0.5) * h, bottom: (0.5 - c.y * 0.5) * h }; },
    resize() { const r = canvas.getBoundingClientRect(); if (!r.width || (r.width === w && r.height === h)) return; w = r.width; h = r.height; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 768 ? 1.75 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; },
    render(time, dt) {
      soft.lerp(mouse, 1 - Math.exp(-dt * 3)); const phone = w < 768, tie = ease(0, 0.5, p), go = ease(0.56, 0.97, p);
      const head = startAt + (tiedAt - startAt) * tie + (flatS + 24 - tiedAt) * go; // how far the front end has travelled
      for (let i = 0; i <= SEG; i++) { const s = head - LEN + (i / SEG) * LEN; sample(P, s, q); sample(B, s, up).normalize(); sample(T, s, tt).normalize(); if (s < 0) q.addScaledVector(T[0], s); nn.crossVectors(tt, up).normalize(); const loose = Math.sin(time * 0.9 + s * 0.7) * 0.035 * (1 - go);
        for (let j = 0; j < R; j++) { const [x, y] = ring[j], k = (i * R + j) * 3; pa[k] = q.x + up.x * x * WIDTH / 2 + nn.x * (y * THICK / 2 + loose); pa[k + 1] = q.y + up.y * x * WIDTH / 2 + nn.y * (y * THICK / 2 + loose); pa[k + 2] = q.z + up.z * x * WIDTH / 2 + nn.z * (y * THICK / 2 + loose); const f = j >> 1, sx = f === 1 ? 1 : f === 3 ? -1 : 0, sy = f === 0 ? 1 : f === 2 ? -1 : 0; na[k] = up.x * sx + nn.x * sy; na[k + 1] = up.y * sx + nn.y * sy; na[k + 2] = up.z * sx + nn.z * sy; } }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      // the camera holds the knot, follows the front of the belt as it runs out, then stops square on to the flat belt
      const a = (-20 + 34 * tie) * (1 - go) + soft.x * 7 * (1 - go), e = (9 - 5 * tie) * (1 - go) + soft.y * 4 * (1 - go), ra = (a * Math.PI) / 180, re = (e * Math.PI) / 180, chase = ease(0.02, 0.3, go) * (1 - ease(0.45, 0.85, go)), rest = ease(0.45, 0.85, go), d0 = phone ? 25 : 17.5, d1 = phone ? 12 : 12.5, d = d0 + (15 - d0) * chase + (d1 - d0) * rest;
      wallMat.opacity = 0.55 * (1 - rest); edge.intensity = 1.5 * (1 - rest * 0.9); hemi.intensity = 2.1 + rest * 1.7;
      look.set(phone ? 0 : -3.4, phone ? 0.6 : 0.9, 0); sample(P, head - 5, q); look.lerp(q, chase); look.lerp(tt.set(4, YF - d1 * (phone ? 0.174 : 0.178), 0), rest); camera.position.set(look.x + Math.sin(ra) * Math.cos(re) * d, look.y + Math.sin(re) * d, look.z + Math.cos(ra) * Math.cos(re) * d); camera.lookAt(look);
      if (phone) camera.setViewOffset(w, h, 0, h * 0.16 * (1 - go), w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      key.position.set(look.x - 5, look.y + 9, 13); key.target.position.copy(look); renderer.render(scene, camera);
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); wall.geometry.dispose(); wallMat.dispose(); key.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
  api.resize(); return api;
}
