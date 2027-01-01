'use strict';
// ---------- Brilhos: faíscas, fumaça de luz e rastros. Tudo em um único desenho, para não pesar. ----------
// A mistura cobre um pouco o fundo, para as cores aparecerem também nos mapas claros.
const Glow = (() => {
  const X = THREE, N = 900, pos = new Float32Array(N * 3), colr = new Float32Array(N * 3), siz = new Float32Array(N), alp = new Float32Array(N), shp = new Float32Array(N);
  const g = new X.BufferGeometry(), attr = (k, a, n) => { const b = new X.BufferAttribute(a, n); b.setUsage(X.DynamicDrawUsage); g.setAttribute(k, b); return b; };
  const A = [attr('position', pos, 3), attr('tint', colr, 3), attr('size', siz, 1), attr('alpha', alp, 1), attr('shape', shp, 1)];
  const mat = new X.ShaderMaterial({ transparent: true, depthWrite: false, blending: X.CustomBlending, blendEquation: X.AddEquation, blendSrc: X.OneFactor, blendDst: X.OneMinusSrcAlphaFactor, uniforms: { h: { value: 800 } },
    vertexShader: 'attribute vec3 tint; attribute float size, alpha, shape; uniform float h; varying vec3 c; varying float a, s; void main(){ c = tint; a = alpha; s = shape; vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = alpha > 0. ? min(size * 1.35 * h * projectionMatrix[1][1] * .5 / -p.z, 256.) : 0.; p.xyz *= 1. - min(.35, (size * .6 + .6) / length(p.xyz)); gl_Position = projectionMatrix * p; }',
    // forma 0: brilho redondo; 1: estrela de quatro pontas; 2: anel
    fragmentShader: 'varying vec3 c; varying float a, s; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = length(q), k; if (s < .5) k = pow(max(0., 1. - d), 1.7) + .6 * smoothstep(.34, .0, d); else if (s < 1.5) k = max(0., 1. - (abs(q.x) * 7. + abs(q.y))) + max(0., 1. - (abs(q.y) * 7. + abs(q.x))) + .8 * pow(max(0., 1. - d * 2.2), 2.); else k = smoothstep(.22, .0, abs(d - .74)); if (k <= .004) discard; float o = min(1., k * a); gl_FragColor = vec4(c * k * a * 1.5, o * .6);\n#include <colorspace_fragment>\n}' });
  const mesh = new X.Points(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 5;
  const P = Array.from({ length: N }, () => ({ l: 0 })), col = new X.Color(); let i = 0, alive = 0, amount = 1;
  const r = (a, b) => a + Math.random() * (b - a);
  // o: n quantidade, c cor(es), sp espalhamento, up subida, grav peso, life segundos, size tamanho, shape forma, grow crescimento, r raio onde nasce, vx/vz empurrão
  function emit(x, y, z, o) {
    const n = Math.max(1, Math.round((o.n || 1) * amount));
    for (let k = 0; k < n; k++) {
      const p = P[i], a = r(0, Math.PI * 2), s = r(.3, 1) * (o.sp || 0), q = (o.r || 0) * Math.sqrt(Math.random()), b = r(0, Math.PI * 2);
      p.x = x + Math.sin(b) * q; p.y = y; p.z = z + Math.cos(b) * q; p.vx = Math.sin(a) * s + (o.vx || 0); p.vz = Math.cos(a) * s + (o.vz || 0); p.vy = r(.3, 1) * (o.up || 0);
      p.g = o.grav || 0; p.t = p.l = (o.life || .4) * r(.7, 1.2); p.s = (o.size || .4) * r(.75, 1.2); p.grow = o.grow || 0;
      col.set(Array.isArray(o.c) ? o.c[Math.random() * o.c.length | 0] : o.c || '#fff'); colr[i * 3] = col.r; colr[i * 3 + 1] = col.g; colr[i * 3 + 2] = col.b; shp[i] = o.shape || 0; i = (i + 1) % N;
    }
    alive = 3;
  }
  function step(dt, h) {
    mat.uniforms.h.value = h; if (!alive) return; let any = false;
    for (let k = 0; k < N; k++) {
      const p = P[k]; if (p.l <= 0) { alp[k] = 0; continue; }
      p.l -= dt; const u = Math.max(0, p.l / p.t); p.vy -= p.g * dt; const drag = Math.max(0, 1 - dt * 2.2); p.vx *= drag; p.vz *= drag; p.x += p.vx * dt; p.y = Math.max(.08, p.y + p.vy * dt); p.z += p.vz * dt;
      pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; alp[k] = p.l > 0 ? Math.min(1, u * 2) : 0; siz[k] = p.s * (p.grow ? 1 + p.grow * (1 - u) : .4 + .6 * u); any = true;
    }
    if (!any) alive--; for (const a of A) a.needsUpdate = true;
  }
  // tema de cada tipo de ataque: cores, rastro do que voa e estouro de quem é atingido
  const T = {
    bone: ['#fff3d0', '#c9b58a'], slash: ['#ffffff', '#ff9aa8'], crescent: ['#ff4f6a', '#ffd0d6'], cleaver: ['#dfe8f5', '#ff5a3a'], arrow: ['#35e0b5', '#d8fff4'], hammer: ['#ff8a1f', '#ffe27a', '#ff4a1a'], punch: ['#ffd84a', '#fff1c9'],
    wave: ['#ff4f9a', '#ffc4e0'], nail: ['#ffe27a', '#ff9a3d'], fist: ['#ffc629', '#fff1c9'], goo: ['#a6ff3d', '#5fd11a'], pan: ['#cfd8ff', '#ffe27a'], candy: ['#ff5a9a', '#ffe27a', '#8de8ff'], pumpkin: ['#ff8a1f', '#fff45c', '#ff4a1a'], laser: ['#ff2a3c', '#ffb09a'],
    whip: ['#b13cff', '#e0b0ff'], mech: ['#ffb02f', '#7fe6ff'], brick: ['#e0603a', '#d6a488'], can: ['#5a8cff', '#ff5a6a', '#ffffff'], plank: ['#d99a55', '#ffe0b0'], spell: ['#b13cff', '#8dff5a', '#d9a0ff'],
  };
  const of = vis => T[vis] || T.punch, TWINKLE = { candy: 1, nail: 1, pan: 1, spell: 1, mech: 1, arrow: 1 }, HOT = { hammer: 1, pumpkin: 1 }, WET = { goo: 1, can: 1 };
  return {
    mesh, emit, step, of, set amount(v) { amount = v; },
    muzzle(x, y, z, a, vis) { const c = of(vis); emit(x, y, z, { n: 1, c: c[0], size: 1.7, life: .11 }); emit(x, y, z, { n: 7, c, size: .34, life: .22, sp: 2.4, vx: Math.sin(a) * 5, vz: Math.cos(a) * 5, shape: TWINKLE[vis] ? 1 : 0 }); },
    trail(x, y, z, vis, dt) { const q = dt * 55; if (Math.random() > q) return; const c = of(vis); emit(x, y, z, { n: 1, c, size: HOT[vis] ? .85 : .55, life: HOT[vis] ? .38 : .24, up: HOT[vis] ? 1.4 : .2, grav: WET[vis] ? 9 : 0, sp: .3, r: .16 }); if (TWINKLE[vis] && Math.random() < .35) emit(x, y, z, { n: 1, c, size: .5, life: .3, sp: 1, shape: 1 }); },
    impact(x, y, z, vis) { const c = of(vis); emit(x, y, z, { n: 1, c: '#ffffff', size: 1.3, life: .1 }); emit(x, y, z, { n: 1, c: c[0], size: 1.8, life: .18, grow: .9, shape: 2 }); emit(x, y, z, { n: 9, c, size: .38, life: .34, sp: 6, up: HOT[vis] ? 5 : 3.5, grav: HOT[vis] ? -3 : 12, shape: TWINKLE[vis] ? 1 : 0 }); },
    charge(x, z, vis, color) { const c = [color, ...of(vis)]; emit(x, 1.2, z, { n: 1, c: color, size: 4.2, life: .28 }); emit(x, .2, z, { n: 38, c, size: .5, life: .75, up: 7, r: 1.1, sp: .6, grav: 2 }); emit(x, 1.4, z, { n: 8, c, size: .9, life: .45, sp: 4, up: 2, shape: 1 }); },
    soul(x, z, color) { emit(x, 1, z, { n: 1, c: '#ffffff', size: 3, life: .2 }); emit(x, .5, z, { n: 22, c: [color, '#d8fff0'], size: .55, life: 1.1, up: 3.2, grav: -1.6, r: .7, sp: .5 }); },
    blast(x, z, rad, c) { emit(x, .9, z, { n: 1, c: c[0], size: rad * 2.4, life: .2 }); emit(x, .5, z, { n: 14 + rad * 6, c, size: .55, life: .55, sp: rad * 3, up: 6, grav: 9 }); },
    rise(x, z, rad, c) { emit(x, .15, z, { n: 1, c, size: .55, life: .65, up: 2.2, grav: -1.5, r: rad }); },
  };
})();
