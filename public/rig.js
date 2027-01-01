'use strict';
// ---------- Material e animação ----------
const Rig = (() => {
const X = THREE;
// textura de ruído que se repete: R manchas, G grão, B riscos verticais, A rachaduras
const nT = (() => { const n = 256, D = new Uint8Array(n * n * 4), R = rng(9), tab = new Float32Array(65536); for (let i = 0; i < 65536; i++) tab[i] = R();
  const vn = (x, y, p, py, o) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (k, l) => tab[((k % p + p) % p + ((l % py + py) % py) * 241 + o * 7919) & 65535]; return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b); };
  const pts = Array.from({ length: 40 }, () => [R(), R()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, k = (y * n + x) * 4; let f = 0, a = .5; for (let o = 0; o < 5; o++) { const p = 4 << o; f += a * vn(u * p, v * p, p, p, o); a *= .5; }
    const wx = u + (vn(u * 8, v * 8, 8, 8, 9) - .5) * .06, wy = v + (vn(u * 8, v * 8, 8, 8, 10) - .5) * .06; let d1 = 9, d2 = 9; for (const q of pts) { let dx = Math.abs(wx - q[0]), dy = Math.abs(wy - q[1]); if (dx > .5) dx = 1 - dx; if (dy > .5) dy = 1 - dy; const d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    D[k] = clamp((f - .2) * 1.65, 0, 1) * 255; D[k + 1] = (vn(u * 128, v * 128, 128, 128, 20) * .6 + vn(u * 64, v * 64, 64, 64, 21) * .4) * 255; D[k + 2] = (vn(u * 64, v * 5, 64, 5, 30) * .6 + vn(u * 128, v * 9, 128, 9, 31) * .4) * 255; D[k + 3] = clamp(1 - (d2 - d1) / .012, 0, 1) * 255; }
  const t = new X.DataTexture(D, n, n); t.wrapS = t.wrapT = X.RepeatWrapping; t.magFilter = X.LinearFilter; t.minFilter = X.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; })();
// materiais pintados (tools/texturas.py): RG relevo, B altura. Até a imagem chegar, tudo é liso
const tA = (() => { const n = 512, D = new Uint8Array(n * n * 48), t = new X.DataArrayTexture(D, n, n, 12); D.fill(128); t.wrapS = t.wrapT = X.RepeatWrapping; t.magFilter = X.LinearFilter; t.minFilter = X.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = n; c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < 12; i++) { x.drawImage(im, i % 4 * n, (i / 4 | 0) * n, n, n, 0, 0, n, n); D.set(x.getImageData(0, 0, n, n).data, i * n * n * 4); } t.needsUpdate = true; tA.ok = true; }; let k = 0; im.onerror = () => { if (k++ < 6) setTimeout(() => { im.src = 'tex.webp?' + k; }, 500 * k); }; im.src = 'tex.webp'; return t; })();
const U = { nT: { value: nT }, tA: { value: tA }, uT: { value: 0 }, uD: { value: 1 } };
// luz do ambiente refletida nos materiais: céu, horizonte, chão e focos de luz de cada cenário
const ENV = [{ s: '#22304e', h: '#7d8ea8', g: '#2e2a20', l: [['#dfe8ff', -2.2, .9, 9, .16], ['#ffa04a', .6, .12, 7, .2], ['#ffa04a', 2.7, .1, 5, .2]] }, { s: '#6f8f96', h: '#a9c4c4', g: '#3a4644', l: [['#eafcff', 0, 1.2, 9, .3], ['#eafcff', 2.1, 1.0, 7, .3], ['#ff6a5a', -1.6, .2, 3, .2]] }, { s: '#5a4a66', h: '#c4a4b0', g: '#4a3c3a', l: [['#ffe0f0', .4, 1.1, 8, .3], ['#ff5aa8', -1.7, .3, 5, .22], ['#4adcf0', 1.8, .3, 5, .22]] }, { s: '#26342e', h: '#6a8078', g: '#22281f', l: [['#d8ffa0', .3, 1.1, 6, .26], ['#a8e84a', -2, .1, 5, .2], ['#ffb85a', 2.2, .3, 4, .16]] }]; const envs = [];
function env(R3, k) { if (envs[k]) return envs[k]; const e = ENV[k], w = 128, h = 64, D = new Float32Array(w * h * 4), a = new X.Color(e.s), b = new X.Color(e.h), g = new X.Color(e.g), c = new X.Color(), L = e.l.map(l => [new X.Color(l[0]), l[1], l[2], l[3], l[4]]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const la = (j + .5) / h * Math.PI - Math.PI / 2, lo = (i + .5) / w * TAU - Math.PI; if (la > 0) c.lerpColors(b, a, Math.min(1, la * 1.5)); else c.lerpColors(b, g, Math.min(1, -la * 5)); const o = (j * w + i) * 4; for (const [q, x, y, p, r] of L) { const d = Math.sin(la) * Math.sin(y) + Math.cos(la) * Math.cos(y) * Math.cos(lo - x), z = Math.exp(-(1 - d) / (r * r) * 2) * p; c.r += q.r * z; c.g += q.g * z; c.b += q.b * z; } D[o] = c.r; D[o + 1] = c.g; D[o + 2] = c.b; D[o + 3] = 1; }
  const t = new X.DataTexture(D, w, h, X.RGBAFormat, X.FloatType); t.mapping = X.EquirectangularReflectionMapping; t.magFilter = t.minFilter = X.LinearFilter; t.needsUpdate = true; const p = new X.PMREMGenerator(R3); envs[k] = p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); return envs[k]; }
