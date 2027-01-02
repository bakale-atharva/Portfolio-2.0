// The Pellworth bloom: one flower, six treatments. Everything is made in code, so there are no model files.
// createBloom(canvas) returns { set(g, flash), point(x, y, pressed), render(time, dt), resize(), dispose() }.
// g is where you are: -1 to 0 is the opening, 0 to 6 the six scenes, 6 and up the ending.
import * as THREE from "three";

const sat = (x) => Math.min(1, Math.max(0, x));
const ramp = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const H = new THREE.Vector3(0, 0.25, 0);

// g, angle round the flower, height angle, distance
const PATH = [
  [-1.0, -50, 8, 9.5], [-0.5, -25, 16, 10.5], [0.0, 0, 26, 11.5],
  [0.3, 10, 28, 11.6], [0.8, 34, 30, 11.0], [1.2, 48, 40, 8.2], [1.8, 70, 44, 7.6],
  [2.2, 84, 42, 10.2], [2.8, 104, 46, 9.6], [3.2, 118, 58, 8.0], [3.8, 140, 66, 6.8],
  [4.2, 158, 30, 11.4], [4.8, 184, 24, 12.0], [5.2, 198, 44, 10.6], [5.8, 222, 50, 9.6],
  [6.4, 240, 38, 11.2], [7, 256, 42, 10.6],
];
export const SIDE = [1, 1, -1, -1, 1, -1, 1];
const sideAt = (g) => { const i = Math.floor(g + 0.5), t = ramp(-0.16, 0.16, g - i), at = (k) => SIDE[Math.min(6, Math.max(0, k))]; return at(i - 1) + (at(i) - at(i - 1)) * t; };
function pathAt(g) { let i = 0; while (i < PATH.length - 2 && g > PATH[i + 1][0]) i++; const a = PATH[i], b = PATH[i + 1], t = ramp(0, 1, sat((g - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * t); }

const NOISE = /* glsl */ `
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

// A petal: u runs across it (-1 to 1), v from base to tip (0 to 1). aP = layer 0 to 1, angle, seed, fall order (0 = stays).
const PETAL = /* glsl */ `
uniform float uTime,uBloom,uPeel; uniform vec4 uTouch; attribute vec4 aP;
float lean(float v,float o,float t){
  float shut=mix(1.30,-.30-.20*(1.-t),smoothstep(0.,.55,v));
  float wide=mix(1.52,mix(.10,.98,t),smoothstep(0.,.80,v))+smoothstep(.72,1.,v)*(.25+.75*t);
  return mix(shut,wide,o); }
vec3 petal(float u,float v){
  float t=aP.x,s=aP.z,o=clamp(uBloom*1.25-(1.-t)*.55,0.,1.)*mix(.35,1.,t); o+=.02*sin(uTime*.5+s*30.)*t;
  float L=mix(.70,2.05,pow(t,.7))*(.93+.14*s),r=.03+.10*t,y=(1.-t)*.16,dv=v/10.;
  for(int i=0;i<10;i++){ float a=lean((float(i)+.5)*dv,o,t); r+=sin(a)*dv*L; y+=cos(a)*dv*L; }
  r=max(r,.015);
  float w=L*.56*pow(max(sin(3.14159*pow(clamp(v*.985+.012,0.,1.),1.75)),0.),.5);
  float wide_=w/(L*.56),e=abs(u)*v*v*wide_; float wave=sin(u*2.6+s*40.)*.75+sin(u*5.+s*71.)*.25;
  r+=wave*e*.07*L*(.4+o); y+=cos(u*3.1+s*23.)*e*.075*L*(.3+o)+u*u*.10*L*v*(1.-o*.4)*wide_-.025*L*exp(-u*u*9.)*smoothstep(.75,1.,v);
  float az=aP.y+u*w/(r*.72+.40);
  vec3 p=vec3(sin(az)*r,y-.75,cos(az)*r);
  vec3 d=p-uTouch.xyz; p+=normalize(d+.001)*exp(-dot(d,d)*1.7)*uTouch.w*.30*v;
  return p; }
mat3 spin(vec3 a,float n){ float c=cos(n),s=sin(n),k=1.-c; return mat3(c+a.x*a.x*k,a.x*a.y*k+a.z*s,a.x*a.z*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.y*a.z*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k); }
float fallen(){ return aP.w>0.?clamp(uPeel*1.9-aP.w*.9,0.,1.):0.; }
vec3 drift(vec3 p,float f){ vec3 c=vec3(sin(aP.y),0.,cos(aP.y)); float s=aP.z;
  vec3 mid=c*.95+vec3(0.,-.1,0.); mat3 m=spin(normalize(vec3(c.z,.35*s,-c.x)),f*(1.2+s*2.4)); m=spin(c,sin(f*5.+s*9.)*f*.9)*m;
  return m*(p-mid)+mid+c*(f*2.0+f*f*1.6)+vec3(sin(f*4.+s*20.)*.35*f,f*.5-f*f*6.5,cos(f*3.+s*11.)*.3*f); }`;
const inject = (s, U, body, head = "") => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + head + PETAL); for (const [a, b] of body) s.vertexShader = s.vertexShader.replace(a, b); };

function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x040605);
  const box = (x, y, z, w, h, k, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(-7, 5, 3, 4, 7, 6, 0xfff1e6); box(8, 3, -4, 2, 8, 7, 0xe4efff); box(0, 9, 0, 7, 5, 3); box(4, -6, 5, 7, 3, 0.5, 0xffc9b4);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.04).texture; p.dispose(); return t;
}

export async function createBloom(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100), pivot = new THREE.Group(); scene.add(pivot); scene.environment = studio(renderer);
  const rnd = mulberry(11), D = new THREE.Vector3(-0.32, -1, -0.42).normalize(), A = new THREE.Vector3(1, 0, 0).cross(D).normalize(), B = D.clone().cross(A);
  const v3 = () => ({ value: new THREE.Vector3() }), f1 = (v = 0) => ({ value: v });
  const U = { uTime: f1(), uBloom: f1(0.1), uPeel: f1(), uTouch: { value: new THREE.Vector4(0, 0, 9, 0) }, uLed: { value: new THREE.Color(0, 0, 0) }, uRing: f1(9), uShave: { value: new THREE.Vector2(9, 0) }, uSpots: f1(), uClear: f1(), uFlash: f1(), uHeat: f1(), uOld: f1(), uFrac: f1(), uFracOn: f1(), uBack: { value: new THREE.Color(0, 0, 0) }, uBackDir: v3(), uA: { value: A }, uB: { value: B }, uD: { value: D } };

  // ---------- petals
  const grid = new THREE.PlaneGeometry(2, 1, 30, 44); grid.translate(0, 0.5, 0); { const p = grid.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 1 - Math.pow(1 - p.getY(i), 1.7)); } // more points near the tip, so it stays round
  const geo = new THREE.InstancedBufferGeometry(); geo.index = grid.index; geo.attributes.position = grid.attributes.position; geo.attributes.normal = grid.attributes.normal; geo.attributes.uv = grid.attributes.uv;
  const KEEP = 46, OLD = 11, data = [];
  for (let i = 0; i < KEEP + OLD; i++) { const old = i >= KEEP; data.push(old ? 1.03 : Math.pow(i / (KEEP - 1), 0.85), i * 2.39996 + rnd() * 0.25, rnd(), old ? 0.02 + ((i - KEEP) / OLD) * 0.95 : 0); }
  geo.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array(data), 4)); geo.instanceCount = KEEP + OLD;
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.56, side: THREE.DoubleSide, sheen: 0.3, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xffd9cc), envMapIntensity: 0.6 });
  mat.onBeforeCompile = (s) => {
    inject(s, U, [["#include <beginnormal_vertex>", `float vv=clamp(position.y,.02,.97); vec3 c0=petal(position.x,vv); vec3 objectNormal=normalize(cross(petal(position.x+.02,vv)-petal(position.x-.02,vv),petal(position.x,vv+.015)-petal(position.x,vv-.015))+1e-6);
      float f_=fallen(); vec3 base_=petal(position.x,position.y); if(f_>0.){ vec3 o_=drift(base_,f_); objectNormal=normalize(drift(base_+objectNormal*.01,f_)-o_); base_=o_; }`],
      ["#include <begin_vertex>", "vec3 transformed=base_; vK=vec4(position.xy,aP.x,aP.z); vOld=aP.w>0.?1.:0.; vW=(modelMatrix*vec4(base_,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);"]], "varying vec4 vK; varying vec3 vW,vWN; varying float vOld;\n");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec4 vK; varying vec3 vW,vWN; varying float vOld; uniform float uTime,uRing,uSpots,uClear,uFlash,uHeat,uOld,uFrac,uFracOn; uniform vec3 uLed,uBack,uBackDir,uA,uB,uD; uniform vec2 uShave;${NOISE}
      float gDry,gWet; vec3 gGlow;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      float u=vK.x,v=vK.y,t=vK.z,sd=vK.w; vec3 q=vec3(u*1.3,v*2.,sd*37.);
      float fan=u*(1.25-.45*v); float vein=pow(.5+.5*sin(fan*120.+n3(q*3.)*4.),2.)*smoothstep(1.,.5,abs(u))*smoothstep(.0,.3,v);
      vec3 heart=vec3(.66,.17,.15),mid=vec3(.80,.36,.29),tip=vec3(.90,.62,.53);
      vec3 col=mix(mid,tip,smoothstep(.30,.95,v+.12*n3(q*2.))); col=mix(heart,col,smoothstep(.02,.50,v)*mix(.72,1.,smoothstep(0.,.55,t)));
      col=mix(col,vec3(.86,.86,.66),smoothstep(.20,.0,v)*.6); col*=1.-vein*.035; col*=.95+.10*sd; col*=.93+.14*n3(q*9.);
      float deep=mix(.26,1.,smoothstep(.0,.72,v)); col*=deep;
      gGlow=vec3(0.); gDry=0.; gWet=0.;
      // dermaplaning: a dusty film ahead of the edge, satin behind it
      float sx=dot(vW,normalize(vec3(.94,.34,-.1)))-uShave.x; gDry=uShave.y*smoothstep(0.,.05,sx); gWet=uShave.y*smoothstep(0.,-.10,sx);
      float film=.55+.45*n3(vW*34.); col=mix(col,vec3(.74,.70,.65)*deep,gDry*.66*film); gGlow+=vec3(1.,.93,.84)*uShave.y*(exp(-sx*sx*5200.)*1.9+exp(-abs(sx)*15.)*.12);
      // light pulse: freckles that clear with each flash
      float fr=smoothstep(.66,.74,n3(q*vec3(7.,5.,1.)+2.))+.7*smoothstep(.70,.76,n3(q*vec3(15.,11.,1.)+9.)); float when=h21(floor(q.xy*1.7)+sd)*.9; float still=uSpots*(1.-smoothstep(when,when+.12,uClear));
      col=mix(col,col*vec3(.50,.27,.20),clamp(fr,0.,1.)*still*.85*smoothstep(.15,.4,v)); gGlow+=col*uFlash*.38;
      // light peel: the outer petals have dried out
      float dry=vOld*uOld; float rim=smoothstep(.55,1.,max(abs(u)*.9,v))*(.6+.6*n3(q*6.)); col=mix(col,mix(vec3(.55,.36,.20),vec3(.22,.11,.05),clamp(rim,0.,1.))*deep*(.85+.3*n3(q*14.)),dry*.85);
      diffuseColor.rgb=col;`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.27,gWet),.95,max(gDry,dry));")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      // light coming through the petal
      vec3 wn=normalize(vWN); vec3 eye=normalize(cameraPosition-vW); vec3 nf=wn*sign(dot(wn,eye)+1e-4); float through_=pow(clamp(dot(-nf,uBackDir)*.6+.4,0.,1.),2.)*smoothstep(.05,.6,v)*(1.-vein*.12);
      vec3 flesh=vec3(1.,.36,.24); gGlow+=uBack*through_*mix(flesh,col,.45);
      float ry=vW.y-uRing; float band=exp(-ry*ry*1.7); gGlow+=uLed*(band*(.35+.65*smoothstep(.1,.9,v))*(1.-vein*.15)+.03);
      float hd=length(vW-vec3(0.,-.15,0.)); gGlow+=uHeat*(vec3(1.,.22,.05)*exp(-hd*hd*1.1)*1.5+vec3(1.,.52,.20)*exp(-hd*hd*5.)*1.4+vec3(.9,.14,.05)*exp(-hd*hd*.35)*.30)*(1.-vein*.2)*(.45+.55*smoothstep(1.,.2,v));
      vec2 k=vec2(dot(vW,uA),dot(vW,uB))/.17; float row=floor(k.y); k.x+=.5*mod(row,2.); vec2 id=floor(k),f=fract(k)-.5; float tt=uFrac*1.5-((dot(vW,uB)+2.)/4.*.85+h21(id)*.22);
      float hit=smoothstep(0.,.03,tt)*(1.-smoothstep(.03,.16,tt)),heal=smoothstep(.02,.1,tt)*(1.-smoothstep(.3,.7,tt)),r2=dot(f,f),face_=smoothstep(.05,.4,abs(dot(wn,uD)));
      gGlow+=uFracOn*face_*(vec3(1.,.66,.40)*hit*(exp(-r2*120.)*6.+exp(-r2*14.)*.5)+vec3(1.,.26,.12)*heal*exp(-r2*60.)*1.1);
      totalEmissiveRadiance+=gGlow;`);
  };
  const flower = new THREE.Mesh(geo, mat); flower.frustumCulled = false; flower.castShadow = flower.receiveShadow = true;
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); depth.onBeforeCompile = (s) => inject(s, U, [["#include <begin_vertex>", "vec3 transformed=petal(position.x,position.y); { float f_=fallen(); if(f_>0.) transformed=drift(transformed,f_); }"]]); flower.customDepthMaterial = depth; pivot.add(flower);

  // ---------- stem
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.72, 0), new THREE.Vector3(0.03, -1.7, 0.05), new THREE.Vector3(0.2, -3.4, 0.1), new THREE.Vector3(0.55, -7, -0.2)]);
  const green = new THREE.MeshStandardMaterial({ color: 0x3c5238, roughness: 0.62, envMapIntensity: 0.6 }), stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 50, 0.062, 14), green); stem.castShadow = stem.receiveShadow = true; pivot.add(stem);
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.19, 28, 20), green); cup.scale.set(1, 0.72, 1); cup.position.y = -0.76; pivot.add(cup);

  // ---------- light that adds to whatever is behind it
  const add = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o });
  const ring = new THREE.Group(), ringU = { uC: { value: new THREE.Color() } }; scene.add(ring); ring.rotation.x = Math.PI / 2;
  const core = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.026, 12, 180), new THREE.MeshBasicMaterial({ toneMapped: false })); ring.add(core);
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.36, 24, 180), add({ uniforms: ringU, side: THREE.FrontSide, vertexShader: "varying vec3 n,v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }", fragmentShader: "uniform vec3 uC; varying vec3 n,v; void main(){ float a=pow(max(dot(normalize(n),normalize(v)),0.),5.); gl_FragColor=vec4(uC*a*.5,0.); }" })));
  const bp = [], ba = []; for (let r = -8; r < 9; r++) for (let c = -9; c < 9; c++) { const a = (c + 0.5 - 0.5 * (((r % 2) + 2) % 2)) * 0.17, b = (r + 0.5) * 0.17; if (a * a + b * b > 1.9 || rnd() > 0.6) continue; const o = A.clone().multiplyScalar(a).addScaledVector(B, b), id = rnd(), ord = ((b + 2) / 4) * 0.85; for (const k of [-9, 0.5]) { const e = o.clone().addScaledVector(D, k); bp.push(e.x, e.y, e.z); ba.push(k < 0 ? 0 : 1, ord, id); } }
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute("aB", new THREE.Float32BufferAttribute(ba, 3));
  const beams = new THREE.LineSegments(bg, add({ uniforms: U, vertexShader: "attribute vec3 aB; uniform float uFrac; varying float vA; void main(){ float t=uFrac*1.5-aB.y-aB.z*.22; vA=smoothstep(0.,.02,t)*(1.-smoothstep(.03,.12,t))*(.15+.85*aB.x); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }", fragmentShader: "uniform float uFracOn; varying float vA; void main(){ gl_FragColor=vec4(vec3(1.,.45,.20)*vA*uFracOn*1.4,0.); }" })); beams.frustumCulled = false; scene.add(beams);
  // pollen in the air, and dust lifted by the edge
  const dp = [], dr = []; for (let i = 0; i < 520; i++) { dp.push((rnd() - 0.5) * 15, (rnd() - 0.5) * 9, (rnd() - 0.5) * 11); dr.push(0, rnd()); } for (let i = 0; i < 900; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 1.9; dp.push(Math.sin(a) * r, 0.1 + rnd() * 0.5, Math.cos(a) * r); dr.push(1, rnd()); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3)); dg.setAttribute("aR", new THREE.Float32BufferAttribute(dr, 2)); const dustU = { uTime: U.uTime, uShave: U.uShave, uDay: f1(1), uPx: f1(1) };
  const dust = new THREE.Points(dg, add({ uniforms: dustU, vertexShader: "attribute vec2 aR; uniform vec2 uShave; uniform float uTime,uPx; varying float vA; void main(){ vec3 p=position; float d0; if(aR.x<.5){ p.y+=sin(uTime*.13+p.x*3.)*.5; p.x+=cos(uTime*.1+p.y)*.4; d0=.24; } else { float s=uShave.x-dot(p,normalize(vec3(.94,.34,-.1))); float k=smoothstep(-.02,.9,s); p+=vec3(k*.5+sin(aR.y*50.+k*5.)*.18,k*(.4+aR.y*1.3),cos(aR.y*80.+k*4.)*.25*k); d0=uShave.y*smoothstep(-.02,.06,s)*(1.-k)*.9; } vec4 m=viewMatrix*vec4(p,1.); float d=abs(-m.z-10.); gl_PointSize=uPx*(aR.x<.5?1.4+d*1.1:1.6+aR.y*1.6); vA=d0/(aR.x<.5?1.+d*d*.6:1.); gl_Position=projectionMatrix*m; }", fragmentShader: "uniform float uDay; varying float vA; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.92,.82)*vA*uDay*smoothstep(.5,.0,r),0.); }" })); dust.frustumCulled = false; scene.add(dust);

  // ---------- lights
  const key = new THREE.SpotLight(0xfff0e2, 0, 0, 0.36, 0.8, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02; key.shadow.radius = 4; key.target.position.copy(H); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xe2ecff, 0), fill = new THREE.DirectionalLight(0xffd8c4, 0); scene.add(rim, fill);

  let g = -1, flash = 1, W = 0, Hh = 0, want = 0; const mouse = new THREE.Vector2(0, 0), soft = new THREE.Vector2(0, 0), ray = new THREE.Raycaster(), plane = new THREE.Plane(), hit = new THREE.Vector3(0, 0, 9), at = new THREE.Vector3(0, 0, 9), dir = new THREE.Vector3();
  const api = {
    set(v, f = 1) { g = v; flash = f; },
    point(x, y, pressed) { mouse.set(x, y); ray.setFromCamera(mouse, camera); camera.getWorldDirection(dir); plane.setFromNormalAndCoplanarPoint(dir, new THREE.Vector3().copy(H).addScaledVector(dir, -0.7)); want = ray.ray.intersectPlane(plane, hit) ? (pressed ? 1.5 : 1) : 0; },
    resize() { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio, r.width < 768 ? 1.75 : 1.5); if (r.width === W && r.height === Hh) return; W = r.width; Hh = r.height; renderer.setPixelRatio(d); renderer.setSize(W, Hh, false); camera.aspect = W / Hh; dustU.uPx.value = d; },
    render(time, dt) {
      const sc = Math.floor(g), p = g - sc, on = (i) => (sc === i ? ramp(0.06, 0.2, p) * (1 - ramp(0.82, 0.96, p)) : 0), act = (i) => (sc < i ? 0 : sc > i ? 1 : sat((p - 0.16) / 0.66));
      U.uTime.value = time; soft.lerp(mouse, 1 - Math.exp(-dt * 3)); const day = ramp(6.05, 6.55, g), intro = ramp(-1, -0.3, g);
      const [, az, el, dist] = pathAt(g), phone = camera.aspect < 0.8, a = (az + soft.x * 6) * Math.PI / 180, e = (el - soft.y * 4) * Math.PI / 180, R = dist * (phone ? 1.28 : 1);
      camera.position.set(H.x + Math.sin(a) * Math.cos(e) * R, H.y + Math.sin(e) * R, H.z + Math.cos(a) * Math.cos(e) * R); camera.lookAt(H); camera.updateMatrixWorld();
      if (phone) camera.setViewOffset(W, Hh, 0, Hh * 0.17, W, Hh); else camera.setViewOffset(W, Hh, -sideAt(g) * 0.19 * W, 0, W, Hh); camera.updateProjectionMatrix();
      pivot.rotation.y = g * 0.12 + time * 0.025;
      U.uBloom.value = 0.10 + 0.06 * ramp(0, 2.5, time) + 0.52 * ramp(-0.95, 0.05, g) + 0.20 * ramp(1, 4, g) + 0.16 * ramp(5.9, 6.7, g);
      // LED
      const q0 = act(0), led = on(0), blue = ramp(0.47, 0.53, q0), pass = q0 < 0.5 ? q0 * 2 : (q0 - 0.5) * 2, ry = 2.0 - ramp(0, 1, pass) * 2.7, edge = Math.sin(Math.PI * sat(pass)) ** 0.4, col = new THREE.Color(1, 0.05, 0.03).lerp(new THREE.Color(0.015, 0.09, 1), blue);
      U.uRing.value = ry; U.uLed.value.copy(col).multiplyScalar(led * edge * 1.05); ring.visible = led * edge > 0.03; ring.position.y = ry; core.material.color.copy(col).lerp(new THREE.Color(1, 1, 1), 0.3).multiplyScalar(led * edge * 1.9); ringU.uC.value.copy(col).multiplyScalar(led * edge);
      // dermaplaning, light pulse, gentle laser, peel, fractional laser
      const d1 = on(1), d3 = on(3), d5 = on(5); U.uShave.value.set(-2.3 + act(1) * 4.6, d1);
      const q2 = act(2), pulse = (c) => Math.exp(-(((q2 - c) * 13) ** 2)) * flash * on(2), fl = pulse(0.2) + pulse(0.5) + pulse(0.8); U.uSpots.value = sc === 2 ? ramp(0.04, 0.2, p) : 0; U.uFlash.value = fl; U.uClear.value = (ramp(0.18, 0.32, q2) + ramp(0.48, 0.62, q2) + ramp(0.78, 0.92, q2)) / 3 * 1.05;
      U.uHeat.value = d3 * Math.sin(Math.PI * sat(act(3))) * (0.92 + 0.08 * Math.sin(time * 1.6)) * 1.15; U.uOld.value = sc === 3 ? ramp(0.85, 1, p) : sc === 4 ? 1 : 0; U.uPeel.value = act(4); U.uFrac.value = act(5); U.uFracOn.value = d5; beams.visible = d5 > 0.01;
      // light: the back light stays behind the flower as the camera moves
      const dim = Math.max(led * 0.90, d3 * 0.80, d5 * 0.78), away = (da, y, r) => new THREE.Vector3(Math.sin(a + da) * r, y, Math.cos(a + da) * r);
      key.position.copy(away(-0.95 + soft.x * 0.2, 7, 8)); key.intensity = ramp(-1.1, -0.2, g) * 1.75 * (1 - dim) * (1 - day * 0.1) + fl * 0.7;
      rim.position.copy(away(2.5, 3.5, 7)); rim.intensity = (1.0 + intro * 1.1) * (1 - dim * 0.8) * (1 - day * 0.5); fill.position.copy(away(0.7, -1, 8)); fill.intensity = 0.12 * (1 - dim) + day * 0.5;
      U.uBackDir.value.copy(rim.position).normalize(); U.uBack.value.setRGB(1, 0.86, 0.76).multiplyScalar((0.55 + (1 - intro) * 0.35) * (1 - dim * 0.9) * (1 - day * 0.55));
      scene.environmentIntensity = (0.10 + intro * 0.20) * (1 - dim * 0.82) + day * 0.5; renderer.toneMappingExposure = 1.08; dustU.uDay.value = 1 - day;
      at.copy(hit); pivot.worldToLocal(at); const w = U.uTouch.value.w; U.uTouch.value.set(at.x, at.y, at.z, w + (want - w) * (1 - Math.exp(-dt * (want > w ? 6 : 1.5))));
      geo.instanceCount = g < 4.99 ? KEEP + OLD : KEEP; renderer.render(scene, camera);
    },
    dispose() { scene.traverse((o) => { o.geometry?.dispose(); if (o.material) o.material.dispose(); }); depth.dispose(); scene.environment.dispose(); key.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
  api.resize(); return api;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
