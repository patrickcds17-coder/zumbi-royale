'use strict';
// ---------- Visual 3D cartoon (Three.js) ----------
{
const X = THREE, col = new X.Color();
const canvas = document.getElementById('gl');
const R3 = new X.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R3.shadowMap.enabled = true; R3.shadowMap.type = X.PCFShadowMap;
const scene = new X.Scene(), menu = new X.Scene();
scene.background = new X.Color('#38424a'); scene.fog = new X.Fog('#38424a', 34, 74); menu.background = new X.Color('#2c3640'); menu.fog = new X.Fog('#3d4a54', 12, 34);
const cam = new X.PerspectiveCamera(42, 1, .5, 160), mcam = new X.PerspectiveCamera(34, 1, .1, 60);

const { surf, outline, model, gone, pose, U } = Rig, toon = surf, OL = Rig.OL, OLs = outline(.02, '#120d12');
R3.toneMapping = X.ACESFilmicToneMapping; R3.toneMappingExposure = 1.3;
const { P3, DEF, HORDE, cleaver } = Art; // modelos em chars.js
const sph = (r, a = r > .3 ? 14 : 9, b = r > .3 ? 9 : 6) => new X.SphereGeometry(r, a, b), box = (x, y, z, r = .1) => new X.RoundedBoxGeometry(x, y, z, r > .3 ? 2 : 1, Math.min(r, x / 2.01, y / 2.01, z / 2.01)),
  cyl = (a, b, h, n = 12) => new X.CylinderGeometry(a, b, h, n), cap = (r, h) => new X.CapsuleGeometry(r, h, 3, 8), cone = (r, h, n = 10) => new X.ConeGeometry(r, h, n), tor = (r, t, arc = TAU) => new X.TorusGeometry(r, t, 5, 12, arc);
const fuse = a => X.mergeGeometries(a.flat());

V.tall = i => (DEF[i].top || 2.6) * (1 - (DEF[i].hunch || 0) * .22) - 2.5;
// efeitos em volta do lutador: escudo, giro, fogo, lentidão
const domeG = new X.SphereGeometry(1.75, 20, 12);
function aura(m, f, dt, T0) {
  const g = active(f, 'guard') || active(f, 'revive') || f.shT > S.t;
  if (g && !m.dome) { m.dome = new X.Mesh(domeG, new X.MeshBasicMaterial({ color: CH[f.ch].color, transparent: true, opacity: .32, depthWrite: false })); m.dome.position.y = 1.1; m.domeS = (m.d.top || 2.6) / 2.6; m.root.add(m.dome); }
  if (m.dome) { m.dome.visible = g; m.dome.scale.setScalar(m.domeS + Math.sin(T0 * 12) * .03); }
  if (active(f, 'spin') && T0 > (m.cutT || 0)) { m.cutT = T0 + .13; FX.slash(f, rnd(TAU), { rg: CH[f.ch].sp.r, vis: 'slash' }, 2.6); }
  const tw = !!CH[f.ch].sp.pull && active(f, 'spin'); if (tw && !m.tor) { m.tor = new X.Mesh(torG, glowMat('#c45cff', .75)); m.root.add(m.tor); } if (m.tor) { m.tor.visible = tw; if (tw) { const r = CH[f.ch].sp.r / m.s; m.tor.scale.set(r, 1, r); m.tor.material.opacity = Math.min(.75, (f.buf - S.t) * 1.5); if (Math.random() < dt * 40) { const a = rnd(TAU); burst(f.x + Math.sin(a) * 3.6, rnd(.3, 2.6), f.z + Math.cos(a) * 3.6, 1, ['#c45cff', '#f0b8ff', '#7a2cc4'], 1.5, .2, 3); } } }
  if ((f.conf > S.t || f.stun > S.t) && Math.random() < dt * 14) { const a = T0 * 7; burst(f.x + Math.sin(a) * .7, 2.9 + V.tall(f.ch), f.z + Math.cos(a) * .7, 1, f.conf > S.t ? ['#c9a8ff', '#ffd84a'] : '#ffd84a', .2, .2, 1); } if (f.hst > S.t && Math.random() < dt * 16) burst(f.x, .3, f.z, 1, ['#7fe6ff', '#fff'], 1, .18, 2);
  if (f.burn && Math.random() < dt * 22) burst(f.x + rnd(-.4, .4), rnd(.6, 2), f.z + rnd(-.4, .4), 1, ['#ffe27a', '#ff9a2f', '#ff5a1f'], .5, .24, 5);
  if (f.slow > S.t && Math.random() < dt * 12) burst(f.x + rnd(-.5, .5), .3, f.z + rnd(-.5, .5), 1, ['#ff86b8', '#c9a8ff'], .5, .16, 3);
  if (f.dash && CH[f.ch].sp.trail) burst(f.x, .6, f.z, 2, ['#ffe27a', '#ff9a2f', '#ff5a1f'], 2, .3, 5);
}

// ---------- Luz ----------
function light(sc, k = 0) { const h = new X.HemisphereLight('#b9c8e6', '#5a4c40', 1.05), d = new X.DirectionalLight('#ffe6c4', 3.9); sc.add(h, d, d.target); sc.environment = Rig.env(R3, k); sc.environmentIntensity = .85; return d; }
scene.userData.L = null; const sun = light(scene), hemi = scene.children[0]; sun.castShadow = true; sun.shadow.mapSize.set(V.q > 1 ? 2048 : 1280, V.q > 1 ? 2048 : 1280); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 70 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04;
const back = new X.DirectionalLight('#8fb0e8', 1.3); scene.add(back, back.target); // contraluz que recorta os lutadores
const LP = Array.from({ length: 5 }, () => { const l = new X.PointLight('#ffb060', 0, 9.5, 1.6); l.position.set(0, -50, 0); scene.add(l); return l; }); let lampL = [];
const msun = light(menu); msun.position.set(4, 7, 8); msun.castShadow = true; msun.shadow.mapSize.set(1024, 1024); Object.assign(msun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); msun.shadow.normalBias = .03;

// ---------- Mapa ----------
let world = null, bushMat = null, crates = [], miniMap = document.createElement('canvas');
const coffinG = World.casket;
const brainG = fuse([P3(sph(.42), '#ff8fc0', [-.17, 0, 0], [0, 0, 0], [.8, .85, 1.1]), P3(sph(.42), '#ff8fc0', [.17, 0, 0], [0, 0, 0], [.8, .85, 1.1]), P3(tor(.22, .07), '#f0609c', [-.25, .16, .1], [1, .5, 0]), P3(tor(.22, .07), '#f0609c', [.25, .16, .1], [1, -.5, 0]), P3(cyl(.1, .07, .3, 8), '#f0609c', [0, -.4, -.12])]);
const wmat = surf(), W3 = World, UG = { uG: { value: 0 }, uE: { value: 1 / 2048 } }, gmat = new X.MeshStandardMaterial({ roughness: .95 }), omat = new X.MeshStandardMaterial({ roughness: .95, color: '#434a2b' }); gmat.onBeforeCompile = omat.onBeforeCompile = s => { Object.assign(s.uniforms, U, UG); s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;'); s.fragmentShader = 'varying vec3 vO; uniform sampler2D nT; uniform sampler2DArray tA; uniform float uD, uG, uE; float gR; vec2 gN;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  vec4 A = texture2D(nT, vO.xz * .09), B = texture2D(nT, vO.xz * .37); gR = .95; gN = vec2(0.); vec3 c = diffuseColor.rgb;
  if (uD > .5) { float gs = uG > .5 ? 0. : smoothstep(-.012, .012, c.g - c.r);
    vec3 a = uG > .5 ? texture(tA, vec3(vO.xz * .19, 10.)).xyz : texture(tA, vec3(vO.xz * .27, 8.)).xyz, b = texture(tA, vec3(vO.xz * .4, 9.)).xyz; float k = smoothstep(.38, .62, gs + (b.z - a.z) * .45); vec3 m = mix(a, b, k); gN = (m.xy * 2. - 1.) * (uG > .5 ? .55 : 1.1);
    #ifdef USE_MAP
      vec3 L = vec3(.3, .6, .1); gN += vec2(dot(texture2D(map, vMapUv - vec2(uE, 0.)).rgb - texture2D(map, vMapUv + vec2(uE, 0.)).rgb, L), dot(texture2D(map, vMapUv + vec2(0., uE)).rgb - texture2D(map, vMapUv - vec2(0., uE)).rgb, L)) * (uG > .5 ? 1.6 : 3.2) * (1. - k);
    #endif
    c *= (.5 + .95 * m.z) * (.74 + .5 * B.r); c = mix(c, c * vec3(1.3, 1.22, .72), k * smoothstep(.5, .8, A.r) * .6);
    float wet = smoothstep(.40, .33, texture2D(nT, vO.xz * .03, 2.5).r + (texture2D(nT, vO.xz * .11, 2.).r - .5) * .16 + m.z * .03) * (1. - gs * .9) * (uG > 2.5 ? 1. : uG > .5 ? .8 : 1.); gR = uG < .5 ? mix(.92, .8, m.z) : uG < 1.5 ? mix(.55, .3, m.z) : uG < 2.5 ? mix(.42, .2, m.z) : mix(.7, .4, m.z);
    c *= 1. - .5 * wet; gR = mix(gR, .05, wet); gN *= 1. - .93 * wet; }
  else c *= (.55 + .55 * A.r + .5 * B.r) * (.82 + .36 * B.g);
  diffuseColor.rgb = c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <normal_fragment_maps>', 'if (uD > .5) normal = normalize((viewMatrix * vec4(gN.x, 1., gN.y, 0.)).xyz);'); };
// poeira, vaga-lumes e esporos no ar
const motes = (() => { const n = 170, g = new X.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n), R = rng(3); for (let i = 0; i < n; i++) { p[i * 3] = R() * 44; p[i * 3 + 1] = R() * 6; p[i * 3 + 2] = R() * 34; s[i] = R(); } g.setAttribute('position', new X.BufferAttribute(p, 3)); g.setAttribute('s', new X.BufferAttribute(s, 1));
  const m = new X.Points(g, new X.ShaderMaterial({ transparent: true, depthWrite: false, blending: X.AdditiveBlending, uniforms: { t: U.uT, f: { value: new X.Vector2() }, c: { value: new X.Color('#d8ff7a') }, z: { value: 1 } }, vertexShader: 'attribute float s; uniform float t, z; uniform vec2 f; varying float a; void main(){ vec3 p = position; p.x += sin(t * .4 + s * 40.) * 1.2 + t * .25; p.z += cos(t * .33 + s * 30.) * 1.2; p.y = mod(p.y + t * (.1 + s * .15), 6.); p.x = f.x + mod(p.x - f.x, 44.) - 22.; p.z = f.y + mod(p.z - f.y, 34.) - 20.; a = (.35 + .65 * pow(.5 + .5 * sin(t * (1. + s * 2.) + s * 60.), 3.)) * smoothstep(0., .8, p.y) * smoothstep(6., 4., p.y); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = z * (.5 + s) / -q.z; }', fragmentShader: 'uniform vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * a * (smoothstep(1., 0., d) * .5 + smoothstep(.4, 0., d) * 1.5), 1.);\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 4; m.visible = V.q > 0; scene.add(m); return m; })();
let mist = [];
function buildWorld() {
  if (world) { scene.remove(world); world.traverse(o => { if (o.userData.own) { o.geometry.dispose(); if (o.userData.map) { o.userData.map.dispose(); } } if (o.isInstancedMesh) o.dispose(); }); }
  world = new X.Group(); scene.add(world); const R = rng(M.seed + 7), at = (i, j) => (j >> 3) * 4 + (i >> 3), chunk = Array.from({ length: 16 }, () => ({ w: [], b: [], t: [] }));
  const TH = MAPS[M.map], K3 = M.map ? Themes : W3; scene.background.set(TH.fog); scene.fog.color.set(TH.fog); omat.color.set(TH.gnd); hemi.color.set(TH.sky); sun.color.set(TH.sun); W3.swampM.uniforms.uW.value = M.map; UG.uG.value = M.map; scene.environment = Rig.env(R3, M.map); back.color.set(TH.sky); motes.material.uniforms.c.value.set(['#d8f06a', '#b8dce0', '#ffc0dc', '#8fe04a'][M.map]);
  const { out, lamps } = K3.walls(M, M.seed), gr = K3.paint(M, M.seed, lamps);
  for (const [l, i, j] of out) chunk[at(i, j)].w.push(l); for (const [l, i, j] of K3.litter(M, R, gr.path)) chunk[at(i, j)].w.push(l); if (V.q) for (const [l, i, j] of Themes.decor(M, R)) chunk[at(i, j)].w.push(l);
  UG.uE.value = 1 / gr.c.width; lampL = lamps.map(l => [l[0], l[1], l[2]]); for (const l of LP) l.color.set(['#ffa850', '#cfeeff', '#ffc4e4', '#e6ffa8'][M.map]);
  const tx = new X.CanvasTexture(gr.c); tx.colorSpace = X.SRGBColorSpace; tx.anisotropy = 8; gmat.map = tx; gmat.needsUpdate = true; const gm = new X.Mesh(new X.PlaneGeometry(N * T, N * T).rotateX(-Math.PI / 2), gmat); gm.receiveShadow = true; gm.userData = { own: 1, map: tx }; world.add(gm);
  const og = new X.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), om = new X.Mesh(og, omat); om.position.y = -.05; om.receiveShadow = true; om.userData.own = 1; world.add(om);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = M.g[j * N + i], x = c2w(i), z = c2w(j); if (v === BUSH) chunk[at(i, j)].b.push([x, z, 1]); if (v === FLOOR) for (let k = 0; k < (V.q > 1 ? 11 : V.q ? 7 : 4); k++) { const a = x + R() * 2 - 1, b = z + R() * 2 - 1; if (gr.path(a, b) < .45) chunk[at(i, j)].t.push([a, b]); } }
  // cerca e entorno em quatro lados: só o visível é desenhado
  const far = [[], [], [], []]; for (const g of K3.border(rng(5), M.map).flat(9)) { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new X.Vector3()); far[Math.abs(c.x) > Math.abs(c.z) ? (c.x > 0 ? 0 : 1) : c.z > 0 ? 2 : 3].push(g); }
  Art.setQ(1); const put = (l, sh) => { const g = X.mergeGeometries(l.flat(9)); W3S(g, .16, .75); const m = new X.Mesh(g, wmat); m.castShadow = sh; m.receiveShadow = true; m.userData.own = 1; world.add(m); };
  for (const c of chunk) if (c.w.length) put(c.w, true); for (const f of far) if (f.length) put(f, false);
  if (!bushMat) bushMat = surf({ transparent: true, side: X.DoubleSide }); const q = new X.Object3D();
  const inst = (g, mat, l, f, sh) => { if (!l.length) return; const m = new X.InstancedMesh(g, mat, l.length); l.forEach((b, i) => { q.position.set(b[0], 0, b[1]); q.rotation.y = R() * TAU; f(q); q.updateMatrix(); m.setMatrixAt(i, q.matrix); }); m.castShadow = sh; m.receiveShadow = true; m.computeBoundingSphere(); world.add(m); return m; };
  for (const c of chunk) { M.map ? inst(Themes.BUSHES[M.map], bushMat, c.b, o => { if (M.map < 3) o.rotation.y = 0; o.scale.set(1, 1, 1); }, false) : inst(W3.bushG, bushMat, c.b, o => o.scale.set(1.05, .95 + R() * .25, 1.05), false); const t = inst(W3.tuftG, tuftMat, c.t, o => o.scale.setScalar(.7 + R() * .9), false); if (t) t.userData.tuft = 1; }
  const sg = W3.swampG(M); if (sg) { const m = new X.Mesh(sg, W3.swampM); m.userData.own = 1; m.renderOrder = 1; world.add(m); }
  for (const [x, z, s, l] of lamps) if (l) { const g = new X.Sprite(glowM); g.position.set(x, 2.4, z); g.scale.setScalar(M.map === 0 ? 2.6 : 1.5); world.add(g); }
  mist = Array.from({ length: V.low ? 0 : 12 }, () => { const m = new X.Mesh(mistG, mistM); m.position.set(rnd(-30, 30), rnd(.5, 1.1), rnd(-30, 30)); m.rotation.y = rnd(TAU); m.scale.setScalar(rnd(9, 16)); m.renderOrder = 3; m.userData.v = rnd(.2, .6); world.add(m); return m; });
  crates = M.crates.map(([cx, cz]) => { const g = new X.Group(), m = new X.Mesh(coffinG, surf()); m.castShadow = m.receiveShadow = true; g.add(m, new X.Mesh(coffinG, OL)); g.position.set(cx, 0, cz); g.rotation.y = R() * .8 - .4; g.userData.m = m; world.add(g); return g; });
  miniMap.width = miniMap.height = N * 4; const mm = miniMap.getContext('2d'); mm.drawImage(gr.c, 0, 0, N * 4, N * 4); mm.fillStyle = M.map ? 'rgba(20,24,28,.12)' : 'rgba(170,190,120,.25)'; mm.fillRect(0, 0, N * 4, N * 4); for (let i = 0; i < N * N; i++) if (M.g[i]) { mm.fillStyle = TH.mini[M.g[i]]; mm.fillRect(i % N * 4, (i / N | 0) * 4, 4, 4); }
}
const W3S = Art.shade, tuftMat = surf({ side: X.DoubleSide }), glowM = new X.SpriteMaterial({ map: World.glow, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false }), mistG = new X.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mistM = new X.MeshBasicMaterial({ map: World.puff, color: '#a9b8c4', transparent: true, opacity: .32, depthWrite: false });

// ---------- Gás ----------
const gas = new X.Mesh(new X.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new X.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { R: { value: 47 }, t: { value: 0 } },
  vertexShader: 'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec2 p;uniform float R,t;float n(vec2 q){return sin(q.x+sin(q.y*1.3+t))*sin(q.y-t*.7+sin(q.x*.9));}
  void main(){float d=length(p)-R+n(p*.55)*.5;if(d<-.35)discard;float c=n(p*.35)+.5*n(p*.9+4.);vec3 k=mix(vec3(.16,.24,.1),vec3(.36,.46,.16),smoothstep(-.6,.8,c));k=mix(k,vec3(.6,.7,.28),smoothstep(.8,1.2,c));float e=step(d,0.);gl_FragColor=vec4(mix(k,vec3(.85,1.,.45),e),e>.5?.95:.62);
  #include <colorspace_fragment>
  }` }));
gas.position.y = 1.9; gas.renderOrder = 5; scene.add(gas);

// ---------- Partículas, anéis, projéteis ----------
const PN = 420, pm = new X.InstancedMesh(new X.IcosahedronGeometry(1, 0), new X.MeshBasicMaterial({ toneMapped: false }), PN), pt = Array.from({ length: PN }, () => ({ l: 0 })); let pi = 0; pm.frustumCulled = false; const O = new X.Object3D(); for (let i = 0; i < PN; i++) pm.setColorAt(i, col.set('#fff')); scene.add(pm);
function burst(x, y, z, n, c, sp = 5, sz = .22, up = 5) { if (V.ci) sz *= .45; if (V.low) n = n * .6 | 0; for (let i = 0; i < n; i++) { const p = pt[pi], a = rnd(TAU), s = rnd(.3, 1) * sp; Object.assign(p, { x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: rnd(.3, 1) * up, l: 1, d: rnd(1.4, 2.6), s: rnd(.6, 1.3) * sz }); pm.setColorAt(pi, col.set(Array.isArray(c) ? c[Math.random() * c.length | 0] : c)); pi = (pi + 1) % PN; } pm.instanceColor.needsUpdate = true; }
const cuts = [], rings = [], discG = new X.CircleGeometry(1, 28).rotateX(-Math.PI / 2), ringG = new X.RingGeometry(.82, 1, 32).rotateX(-Math.PI / 2);
const flat = (g, c, o) => { const m = new X.Mesh(g, new X.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); m.renderOrder = 2; return m; };
function ring(x, z, r, c) { const a = flat(ringG, c, .95), b = flat(discG, c, .4); for (const m of [a, b]) { m.position.set(x, .12, z); scene.add(m); } rings.push({ a, b, r, l: 1 }); }
const PG = {
  bone: fuse([P3(cyl(.1, .1, .55, 7), '#fff6df', [0, 0, 0], [1.57, 0, 0]), ...[-1, 1].flatMap(s => [P3(sph(.15, 8, 6), '#fff6df', [-.1, 0, s * .3]), P3(sph(.15, 8, 6), '#fff6df', [.1, 0, s * .3])])]),
  nail: fuse([P3(cone(.1, .7, 6), '#ffe27a', [0, 0, .1], [1.57, 0, 0]), P3(cyl(.18, .18, .07, 8), '#ff7a3d', [0, 0, -.27], [1.57, 0, 0])]),
  fist: fuse([P3(sph(.42), '#ffc629'), P3(box(.65, .3, .3, .12), '#ffdf70', [0, .05, .3])]),
  goo: fuse([P3(sph(.38), '#a6ff3d'), P3(sph(.2), '#d9ff8a', [.12, .2, .12])]),
  pan: fuse([P3(cyl(.62, .52, .16, 18), '#343a52'), P3(cyl(.5, .5, .05, 18), '#7a84a8', [0, .09, 0]), P3(cyl(.08, .08, .75, 7), '#a8552b', [0, 0, -.95], [1.57, 0, 0])]),
  candy: fuse([P3(sph(.24), '#ff5a7a'), P3(cone(.2, .3, 6), '#fff', [0, 0, -.32], [1.57, 0, 0]), P3(cone(.14, .5, 6), '#ffe27a', [0, 0, .32], [1.57, 0, 0])]),
  arrow: fuse([P3(cyl(.045, .045, 1.1, 6), '#8c5a34', [0, 0, 0], [1.57, 0, 0]), P3(cone(.13, .32, 5), '#dfe8f5', [0, 0, .68], [1.57, 0, 0]), P3(box(.3, .03, .28, .01), '#35e0b5', [0, 0, -.45]), P3(box(.03, .3, .28, .01), '#35e0b5', [0, 0, -.45])]),
  crescent: fuse([P3(tor(1, .17, 2.4), '#ff4f6a', [0, 0, -.65], [1.57, 0, -2.77], [1, 1, .8]), P3(tor(.84, .11, 2), '#ffd0d6', [0, 0, -.6], [1.57, 0, -2.57])].map(g => g)),
  wave: fuse([P3(tor(.62, .1, 1.9), '#ff4f9a', [0, 0, -.1], [1.57, 0, -2.52]), P3(tor(.4, .08, 1.7), '#ffc4e0', [0, 0, -.25], [1.57, 0, -2.42])]),
  cleaver: fuse(cleaver(0)),
  brick: fuse([P3(box(.62, .34, .36, .04), '#c4472c'), P3(box(.5, .05, .2, .01), '#8c2c1a', [0, .17, 0])]),
  can: fuse([P3(cyl(.2, .2, .52, 14), '#3a5ae0'), P3(cyl(.203, .203, .16, 14), '#ff4a5a'), P3(cyl(.17, .2, .06, 14), '#d8dde6', [0, .28, 0]), P3(cyl(.2, .17, .06, 14), '#d8dde6', [0, -.28, 0])]),
  plank: fuse([P3(box(1.5, .1, .3, .02), '#b07a42'), P3(box(.14, .16, .34, .02), '#8a5a2c', [.45, 0, 0]), P3(cyl(.03, .03, .22, 6), '#d8dde6', [-.5, .1, 0])]),
  burger: fuse([P3(sph(.36), '#e09a3c', [0, .08, 0], [0, 0, 0], [1, .7, 1]), P3(cyl(.38, .38, .08, 16), '#6fd12a', [0, 0, 0]), P3(cyl(.35, .35, .12, 16), '#6b3418', [0, -.09, 0]), P3(cyl(.35, .3, .14, 16), '#e09a3c', [0, -.21, 0])]),
  flask: fuse([P3(cone(.32, .5, 14), '#5ae06a', [0, 0, 0]), P3(cyl(.09, .09, .3, 10), '#dff5ff', [0, .3, 0]), P3(cyl(.11, .11, .12, 10), '#a8703c', [0, .48, 0])]),
  spell: fuse([P3(sph(.3), 'g#4c0c96'), P3(sph(.17), 'g#5fc41e', [.02, .08, .16]), ...[0, 1, 2].map(i => P3(tor(.36, .05, 3.6), i % 2 ? 'g#3f9e16' : 'g#8a28d8', [0, 0, 0], [i * 1.1, i * 2.1, i * .7])), P3(cone(.2, .55, 7), 'g#3a0c70', [0, 0, -.4], [-1.57, 0, 0]), P3(cone(.1, .4, 6), 'g#2f7a10', [.13, .05, -.34], [-1.4, .2, 0])]),
  medkit: fuse([P3(box(.6, .46, .26, .06), '#f03a48'), P3(box(.3, .1, .3, .01), '#fff'), P3(box(.1, .3, .3, .01), '#fff')]),
  pumpkin: fuse([P3(sph(.55), '#ff8a1f', [0, 0, 0], [0, 0, 0], [1.1, .9, 1.1]), P3(cyl(.08, .12, .3, 6), '#4f8a3a', [0, .55, 0]), P3(cone(.14, .2, 3), '#fff45c', [-.2, .1, .52]), P3(cone(.14, .2, 3), '#fff45c', [.2, .1, .52]), P3(cone(.3, .6, 7), '#fff45c', [0, 0, -.7], [-1.57, 0, 0])]),
};
const pMat = toon({ emissive: '#443322' }), pool = [], puds = new Map(), picks = new Map(), fm = [], zm = new Map(), dying = [];
function projMesh(p) { const m = pool.pop() || (() => { const g = new X.Group(); g.add(new X.Mesh(PG.bone, pMat), new X.Mesh(PG.bone, OLs)); g.children[0].castShadow = true; return g; })(); m.children[0].geometry = m.children[1].geometry = PG[p.w.vis]; m.scale.setScalar(p.w.vis === 'goo' && p.sup ? 1.9 : 1); scene.add(m); return m; }

// De onde sai cada tiro: ponta da arma, mão ou boca, medido no próprio boneco na pose de disparo
const TIP = { crescent: 'arma', nail: 'arma', pan: 'arma', candy: 'arma', spell: 'arma', bone: 'arma', brick: 'arma', goo: 'arma', fist: 'arma', arrow: 'arco', wave: 'boca' }, tips = new Map();
function tipOf(ch) {
  let t = tips.get(ch); if (t) return t; const d = DEF[ch], m = model(d, 1.22, true), how = TIP[CH[ch].atk.vis] || 'arma'; for (let i = 0; i < 12; i++) pose(m, .05, 0, { shot: 1, u: .55, cmb: 1 }); m.root.updateMatrixWorld(true);
  const v = new X.Vector3();
  if (how === 'boca') { m.hd.getWorldPosition(v); v.z += d.hd[2] * .6; v.y -= d.hd[2] * .15; }
  else if (how === 'arco') { m.wL.getWorldPosition(v); v.z += .25; }
  else { // o ponto da mão (com a arma) que mais se estica para a frente
    const g = m.mesh.geometry, P = g.attributes.position, si = g.attributes.skinIndex, p = new X.Vector3(); let best = -1e9;
    for (let i = 0; i < P.count; i++) { const b = si.getX(i); if (b !== 5 && b !== 8) continue; p.fromBufferAttribute(P, i); m.mesh.applyBoneTransform(i, p); p.applyMatrix4(m.mesh.matrixWorld); if (p.z > best) { best = p.z; v.copy(p); } }
  }
  gone(m); tips.set(ch, t = [v.x, v.y, Math.max(.45, v.z)]); return t;
}
const muzzleAt = (f, a) => { const t = tipOf(f.ch), s = Math.sin(a), c = Math.cos(a); return [f.x + t[0] * c + t[2] * s, t[1], f.z - t[0] * s + t[2] * c]; };

// laser, chicote, furacão, rachaduras e sinais de sorte
const eyeOf = f => { const d = DEF[f.ch], a = f.face ?? f.a, y = (d.hd[0] + .12) * 1.04; return [f.x + Math.sin(a) * .95, y, f.z + Math.cos(a) * .95]; };
const glowMat = (c, o, add = true) => new X.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false, ...(add ? { blending: X.AdditiveBlending } : {}) });
const beamG = new X.CylinderGeometry(1, 1, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), beams = [], cracks = [], omens = [], bolts = [];
const boltG = [1, 2, 3].map(q => { const R = rng(q * 31), pt = Array.from({ length: 12 }, (_, i) => [i ? (R() - .5) * 1.1 * Math.min(1, i / 3) : 0, i * 1.3, i ? (R() - .5) * .8 * Math.min(1, i / 3) : 0]), arm = (a, dx) => [pt[a], [pt[a][0] + dx, pt[a][1] - .8, pt[a][2] + .3], [pt[a][0] + dx * 1.5, pt[a][1] - 1.9, pt[a][2]]], S = (l, r) => l.slice(1).map((b, i) => { const A = new X.Vector3(...l[i]), B = new X.Vector3(...b), g = new X.CylinderGeometry(r, r, A.distanceTo(B) * 1.04, 6, 1, true); g.translate(0, A.distanceTo(B) / 2, 0); g.applyQuaternion(new X.Quaternion().setFromUnitVectors(new X.Vector3(0, 1, 0), B.clone().sub(A).normalize())); return g.translate(...l[i]); }); return [.3, .1].map(r => X.mergeGeometries([...S(pt, r), ...S(arm(4, 1.1), r * .5), ...S(arm(7, -1.2), r * .5)])); }), HEX = ['#b13cff', '#8dff5a', '#d9a0ff', '#6a6470', '#2c2830'];
const crackG = (() => { const R = rng(4), p = []; for (let i = 0; i < 11; i++) { let a = i / 11 * TAU + R() * .3, r = .12, w = .05; while (r < 1) { const r2 = Math.min(1, r + .16 + R() * .16), b = a + (R() - .5) * .45, w2 = r2 >= 1 ? 0 : w * .72, q = (a, r, w) => [Math.sin(a) * r + Math.cos(a) * w, 0, Math.cos(a) * r - Math.sin(a) * w], A = q(a, r, w), B = q(a, r, -w), C = q(b, r2, w2), D = q(b, r2, -w2); p.push(...A, ...B, ...C, ...B, ...D, ...C); if (R() < .4 && r > .25) p.push(...q(a, r, 0), ...q(a + .3, r + .14, 0), ...q(a + .06, r + .05, 0)); a = b; r = r2; w = w2; } } const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(p, 3)); return g; })();
const whipM = surf({ emissive: '#3a0a66' }); const whipG = X.mergeGeometries([[0, 0], [.1, .12], [-.1, -.1]].map(([o, y]) => { const C = new X.CatmullRomCurve3([[0, y, .06], [.1 + o, y + .05, .3], [-.06 + o, y, .6], [.05 + o, y, .86], [.16 + o, y + .05, .97], [.22 + o, y + .08, .88]].map(p => new X.Vector3(...p))), g = new X.TubeGeometry(C, 22, .042, 7), P = g.attributes.position, v = new X.Vector3(); for (let i = 0; i <= 22; i++) { C.getPointAt(i / 22, v); const k = 1.15 - i / 22; for (let j = 0; j <= 7; j++) { const n = i * 8 + j; P.setXYZ(n, v.x + (P.getX(n) - v.x) * k, v.y + (P.getY(n) - v.y) * k, v.z + (P.getZ(n) - v.z) * k); } } g.computeVertexNormals(); return P3(g, ['f#5a1a9c', 'f#a03ae0'], undefined, undefined, undefined, 0); }));
const torG = X.mergeGeometries([0, 1, 2, 3, 4].map(i => new X.TorusGeometry(.42 + i * .145, .05, 5, 34, 4.6).rotateX(Math.PI / 2 + (i % 2 ? .07 : -.07)).rotateY(i * 1.7).translate(0, i * .62, 0)));

// ---------- Mira ----------
const aim = new X.Group(), aimBar = flat(new X.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), '#fff', .4), aimC = flat(ringG, '#fff', .8), aimD = flat(discG, '#fff', .25); let fan = null, fanKey = ''; aim.add(aimBar, aimC, aimD); scene.add(aim);
const meRing = flat(ringG, '#5cff7a', .9); meRing.position.y = .08; scene.add(meRing); const palRings = [0, 1].map(() => { const m = flat(ringG, '#3fa9f5', .9); m.position.y = .08; m.visible = false; scene.add(m); return m; });
function showAim(f, A) {
  aim.visible = !!A; if (!A) return; const c = CH[f.ch], w = A.sup ? c.sp : c.atk, cc = A.sup ? '#ffd84a' : '#ffffff';
  aim.position.set(f.x, .14, f.z); aim.rotation.y = A.a; aimBar.visible = aimC.visible = aimD.visible = false; if (fan) fan.visible = false;
  if (w.smash) { aimC.visible = aimD.visible = true; for (const m of [aimC, aimD]) { m.position.z = w.rg - w.smash; m.scale.setScalar(w.smash + .3); m.material.color.set(cc); } }
  else if (w.lob || w.fx) { const d = w.lob || w.fx === 'dash' || w.dash ? clamp(A.dist, w.fx ? 3 : 1.5, w.rg) : 0, r = w.fx === 'veil' ? w.rg : (w.scat || 0) + (w.ex || w.r); aimC.visible = aimD.visible = true; for (const m of [aimC, aimD]) { m.position.z = d; m.scale.setScalar(r); m.material.color.set(cc); } }
  else if (w.arc || (w.n > 1 && !w.gap)) { const sr = w.arc || w.spread, k = sr + ':' + w.rg; if (k !== fanKey) { fanKey = k; if (fan) { aim.remove(fan); fan.geometry.dispose(); } const s = sr + .1; fan = flat(new X.CircleGeometry(w.rg, 20, -s / 2, s).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), '#fff', .38); aim.add(fan); } fan.visible = true; fan.material.color.set(cc); }
  else { aimBar.visible = true; aimBar.scale.set(w.r * 2 + .35, 1, w.rg); aimBar.material.color.set(cc); }
}

// ---------- Eventos visuais ----------
const nums = V.nums = []; V.feed = () => {}; let shake = 0;
const near = (x, z) => hyp(x - V.fx, z - V.fz) < 22;
V.fx = V.fz = 0;
FX = {
  toast: t => V.toast(t),
  newMatch() { Cine.stop(); V.comboT = 0; for (const m of fm) gone(m); fm.length = 0; for (const m of zm.values()) gone(m); zm.clear(); for (const m of dying) gone(m); dying.length = 0; for (const m of picks.values()) scene.remove(m); picks.clear(); for (const m of puds.values()) scene.remove(m); puds.clear(); nums.length = 0;
    for (const o of omens) scene.remove(o.g); omens.length = 0; for (const b of bolts) scene.remove(b.g); bolts.length = 0;
    buildWorld(); S.f.forEach(f => { const m = model(DEF[f.ch], 1.22, true, f.sk, CH[f.ch].color); fm.push(m); scene.add(m.root); }); warm(); V.fx = S.f[Math.max(0, S.me)].x; V.fz = S.f[Math.max(0, S.me)].z; V.snap = true; },
  fire(f, sup) { const body = fm[f.i]; if (body) body.ra = f.face; if (near(f.x, f.z)) { if (sup || !CH[f.ch].atk.arc) Snd.play(sup ? CH[f.ch].snd ? 'wSuper' : 'super' : CH[f.ch].atk.vis, f.i === S.me ? 1 : .35); if (!CH[f.ch].atk.lob && !CH[f.ch].atk.arc) if (!CH[f.ch].atk.arc && !CH[f.ch].atk.beam) { const q = muzzleAt(f, f.face); Glow.muzzle(q[0], q[1], q[2], f.face, CH[f.ch].atk.vis); } if (sup) Glow.charge(f.x, f.z, CH[f.ch].atk.vis, CH[f.ch].color); if (sup && CH[f.ch].snd) { Snd.play('wVeil', f.i === S.me ? 1 : .4); burst(f.x, .6, f.z, 26, HEX, 3.4, .26, 6); ring(f.x, f.z, 1.9, '#b13cff'); } } },
  hit(k, id, d, by) {
    let o = k === 0 ? S.f[id] : k === 1 ? S.z.get(id) : null; if (k === 2) { const c = M.crates[id]; o = { x: c[0], z: c[1] }; if (crates[id]) crates[id].userData.hit = 1; } if (!o) return;
    const m = k === 0 ? fm[id] : zm.get(id); if (m) m.flash = 1; const ow = S.f[by]; if (k === 0 && ow && CH[ow.ch].snd && fm[by] && !(fm[by].joy > 0)) { fm[by].joy = 1; if (by === S.me && now() - (V.lol || 0) > 4000) { V.lol = now(); Snd.play('wLaugh', .45); } } if (!near(o.x, o.z)) return; if (k === 0 && id !== S.me && CH[o.ch].snd) Snd.play('wHurt', .3);
    if (ow) Glow.impact(o.x, 1.25, o.z, CH[ow.ch].atk.vis); if (k < 2) burst(o.x, 1.3, o.z, 5, CH[S.f[id]?.ch]?.kind === 'Sobrevivente' && !k ? '#ff5a5a' : '#a6ff3d', 3.5, .15, 4);
    if (by === S.me || (k === 0 && id === S.me)) { nums.push({ x: o.x + rnd(-.5, .5), z: o.z, y: 2.6, d, l: 1, me: k === 0 && id === S.me }); Snd.play(k === 0 && id === S.me ? CH[o.ch].snd ? 'wHurt' : 'ouch' : 'hit', .6); if (k === 0 && id === S.me) { shake = Math.min(1, shake + .3); V.buzz?.(by === -1 ? 60 : 35); V.hurtBy?.(by); } } },
  back(f, x, z) { f.x = x; f.z = z; const m = fm[f.i]; if (m) { m.lx = x; m.lz = z; } ring(x, z, 2.6, '#8fd8ff'); burst(x, .4, z, 24, ['#8fd8ff', '#fff'], 4, .24, 8); if (f.i === S.me) { V.snap = true; Snd.play('heal'); V.buzz?.([40, 60, 40]); } },
  kill(id, by) { V.feed(id, by); if (by === S.me && id !== by) { const t = now(); V.combo = t - (V.comboT || 0) < 8000 ? (V.combo || 1) + 1 : 1; V.comboT = t; if (V.combo > 1) { V.toast(['ABATE DUPLO!', 'ABATE TRIPLO!', 'IMPARÁVEL!'][Math.min(V.combo, 4) - 2]); Glow.charge(S.f[S.me].x, S.f[S.me].z, CH[S.f[S.me].ch].atk.vis, '#ffd84a'); } } if (id === S.me) V.buzz?.([120, 60, 180]); if (by === S.me) Snd.play('kill', 1); },
  death(f) { const m = fm[f.i]; burst(f.x, 1.2, f.z, 26, [CH[f.ch].color, '#fff', '#ffd84a'], 7, .3, 8); ring(f.x, f.z, 2.6, CH[f.ch].color); Glow.soul(f.x, f.z, CH[f.ch].color); if (near(f.x, f.z)) Snd.play(CH[f.ch].snd ? 'wDie' : 'die', .8); if (CH[f.ch].snd && !V.ci && m) { const k = model(DEF[f.ch], 1.22, true, f.sk, CH[f.ch].color); k.root.position.set(f.x, 0, f.z); k.root.rotation.y = m.ra || 0; k.die = 1; k.ash = [f.x, f.z]; dying.push(k); scene.add(k.root); } },
  zdeath(z) { const m = zm.get(z.id); if (m) { zm.delete(z.id); m.die = 1; dying.push(m); } if (near(z.x, z.z)) { Glow.soul(z.x, z.z, '#8fd65a'); burst(z.x, 1, z.z, z.ty === 2 ? 40 : 12, ['#8fd65a', '#7a6a8c', '#c22f4f'], 5, .24, 6); Snd.play('splat', .5); } },
  crate(i) { const [x, z] = M.crates[i]; if (crates[i]) crates[i].visible = false; if (near(x, z)) { burst(x, .8, z, 20, ['#a8643a', '#d98a4b', '#ffe08a'], 6, .26, 7); Snd.play('crate', .8); } },
  pick(p) { if (near(p.x, p.z)) { burst(p.x, 1, p.z, 9, ['#ff8fc0', '#fff'], 3, .16, 6); Snd.play('pick', .7); } },
  boom(x, z, r, k) { if (k === 4) { const m = new X.Mesh(crackG, glowMat('#1a0d08', .95, false)), n = new X.Mesh(crackG, glowMat('#ff8a1f', .9)); m.scale.set(r * 1.06, 1, r * 1.06); n.scale.set(r * .8, 1, r * .8); m.position.set(x, .13, z); n.position.set(x, .15, z); m.material.side = n.material.side = X.DoubleSide; scene.add(m, n); cracks.push({ m, n, l: 1 }); burst(x, .4, z, 24, ['#6b4a34', '#a8866a', '#3a2a20'], r * 1.6, .5, 11); } Glow.blast(x, z, r, [['#ff9a2f', '#ffe27a', '#e8503a'], ['#a8866a', '#d6c4a8'], ['#ff8fc0', '#fff', '#8dff9a'], ['#a6ff3d', '#d9ff8a'], ['#ff9a2f', '#ffe27a']][k] || ['#ffffff']); ring(x, z, r, ['#ff9a2f', '#fff1c9', '#ff8fc0', '#a6ff3d', '#ff9a2f'][k] || '#fff'); burst(x, .5, z, 10 + r * 5, [['#ff9a2f', '#ffe27a', '#e8503a'], ['#a8866a', '#d6c4a8'], ['#ff8fc0', '#fff', '#8dff9a'], ['#a6ff3d', '#d9ff8a', '#6fd12a'], ['#ff9a2f', '#ffe27a', '#e8503a']][k] || '#fff', r * 1.9, .3, 7); if (near(x, z)) { Snd.play(k === 3 ? 'splat' : k === 2 ? 'heal' : 'boom', .8); if (k < 2 || k === 4) shake = Math.min(1, shake + .45); } },
  slash(f, a, w, arc) { if (w.smash) { const x = f.x + Math.sin(a) * (w.rg - w.smash), z = f.z + Math.cos(a) * (w.rg - w.smash); ring(x, z, w.smash + .3, '#ff9d2e'); burst(x, .4, z, 14, ['#ffe27a', '#ff9a2f', '#8c6a50'], 5, .26, 6); if (near(x, z)) { Snd.play('mech', f.i === S.me ? 1 : .35); if (f.i === S.me) shake = Math.min(1, shake + .2); } return; } const c = CH[f.ch].color, m = flat(new X.RingGeometry(.42, 1, 22, 1, Math.PI / 2 - arc / 2, arc).rotateX(-Math.PI / 2).rotateY(Math.PI), c, .85), n = flat(new X.RingGeometry(.86, 1, 22, 1, Math.PI / 2 - arc / 2, arc).rotateX(-Math.PI / 2).rotateY(Math.PI), '#fff', .95); m.add(n); m.position.set(f.x, 1, f.z); m.rotation.y = a; m.scale.setScalar(w.rg); if (w.vis === 'whip') { m.material.opacity = .4; const h = new X.Mesh(whipG, whipM); h.userData.arc = arc; m.add(h); m.userData.h = h; } scene.add(m); cuts.push({ m, n, l: 1, f, a, dir: f.cmb % 2 ? 1 : -1 }); for (let q = -3; q <= 3; q++) { const b = a + q / 7 * arc; Glow.emit(f.x + Math.sin(b) * w.rg * .85, 1.05, f.z + Math.cos(b) * w.rg * .85, { n: 1, c: Glow.of(w.vis), size: .55, life: .24, vx: Math.sin(b) * 2.5, vz: Math.cos(b) * 2.5, up: 1.5 }); } if (near(f.x, f.z)) { Snd.play(w.vis, f.i === S.me ? 1 : .35); if (w.pud) burst(f.x + Math.sin(a) * 2.6, .3, f.z + Math.cos(a) * 2.6, 12, ['#ffe27a', '#ff9a2f', '#ff5a1f'], 4, .26, 6); } },
  beam(f, a, L, w) { const big = w.pierce, e = eyeOf(f), g = new X.Group(), l = Math.max(.6, L - .95); for (const [r, c, o] of [[1.7, '#ff1430', .4], [1, '#ff4a4a', .75], [.45, '#ffffff', 1]]) { const m = new X.Mesh(beamG, glowMat(c, o)); const R = (big ? .34 : .11) * r; m.scale.set(R, R, l); m.renderOrder = 4; g.add(m); }
    g.position.set(e[0], e[1], e[2]); g.rotation.set(Math.atan2(e[1] - 1.15, l), a, 0, 'YXZ'); scene.add(g); beams.push({ g, l: 1, k: big ? 5 : 4.5, f, a }); if (near(f.x, f.z)) { Snd.play('laser', f.i === S.me ? 1 : .4); if (big) shake = Math.min(1, shake + .16); } burst(f.x + Math.sin(a) * L, 1.2, f.z + Math.cos(a) * L, big ? 9 : 6, ['#ff2a3c', '#ffb09a', '#fff'], 4, .17, 4); },
  // feitiço que termina: estouro em quem acertou (ou na parede), fiapo de cinza quando perde a força
  hex(x, z, on) { if (!near(x, z)) return; burst(x, 1.15, z, on ? 14 : 6, on ? HEX : ['#6a6470', '#2c2830', '#b13cff'], on ? 4.2 : 1.6, on ? .22 : .16, on ? 4 : 2); if (on) { ring(x, z, 1.1, '#8dff5a'); Snd.play('wHit', .6); } },
  omen(f, x, z, r, t, to) { const g = new X.Group(), a = flat(ringG, '#d9a0ff', .95), b = flat(discG, '#7a1fd0', .3), c = flat(ringG, '#8dff5a', .9); a.scale.setScalar(r); b.scale.setScalar(.01); c.scale.setScalar(r * 2); g.add(a, b, c); g.position.set(x, .16, z); scene.add(g); omens.push({ g, t, T: t, r }); if (near(x, z)) Snd.play('wOmen', to === S.me || f.i === S.me ? 1 : .45); if (to === S.me) V.buzz?.([30, 50, 30, 50, 60]); },
  bolt(x, z, r, by) { const G = boltG[Math.random() * 3 | 0], g = new X.Group(); g.add(new X.Mesh(G[0], glowMat('#a030ff', .7)), new X.Mesh(G[1], glowMat('#d8ffb0', 1))); g.position.set(x, 0, z); g.rotation.y = rnd(TAU); g.children.forEach(m => { m.renderOrder = 4; }); scene.add(g); bolts.push({ g, l: 1 }); ring(x, z, r * 1.25, '#b13cff'); burst(x, .4, z, 34, HEX, 6, .28, 8); if (near(x, z)) { Snd.play('wBolt', .9); shake = Math.min(1, shake + .3); } },
  luck(f, k) { const c = [['#7fe6ff', '#fff'], ['#8dff9a', '#fff'], ['#ffd84a', '#c9a8ff'], ['#a6e22e', '#fff']][k]; burst(f.x, 2, f.z, 14, c, 3.5, .2, 6); if (near(f.x, f.z)) Snd.play(k === 2 ? 'wave' : 'pick', .5); if (f.i === S.me) V.toast(['Sorte: você ficou mais rápido!', 'Sorte: recuperou vida!', 'Confuso! Os controles inverteram.', 'Cara de sorte: escudo!'][k]); },
  spark(x, z) { burst(x, 1.1, z, 4, ['#c9c4e0', '#fff'], 3, .13, 3); },
};

scene.add(Glow.mesh);
// sombra macia sob cada boneco: dá peso e mostra onde ele pisa, mesmo no gráfico leve
const blobT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.6, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new X.CanvasTexture(c); })();
const blobs = new X.InstancedMesh(new X.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new X.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false }), 64), BO = new X.Object3D(); blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs);
function shadows() { let n = 0; const put = (m, r) => { if (n >= 64 || !m.root.visible) return; const p = m.root.position, k = r / (1 + Math.max(0, p.y) * .45); BO.position.set(p.x, .07, p.z); BO.scale.setScalar(k); BO.updateMatrix(); blobs.setMatrixAt(n++, BO.matrix); }; for (const m of fm) put(m, .95 * (m.d.top > 3 ? 1.35 : 1)); for (const m of zm.values()) put(m, .8 * m.s); blobs.count = n; blobs.instanceMatrix.needsUpdate = true; }
// marca registrada de cada lutador, visível de longe: [cor, vezes por segundo, altura (0 a 1), raio, tamanho, subida, peso, forma]
const SIG = [['#9dff5a', 5, .9, .5, .32, .3, 0], ['#fff1d0', 4, .2, .6, .3, 1.2, 4], ['#ff2a3a', 9, .5, .7, .42, 1.4, -1], ['#c9d0da', 5, .15, .8, .36, .2, 0, 1], ['#35e0b5', 10, .35, .6, .4, .5, -.5], ['#ff8a1f', 16, .85, .6, .38, 2, -2], ['#ffd84a', 6, .45, .8, .34, .6, 0, 1], ['#ff4f9a', 7, .8, .7, .4, 1, 0, 1], ['#7fe6ff', 7, .5, .5, .34, .8, 0, 1], ['#8fd8ff', 6, .08, .9, .5, .3, 0], ['#a6ff3d', 14, .5, .8, .34, .1, 7], ['#ffe27a', 5, .6, .5, .4, .7, 0, 1], ['#ff9a2f', 9, .9, .5, .4, 1.3, -1, 1], ['#ff3048', 9, .85, .25, .45, .2, 0], ['#d060ff', 14, .75, .9, .36, .9, -.6], ['#d8e4ee', 9, .95, .6, .7, 1.5, -1.5], ['#e0603a', 4, .2, .7, .32, .8, 5], ['#8dff5a', 12, .6, .8, .36, 1, -1, 1]];
function signature(m, f, dt) { const s = SIG[f.ch]; if (!s || V.ci || m.vl || Math.random() > dt * s[1]) return; Glow.emit(m.root.position.x, m.d.top * 1.22 * s[2], m.root.position.z, { n: 1, c: s[0], r: s[3], size: s[4], up: s[5], grav: s[6], shape: s[7] || 0, sp: .25, life: .7 }); }
// antes de a partida começar, monta os zumbis (até o gigante) e prepara os efeitos: assim nada é criado pela primeira vez no meio da briga
function warm() {
  const tmp = HORDE.map((d, i) => model(d, [1, .95, 1.25, 1][i])), fx = [new X.Mesh(beamG, glowMat('#fff', .01)), new X.Mesh(crackG, glowMat('#000', .01, false)), flat(ringG, '#fff', .01), new X.Mesh(whipG, whipM), new X.Mesh(PG.bone, pMat), new X.Mesh(PG.bone, OLs)];
  for (const o of [...tmp.map(m => m.root), ...fx]) { o.position.set(V.fx, -30, V.fz); scene.add(o); }
  Glow.amount = [.5, .8, 1][V.q]; try { R3.compile(scene, cam); } catch (e) {}
  for (const f of S.f) tipOf(f.ch);
  for (const m of tmp) gone(m); for (const o of fx) { scene.remove(o); if (o.material !== pMat && o.material !== OLs && o.material !== whipM) o.material.dispose(); }
}

// ---------- Quadro ----------
let W0 = 0, H0 = 0, lookX = 0, lookZ = 0; V.rs = 1;
const PHONE = matchMedia('(pointer: coarse)').matches;
V.resize = () => { W0 = innerWidth; H0 = innerHeight; R3.setPixelRatio(Math.min(devicePixelRatio || 1, [1, PHONE ? 1.2 : 1.5, 1.75][V.q]) * V.rs); motes.material.uniforms.z.value = H0 * R3.getPixelRatio() * .16; R3.setSize(W0, H0, false); };
V.setQ = q => { V.q = q; Glow.amount = [.5, .8, 1][q]; const w = V.low; V.low = q === 0; U.uD.value = q ? 1 : 0; sun.castShadow = msun.castShadow = R3.shadowMap.enabled = q > 0; motes.visible = q > 0; LP.forEach((l, i) => { l.visible = i < [0, 3, 5][q]; }); if (!q) Post.free(); if (w !== V.low) for (const s of [scene, menu]) s.traverse(o => { if (o.material) o.material.needsUpdate = true; }); V.resize(); };
const v3 = new X.Vector3();
V.project = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W0, (1 - v3.y) / 2 * H0, v3.z]; };
const ray = new X.Raycaster(), plane = new X.Plane(new X.Vector3(0, 1, 0), -.8), hitP = new X.Vector3();
V.ground = (px, py) => { ray.setFromCamera({ x: px / W0 * 2 - 1, y: 1 - py / H0 * 2 }, cam); return ray.ray.intersectPlane(plane, hitP) ? [hitP.x, hitP.z] : null; };
V.miniMap = miniMap;

const far = o => Math.abs(o.x - V.fx) > 8 + 15 * Math.max(.45, W0 / H0) * .95 || o.z - V.fz < -30 || o.z - V.fz > (W0 < H0 ? 18 : 14); // fora da tela: nem desenha
V.draw = (dt, foc, aimS) => {
  const T0 = now() / 1000, viewer = S.f[S.me] && live(S.f[S.me]) && !V.ci ? S.f[S.me] : null; if (V.ci) V.ci.pre(dt); const ci = V.ci, rd = dt; if (ci) dt *= ci.rate;
  if (foc) { const k = V.snap ? 1 : Math.min(1, dt * 7); V.snap = false; const L = V.look || [0, 0], q = Math.min(1, dt * 3.2); lookX = lerp(lookX, L[0], q); lookZ = lerp(lookZ, L[1], q); V.fx = lerp(V.fx, foc.x + lookX, k); V.fz = lerp(V.fz, foc.z + lookZ, k); }
  const asp = W0 / H0; gas.visible = !ci || ci.ph !== 'party'; cam.aspect = asp; cam.fov = asp < 1 ? 54 : 38; cam.updateProjectionMatrix(); shake = Math.max(0, shake - dt * 2.5); const s = shake * .35, D = asp < 1 ? 1.32 : 1;
  cam.position.set(V.fx + rnd(-s, s), 19 * D + rnd(-s, s), V.fz + 14.8 * D); cam.lookAt(V.fx + rnd(-s, s) * .5, 0, V.fz - .8); sun.position.set(V.fx - 12, 26, V.fz + 14); sun.target.position.set(V.fx, 0, V.fz);
  S.f.forEach((f, i) => {
    const m = fm[i]; if (!m) return; const hid = i !== S.me && !(viewer ? canSee(viewer, f) : true); m.root.visible = ci && ci.ph !== 'wait' ? (ci.ph === 'replay' ? f.rp > 0 : f.pl === 1 && !f.dn) : live(f) && !hid; f.vis = m.root.visible; if (!ci && far(f)) m.root.visible = false; if (!m.root.visible) return;
    const sp = hyp(f.x - (m.lx ?? f.x), f.z - (m.lz ?? f.z)) / Math.max(dt, .004); m.lx = f.x; m.lz = f.z; const ago = now() - (f.shot || -9999), k = clamp(1 - (ago - 180) / 160, 0, 1), hold = f.sup1 && CH[f.ch].sp.beam ? 1000 : CH[f.ch].atk.smash || CH[f.ch].atk.beam ? 420 : 340;
    const a = ago < hold ? f.face : f.a; m.vl = lerp(m.vl || 0, ghost(f) ? 1 : 0, Math.min(1, dt * 14)); if (m.vl < .02) m.vl = 0; m.ra = (m.ra ?? a) + angDiff(m.ra ?? a, a) * Math.min(1, dt * 18); pose(m, dt, S.t < 0 ? 0 : Math.min(sp, 8), { shot: k, u: active(f, 'luck') ? 1 : clamp(ago / hold, 0, 1), sup: f.sup1, cmb: f.cmb, spin: active(f, 'spin'), veil: m.vl });
    const jt = f.dash ? 1 - f.dash.t / f.dash.T : 0, low = CH[f.ch].sp.low; m.root.position.set(f.x, f.dash && !low ? Math.sin(jt * Math.PI) * 2.4 : 0, f.z); m.root.rotation.y = m.ra + (active(f, 'spin') ? T0 * 22 : 0) + (f.stun > S.t ? Math.sin(T0 * 30) * .2 : 0);
    m.root.rotation.x = f.dash && f.ch === 6 ? jt * TAU : 0; if (active(f, 'luck')) { const q = clamp((f.buf - S.t) / .75, 0, 1), k = Math.min(1, (1 - q) * 6, q * 5); m.root.rotation.order = 'YXZ'; m.root.rotation.x = -k * 1.35; m.root.position.y = k * .35; m.aL.rotation.set(-1.8, 0, -.9 + Math.sin(T0 * 24) * .25); m.aR.rotation.set(-1.8, 0, .9 + Math.sin(T0 * 22) * .25); m.lL.rotation.x = -1 + Math.sin(T0 * 20) * .3; m.lR.rotation.x = -.8 - Math.sin(T0 * 20) * .3; } aura(m, f, dt, T0); signature(m, f, dt); if (ci) ci.body(f, m, dt);
    if (CH[f.ch].snd) { const g = ghost(f), v = m.vl; if (v) { m.root.position.y += v * (.5 + Math.sin(T0 * 7) * .07); m.mat.emissive.setRGB(m.flash * .8 + v * .2, m.flash * .4 + v * .12, m.flash * .35 + v * .42); if (Math.random() < dt * 45) burst(f.x + rnd(-.6, .6), rnd(.1, 1.8), f.z + rnd(-.6, .6), 1, HEX, .6, .2, 3); } m.ink.visible = !g; if (m.gh && !g) { burst(f.x, .8, f.z, 14, HEX, 3, .2, 4); if (near(f.x, f.z)) Snd.play('wBack', f.i === S.me ? .8 : .3); } m.gh = g; }
    const o = ghost(f) ? .42 : active(f, 'vanish') ? .35 : inBush(f.x, f.z) && !ci ? .6 : 1; if (m.op !== o) { m.op = o; m.mat.transparent = o < 1; m.mat.opacity = o; m.mat.needsUpdate = true; }
  });
  for (const z of S.z.values()) { let m = zm.get(z.id); if (!m) { m = model(HORDE[z.ty], [1, .95, 1.25, 1][z.ty]); m.root.scale.setScalar(.01); zm.set(z.id, m); scene.add(m.root); m.in = 0; burst(z.x, .2, z.z, 6, ['#4a3a28', '#2e2519'], 3, .2, 4); m.lx = z.x; m.lz = z.z; }
    const hid = viewer && inBush(z.x, z.z) && hyp(viewer.x - z.x, viewer.z - z.z) > 4; m.root.visible = !hid && !far(z); const sp = hyp(z.x - m.lx, z.z - m.lz) / Math.max(dt, .004); m.lx = z.x; m.lz = z.z; m.in = Math.min(1, m.in + dt * 1.6); m.ra = (m.ra ?? z.a) + angDiff(m.ra ?? z.a, z.a) * Math.min(1, dt * 9); m.ink.visible = V.q > 0; if (m.root.visible) pose(m, dt, Math.min(sp, 6), { lurch: 1 }); m.root.position.set(z.x, (m.in - 1) * 2.4, z.z); m.root.rotation.y = m.ra; }
  for (const [id, m] of zm) if (!S.z.has(id)) { zm.delete(id); m.die = 1; dying.push(m); }
  for (let i = dying.length - 1; i >= 0; i--) { const m = dying[i]; if (m.ash) { m.die -= dt * .95; const u = 1 - m.die, q = Math.min(1, u * 2.4); pose(m, dt, 0, {}); m.aL.rotation.set(-2.4 * q, 0, -.7 * q); m.aR.rotation.set(-2.6 * q, 0, .8 * q); m.hd.rotation.x = -.5 * q; m.root.rotation.set(0, m.root.rotation.y + dt * 9 * (1 - q), Math.sin(u * 30) * .1); m.root.position.y = -Math.max(0, u - .35) * 3.4; if (Math.random() < dt * 60) burst(m.ash[0] + rnd(-.5, .5), rnd(.2, 1.8), m.ash[1] + rnd(-.5, .5), 1, ['#6a6470', '#2c2830', '#b13cff', '#8dff5a'], .8, .2, 4); if (m.die <= 0) { gone(m); dying.splice(i, 1); } continue; } m.die -= dt * 2.2; m.root.rotation.x = -(1 - m.die) * 1.5; m.root.scale.setScalar(Math.max(.01, m.s * Math.min(1, m.die * 2))); if (m.die <= 0) { gone(m); dying.splice(i, 1); } }
  crates.forEach((g, i) => { g.visible = M.alive[i] === 1; const u = g.userData; if (u.hit > 0) { u.hit -= dt * 5; g.rotation.z = Math.sin(u.hit * 12) * .12 * u.hit; u.m.material.emissive.setScalar(Math.max(0, u.hit) * .5); } });
  for (const p of S.p.values()) { let m = picks.get(p.id); if (!m) { m = new X.Group(); m.add(new X.Mesh(brainG, pMat), new X.Mesh(brainG, OLs), flat(discG, '#ff8fc0', .35)); m.children[2].scale.setScalar(.8); picks.set(p.id, m); scene.add(m); } const y = 1 + Math.sin(T0 * 4 + p.id) * .18; m.position.set(p.x, y, p.z); m.children[2].position.y = .1 - y; m.rotation.y = T0 * 2; }
  for (const [id, m] of picks) if (!S.p.has(id)) { scene.remove(m); picks.delete(id); }
  for (const d of S.d) { let m = puds.get(d.id); if (!m) { m = new X.Group(); m.add(flat(discG, d.fire ? '#ff7a1f' : '#7fe02f', .6), flat(ringG, d.fire ? '#ffe27a' : '#d9ff8a', .8)); m.position.set(d.x, .1, d.z); puds.set(d.id, m); scene.add(m); } m.scale.setScalar(d.r * (1 + Math.sin(T0 * 6) * .03)); if (Math.random() < dt * (d.fire ? 14 : 5)) burst(d.x + rnd(-d.r, d.r) * .6, .2, d.z + rnd(-d.r, d.r) * .6, 1, d.fire ? ['#ffe27a', '#ff9a2f', '#ff5a1f'] : '#d9ff8a', .4, d.fire ? .24 : .16, d.fire ? 6 : 3); if (Math.random() < dt * (d.fire ? 22 : 9)) Glow.rise(d.x, d.z, d.r * .8, d.fire ? '#ff8a1f' : '#9dff3a'); }
  for (const [id, m] of puds) if (!S.d.some(d => d.id === id)) { scene.remove(m); puds.delete(id); }
  // projéteis: malhas reaproveitadas
  for (const p of P) { if (p.w.beam && p.wait > 0) { const f = S.f[p.by], e = eyeOf(f); burst(e[0], e[1], e[2], 1, ['#ff2a3c', '#ff9a8a'], 1.6, .14, 1.5); } if (p.wait > 0 || p.arc || p.bolt || p.w.beam) continue; if (!p.m) { p.m = projMesh(p); const f = S.f[p.by]; if (f) { const q = muzzleAt(f, p.a); p.from = [q[0] - p.x, q[1] - 1.15, q[2] - p.z]; } else p.from = null; p.t0 = p.trav; } const k = p.trav / p.max; p.m.position.set(p.x, p.w.lob ? 1.2 + Math.sin(k * Math.PI) * 4.5 - k : 1.15, p.z); if (p.from) { const j = Math.max(0, 1 - (p.trav - p.t0) / 3.5); p.m.position.x += p.from[0] * j; p.m.position.y += p.from[1] * j; p.m.position.z += p.from[2] * j; } Glow.trail(p.m.position.x, p.m.position.y, p.m.position.z, p.w.vis, dt); p.m.rotation.set(0, p.a, 0); if (p.w.vis === 'plank') p.m.rotation.y = T0 * 13; if (p.w.vis === 'brick' || p.w.vis === 'can') p.m.rotation.z = T0 * 11; if (p.w.vis === 'bone' || p.w.lob) p.m.rotation.x = T0 * 14 + p.s; if (p.w.vis === 'spell') { p.m.rotation.z = T0 * 9 + p.s; p.m.scale.setScalar(1 + Math.sin(T0 * 22 + p.s) * .12); if (Math.random() < dt * 60) burst(p.x, 1.15, p.z, 1, HEX, .7, .19, 1.4); } if (p.w.vis === 'arrow' && p.w.lob) p.m.rotation.x = lerp(-1, 1.4, k); if (p.w.vis === 'wave') p.m.scale.setScalar(.6 + k * .9); if (p.w.vis === 'pan' || p.w.vis === 'cleaver') p.m.rotation.y = T0 * 16; p.m.at = V.fr; if (p.sup && Math.random() < dt * 30) burst(p.x, 1.1, p.z, 1, '#ffd84a', .6, .2, 1); }
  V.used = (V.used || []).filter(m => { if (m.at === V.fr) return true; scene.remove(m); pool.push(m); return false; }); for (const p of P) if (p.m && !V.used.includes(p.m)) V.used.push(p.m); V.fr = (V.fr || 0) + 1;
  for (let i = 0; i < PN; i++) { const p = pt[i]; if (p.l > 0) { p.l -= dt * p.d; p.vy -= 16 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(.08, p.y + p.vy * dt); O.position.set(p.x, p.y, p.z); O.rotation.set(p.l * 5, p.l * 4, 0); O.scale.setScalar(Math.max(.0001, p.s * Math.min(1, p.l * 1.8))); } else { if (p.off) continue; O.scale.setScalar(.0001); } p.off = p.l <= 0; O.updateMatrix(); pm.setMatrixAt(i, O.matrix); } pm.instanceMatrix.needsUpdate = true;
  for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.l -= dt * 2.4; const k = 1 - Math.max(0, r.l) ** 3; r.a.scale.setScalar(r.r * k + .01); r.b.scale.setScalar(r.r * k + .01); r.a.material.opacity = Math.max(0, r.l); r.b.material.opacity = Math.max(0, r.l) * .45; if (r.l <= 0) { scene.remove(r.a, r.b); r.a.material.dispose(); r.b.material.dispose(); rings.splice(i, 1); } }
  for (let i = cuts.length - 1; i >= 0; i--) { const c = cuts[i]; c.l -= dt * 5; c.m.position.set(c.f.x, 1, c.f.z); c.m.rotation.y = c.a + c.dir * (c.l - .5) * .7; c.m.material.opacity = Math.max(0, c.l) * .6; c.n.material.opacity = Math.max(0, c.l); const wh = c.m.userData.h; if (wh) { c.m.rotation.y = c.a; c.l += dt * 1.6; const q = clamp((1 - c.l) * 1.3, 0, 1); wh.rotation.y = c.dir * lerp(.5, -.5, q) * wh.userData.arc; wh.scale.set(1, 1, Math.sin(Math.min(1, q * 1.15) * Math.PI) * .5 + .55); c.m.material.opacity *= .5; } if (c.l <= 0) { scene.remove(c.m); for (const q of [c.m, c.n]) { q.geometry.dispose(); q.material.dispose(); } cuts.splice(i, 1); } }
  for (let i = omens.length - 1; i >= 0; i--) { const o = omens[i]; o.t -= dt; const k = clamp(1 - o.t / o.T, 0, 1), [a, b, c] = o.g.children; a.material.opacity = .65 + Math.sin(T0 * 40) * .3; b.scale.setScalar(o.r * k); b.material.opacity = .25 + k * .4; c.scale.setScalar(o.r * (2 - k)); if (Math.random() < dt * 40) { const q = rnd(TAU); burst(o.g.position.x + Math.sin(q) * o.r, .2, o.g.position.z + Math.cos(q) * o.r, 1, HEX, .3, .2, 7); } if (o.t <= 0) { scene.remove(o.g); o.g.children.forEach(m => m.material.dispose()); omens.splice(i, 1); } }
  for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.l -= dt * 3; const k = Math.max(0, b.l), f = k > .55 && k < .7 ? .3 : 1; b.g.children[0].material.opacity = k * .75 * f; b.g.children[1].material.opacity = Math.min(1, k * 1.6) * f; if (b.l <= 0) { scene.remove(b.g); b.g.children.forEach(m => m.material.dispose()); bolts.splice(i, 1); } }
  for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i]; b.l -= dt * b.k; const k = Math.max(.01, b.l); b.g.children.forEach((m, j) => { m.material.opacity = [.4, .75, 1][j] * Math.min(1, k * 1.6); }); b.g.scale.set(.4 + k * .6 + Math.sin(T0 * 90) * .08, .4 + k * .6, 1); if (b.l <= 0) { scene.remove(b.g); b.g.children.forEach(m => m.material.dispose()); beams.splice(i, 1); } }
  for (let i = cracks.length - 1; i >= 0; i--) { const c = cracks[i]; c.l -= dt * .4; c.m.material.opacity = Math.min(.95, c.l * 2); c.n.material.opacity = Math.max(0, c.l * 1.8 - .8); if (c.l <= 0) { scene.remove(c.m, c.n); c.m.material.dispose(); c.n.material.dispose(); cracks.splice(i, 1); } }
  Glow.step(dt, H0 * R3.getPixelRatio()); shadows(); gas.material.uniforms.R.value = zoneR(S.t); gas.material.uniforms.t.value = T0;
  if (bushMat) { const o = viewer && inBush(viewer.x, viewer.z) ? .62 : 1; bushMat.opacity = lerp(bushMat.opacity, o, Math.min(1, dt * 8)); }
  { const L = S.md > 1 && S.me >= 0 && !ci ? S.f.filter(f => f.i !== S.me && !f.pl && mate(f.i, S.me)) : []; palRings.forEach((m, i) => { m.visible = !!L[i]; if (L[i]) m.position.set(L[i].x, .08, L[i].z); }); }
  meRing.visible = !!viewer; if (viewer) { meRing.position.set(viewer.x, .08, viewer.z); meRing.scale.setScalar(1.05); showAim(viewer, aimS); } else showAim(null, null);
  U.uT.value = T0; for (const m of mist) { m.position.x += dt * m.userData.v; if (m.position.x > 34) m.position.x = -34; } if (V.ci && V.ci.ph !== 'podium') V.ci.post(rd);
  motes.material.uniforms.f.value.set(cam.position.x, cam.position.z - (ci ? 8 : 14)); back.position.set(V.fx + 9, 13, V.fz - 20); back.target.position.set(V.fx, 0, V.fz);
  if (V.q) { lampL.sort((a, b) => hyp(a[0] - V.fx, a[1] - V.fz) - hyp(b[0] - V.fx, b[1] - V.fz)); LP.forEach((l, i) => { const p = lampL[i]; if (!p) { l.intensity = 0; return; } l.position.set(p[0], 2.3, p[1] + .25); l.intensity = 30 * [1, .55, .6, .7][M.map] * p[2] * clamp((25 - hyp(p[0] - V.fx, p[1] - V.fz)) / 5, 0, 1) * (1 + Math.sin(T0 * 9 + p[0] * 7) * .05 + Math.sin(T0 * 23 + p[1]) * .03); }); }
  Post.render(R3, scene, cam, V.q, M.map);
};

// ---------- Menu: personagem no pedestal ----------
const stage = new X.Group(); menu.add(stage); let mm = null, mid = -1, lampM = null, camT = 0;
{ const R = rng(5), { sc, dot, many } = Art.kit, K = World, g = [];
  g.push(P3(new X.CircleGeometry(30, 40).rotateX(-Math.PI / 2), 'r#5c5a48'), P3(cyl(2.1, 2.25, .3, 28), ['r#3a3d46', 'r#6d727c'], [0, .15, 0]), P3(cyl(1.85, 1.9, .3, 28), ['r#4e525c', 'r#8b909a'], [0, .43, 0])); for (let i = 0; i < 12; i++) g.push(P3(new X.BoxGeometry(.03, .02, .8), 'r#24262c', [Math.sin(i * .5236) * 1.4, .585, Math.cos(i * .5236) * 1.4], [0, i * .5236, 0]));
  for (const [x, z, a, k] of [[-3.7, -1.8, .3, 0], [3.8, -2.2, -.3, 1], [-5.6, -4.6, .2, 4], [5.9, -4.4, -.2, 4], [-2.6, -5.5, .1, 3], [2.9, -5.8, 0, 0], [-7.6, -2.6, .5, 1], [7.8, -2.4, -.4, 0]]) g.push(sc(K.TOMB[k](R), 1.05, [x, 0, z], [0, a, (R() - .5) * .12]));
  g.push(sc(K.mausoleum(R), 1.2, [-8.6, 0, -8.5], [0, .35, 0]), K.church(R, [7.5, -.5, -17])); for (const [x, z, h] of [[-4.6, -8.5, 7], [4.4, -9, 7.5], [10.5, -8, 7], [-11.5, -5, 6], [0, -13, 8]]) g.push(sc(K.tree(R, h), 1, [x, 0, z]));
  g.push(K.pumpkin(.75, [-2.75, 0, .8], .5), K.pumpkin(.5, [-3.35, 0, 1.3], .3), K.pumpkin(.62, [2.85, 0, .9], -.5), sc(K.lamp(R), 1.1, [3.1, 0, -1.2]), sc(K.lamp(R), 1.1, [-2.9, 0, -2.6])); for (const [x, z] of [[-1.9, 1.3], [1.95, 1.2], [-2.1, .3]]) g.push(K.candle(x, 0, z, .25), K.candle(x + .16, 0, z + .1, .15)); g.push(K.lilSkull(.42, [2.15, .18, 1.75], -.4), K.lilSkull(.36, [-1.9, .15, 1.9], .5));
  for (let i = 0; i < 26; i++) g.push(sc([K.rock(R, .12 + R() * .2)], 1, [R() * 14 - 7, .02, R() * 9 - 6]));
  const q = X.mergeGeometries(g.flat(9)); Art.shade(q, .14, .8); const m = new X.Mesh(q, surf()); m.receiveShadow = m.castShadow = true; stage.add(m);
  const l = []; for (let i = 0; i < 420; i++) { const a = R() * TAU, r = 2.3 + R() * 9; l.push([Math.sin(a) * r, Math.cos(a) * r - 1]); } const t = new X.InstancedMesh(K.tuftG, tuftMat, l.length), o = new X.Object3D(); l.forEach((b, i) => { o.position.set(b[0], 0, b[1]); o.rotation.y = R() * 6; o.scale.setScalar(.8 + R()); o.updateMatrix(); t.setMatrixAt(i, o.matrix); }); t.receiveShadow = true; t.frustumCulled = false; stage.add(t);
  for (const [x, y, z, s] of [[3.1, 2.6, -.75, 3.4], [-2.9, 2.6, -2.15, 3.4], [-2.75, .35, 1.2, 1.5], [2.85, .3, 1.2, 1.3]]) { const p = new X.Sprite(glowM); p.position.set(x, y, z); p.scale.setScalar(s); stage.add(p); }
  const sky = (g, z, f, o) => { const m = new X.Mesh(g, new X.ShaderMaterial({ fog: false, depthWrite: false, uniforms: { nT: U.nT, t: U.uT }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D nT; uniform float t;\n' + f + '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', ...o })); m.position.set(0, 0, z); m.renderOrder = -5; m.frustumCulled = false; stage.add(m); return m; };
  sky(new X.PlaneGeometry(150, 80), -40, 'void main(){ vec3 c = mix(vec3(.075, .11, .16), vec3(.010, .018, .045), smoothstep(.46, .85, u.y)); vec2 g = floor(u * vec2(300., 160.)), f = fract(u * vec2(300., 160.)) - .5; float h = fract(sin(dot(g, vec2(12.9, 78.2))) * 43758.); c += vec3(.8, .9, 1.) * step(.985, h) * smoothstep(.22, .0, length(f)) * (.4 + .6 * sin(t * 2. + h * 900.) * .5 + .3); gl_FragColor = vec4(c, 1.);').renderOrder = -7;
  const moon = sky(new X.CircleGeometry(3.6, 64), -30, 'void main(){ vec2 q = u - .5; float r = length(q) * 2., n = texture2D(nT, u * .55 + .2).r, m = texture2D(nT, u * 1.7).r; vec3 c = vec3(.62, .58, .46) * (.62 + .5 * smoothstep(.3, .65, n) + .22 * (m - .5)); c *= 1. - .35 * smoothstep(.5, 1., r); gl_FragColor = vec4(c, 1.);'); moon.position.set(-3.4, 9, -30); moon.renderOrder = -6;
  sky(new X.PlaneGeometry(90, 26), -28, 'void main(){ vec2 q = u * vec2(2.2, .8); float n = texture2D(nT, q * .5 + vec2(t * .002, 0.)).r * .65 + texture2D(nT, q * 1.4 - vec2(t * .003, 0.)).r * .35, a = smoothstep(.45, .8, n) * smoothstep(0., .3, u.y) * smoothstep(1., .7, u.y); vec2 d = (u - vec2(.462, .845)) * vec2(90., 26.); vec3 c = mix(vec3(.045, .06, .09), vec3(.42, .38, .30), exp(-dot(d, d) * .03) * smoothstep(.85, .5, n)); gl_FragColor = vec4(c, a * .8);', { transparent: true }).position.y = 0; const halo = new X.Sprite(new X.SpriteMaterial({ map: World.glow, color: '#9fb0c0', opacity: .5, transparent: true, blending: X.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); halo.position.set(-3.4, 9, -29); halo.scale.setScalar(26); stage.add(halo);
  const w1 = new X.PointLight('#ff9a3c', 26, 9, 1.8), w2 = new X.PointLight('#ff9a3c', 18, 8, 1.8), rim = new X.DirectionalLight('#86a8d8', 2.4); w1.position.set(3, 2.4, .2); w2.position.set(-3, 1.4, 1); rim.position.set(-4, 5, -7); stage.add(w1, w2, rim); lampM = [w1, w2];
  for (let i = 0; i < 7; i++) { const f = new X.Mesh(new X.PlaneGeometry(1, 1), mistM); f.position.set(R() * 16 - 8, .7, -2 - i * 1.3); f.scale.set(12, 3.2, 1); f.renderOrder = 3; stage.add(f); } }
V.menuShift = 0; V.forget = i => { tips.delete(i); mid = -1; };
// conversa da história: dois personagens frente a frente; quem fala avança e gesticula, quem ouve fica na sombra
const cast = [null, null]; let talkT = 0, talkWho = null;
V.endTalk = () => { cast.forEach((m, k) => { if (m) gone(m); cast[k] = null; }); talkWho = null; };
V.drawTalk = (dt, left, right, who, line) => {
  if (mm) mm.root.visible = false;
  const T0 = now() / 1000, asp = W0 / H0, tall = asp < .8, gap = tall ? .92 : 1.6;
  if (talkWho !== line) { talkWho = line; talkT = 0; } talkT += dt;
  let top = 2.4; const wide = right === null ? 0 : Math.max(0, DEF[right].sh[0] - .45) * 1.1; // grandalhões precisam de mais espaço
  [left, right].forEach((i, k) => {
    let m = cast[k]; if (m && (i === null || m.d !== DEF[i])) { gone(m); m = cast[k] = null; }
    if (i === null) return;
    if (!m) { m = cast[k] = model(DEF[i], 1, false, 0, CH[i].color); m.pop = 0; m.lit = 1; menu.add(m.root); }
    const on = who === i, mute = who !== null && !on, side = k ? 1 : -1; top = Math.max(top, m.d.top);
    m.pop = Math.min(1, m.pop + dt * 3.5); m.lit = lerp(m.lit, mute ? .3 : 1, Math.min(1, dt * 9)); m.front = lerp(m.front || 0, on ? 1 : 0, Math.min(1, dt * 7));
    const beat = on ? clamp(talkT / .6, 0, 1) : 1;
    m.root.visible = true; m.root.scale.setScalar((tall ? .82 : 1) * (.93 + .09 * m.front));
    m.root.position.set(side * (gap + (1 - m.pop) * 1.6) + (k ? wide : tall ? -wide * .25 : 0), .58 + (on ? Math.abs(Math.sin(talkT * 5.5)) * .09 * Math.max(0, 1 - talkT / 1.8) : 0), m.front * .55);
    m.root.rotation.y = -side * (on ? .5 : .85) + (on ? Math.sin(T0 * 2.3) * .08 : 0);
    pose(m, dt, 0, { u: beat, shot: on ? clamp(1 - (talkT - .3) / .35, 0, 1) : 0, cmb: 1 });
    m.mat.color.setScalar(m.lit);
  });
  const h = tall ? top * .84 : top, dist = tall ? (gap + wide * 1.3 + 1.25) / (.306 * asp) : 5.6 + h * 1.35;
  menu.fog.near = dist + 3; menu.fog.far = dist + 24;
  mcam.aspect = asp; mcam.fov = 34; mcam.position.set(0, 1.6 + h * .36, dist); mcam.lookAt(0, .65 + h * .44, 0);
  mcam.setViewOffset(W0, H0, 0, H0 * (tall ? .13 : .19), W0, H0); mcam.updateProjectionMatrix(); U.uT.value = T0;
  lampM[0].intensity = 27 + Math.sin(T0 * 11) * 2; lampM[1].intensity = 19 + Math.sin(T0 * 13 + 2) * 2; Post.render(R3, menu, mcam, V.q, 4);
};
V.drawMenu = (dt, ch, sk = 0) => {
  for (const m of cast) if (m) m.root.visible = false;
  if (mm && mid === ch && mm.sk0 !== sk) mid = -1;
  if (ch !== mid) { if (mm) gone(mm); mm = model(DEF[ch], 1, false, sk, CH[ch].color); mm.sk0 = sk; mm.pop = 0; mid = ch; menu.add(mm.root); }
  mm.root.visible = true; menu.fog.near = 12; menu.fog.far = 34; mm.pop = Math.min(1, mm.pop + dt * 4); const T0 = now() / 1000, cy = (mm.show = (mm.show ?? 1.6) + dt) % 3.4; if (cy < .1 && !mm.hit) { mm.hit = 1; mm.cmb = (mm.cmb || 0) + 1; } if (cy > 1) mm.hit = 0; pose(mm, dt, cy > 2 ? 3.6 : 0, { u: clamp(cy / .5, 0, 1), shot: clamp(1 - (cy - .25) / .25, 0, 1), cmb: mm.cmb || 0 }); mm.root.position.y = .58 + Math.sin(mm.pop * Math.PI) * .5; mm.root.rotation.y = Math.sin(T0 * .7) * .5 + .1; 
  const asp = W0 / H0; mcam.aspect = asp; mcam.fov = 34; const tp = mm.d.top; camT = lerp(camT || tp, tp, Math.min(1, dt * 5)); mcam.position.set(0, 1.5 + camT * .35, (asp < .8 ? 2.3 : 1) * (6 + camT * 1.2)); mcam.lookAt(0, .6 + camT * .46, 0);
  const lb = asp < .8 ? 0 : W0 * V.menuShift; mcam.setViewOffset(W0, H0, lb, asp < .8 ? H0 * .265 : H0 * .06, W0, H0); mcam.updateProjectionMatrix(); U.uT.value = T0; lampM[0].intensity = 26 + Math.sin(T0 * 11) * 2 + Math.sin(T0 * 27) * 1.5; lampM[1].intensity = 18 + Math.sin(T0 * 13 + 2) * 2; Post.render(R3, menu, mcam, V.q, 4);
};
V.portraits = () => { // retratos dos 6 personagens para os botões
  const c = 160, sc = new X.Scene(), pc = new X.PerspectiveCamera(30, 1, .1, 30), l = light(sc); l.position.set(3, 5, 6); pc.position.set(.9, 2.2, 4.1); pc.lookAt(0, 1.62, 0);
  const rt = new X.WebGLRenderTarget(c, c, { samples: 4, colorSpace: X.SRGBColorSpace }), buf = new Uint8Array(c * c * 4), out = [];
  const hp = new X.Vector3(); for (const d of DEF) { const m = model(d); pose(m, .01, 0); m.root.rotation.y = .3; sc.add(m.root); m.root.updateMatrixWorld(true); m.hd.getWorldPosition(hp); const z = d.hd[2]; hp.y += z * .42; pc.position.set(hp.x + z * .7, hp.y + z * .5, hp.z + z * 4.2 + .55); pc.lookAt(hp.x, hp.y - z * .1, hp.z); R3.setRenderTarget(rt); R3.setClearColor(0, 0); R3.clear(); R3.render(sc, pc); R3.readRenderTargetPixels(rt, 0, 0, c, c, buf); gone(m);
    const k = document.createElement('canvas'); k.width = k.height = c; const x = k.getContext('2d'), im = x.createImageData(c, c); for (let y = 0; y < c; y++) im.data.set(buf.subarray((c - 1 - y) * c * 4, (c - y) * c * 4), y * c * 4); x.putImageData(im, 0, 0); out.push(k); }
  R3.setRenderTarget(null); return out;
};
V.kit = { sun, gas, scene, cam, menu, mcam, fm, model, gone, pose, burst, surf, bush: () => bushMat, menuDraw(d) { if (mm) mm.root.visible = false; menu.fog.near = d + 2; menu.fog.far = d + 26; U.uT.value = now() / 1000; lampM[0].intensity = 30; lampM[1].intensity = 24; Post.render(R3, menu, mcam, V.q, 4); } };
V.setQ(V.q);
V.info = R3.info;
// monta os lutadores aos poucos enquanto o menu está aberto, para a partida começar sem espera
{ const todo = [...HORDE.map(d => () => gone(model(d))), ...DEF.map((_, i) => () => tipOf(i))]; const step = () => { if (!todo.length) return; if (S.ph !== 1 && !document.hidden) todo.shift()(); setTimeout(step, 60); }; setTimeout(step, 400); }
}

// ---------- Som sintetizado ----------
const Snd = { on: true, ctx: null, last: {},
  init() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; } try { const A = window.AudioContext || window.webkitAudioContext; const c = this.ctx = new A(); this.out = c.createGain(); this.out.gain.value = .5; this.out.connect(c.destination); const b = this.nz = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { this.ctx = null; } },
  tone(f, g, d, v, ty = 'square', at = 0) { const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), a = c.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, g), t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(this.out); o.start(t); o.stop(t + d); },
  noise(fq, d, v, ty = 'lowpass') { const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.nz; f.type = ty; f.frequency.setValueAtTime(fq, t); f.frequency.exponentialRampToValueAtTime(fq * .25, t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(a).connect(this.out); s.start(t, Math.random() * .5, d); },
  play(n, v = 1) { if (!this.on || !this.ctx) return; const t = now(); if (t - (this.last[n] || 0) < 45) return; this.last[n] = t;
    ({ bone: () => { this.noise(1800, .14, .5 * v); this.tone(260, 90, .1, .25 * v); }, nail: () => { for (let i = 0; i < 4; i++) this.tone(900, 300, .05, .13 * v, 'square', i * .07); }, fist: () => { this.noise(700, .16, .7 * v); this.tone(150, 60, .15, .4 * v, 'triangle'); }, goo: () => this.tone(220, 620, .2, .3 * v, 'sine'), pan: () => { this.tone(520, 480, .22, .16 * v, 'triangle'); this.noise(2500, .12, .25 * v); }, candy: () => { this.noise(3500, .2, .55 * v); this.tone(700, 80, .18, .25 * v); },
      slash: () => { this.noise(4200, .13, .5 * v, 'bandpass'); this.tone(1100, 500, .07, .09 * v, 'triangle'); }, punch: () => { this.noise(1500, .08, .6 * v); this.tone(240, 90, .08, .3 * v, 'triangle'); }, hammer: () => { this.noise(380, .3, .9 * v); this.tone(110, 40, .25, .5 * v, 'triangle'); }, crescent: () => { this.noise(2600, .22, .5 * v, 'bandpass'); this.tone(300, 700, .16, .14 * v, 'sawtooth'); }, arrow: () => { this.tone(260, 130, .08, .3 * v, 'triangle'); this.noise(5000, .14, .3 * v, 'highpass'); }, wave: () => { this.tone(760, 420, .28, .17 * v, 'sawtooth'); this.tone(790, 380, .28, .12 * v, 'square'); }, cleaver: () => this.noise(900, .4, .6 * v),
      // Cinira: magia fantasma, cinza e assobio
      spell: () => { this.tone(520, 1250, .16, .17 * v, 'sine'); this.tone(1310, 430, .2, .08 * v, 'triangle', .03); this.noise(5200, .2, .2 * v, 'highpass'); }, wHit: () => { this.tone(880, 210, .2, .16 * v, 'triangle'); this.tone(1170, 1760, .16, .06 * v, 'sine', .04); this.noise(1900, .16, .32 * v, 'bandpass'); },
      wSuper: () => { [196, 233, 311].forEach((f, i) => { this.tone(f, f * 2.02, .34, .13 * v, 'triangle', i * .045); this.tone(f * 1.015, f * 2, .34, .07 * v, 'sine', i * .045); }); this.noise(3000, .3, .22 * v, 'bandpass'); }, wVeil: () => { [622, 587, 740].forEach((f, i) => this.tone(f, f * (i % 2 ? 1.12 : .86), .85, .055 * v, 'sine', .1 + i * .07)); this.tone(155, 147, .9, .1 * v, 'sine', .08); }, wBack: () => { this.tone(990, 330, .22, .1 * v, 'sine'); this.noise(1400, .14, .16 * v, 'highpass'); },
      wOmen: () => { for (let i = 0; i < 6; i++) this.tone(180 + i * 62, 240 + i * 92, .1, (.07 + i * .018) * v, 'sawtooth', i * .095); this.tone(92, 230, .62, .15 * v, 'triangle'); }, wBolt: () => { this.noise(7000, .1, .8 * v, 'highpass'); this.noise(620, .5, .75 * v); this.tone(1900, 70, .2, .28 * v, 'sawtooth'); this.tone(330, 41, .45, .3 * v, 'triangle', .03); },
      wHurt: () => { this.tone(690, 340, .13, .2 * v, 'sawtooth'); this.tone(410, 520, .09, .13 * v, 'square', .1); }, wLaugh: () => [0, 1, 2, 3].forEach(i => this.tone(760 - i * 55, 590 - i * 50, .075, .1 * v, 'sawtooth', i * .1)), wDie: () => { this.tone(880, 110, .75, .2 * v, 'sawtooth'); this.tone(905, 98, .8, .12 * v, 'triangle', .04); this.noise(2600, .7, .3 * v, 'bandpass'); }, wWin: () => { [0, 1, 2, 3, 4, 5, 6].forEach(i => this.tone(620 + (i % 2) * 130 + i * 24, 480 + i * 30, .1, .15 * v, 'sawtooth', i * .12)); [330, 392, 466, 659].forEach((f, i) => this.tone(f, f, .3, .1 * v, 'triangle', .9 + i * .12)); }, wSulk: () => { this.tone(300, 190, .3, .14 * v, 'sawtooth'); this.tone(240, 130, .35, .12 * v, 'sawtooth', .28); },
      laser: () => { this.tone(1500, 260, .2, .2 * v, 'sawtooth'); this.tone(2100, 500, .14, .1 * v, 'square'); }, whip: () => { this.noise(3200, .16, .55 * v, 'bandpass'); this.tone(420, 1500, .07, .12 * v, 'triangle'); }, mech: () => { this.noise(520, .25, .9 * v); this.tone(170, 45, .22, .5 * v, 'square'); }, brick: () => { this.noise(1200, .12, .4 * v); this.tone(300, 520, .12, .14 * v, 'triangle'); },
      super: () => { [330, 440, 660].forEach((f, i) => this.tone(f, f * 1.5, .16, .2 * v, 'sawtooth', i * .05)); }, hit: () => this.tone(420, 180, .07, .22 * v), ouch: () => this.tone(200, 90, .14, .35 * v, 'sawtooth'), kill: () => [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, .12, .2 * v, 'square', i * .07)), die: () => { this.tone(400, 50, .5, .3 * v, 'sawtooth'); this.noise(900, .4, .4 * v); }, splat: () => this.noise(600, .22, .6 * v), crate: () => { this.noise(1200, .2, .6 * v); this.tone(180, 70, .15, .3 * v); }, pick: () => { this.tone(660, 990, .1, .2 * v, 'sine'); this.tone(990, 1480, .12, .2 * v, 'sine', .08); }, boom: () => { this.noise(420, .5, .9 * v); this.tone(120, 35, .4, .5 * v, 'triangle'); }, heal: () => [440, 554, 659, 880].forEach((f, i) => this.tone(f, f, .16, .15 * v, 'sine', i * .06)), tick: () => this.tone(600, 600, .1, .2 * v), go: () => this.tone(900, 1200, .35, .25 * v), win: () => [523, 523, 523, 698, 880, 1047].forEach((f, i) => this.tone(f, f, .2, .2 * v, 'square', i * .12)), lose: () => [440, 392, 330, 262].forEach((f, i) => this.tone(f, f * .97, .25, .2 * v, 'triangle', i * .18)), ui: () => this.tone(500, 760, .06, .15 * v) })[n]?.(); },
  step(dt) { // baixo de cemitério durante a partida
    if (!this.on || !this.ctx || S.ph !== 1) return; this.mt = (this.mt || 0) - dt; if (this.mt > 0) return; this.mt = .24; const i = this.mi = ((this.mi || 0) + 1) % 32, b = [110, 0, 110, 131, 0, 110, 0, 98, 110, 0, 110, 147, 0, 131, 123, 98][i % 16], l = { 0: 440, 3: 523, 6: 494, 10: 392, 16: 440, 19: 587, 22: 523, 26: 415 }[i]; if (b) this.tone(b, b, .17, .11, 'triangle'); if (l) this.tone(l, l, .22, .035, 'square'); },
};