// leva o relevo do espaço da peça para o da câmera, mesmo com o osso girado
const OBJN = `vec3 objn(vec3 N, vec3 d){ vec3 px = dFdx(vO), py = dFdy(vO), qx = dFdx(-vViewPosition), qy = dFdy(-vViewPosition); float E = dot(px, px), F = dot(px, py), G = dot(py, py), D = max(E * G - F * F, 1e-14), u = dot(d, px), v = dot(d, py); vec3 t = qx * (G * u - F * v) / D + qy * (E * v - F * u) / D; float l = length(t); return normalize(N + t * min(1., 1.2 / max(l, 1e-4))); }`;
const BUMP = `vec3 bmp(vec3 N, float h, float k){ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, N), b = cross(N, sx); float dt = dot(sx, a); vec3 g = sign(dt) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(dt) * N - k * g); }`;
function surf(o = {}, char = 0, sk = 0, rim = '#000000') { // char: sombra em degraus, como nas ilustrações; sk: visual escolhido
  const m = new X.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, ...o });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uC: { value: char }, uK: { value: sk }, uR: { value: new X.Color(rim) } });
    s.vertexShader = 'attribute vec2 mt; varying vec2 vMt; varying vec3 vO, vON; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vMt = mt; vO = position; vON = normal;
      #ifdef USE_INSTANCING
        vO = (instanceMatrix * vec4(position, 1.)).xyz;
      #endif
      if (mt.x > 9.5 && mt.x < 10.5) { float q = position.y * position.y * .05; transformed.x += sin(uT * 1.5 + vO.x * .9 + vO.z * .6) * q; transformed.z += cos(uT * 1.2 + vO.z * .8) * q * .7; }`);
    s.fragmentShader = 'varying vec2 vMt; varying vec3 vO, vON; uniform sampler2D nT; uniform sampler2DArray tA; uniform float uD, uC, uK; uniform vec3 uR; float mR, mM, mG, mS; vec3 mN;\n' + s.fragmentShader.replace('void main() {', OBJN + '\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 bw = pow(abs(normalize(vON)), vec3(5.)); bw /= bw.x + bw.y + bw.z;
      #define TR(k) (texture2D(nT, vO.zy * k) * bw.x + texture2D(nT, vO.xz * k) * bw.y + texture2D(nT, vO.xy * k) * bw.z)
      vec4 A = TR(.33), B = TR(1.25); vec3 c = diffuseColor.rgb; float id = floor(vMt.x + .5); mR = .85; mM = 0.; mG = 0.; mS = 0.; mN = vec3(0.); float h = .5;
      if (uD > .5 && (id < 5.5 || (id > 6.5 && id < 8.5) || id > 10.5)) { // relevo do material, projetado pelos três lados
        float ly = id < 5.5 ? id : id < 8.5 ? id - 1. : 11., k = id < .5 ? .85 : id < 1.5 ? (uC > .5 ? .62 : .8) : id < 2.5 ? .8 : id < 3.5 ? .5 : id < 4.5 ? .95 : id < 5.5 ? .75 : id < 7.5 ? .42 : id < 8.5 ? .36 : .45;
        vec3 a1 = texture(tA, vec3(vO.zy * k, ly)).xyz, a2 = texture(tA, vec3(vO.xz * k, ly)).xyz, a3 = texture(tA, vec3(vO.xy * k, ly)).xyz; h = a1.z * bw.x + a2.z * bw.y + a3.z * bw.z; a1 = a1 * 2. - 1.; a2 = a2 * 2. - 1.; a3 = a3 * 2. - 1.; mN = vec3(0., a1.y, a1.x) * bw.x + vec3(a2.x, 0., a2.y) * bw.y + vec3(a3.x, a3.y, 0.) * bw.z; }
      float cv = smoothstep(.1, .6, h);
      if (id < .5) { c *= .74 + .42 * h; c = mix(c, c * vec3(.5, .42, .36), smoothstep(.52, .8, A.r * .7 + B.r * .3) * .75); c = mix(c, c * 1.35 + .012, smoothstep(.62, .85, B.r) * .4); mN *= .8; mR = .92; }
      else if (id < 1.5) { c *= .62 + .5 * cv; c = mix(c, c * vec3(1.12, .62, .6), smoothstep(.5, .78, B.r) * .5); c = mix(c, c * vec3(.62, .74, .9), smoothstep(.55, .8, A.g * .3 + A.r * .7) * .5); c = mix(c * vec3(.72, .5, .5), c, smoothstep(.02, .34, h)); mN *= .85; mR = mix(.62, .4, h); mS = 1.; }
      else if (id < 2.5) { c *= .6 + .58 * cv; c = mix(c, c * vec3(.55, .38, .2), smoothstep(.45, .85, A.r) * .7); c = mix(c * vec3(.4, .27, .16), c, smoothstep(.04, .4, h)); mN *= .9; mR = .55; mS = .35; }
      else if (id < 3.5) { float ru = smoothstep(.56, .72, A.r * .5 + B.r * .3 + h * .22), ed = smoothstep(.55, .85, h) * (1. - ru); c = mix(c * (.7 + .5 * h) + ed * .04, vec3(.33, .12, .035) * (.45 + B.g * .9), ru * .85); mN *= .75 + ru; mR = mix(.3 + .2 * (1. - h), .95, ru); mM = mix(.78, .05, ru); }
      else if (id < 4.5) { c *= .55 + .62 * cv; c = mix(c, c * 1.5 + vec3(.02, .014, .008), smoothstep(.7, .95, h) * smoothstep(.45, .7, A.r) * .7); mN *= 1.; mR = mix(.75, .42, h); }
      else if (id < 5.5) { c *= .42 + .95 * h; mN *= 1.1; mR = mix(.8, .42, h); }
      else if (id < 6.5) { mG = 1.; }
      else if (id < 7.5) { c *= .42 + .85 * h; c *= .78 + .44 * A.r; mN *= 1.1; mR = .82; }
      else if (id < 8.5) { float ms = smoothstep(.2, .75, normalize(vON).y) * smoothstep(.42, .62, A.r); c *= .5 + .66 * h + .28 * (A.r - .5); c = mix(c, c * vec3(.62, .68, .5), smoothstep(.5, .8, B.r) * .6); c = mix(c, vec3(.1, .15, .035) * (.4 + 1.1 * B.g), ms * .85); mN *= 1.25; mR = .88; }
      else if (id < 9.5) { float w = dot(c, vec3(.33)); c = mix(c, c * vec3(1., .5, .42), B.a * smoothstep(.3, .6, w) * .4 * uC); mR = .06; }
      else if (id < 10.5) { c *= .5 + .95 * A.r; mR = .8; }
      else { c *= .8 + .28 * h; c = mix(c, c * vec3(.6, .5, .4), smoothstep(.62, .85, A.r) * .5); mN *= .6; mR = mix(.55, .28, h); }
      if (uK > .5) { float l = dot(c, vec3(.3, .6, .1)); bool cloth = id < .5 || (id > 3.5 && id < 5.5) || (id > 6.5 && id < 7.5) || id > 10.5, metal = id > 2.5 && id < 3.5;
        if (uK < 1.5) { if (cloth) c = mix(c, l * vec3(.35, .95, 1.9) * 1.25, .85); else if (metal) c = mix(c, l * vec3(.75, 1.05, 1.35), .7); else if (id > .5 && id < 2.5) c = mix(c, l * vec3(.72, 1.02, 1.3), .5); }
        else if (uK < 2.5) { if (metal) { c = mix(c, (l + .1) * vec3(2.5, 1.5, .3), .92); mR = .3; mM = .35; } else if (cloth) c = mix(c, l * vec3(.62, .42, .3) + vec3(.03, .018, .0), .85); else if (id > 1.5 && id < 2.5) c = mix(c, l * vec3(1.35, 1., .5), .45); }
        else { c = mix(c, l * vec3(.95, .6, 1.9) * 1.1, id > 5.5 && id < 6.5 ? .2 : .72); mG = max(mG, .16); } }
      c *= mix(.26, 1., vMt.y); diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mM;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (uD > .5) normal = objn(normal, mN);\nif (vMt.x > 9.5 && vMt.x < 10.5) normal = normalize((viewMatrix * vec4(normalize(vON).x * .5, .85, .4, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mG * 1.5;')
      .replace('#include <opaque_fragment>', `float rm = pow(1. - max(dot(normalize(vViewPosition), normal), 0.), 3.); outgoingLight += (vec3(.3, .42, .62) * .3 + diffuseColor.rgb * .7) * rm * clamp(normal.y + .35, 0., 1.) * vMt.y * (1. - mG) * (vMt.x > 9.5 && vMt.x < 10.5 ? 0. : 1.);
 outgoingLight *= 1. + .1 * uC; outgoingLight += uR * pow(1. - max(dot(normalize(vViewPosition), normal), 0.), 2.4) * vMt.y * (1. - mG) * (.55 + .45 * clamp(normal.y, 0., 1.));
 if (uC > .5 && mG < .9) { float A = dot(diffuseColor.rgb, vec3(.3, .59, .11)) + .015, I = dot(outgoingLight, vec3(.3, .59, .11)) / A, q = .34 + .42 * smoothstep(.62, .74, I) + .5 * smoothstep(1.25, 1.4, I); outgoingLight *= mix(1., q / max(I, .05), .2 * smoothstep(3., 1.8, I)); }
 #if NUM_DIR_LIGHTS > 0
 if (mS > 0.) { float w = dot(normal, directionalLights[0].direction), t = pow(max(0., dot(normalize(vViewPosition), -directionalLights[0].direction)), 3.); outgoingLight += diffuseColor.rgb * directionalLights[0].color * mS * uC * vMt.y * (vec3(.30, .075, .045) * smoothstep(-.45, .1, w) * (1. - smoothstep(.1, .55, w)) + vec3(.2, .09, .05) * t); }
 #endif
