'use strict';
// ---------- Final da partida: replay da última morte, comemoração e pódio ----------
const Cine = (() => {
const X = THREE, DEF = Art.DEF, sn = Math.sin, PI = Math.PI, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// ---------- Poses de comemoração ----------
// o: {lean, turn, roll, L:[x,z,cotovelo,punho], R, ll,kl,lr,kr, lg, hx,hy,hz, y, ry, rx, raw}
const flat = (d, o) => { const L = o.L || [0, -.2, -.3, 0], R = o.R || [0, .2, -.3, 0]; return [o.lean ?? (d.hunch || 0) * .7, o.turn || 0, o.roll || 0, L[0], L[1], L[2], L[3] || 0, R[0], R[1], R[2], R[3] || 0, o.ll || 0, o.kl || .08, o.lr || 0, o.kr || .08, o.lg ?? .1, o.hx || 0, o.hy || 0, o.hz || 0, o.y || 0]; };
function put(m, o, dt) {
  const d = m.d, T = flat(d, o), v = m.cu ||= T.slice(), k = Math.min(1, dt * 15); for (let i = 0; i < T.length; i++) v[i] = o.raw?.includes(i) ? T[i] : lerp(v[i], T[i], k);
  const [ln, tu, ro, a, b, c, e, f, g, h, w, ll, kl, lr, kr, lg, hx, hy, hz, y] = v, kn = d.kn, sh = m.hy - kn, reach = (p, q) => Math.cos(p) * kn + Math.cos(p + q) * sh;
  m.ch.rotation.set(ln, tu, ro * .6); m.hip.rotation.set(0, -tu * .4, ro); m.hd.rotation.set(hx - ln * .6, hy - tu * .5, hz - ro * .6);
  m.aL.rotation.set(a - ln, 0, b); m.eL.rotation.set(c, 0, 0); m.wL.rotation.set(e, 0, 0); m.aR.rotation.set(f - ln, 0, g); m.eR.rotation.set(h, 0, 0); m.wR.rotation.set(w, 0, 0);
  m.lL.rotation.set(ll, 0, -lg - ro); m.kL.rotation.set(kl, 0, 0); m.lR.rotation.set(lr, 0, lg - ro); m.kR.rotation.set(kr, 0, 0); m.hip.position.y = Math.max(reach(ll, kl), reach(lr, kr));
  m.up = y; m.ry = o.ry || 0; m.rx = o.rx || 0;
}
const pick = (t, T) => t % T, on = (t, dt, T, at) => { const a = (t - dt - at) / T, b = (t - at) / T; return b >= 0 && Math.floor(a) !== Math.floor(b); };
// t: tempo, dt: passo, F(cores, n, altura, som): efeito em volta do corpo
const PARTY = [
  (t, dt, F) => { const s = sn(t * 3), b = Math.abs(sn(t * 6)); if (on(t, dt, 2.1, .5)) F(['#8dff5a', '#ff8fc0'], 14, 2.6); return { lean: .1, turn: s * .55, roll: s * .16, L: [-1.75 + b * .2, .45 * s + .1, -.55, .9 - b * .8], R: [-1.75 + b * .2, .45 * s - .1, -.55, .9 - b * .8], ll: -.35, kl: .55 + b * .35, lr: -.2, kr: .45 + b * .35, lg: .2, hx: .1 + b * .15, hz: s * .5 }; }, // Zé: dança dos mortos
  (t, dt, F) => { const c = pick(t, 3), sp = c > 1.9, j = sp ? 0 : Math.abs(sn(c * PI / .633)); if (on(t, dt, 3, 1.95)) F(['#dfe8f5', '#4aa3ff'], 20, 1.4, 'slash'); return { lean: sp ? .1 : -.08, L: [sp ? 0 : -2.6 + j * .3, sp ? -1.5 : -.35, -.2], R: [sp ? 0 : -2.75, sp ? 1.5 : .3, -.08, sp ? 0 : 1.35], y: j * .85, ll: -.5 * j, kl: .9 * j + .1, lr: -.2 * j, kr: .9 * j + .1, ry: sp ? ease((c - 1.9) / 1.1) * TAU * 3 : 0, hx: -.15, hz: sn(t * 5) * .15 }; }, // Flechado: pulinhos e pião
  (t, dt, F) => { const c = pick(t, 6.4); if (on(t, dt, 6.4, .7)) F(['#ffd84a', '#ff5a6a', '#fff'], 30, 3.6, 'super'); return c < 3.6 ? { lean: -.12, L: [.25, -.55, -1.5], R: [-2.8, .3, -.05, 1.35], lr: -.22, kr: .25, lg: .14, hx: -.28 } : { lean: ease((c - 3.6) / .7) * .62 * (c > 5.4 ? ease((6.4 - c) / .9) : 1), L: [.6, -.35, -.9], R: [-.75, -.35, -1.75], ll: -.3, kl: .1, lr: .2, kr: .3, hx: .25 }; }, // Barão: espada ao céu e reverência
  (t, dt, F) => { const c = pick(t, 5); if (on(t, dt, 5, 2.3)) F(['#ff9a2f', '#fff'], 18, .4, 'boom'); const q = sn(t * 24) * .05; return c < 2.3 ? { lean: .05, turn: sn(t * 4) * .2, L: [-.3, -.7, -.6], R: [-c * 11, .25, -.05], raw: [7], ll: -.15, kl: .2, lg: .2, hx: .1 } : { lean: -.34 + q, L: [-.55, .25, -1.7], R: [-.35, .35, -2.3, .3], hx: -.45 + q * 2, y: Math.abs(q), lg: .2, ll: -.15, kl: .3, lr: -.15, kr: .3 }; }, // Cutelo: moinho e gargalhada
  (t, dt, F) => { const c = pick(t, 4.2), dr = ease((c - .2) / .9), sh = c > 1.4 && c < 2.3; if (on(t, dt, 4.2, 1.4)) F(['#35e0b5', '#dfe8f5', '#fff'], 34, 3.4, 'arrow', 9); return c < 2.3 ? { lean: -.28, turn: -.35, L: [-2.35, .05, -.03], R: [-2.2, .15, sh ? -.4 : -.5 - dr * 1.7], ll: -.3, kl: .15, lr: .3, kr: .2, hx: -.4 } : { lean: ease((c - 2.3) / .5) * (c > 3.6 ? .1 : .5), L: [.5, -.5, -.3], R: [-.7, -.35, -1.8], ll: -.25, kl: .1, lr: .15, kr: .35, hx: .15 }; }, // Sombra: flecha para o céu
  (t, dt, F) => { const c = pick(t, 3.6), k = c < 1.6 ? pick(c, .8) / .8 : 0, dn = ease((k - .5) / .16); if (on(t, dt, 3.6, .5) || on(t, dt, 3.6, 1.3)) F(['#ffe27a', '#ff9a2f', '#ff5a1f'], 34, .3, 'boom', 7); return c < 1.6 ? { lean: lerp(-.15, .6, dn), L: [lerp(-2.7, -.6, dn), .3, -.6], R: [lerp(-3, -.75, dn), -.1, lerp(-.8, -.1, dn)], ll: -.2, kl: .3 + dn * .3, lr: .1, kr: .3 + dn * .3, lg: .2 } : { lean: -.3 + sn(t * 26) * .02, L: [-.7, -1.35, -.6], R: [-1.1, 1.2, -.6], hx: -.45 + sn(t * 26) * .05, lg: .24 }; }, // Brasa: marteladas e rugido
  (t, dt, F) => { const c = pick(t, 3.4), k = c / .85, b = sn(t * 17); if (on(t, dt, 3.4, .85)) F(['#c9a8ff', '#fff'], 20, .3, 'punch'); if (c > .95 && on(t, dt, .37, 0)) F([], 0, 0, 'fist'); return k < 1 ? { y: sn(k * PI) * 2, rx: -ease(k) * TAU, lean: .3, L: [-1, -.3, -.6], R: [-1, .3, -.6], ll: -1.2, kl: 1.6, lr: -1.2, kr: 1.6 } : { lean: -.12, turn: b * .1, L: [-.3 + b * .3, .12, -1.75 - b * .25], R: [-.3 - b * .3, -.12, -1.75 + b * .25], ll: -.4, kl: .6, lr: -.4, kr: .6, lg: .28, hx: -.4, hz: sn(t * 4) * .15 }; }, // Breu: mortal e batida no peito
  (t, dt, F) => { const c = pick(t, 4), b = sn(t * 12); if (on(t, dt, 4, 2.7)) F(['#ff4f9a', '#ffc4e0', '#ff5a5a'], 36, 2.6, 'wave', 7); return c < 2.7 ? { lean: .22 + b * .1, turn: -.25, roll: sn(t * 6) * .08, L: [-1.15, -.65, -.75, .2], R: [-.55, -.12, -1.25 + sn(t * 18) * .3], ll: -.45, kl: .6, lr: .1, kr: .25, lg: .26, hx: .1 + b * .55, hz: sn(t * 6) * .15 } : { lean: -.32, L: [-1.2, -1.2, -.5], R: [-2.8, .3, -.1], hx: -.5 + sn(t * 40) * .03, lg: .3, ll: -.2, kl: .3 }; }, // Rubi: guitarra no ar, bate-cabeça e berro
  (t, dt, F) => { const c = pick(t, 4), r = c < 1.9 ? pick(c, .38) / .38 : 1, h = Math.abs(sn(t * 7)); if (c < 1.9 && on(t, dt, .38, 0)) F(['#ffe27a', '#fff', '#ff9a2f'], 7, 4, 'nail', 6); return c < 1.9 ? { lean: -.1, L: [.2, -.5, -1.6], R: [-2.75 - (1 - r) * .3, .1, -.1], hx: -.3, lr: -.2, kr: .3, lg: .13 } : { y: h * .4, turn: sn(t * 3.5) * .4, L: [-2.7 + h * .7, -.2, -.5], R: [-.6, .15, -1.2], ll: -.5 * h, kl: .9 * h + .1, lr: .1, kr: .3, hz: sn(t * 7) * .15 }; }, // Bia: tiros para o alto e soco no ar
  (t, dt, F) => { const c = pick(t, 4.4), s = c < 2.4, sd = sn(t * 2.6), q = sn(t * 30) * .015; if (on(t, dt, 4.4, 2.5)) F(['#a8866a', '#d6c4a8'], 26, .2, 'boom'); return s ? { lean: -.12, turn: sd * .4, L: [-1.5, -1.45 + q, -2 + q * 4], R: [-1.5, 1.45 + q, -2 + q * 4], lg: .2, hy: sd * .5, hx: -.1 } : { lean: .38 + q, L: [-.75, .28, -1.35 + q * 5], R: [-.75, -.28, -1.35 + q * 5], ll: -.35, kl: .6, lr: -.35, kr: .6, lg: .3, hx: -.25 + q * 3 }; }, // Tonhão: pose de fisiculturista
  (t, dt, F) => { const c = pick(t, 4.4), s = sn(t * 6.5); if (c > 2.9 && c < 3.9 && on(t, dt, .22, 0)) F(['#a6ff3d', '#d9ff8a'], 4, 2.7, 'goo', 3); return c < 2.7 ? { lean: -.12, turn: sn(t * 3.25) * .3, roll: s * .24, L: [-.7 + s * .3, -1.15, -.7], R: [-.7 - s * .3, 1.15, -.7], ll: -.25, kl: .35 + .25 * s, lr: -.25, kr: .35 - .25 * s, lg: .15, hz: -s * .2 } : { lean: -.3, L: [-.4, .3, -1.4], R: [-2.0, -.25, -1.75, -.4], hx: -.4, lg: .16 }; }, // Gosma: rebolado e um gole
  (t, dt, F) => { const c = pick(t, 4.6), s = sn(t * 8), hurt = c > 3; if (on(t, dt, 4.6, .3)) F(['#ff8fc0', '#fff', '#ffd84a'], 20, 2.6, 'pan'); if (on(t, dt, 4.6, 3)) F([], 0, 0, 'ouch'); return hurt ? { lean: .62, L: [.75, -.3, -1.5], R: [-.5, .15, -.5], ll: -.1, kl: .4, lr: .05, kr: .4, hx: -.35, hz: sn(t * 9) * .12 } : { lean: -.02, roll: s * .2, turn: sn(t * 4) * .3, L: [.3, -.65, -1.75], R: [-2.7 + s * .2, .2, -.25, s * .5], y: Math.abs(s) * .14, kl: .25 + s * .2, kr: .25 - s * .2, hz: -s * .15 }; }, // Cida: requebrado, frigideira e a coluna
  (t, dt, F) => { const c = pick(t, 4), n = Math.floor(t * 3.2), z = [[-1.5, -1.5], [0, -1.5], [-1.5, 0], [0, 0]][n % 4], sp = c > 2.6; if (on(t, dt, 4, 2.6)) F(['#ff8a1f', '#fff45c', '#ff5a7a'], 28, 3.6, 'candy', 7); return { lean: 0, turn: (n % 2 ? 1 : -1) * .22, roll: (n % 2 ? 1 : -1) * .12, L: [sp ? -.5 : z[0], -1.4, sp ? -.3 : -1.55], R: [sp ? -.5 : z[1], 1.4, sp ? -.3 : -1.55], ll: n % 2 ? -.5 : 0, kl: n % 2 ? .9 : .08, lr: n % 2 ? 0 : -.5, kr: n % 2 ? .08 : .9, hy: sp ? ease((c - 2.6) / 1.3) * TAU * 2 : 0, hz: sp ? 0 : (n % 2 ? .25 : -.25), raw: [17] }; }, // Pipoco: boneco articulado e cabeça giratória
  (t, dt, F) => { const c = pick(t, 4.2), z = c > 1.5 && c < 2.9; if (z && on(t, dt, .16, 0)) F(['#ff2a3c', '#ff8a7a', '#fff'], 7, 3 + (c - 1.5) * .5, '', 9); if (on(t, dt, 4.2, 1.5)) F([], 0, 0, 'laser'); return c < 1.5 ? { lean: -.16, turn: sn(t * 2) * .15, L: [.3, -.7, -1.55], R: [.3, .7, -1.55], lg: .2, hx: -.12, hz: sn(t * 3) * .08 } : z ? { lean: -.3, L: [.5, -.75, -.4], R: [.5, .75, -.4], ll: -.25, kl: .45, lr: .15, kr: .3, lg: .22, hx: -.55 + sn(t * 40) * .02 } : { lean: .05, turn: .35, L: [-.2, -.5, -1.5], R: [-1.5, .05, -.15 - Math.abs(sn(t * 6)) * .5], lg: .16, hy: -.25 }; }, // Cyclo: mãos na cintura, laser para o céu e o dedo para a câmera
  (t, dt, F) => { const c = pick(t, 4.4), s = sn(t * 4.5), sp = c > 2.8; if (on(t, dt, 4.4, 2.8)) F(['#b43cff', '#f0a8ff', '#7a2cc4'], 30, 2.4, 'whip', 6); return sp ? { lean: .05, L: [-.2, -1.4, -.15], R: [-.2, 1.4, -.15], ry: ease((c - 2.8) / 1.5) * TAU * 3, lg: .12, kl: .3, kr: .3 } : { lean: -.08, turn: s * .2, roll: s * .13, L: [.3, -.62, -1.6], R: [-2.45, .5, -1.5 + s * .3, -.3], lr: -.15, kr: .3, lg: .1, hx: -.12, hz: -s * .22 }; }, // Medusa: joga o cabelo e gira
  (t, dt, F) => { const c = pick(t, 4.4), b = Math.abs(sn(t * 5)); if (c < 2.2 && on(t, dt, .628, .3)) F(['#ff9d2e', '#ffe27a'], 8, 2.2, 'mech', 4); if (on(t, dt, 4.4, 2.7)) F(['#ff9d2e', '#a8866a', '#fff'], 34, .3, 'boom', 7); return c < 2.2 ? { lean: -.05, turn: sn(t * 5) * .28, L: [-.55 - sn(t * 5) * .5, .15, -1.75], R: [-.55 + sn(t * 5) * .5, -.15, -1.75], lg: .16, kl: .2, kr: .2, hz: sn(t * 10) * .12 } : c < 2.7 ? { y: sn((c - 2.2) / .5 * PI) * .8, lean: -.15, L: [-2.7, -.3, -.3], R: [-2.7, .3, -.3], kl: .8, ll: -.5, kr: .8, lr: -.5 } : { lean: -.12, L: [-2.75 + b * .15, -.3, -.25], R: [-2.75 + b * .15, .3, -.25], lg: .2, kl: .2, kr: .2, hx: -.1 + b * .2 }; }, // Tankz: bate no peito de lata, pula e ergue os punhos
  (t, dt, F) => { const c = pick(t, 4.8), s = sn(t * 7), fall = c > 2.4 && c < 3.7; if (on(t, dt, 4.8, 2.75)) F(['#ffd84a', '#a6e22e', '#ff5a5a', '#fff'], 34, .5, 'boom', 8); return fall ? { rx: -ease((c - 2.4) / .35) * 1.35 * (c > 3.4 ? 1 - ease((c - 3.4) / .3) : 1), L: [-1.9 + s * .3, -1.0, -.4], R: [-1.9 - s * .3, 1.0, -.4], ll: -1.1 + s * .3, kl: .6, lr: -1.1 - s * .3, kr: .6, hx: .3 } : { y: Math.abs(s) * .22, lean: .02, roll: s * .18, turn: sn(t * 3.5) * .4, L: [-1.7 + s * .9, -.6, -.5, .5], R: [-1.7 - s * .9, .6, -.5, .5], ll: -.5 * Math.max(0, s), kl: .9 * Math.max(0, s) + .1, lr: -.5 * Math.max(0, -s), kr: .9 * Math.max(0, -s) + .1, hz: s * .3 }; }, // Zombryer: dancinha, tombo e levanta como se nada fosse
  (t, dt, F) => { const c = pick(t, 5), j = Math.abs(sn(t * 9)), G = ['#b13cff', '#8dff5a', '#6a6470']; if (on(t, dt, 5, .1)) F(G, 10, 1.6, 'wWin'); if (c > 2.2 && c < 4.2 && on(t, dt, .16, 0)) F(G, 5, .4, '', 8); if (on(t, dt, 5, 4.2)) F([...G, '#fff'], 30, 2.6, 'wHit', 7); return c < 2.2 ? { lean: -.2 + j * .07, turn: .12, L: [-.5, .1, -1.75 - j * .1], R: [-.9, .4, -1.3 + j * .1, .2], y: j * .05, lg: .16, ll: -.1, kl: .25, lr: -.1, kr: .25, hx: -.34 + j * .12, hz: sn(t * 4.5) * .12 } : c < 4.2 ? { y: .45 + sn(t * 5) * .1, lean: -.12, L: [-.6, -1.2, -.4], R: [-2.5, .35 + sn(t * 11) * .35, -.35, sn(t * 11) * .4], ll: .2, kl: .8, lr: -.15, kr: 1.1, ry: ease((c - 2.2) / 2) * TAU, hx: -.2 } : { lean: .2, turn: -.3, L: [.3, -.6, -1.6], R: [-1.5, .02, -.1, .4], lg: .2, ll: -.35, kl: .5, hx: -.1, hz: .16 }; }, // Cinira: gargalhada, volta flutuando e aponta a varinha para a câmera
];
const SULK = (t, dt, F) => { const c = pick(t, 3.4), st = c > 1.7, k = Math.abs(sn(t * 13)); if (on(t, dt, 3.4, 1.7)) F([], 0, 0, 'wSulk'); return st ? { lean: .3, L: [.1, -.5, -.9 - k * .5], R: [-.3 - k * .7, .4, -.9], ll: -.5 * k, kl: .9 * k + .1, lr: 0, kr: .15, hx: .1, hz: sn(t * 26) * .12, turn: sn(t * 13) * .16 } : { lean: .22, turn: -.4, L: [-.85, .5, -1.5], R: [-.85, -.35, -1.5], hx: .3, hy: -.35, hz: .1, lg: .12, kr: .3, lr: -.2 }; }; // bruxa que não ganhou: braços cruzados, bico e pisadas
const sad = (ch, i) => CH[ch].snd ? SULK : i === 1 ? CLAP : WAVE;
const CLAP = t => { const c = sn(t * 11) * .5 + .5; return { lean: .05, L: [-1.15, .15 + c * .28, -.75], R: [-1.15, -.15 - c * .28, -.75], hz: sn(t * 3) * .12, kl: .15 + c * .1, kr: .15 + c * .1 }; };
const WAVE = t => ({ lean: .12, L: [.1, -.3, -.35], R: [-2.75, .3 + sn(t * 7) * .28, -.35], hz: .15 + sn(t * 2) * .08, roll: sn(t * 3.5) * .06 });

// ---------- Câmera: acha um ângulo sem parede na frente ----------
function angle(fx, fz, D, pref) {
  let best = 1e9, A = pref; for (let i = 0; i < 28; i++) { const a = pref + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * TAU / 28; let c = Math.abs(angDiff(a, pref)) * 1.2; for (let k = 1; k <= 9; k++) { const r = D * k / 8; for (const s of [-.5, 0, .5]) { const x = fx + sn(a) * r + Math.cos(a) * s, z = fz + Math.cos(a) * r - sn(a) * s; if (shotWall(x, z)) c += r < 1.3 ? 1 : 7; else if (solid(x, z) && M.crate[cell(x, z)] >= 0) c += 2; else if (inBush(x, z)) c += .7; } } if (c < best) { best = c; A = a; } }
  return { a: A, hi: best > 16 }; // hi: tudo tapado, sobe a câmera
}

let C = null; const E = document.getElementById.bind(document);
const cap = (t, s, tag) => { E('cT').textContent = t; E('cS').textContent = s; E('cR').hidden = !tag; };
const nm = i => S.f[i].name;

function start(done) {
  const K = V.kit, k = S.clip, eq = S.md > 1, top = eq ? S.f.filter(f => f.pl === 1).sort((a, b) => (a.dn ? 1 : 0) - (b.dn ? 1 : 0) || b.ki - a.ki) : [...S.f].sort((a, b) => a.pl - b.pl).slice(0, 3), w = top[0]; if (!w) return done(); w.dn = 0;
  for (const f of S.f) { f.dash = null; f.buf = 0; f.bfx = ''; f.burn = null; f.stun = 0; f.slow = 0; f.step = null; } P.length = 0; V.nums.length = 0;
  C = { ph: 'wait', t: 0, w, top, done, clip: k && k.f?.[0]?.length >= 9 && S.f[k.v] ? k : null, home: [w.x, w.z], zs: [], rate: 1, cut: '', pod: null };
  const old = K.fm[w.i], hi = K.model(DEF[w.ch], 1.04, false, w.sk); K.gone(old); K.fm[w.i] = hi; K.scene.add(hi.root); hi.ra = w.a; // vencedor em alta definição para o close
  document.body.classList.add('cine'); E('cine').hidden = false; cap('Fim de jogo', ''); V.ci = api;
}
function stop() { if (!C) return; const K = V.kit; for (const m of C.zs) K.gone(m); for (const f of S.f) f.rp = 0; if (C.pod) { for (const m of C.pod.ms) K.gone(m); K.menu.remove(C.pod.g); C.pod.g.geometry.dispose(); C.pod.g.material.dispose(); } C = null; V.ci = null; document.body.classList.remove('cine', 'podium'); E('cine').hidden = true; }
function go(ph) { const K = V.kit;
  C.ph = ph; C.t = 0; C.cut = ''; C.rate = 1;
  if (ph === 'replay') { const k = C.clip; C.u = k.t[0] / 100; C.si = 0; C.dead = false; for (const z of k.z) { const m = K.model(Art.HORDE[z[0]], [1, .95, 1.25, 1][z[0]]); K.scene.add(m.root); C.zs.push(m); }
    cap(k.b >= 0 ? `${nm(k.b)} eliminou ${nm(k.v)}` : k.b === -1 ? `${nm(k.v)} sumiu no gás` : `${nm(k.v)} virou lanche da horda`, 'O golpe que decidiu a partida', true); S.f[k.v].rp = 1; }
  else { for (const m of C.zs) K.gone(m); C.zs = []; for (const f of S.f) f.rp = 0; P.length = 0; const w = C.w; [w.x, w.z] = C.home; w.shot = -9999; w.dash = null; w.buf = 0; }
  if (ph === 'party') { cap(S.md > 1 ? C.top.map(f => f.name).join(' e ').replace(/ e (?=.* e )/, ', ') + ' venceram!' : `${C.w.name} venceu!`, CH[C.w.ch].name, false); Snd.play(C.w.i === S.me ? 'win' : 'kill'); }
  if (ph === 'podium') { E('cine').hidden = true; document.body.classList.remove('cine'); document.body.classList.add('podium'); podium(); C.done(); }
}
const skip = () => { if (C && C.ph !== 'podium') go('podium'); };

// lê uma trilha do replay no instante u
function track(q, ts, u, o) { let i = 0; while (i < ts.length - 2 && ts[i + 1] / 100 < u) i++; const a = ts[i] / 100, b = ts[i + 1] / 100, k = clamp((u - a) / Math.max(.01, b - a), 0, 1), p = i * 3, n = p + 3; o.x = lerp(q[p], q[n], k) / 10; o.z = lerp(q[p + 1], q[n + 1], k) / 10; o.a = q[p + 2] / 50 + angDiff(q[p + 2] / 50, q[n + 2] / 50) * k; return o; }

function pre(dt) { // antes do quadro: coloca os bonecos no lugar
  C.t += dt; if (C.ph === 'wait') { V.fx = C.w.x; V.fz = C.w.z; if (C.t > .8) go(C.clip ? 'replay' : 'party'); }
  if (C.ph === 'replay') { const k = C.clip, v = S.f[k.v], b = S.f[k.b], u0 = C.u;
    C.rate = C.u < -.55 ? 1 : C.u < .3 ? .26 : .7; C.u += dt * C.rate; const u = C.u;
    track(k.f[0], k.t, u, v); if (b) { track(k.f[1], k.t, u, b); b.rp = b.rp || 1; } C.zs.forEach((m, i) => { const q = track(k.z[i].slice(1), k.t, u, m.q ||= {}); });
    for (; C.si < k.s.length && k.s[C.si][0] / 100 <= u; C.si++) { const s = k.s[C.si], f = S.f[s[1] ? k.b : k.v]; if (s[0] / 100 < k.t[0] / 100) continue; const h = isHost; isHost = false; fire(f, s[2], s[3] / 10, s[4] / 10, s[5] / 50, s[6] / 10); isHost = h; f.step = null; f.su = s[0] / 100; f.be = f.su + (CH[f.ch].sp.t || 0); }
    for (const f of [v, b]) if (f) { f.shot = f.su !== undefined ? now() - Math.max(0, u - f.su) * 1000 : -9999; if (f.dash && (f.dash.t -= u - u0) <= 0) f.dash = null; if (u > (f.be || 0)) f.buf = 0; }
    if (u >= 0 && !C.dead) { C.dead = true; v.rp = 2; v.dash = null; v.buf = 0; FX.death(v); }
    if (u > 1) go('party'); }
  if (C.ph === 'party' && C.t > 7.5) go('podium');
}
const FXY = (cs, n, y, snd, up) => { if (snd) Snd.play(snd, .7); if (n) V.kit.burst(C.w.x, y, C.w.z, n, cs, 4.5, .2, up || 5); };
function body(f, m, dt) { // ajusta o boneco depois da pose normal
  if (C.ph === 'replay' && f.rp === 2) { const k = ease(C.u / .5), b = S.f[C.clip.b], a = b ? Math.atan2(b.x - f.x, b.z - f.z) : m.ra; m.root.rotation.set(-k * 1.5, a, 0, 'YXZ'); m.root.position.set(f.x - sn(a) * k * .5, .25 * k + sn(clamp(C.u / .5, 0, 1) * PI) * .7, f.z - Math.cos(a) * k * .5); m.aL.rotation.set(-1.6 * k, 0, -.9 * k); m.aR.rotation.set(-1.9 * k, 0, .9 * k); m.hd.rotation.x = -.3 * k; }
  else if (C.ph === 'party' && f === C.w) { put(m, PARTY[f.ch](C.t, dt, FXY), dt); seat(m, f.x, 0, f.z, C.fa ?? f.a); if (on(C.t, dt, .5, .1)) V.kit.burst(f.x + rnd(-2, 2), 4.6, f.z + rnd(-2, 2), 7, [CH[f.ch].color, '#ffd84a', '#fff', '#ff5c93', '#7fe6ff'], 2, .13, 1); }
}
function seat(m, x, y, z, a) { const c = m.d.top * .45, r = m.ry + a, s = -c * sn(m.rx); m.root.rotation.set(m.rx, r, 0, 'YXZ'); m.root.position.set(x + sn(r) * s, y + m.up + c - c * Math.cos(m.rx), z + Math.cos(r) * s); }

function post(dt) { // câmera
  const { cam, bush } = V.kit, W = innerWidth, H = innerHeight, tall = W < H, sh = C.ph === 'replay' && C.u > 0 && C.u < .3 ? (.3 - C.u) * .5 : 0; if (C.ph === 'wait') return;
  let x, z, y, D, h, near;
  if (C.ph === 'replay') { const k = C.clip, v = S.f[k.v], b = S.f[k.b] || C.zs[0]?.q, sep = b ? hyp(b.x - v.x, b.z - v.z) : 0, a = b ? Math.atan2(v.x - b.x, v.z - b.z) : v.a, wide = sep > 6.5, Tv = DEF[v.ch].top, Tb = S.f[k.b] ? DEF[S.f[k.b].ch].top : 2.6, fl = ease(C.u / .5), s = ease((C.u + .7) / .9), cut = !b ? 'v' : !wide && C.cut !== 'b' ? 'm' : C.u < -.5 && S.f[k.b] ? 'b' : 'v';
    const f = cut === 'm' ? { x: lerp(b.x, v.x, .5 + s * .3), z: lerp(b.z, v.z, .5 + s * .3) } : cut === 'b' ? b : v; const TT = cut === 'v' ? Tv : cut === 'b' ? Tb : Math.max(Tv, Tb); D = ((cut === 'm' ? clamp(sep * .8 + 4.4, 5.5, 9.5) : 5.6) + (TT - 2.6) * 1.6 + (cut === 'm' ? .7 : 0)) * lerp(1.12, .88, s); if (tall) D *= cut === 'm' ? 1.45 : 1.15; y = lerp(TT * .5, .9, cut === 'v' ? fl * .8 : fl * .3); h = 1 + D * .12;
    if (cut !== C.cut) { C.cut = cut; C.an = angle(f.x, f.z, D, cut === 'b' ? a + 2.5 : cut === 'v' ? (b ? a + PI - 1.1 : a + .9) : a + PI / 2); C.fx = f.x; C.fz = f.z; }
    const q = Math.min(1, dt * 9), fa = b ? a : a + PI, fk = cut === 'v' ? fl * 1.3 : 0; C.fx = lerp(C.fx, f.x + sn(fa) * fk, q); C.fz = lerp(C.fz, f.z + Math.cos(fa) * fk, q); x = C.fx; z = C.fz; near = C.an.a + C.t * .05; }
  else { const w = C.w, T = DEF[w.ch].top * 1.04, t = C.t; x = w.x; z = w.z; if (!C.cut) { C.cut = 'p'; C.an = angle(x, z, T * 1.6 + 2, w.a); }
    const p1 = ease(t / .9), p2 = ease((t - 2.8) / 1.1); D = lerp(lerp(T * 3.4 + 2, T * 1.75 + 1.4, p1), T * .8 + 1.5, p2) * (tall ? 1.25 : 1); y = lerp(T * .54, T * .66, p2); h = lerp(1, .25, p2) + y * .15; near = C.an.a + sn(t * .55) * .3; C.fa = near + .12; }
  if (C.an.hi) h += D * .7;
  cam.fov = 40; cam.position.set(x + sn(near) * D + rnd(-sh, sh), y + h + rnd(-sh, sh), z + Math.cos(near) * D); cam.lookAt(x, y, z); cam.updateProjectionMatrix(); V.fx = x; V.fz = z; const { sun } = V.kit; sun.position.set(x + sn(near - .75) * 15, 17, z + Math.cos(near - .75) * 15); sun.target.position.set(x, 0, z);
  const B = bush(); if (B) B.opacity = inBush(x, z) || inBush(cam.position.x, cam.position.z) ? .22 : .8;
  const K = V.kit; for (let i = 0; i < C.zs.length; i++) { const m = C.zs[i], q = m.q; K.pose(m, dt, 2.5, { lurch: 1 }); m.root.position.set(q.x, 0, q.z); m.root.rotation.y = q.a; }
}

// ---------- Pódio ----------
const SP1 = [[0, .58 + .85, .1], [-2.65, .8, 1.9], [2.65, .5, 1.9]], SP2 = [[-1.75, .9, .8], [1.75, .9, .8]], SP3 = [[0, 1.43, .1], [-2.65, .9, 1.7], [2.65, .9, 1.7]]; let SPOT = SP1; // em equipe, o pódio é do time vencedor
function podium() { SPOT = S.md === 1 ? SP1 : S.md === 2 ? SP2 : SP3; const K = V.kit, { box, cyl } = Art.kit, P3 = Art.P3, g = [];
  if (S.md !== 2) g.push(P3(cyl(1.3, 1.4, .85, 24), ['r#4e525c', 'r#9a9fa9'], [0, 1.0, .1]), P3(cyl(1.38, 1.38, .1, 24), 'm#c9a23a', [0, 1.36, .1])); for (const i of S.md === 2 ? [0, 1] : [1, 2]) { const [x, y, z] = SPOT[i]; g.push(P3(cyl(1.15, 1.25, y, 22), ['r#4e525c', 'r#8b909a'], [x, y / 2, z]), P3(cyl(1.22, 1.22, .09, 22), S.md > 1 ? 'm#c9a23a' : i === 1 ? 'm#aab4c0' : 'm#a8683a', [x, y - .07, z])); }
  const q = X.mergeGeometries(g.flat(9)); Art.shade(q, .14, .8); const G = new X.Mesh(q, K.surf()); G.castShadow = G.receiveShadow = true; K.menu.add(G);
  C.pod = { g: G, ms: C.top.map((f, i) => { const m = K.model(DEF[f.ch], 1, false, f.sk); K.menu.add(m.root); K.pose(m, .01, 0); return m; }), pt: [] }; }
function draw(dt) { // devolve true quando o pódio cuida do quadro
  if (C?.ph !== 'podium') return false; C.t += dt; const K = V.kit, W = innerWidth, H = innerHeight, asp = W / H, cam = K.mcam, pn = Math.min(H * .6, E('end').hidden ? 0 : E('end').offsetHeight), use = 1 - pn / H, hi = SPOT[0][1] + Math.max(...C.top.map((f, i) => DEF[f.ch].top - (i ? .75 : 0))) + .5;
  C.pod.ms.forEach((m, i) => { const [x, y, z] = SPOT[i]; put(m, (S.md > 1 ? PARTY[C.top[i].ch] : i ? sad(C.top[i].ch, i) : PARTY[C.top[i].ch])(C.t + i, dt, (c, n, h, s) => { if (s && C.t < 7) Snd.play(s, .35); }), dt); seat(m, x, y, z, x < 0 ? .22 : x > 0 ? -.22 : 0); });
  const tn = Math.tan(17 * PI / 180), d = Math.max(4.15 / (tn * asp) + 1.9, hi / 2 / (tn * use) + .6) * lerp(1.25, 1, ease(C.t / 1.4)); cam.aspect = asp; cam.fov = 34; cam.position.set(0, hi * .5 + d * .1, d); cam.lookAt(0, hi * .47, 0); cam.setViewOffset(W, H, 0, pn / 2, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  K.menuDraw(d); const v = new X.Vector3(); C.pod.pt = SPOT.map(([x, y, z], i) => { v.set(x, i ? y * .45 : 1, z + 1.3).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, H / (d * tn * 2)]; }); return true;
}
const api = { pre, body, post, draw, skip, stop, get labels() { return S.md > 1 ? [] : C?.pod?.pt; }, get rate() { return C ? C.rate : 1; }, get ph() { return C?.ph; }, get state() { return C; }, go };
return { start, stop, skip, PARTY, put, seat, CLAP, WAVE, api };
})();