#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'surf'; return m; }
const outline = (w, c = '#0c0a0e') => { const m = new X.MeshBasicMaterial({ color: c, side: X.BackSide }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float ink;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(3)} * ink;`); }; m.customProgramCacheKey = () => 'ol' + w; return m; };
const OL = outline(.0115, '#120d12');

// ---------- Boneco articulado ----------
const GLASS = new X.SphereGeometry(1, 26, 12, 0, TAU, 0, Math.PI / 2), GLM = new X.MeshStandardMaterial({ color: '#b48cf0', transparent: true, opacity: .15, roughness: .05, metalness: .1, depthWrite: false }); // cabine de vidro
function model(d, scale = 1, lo = true, look = 0, rim) {
  const g = Art.build(d, lo), J = g.userData.J, mat = surf({}, 1, look, rim), root = new X.Group(), B = J.p.map(() => new X.Bone());
  B.forEach((b, i) => { const p = J.p[i], q = J.par[i] < 0 ? [0, 0, 0] : J.p[J.par[i]]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (J.par[i] < 0 ? root : B[J.par[i]]).add(b); }); root.updateMatrixWorld(true);
  const sk = new X.Skeleton(B), a = new X.SkinnedMesh(g, mat), o = new X.SkinnedMesh(g, OL), I = new X.Matrix4(); a.castShadow = true; for (const m of [a, o]) { m.frustumCulled = false; root.add(m); m.bind(sk, I); }
  if (d.glass) { const [r, h, z] = d.glass, m = new X.Mesh(GLASS, GLM); m.scale.set(r, h, r); m.position.set(0, J.p[14] ? 2.5 - J.p[2][1] : 0, z - J.p[2][2]); m.renderOrder = 3; B[2].add(m); }
  root.scale.setScalar(scale); return { d, root, mat, sk, mesh: a, ink: o, ph: rnd(9), sp: 0, flash: 0, s: scale, B, hip: B[0], ch: B[1], hd: B[2], aL: B[3], eL: B[4], wL: B[5], aR: B[6], eR: B[7], wR: B[8], lL: B[9], kL: B[10], lR: B[11], kR: B[12], ex: B[13], ex2: B[14], hy: d.hip[1] };
}
const gone = m => { m.root.removeFromParent(); m.sk.dispose(); m.mat.dispose(); };
// postura parada: braço esq. [x, z, cotovelo, punho], braço dir. idem, abertura das pernas, passo, gingado, ritmo
const ST = {
  zombie: { L: [-1.38, .06, -.15, .75], R: [-1.5, -.04, -.2, .85], st: .5, ro: .1, hd: .16 },
  rattle: { L: [.1, -.25, -.45, 0], R: [.05, .62, -.95, .15], st: .8, ro: .08, rt: 1.35, bo: 1.6 },
  march: { L: [.05, -.3, -.5, 0], R: [0, .42, -.85, .15], lg: .1, st: .55, ro: .06, rt: .85, bo: 1.2 },
  drag: { L: [-.15, -.14, -.2, .1], R: [.1, .3, -.3, .42], lg: .1, st: .62, ro: .09, rt: .72, hx: -.12 },
  sneak: { L: [-.95, -.12, -.45, 0], R: [-.35, .2, -1.2, 0], lg: .09, st: .8, ro: .03, ln: .22 },
  limp: { L: [-.12, -.2, -.25, .1], R: [-.42, .34, -1.3, .1], lg: .1, st: .6, ro: .13, rt: .72, hx: -.1 },
  ape: { L: [-.15, -.16, -.35, .1], R: [-.15, .16, -.35, .1], lg: .1, st: .9, ro: .05, hx: -.05 },
  sway: { L: [-.3, -.1, -.3, .2], R: [-.5, .06, -.55, .3], st: .6, ro: .13, hd: .1, hx: -.12 },
  run: { L: [-.75, .32, -.95, 0], R: [-.45, .1, -1.1, 0], lg: .07, st: .95, ro: .03, rt: 1.1, ln: .1 },
  stomp: { L: [-.1, -.3, -.55, 0], R: [-.1, .3, -.55, 0], lg: .13, st: .55, ro: .09, rt: .78, bo: 1.7 },
  waddle: { L: [0, -.45, -.5, 0], R: [-.4, .32, -1.05, 0], lg: .08, st: .55, ro: .15, bo: .7 },
  granny: { L: [-.7, .3, -.8, 0], R: [-.5, .1, -1.05, 0], st: .4, ro: .05, rt: 1.3, bo: .6 },
  gunner: { L: [.25, -.42, -.75, .1], R: [.1, .4, -.85, .1], lg: .13, st: .7, ro: .07, bo: 1.3 },
  diva: { L: [-.35, -.55, -.7, -.2], R: [-.25, .5, -.6, -.2], lg: .09, st: .75, ro: .09, rt: 1.05, hd: .06 },
  mech: { L: [-.12, -.2, -.45, 0], R: [-.12, .24, -.5, 0], lg: .1, st: .5, ro: .1, rt: .62, bo: 1.9 },
  stumble: { L: [-1.05, -.35, -.35, .7], R: [-.75, .3, -.5, .7], lg: .1, st: .75, ro: .2, rt: .9, bo: 1.6, hd: .2 },
  hag: { L: [-.6, -.55, -.75, -.25], R: [-.4, .62, -1.05, .1], lg: .11, st: .72, ro: .1, rt: 1.25, bo: 1.5, hd: .07 },
  lanky: { L: [.05, -.22, -.25, 0], R: [-.45, .15, -1.1, 0], lg: .04, st: .75, ro: .09, rt: .85, bo: 1.4, hd: .14 },
};
function pose(m, dt, speed, o = {}) {
  const d = m.d, S0 = ST[d.mv], at = d.at; m.sp = lerp(m.sp, speed, Math.min(1, dt * 10)); m.ph += dt * (2 + m.sp * 1.9 * (S0.rt || 1) * clamp(1.1 / m.hy, .65, 1.35));
  const w = Math.min(1, m.sp / 4), s = Math.sin(m.ph), c = Math.cos(m.ph), I = Math.sin(m.ph * .7), k = o.shot || 0, u = k > 0 ? o.u ?? 1 : 1, hit = u < 1 && !o.lurch, H = m.hy, kb = (d.kb || .05) + .06 * w, ape = d.mv === 'ape';
  let lean = (d.hunch || 0) + (S0.ln || .06) * w + I * .012, turn = s * .1 * w, roll = s * S0.ro * (w * .85 + .15 * (S0.hd ? 1 : 0)), bob = (Math.abs(c) - .6) * .05 * H * w * (S0.bo || 1) + I * .008, st = S0.st;
  const A = S0.L, R = S0.R, set = (n, a, b, x, z, e, h) => { m['a' + n].rotation.set(x - lean * .85, 0, z); m['e' + n].rotation.x = e; m['w' + n].rotation.x = h || 0; };
  const free = q => q[0] > -.3 ? .55 : .1; // braço solto balança; braço com arma quase não
  set('L', 0, 0, A[0] - s * free(A) * w + I * .03, A[1] - .02 * I, A[2] - .3 * w * (A[0] > -.3), A[3]); set('R', 0, 0, R[0] + s * free(R) * w * .6 + I * .025, R[1] + .02 * I, R[2], R[3]);
  let lL = s * st * w - kb, lR = -s * st * w - kb, kL = kb * 1.5 + Math.max(0, -c) * 1.05 * w, kR = kb * 1.5 + Math.max(0, c) * 1.05 * w, hx = -lean * .7 + (S0.hx || 0) + s * .03, hz = Math.sin(m.ph * .5) * (S0.hd || .035);
  if (d.mv === 'limp') { kL *= .45; bob += Math.max(0, s) * .06 * H * w; }
  if (d.mv === 'zombie') { kR *= .4; }
  if (ape && w > .05) { lean = lerp(lean, 1.12, w); hx = -lean * .85; const f = -1.12 - c * .5; set('L', 0, 0, lerp(A[0], f, w) + lean * .85 - lean, -.12, lerp(A[2], -.25 - Math.max(0, s) * .7, w), 0); set('R', 0, 0, lerp(R[0], f + .3 * s, w) + lean * .85 - lean, .12, lerp(R[2], -.25 - Math.max(0, s) * .7, w), 0); lL = c * .85 * w - .5 * w - kb; lR = c * .85 * w - .28 * w - kb; kL = kR = kb * 1.5 + (.7 + Math.max(0, s) * .7) * w; bob = Math.abs(s) * .16 * w - .3 * w; }
  if (hit) { // preparação curta, batida rápida, corpo acompanha
    const e = 1 - (1 - u) ** 3, q = Math.sin(u * Math.PI), sd = o.cmb % 2 ? 1 : -1, G = (n, x, z, l, h = 0, y = 0) => { m['a' + n].rotation.set(x, y, z); m['e' + n].rotation.x = l; m['w' + n].rotation.x = h; };
    if (at === 'sword') { G('R', -1.35, sd * lerp(.9, -.75, e), lerp(-1.1, -.1, e), .7, 0); turn = sd * lerp(.8, -.8, e); lean += .12; G('L', .3, -.6, -.7); lL -= .35 * q; }
    else if (at === 'cleave' || at === 'over') { const x = lerp(-3.05, -.75, e); G('R', x, -.12, lerp(-.9, -.1, e), lerp(-.5, .5, e)); at === 'over' ? G('L', x + .1, .42, lerp(-1.1, -.35, e)) : G('L', -.3, -.7, -.6); lean += lerp(-.4, .45, e); bob += q * .1; }
    else if (at === 'claw') { const a = sd > 0 ? 'R' : 'L', b = sd > 0 ? 'L' : 'R'; G(a, -1.5, sd * lerp(1.1, -.45, e), lerp(-1.2, -.15, e)); G(b, -.5, -sd * .5, -1); turn = sd * lerp(.7, -.7, e); lean += .18; bob += q * .12; }
    else if (at === 'bow') { G('L', -1.5 - lean, .08, -.05); G('R', -1.45 - lean, lerp(.15, .95, Math.min(1, u * 2.2)), lerp(-.6, -2.1, Math.min(1, u * 2.2))); turn = -.45; }
    else if (at === 'scream') { G('L', -.3, -1 - q * .4, -.7); G('R', .1, 1 + q * .4, -.7); hx = lerp(-.7, .15, e) - lean * .4; lean += lerp(-.4, .3, e); bob += Math.sin(u * 50) * .02; }
    else if (at === 'throw') { G('R', lerp(-2.9, -.7, e), .05, lerp(-1.2, -.15, e)); turn = lerp(.45, -.4, e); lean += lerp(-.2, .25, e); }
    else if (at === 'laser') { const s = u < .3 ? u / .3 : 1; G('L', .75 * s, -.6, -.7); G('R', .75 * s, .6, -.7); lean += .22 * s; hx = -lean * .95 + (u > .3 ? Math.sin(u * 70) * .025 : -.12); lL -= .3; lR += .3; }
    else if (at === 'whip') { G('R', -1.45 - lean, sd * lerp(.9, -.5, e), -.15, -.3); G('L', -.6, -.9, -.5); turn = sd * lerp(.9, -.9, e); hz -= sd * lerp(.35, -.35, e); lean += .1; }
    else if (at === 'mech') { G('L', u < .3 ? lerp(-.2, .7, u / .3) : lerp(.7, -1.35 - lean, Math.min(1, (u - .3) / .22)), .12, u < .3 ? -1.4 : lerp(-1.4, -.1, Math.min(1, (u - .3) / .22))); G('R', -.5, .3, -.9); turn = u < .3 ? -.5 * u / .3 : lerp(-.5, .55, Math.min(1, (u - .3) / .22)); lean += .28 * e; lL -= .4 * q; }
    else if (at === 'wand') { // recolhe a varinha, estala para a frente e leva o coice
      const p = u < .22 ? u / .22 : 1, f = u < .22 ? 0 : Math.min(1, (u - .22) / .16), r = u > .45 ? Math.sin((u - .45) / .55 * Math.PI) : 0;
      if (o.sup) { G('R', lerp(-.6, -2.9, e), .35, lerp(-1.3, -.15, e)); G('L', lerp(-.6, -2.5, e), -.5, -.4); lean -= .22 * e; hx = -.3 * e; bob += q * .08; }
      else { G('R', lerp(lerp(-.6, -2.2, p), -1.4 - lean, f) - r * .35, lerp(.35, .02, f), lerp(lerp(-1.1, -1.7, p), -.08, f) - r * .3, lerp(-.4, .55, f)); G('L', .35, -.75 - q * .2, -.7, -.3); turn = lerp(.45 * p, -.4, f); lean += lerp(-.16 * p, .24, f) - r * .14; hx = -lean * .8 + r * .1; }
    }
    else if (at === 'fists') { const a = sd > 0 ? 'R' : 'L', b = sd > 0 ? 'L' : 'R'; G(a, lerp(-.6, -1.55 - lean, q), sd * -.1, lerp(-1.7, -.05, q)); G(b, -.7, -sd * .3, -1.8); turn = sd * -.55 * q; lean += .1; }
    else { m.aR.rotation.x += k * .22; m.eR.rotation.x -= k * .12; lean -= k * .1; }
  }
  if (at === 'wand') { // gênio da bruxa: irritação ao apanhar, risadinha ao acertar, varinha que não para quieta
    const j = m.joy = Math.max(0, (m.joy || 0) - dt), g = m.grr = Math.max(0, m.flash > .9 ? .5 : (m.grr || 0) - dt), id = (1 - w) * Math.max(0, Math.sin(m.ph * .23 + 1)) ** 6;
    if (o.veil) { const v = o.veil, z = Math.sin(m.ph * 1.3) * .12; m.aL.rotation.set(-.5 * v, 0, -1.15 * v + z); m.eL.rotation.x = -.35; m.aR.rotation.set(-1.9 * v, 0, .75 * v - z); m.eR.rotation.x = -.5; lL = .25 * v + z; lR = -.1 * v - z; kL = .75 * v; kR = 1.05 * v; lean -= .1 * v; hx = -.12 * v; turn = z; }
    else if (!hit) { if (id > .01) { m.aR.rotation.x -= id * .5; m.wR.rotation.set(id * Math.sin(m.ph * 3) * .6, 0, id * Math.cos(m.ph * 3) * .5); } if (g) { m.aL.rotation.x -= g * 1.3; m.eL.rotation.x -= g * .9; turn += Math.sin(g * 40) * .22 * g; hz += Math.sin(g * 46) * .3 * g; lean += g * .3; } else if (j) { const q = Math.min(1, j * 3); hx -= .28 * q; bob += Math.abs(Math.sin(j * 17)) * .05 * q; lean -= .08 * q; m.aL.rotation.x -= .5 * q; m.eL.rotation.x -= .8 * q; } }
    m.wR.rotation.y = hit ? 0 : .55; if (hit || o.veil) m.wR.rotation.z = 0; // varinha aberta para fora, sem tapar o rosto
  }
  if (d.hair) { const k = o.spin ? 1.5 : 1; m.ex.scale.setScalar(k); }
  if (o.spin) { m.aL.rotation.set(0, 0, -1.4); m.eL.rotation.x = 0; m.aR.rotation.set(0, 0, 1.45); m.eR.rotation.x = -.1; if (at === 'sword') m.wR.rotation.x = .2; }
  m.ch.rotation.set(lean, turn, roll * .5); m.hip.rotation.set(0, -turn * .4, roll * .5); m.hd.rotation.set(hx, -turn * .6, hz - roll * .5);
  if (ape) { lL *= .72; lR *= .72; kL *= .68; kR *= .68; }
  const lg = S0.lg || .05, kn = d.kn, sh = H - kn; m.lL.rotation.set(lL, 0, -lg); m.lR.rotation.set(lR, 0, lg); m.kL.rotation.set(kL, 0, lg * .6); m.kR.rotation.set(kR, 0, -lg * .6);
  const reach = (a, b) => Math.cos(a) * kn + Math.cos(a + b) * sh; m.hip.position.y = Math.max(reach(lL, kL), reach(lR, kR)) + bob * .6 + (ape ? bob * .4 + .1 * w : 0); // pé de apoio sempre no chão
  if (d.extra) d.fur ? (m.ex.rotation.set(.12 * I, s * .35 * (w + .3), 0), m.ex2.rotation.set(.1 * I, Math.sin(m.ph - 1) * .4, 0)) : (m.ex.rotation.set(.1 - lean * .7 + w * .5 + s * .05, 0, I * .04), m.ex2.rotation.set(.1 + w * .3 + Math.sin(m.ph * 1.7) * .1 * (w + .3), 0, Math.sin(m.ph) * .06));
  m.flash = Math.max(0, m.flash - dt * 6); m.mat.emissive.setRGB(m.flash * .8, m.flash * .4, m.flash * .35);
  const q = 1 + m.flash * .08; m.root.scale.set(m.s * q, m.s / q, m.s * q);
}
return { surf, outline, OL, model, gone, pose, U, nT, tA, env, BUMP };
})();
