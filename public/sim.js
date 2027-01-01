'use strict';
// ---------- Estado e simulação ----------
// Quem é "host" simula bots, horda, dano, gás e caixões, e publica retratos (15/s): o servidor (partida.js) nas salas,
// ou este aparelho no jogo com bots. Cada jogador manda a própria posição e seus tiros, e o host confere os dois.
const S = { ph: 0, ep: 0, hs: 0, tk: 0, t: 0, r: [], f: [], z: new Map(), p: new Map(), d: [], ev: [], me: -1, md: 1, mp: 0 };
const BACK_T = 12, BACK_END = 115; // em equipe, quem cai volta depois de 12 s se alguém do time estiver de pé
const team = i => S.story ? +(i > 0) : i / S.md | 0, mate = (a, b) => a >= 0 && b >= 0 && team(a) === team(b); // inclui o próprio
let isHost = false, evId = 0, lastEv = 0, nid = 1, P = [], hits = new Map(), hostT = {}, FX;
const now = () => performance.now();
const live = f => !f.dn && (f.pl === 0 || (S.ph === 2 && f.pl === 1));
const maxHp = f => CH[f.ch].hp * (f.hm || 1) + f.br * BRAIN_HP;
const power = f => (f.dm || 1) * (1 + f.br * BRAIN_DMG) * (CH[f.ch].pas === 'rage' && f.hp < maxHp(f) * .4 ? 1.3 : 1);
const active = (f, fx) => f.bfx === fx && f.buf > S.t;
const ghost = f => active(f, 'veil'); // Véu Espectral: golpes e tiros passam direto; o gás não
const speed = f => CH[f.ch].spd * (f.sm || 1) * (f.slow > S.t ? .6 : 1) * (active(f, 'spin') ? 1.15 : active(f, 'beam') ? .35 : active(f, 'luck') ? 0 : 1) * (f.hst > S.t ? 1.3 : 1) * (CH[f.ch].pas === 'bush' && inBush(f.x, f.z) ? 1.3 : 1);
const foeZ = f => [...S.z.values()].filter(z => !mate(z.o, f.i));
const nAlive = () => S.f.reduce((n, f) => n + (f.pl === 0), 0);
const nTeams = () => new Set(S.f.filter(f => !f.pl).map(f => team(f.i))).size;
const canSee = (v, o) => v && v.ammo !== undefined && mate(v.i, o.i) ? true : active(o, 'vanish') ? o.rev > S.t || (v && hyp(v.x - o.x, v.z - o.z) < 2.2) : !inBush(o.x, o.z) || o.rev > S.t || (v && hyp(v.x - o.x, v.z - o.z) < 3.6);

function resetState(roster, seed, md = 1, mp = 0) {
  S.md = md; S.mp = mp; if (M.seed !== seed || M.map !== mp || M.size !== md) genMap(seed, mp, md); else M.alive.fill(1);
  S.sd = seed; S.r = roster; S.clip = S.kill = null; S.ff = false; recs = []; shots = []; S.z.clear(); S.p.clear(); S.d = []; S.ev = []; P = []; hits.clear(); lastEv = 0;
  S.f = roster.map(([peer, name, ch, sk], i) => ({ i, peer, sk: clamp(sk | 0, 0, 3), dn: 0, lf: 0, back: 0, name: String(name).slice(0, 12), ch: clamp(ch | 0, 0, CH.length - 1), slow: 0, buf: 0, bfx: '', cmb: 0, step: null, burn: null, rv: 0, x: M.spawns[i][0], z: M.spawns[i][1], a: Math.atan2(-M.spawns[i][0], -M.spawns[i][1]),
    hp: CH[clamp(ch | 0, 0, CH.length - 1)].hp, sup: 0, br: 0, ki: 0, pl: 0, ammo: 3, cd: 0, rev: 0, hurt: -9, stun: 0, dash: null, act: now() + 6000, bud: 3, fix: 0, sc: 0, k: -1, qn: 0, bot: !peer, ai: { t: 0 }, tx: M.spawns[i][0], tz: M.spawns[i][1], ta: 0 }));
  S.me = roster.findIndex(r => r[0] && r[0] === Net.self);
  FX.newMatch();
}

function hostStart(players, md = 1, mp = 0) { // players: [[peer,nome,ch,visual,time]]
  const F = MODES[md].n, names = BOTS.slice().sort(() => Math.random() - .5), T = Array.from({ length: F / md }, () => []), free = [], cs = CH.map((_, i) => i).sort(() => Math.random() - .5);
  for (const p of players.slice(0, F)) { const t = T[p[4]]; if (md > 1 && t && t.length < md) t.push(p.slice(0, 4)); else free.push(p.slice(0, 4)); }
  for (const p of free) T.find(t => t.length < md).push(p);
  for (const t of T) while (t.length < md) t.push([0, names.pop(), cs.length ? cs.pop() : Math.random() * CH.length | 0, Math.random() < .3 ? 1 + Math.random() * 3 | 0 : 0]);
  const r = T.sort(() => Math.random() - .5).flat();
  S.ep = Math.max(S.ep + 1, Date.now() / 1000 | 0); S.hs = 0; S.tk = 0; S.t = -3; S.ph = 1;
  resetState(r, Math.random() * 1e9 | 0, md, mp >= 0 ? mp : Math.random() * MAPS.length | 0);
  evId = 0; nid = 1; isHost = true; hostT = { snap: 0, spawn: 0, boss: 0 };
  for (let i = 0; i < 12; i++) spawnZ(Math.random() < .25 ? 1 : 0);
  Net.set({ W: encode() });
}

// ---------- Retrato ----------
const r10 = v => Math.round(v * 10);
function encode() {
  S.tk++;
  for (const [k, v] of hits) { const [a, b, c] = k.split(':'); ev(['h', +a, +b, Math.round(v), +c]); } hits.clear();
  const w = { ep: S.ep, hs: S.hs, tk: S.tk, ph: S.ph, sd: S.sd, md: S.md, mp: S.mp, t: Math.round(S.t * 100), r: S.r,
    f: S.f.map(f => [r10(f.x), r10(f.z), Math.round(f.a * 50), Math.round(f.hp), Math.round(f.sup), f.br, f.ki, f.pl, (f.bot && f.peer ? 1 : 0) | (f.stun > S.t ? 2 : 0) | (f.rev > S.t ? 4 : 0) | (f.dash ? 8 : 0) | (f.burn ? 16 : 0) | (f.slow > S.t ? 32 : 0) | (f.rv ? 64 : 0) | (f.dn ? 128 : 0) | (f.lf & 63) << 8 | (f.fix & 63) << 14]),
    z: [...S.z.values()].map(z => [z.id, z.ty, r10(z.x), r10(z.z), Math.round(z.hp), ...(z.o >= 0 ? [z.o] : [])]),
    c: M.alive.join(''), p: [...S.p.values()].slice(-26).map(p => [p.id, r10(p.x), r10(p.z)]),
    d: S.d.map(d => [d.id, r10(d.x), r10(d.z), r10(d.r), r10(d.end), d.fire ? 1 : 0]) };
  if (S.ph === 2 && S.clip) w.k = S.clip;
  S.ev = S.ev.filter(e => e.at > now() - 700);
  let e = S.ev.map(e => e.v), len = new TextEncoder().encode(JSON.stringify(w)).length, room = 3650 - len; // cabe em 4 KiB
  let k = e.length; while (k > 0 && (room -= JSON.stringify(e[k - 1]).length + 1) > 0) k--;
  w.e = e.slice(k); return w;
}
function decode(w) {
  const fresh = w.ep !== S.ep || !S.f.length;
  if (fresh) { S.ep = w.ep; S.ph = w.ph; S.t = w.t / 100; resetState(w.r, w.sd, clamp(w.md | 0, 1, 3), clamp(w.mp | 0, 0, MAPS.length - 1)); isHost = false; lastEv = Math.max(0, ...w.e.map(e => e[0])); }
  S.hs = w.hs; S.tk = w.tk; S.ph = w.ph; if (fresh || Math.abs(S.t - w.t / 100) > .25) S.t = w.t / 100;
  S.me = S.r.findIndex(r => r[0] && r[0] === Net.self); if (w.k) S.clip = w.k;
  w.f.forEach((a, i) => {
    const f = S.f[i]; if (!f) return; const was = f.pl;
    f.tx = a[0] / 10; f.tz = a[1] / 10; f.ta = a[2] / 50; f.hp = a[3]; if (!(i === S.me && f.supLock > now())) f.sup = a[4]; f.br = a[5]; f.ki = a[6]; f.pl = a[7]; f.dn = a[8] & 128; if (was !== 99 && f.pl === 99) f.back = S.t + BACK_T;
    f.bot = !f.peer || !!(a[8] & 1); f.stun = a[8] & 2 ? S.t + .3 : 0; f.burn = a[8] & 16 ? f.burn || { end: 0 } : null; f.slow = a[8] & 32 ? S.t + .3 : 0; f.rv = a[8] & 64; if (a[8] & 4) f.rev = Math.max(f.rev, S.t + .3); else f.rev = Math.min(f.rev, S.t + .3); if (i !== S.me) f.dashing = !!(a[8] & 8);
    const lf = a[8] >> 8 & 63, fix = a[8] >> 14; if (fix !== f.fix) { f.fix = fix; if (i === S.me) { f.x = f.tx; f.z = f.tz; } } if (lf !== f.lf && !fresh) { FX.back(f, f.tx, f.tz); f.ammo = 3; f.dash = f.step = null; } if (fresh || lf !== f.lf || (i === S.me && f.bot)) { f.lf = lf; f.x = f.tx; f.z = f.tz; f.a = f.ta; }
    if (!was && f.pl && !live(f) && !fresh) FX.death(f);
  });
  const ids = new Set(w.z.map(a => a[0]));
  for (const [id, z] of S.z) if (!ids.has(id)) { S.z.delete(id); if (S.ph === 1) FX.zdeath(z); }
  for (const a of w.z) { let z = S.z.get(a[0]); if (!z) S.z.set(a[0], z = { id: a[0], ty: clamp(a[1], 0, 3), o: a[5] ?? -1, end: S.t + ALLY_T, x: a[2] / 10, z: a[3] / 10, a: 0, cd: 0, ai: 0 }); z.tx = a[2] / 10; z.tz = a[3] / 10; z.hp = a[4]; }
  for (let i = 0; i < M.alive.length; i++) { const v = +w.c[i]; if (M.alive[i] && !v) { M.alive[i] = 0; if (!fresh) FX.crate(i); } }
  const pi = new Set(w.p.map(a => a[0]));
  for (const [id, p] of S.p) if (!pi.has(id)) { S.p.delete(id); if (S.ph === 1) FX.pick(p); }
  for (const a of w.p) if (!S.p.has(a[0])) S.p.set(a[0], { id: a[0], x: a[1] / 10, z: a[2] / 10 });
  S.d = w.d.map(a => ({ id: a[0], x: a[1] / 10, z: a[2] / 10, r: a[3] / 10, end: a[4] / 10, fire: a[5] }));
  for (const e of w.e) if (e[0] > lastEv) { lastEv = e[0]; applyEv(e); }
}
// ---------- Gravação dos últimos segundos (só o host) para o replay final ----------
let recs = [], shots = [];
const r3 = o => [r10(o.x), r10(o.z), Math.round(o.a * 50)];
function record(force) {
  const l = recs[recs.length - 1]; if (l && !force && S.t - l.t < .1) return;
  recs.push({ t: S.t, f: S.f.map(r3), z: new Map([...S.z.values()].map(z => [z.id, [z.ty, ...r3(z)]])) });
  while (recs[0].t < S.t - 3.2) recs.shift(); shots = shots.filter(s => s.t > S.t - 3.2);
}
function makeClip() { // compacto: vítima, quem matou e até 3 zumbis por perto
  const k = S.kill; if (!k || S.t - k.t > .5) return null; record(true); const R = recs, L = R[R.length - 1], v = S.f[k.v], b = k.by !== k.v ? k.by : -1, ids = b >= 0 ? [k.v, b] : [k.v];
  const near = b === -1 ? [] : [...L.z].map(([id, z]) => [hyp(z[1] / 10 - v.x, z[2] / 10 - v.z), id, z[0]]).filter(q => q[0] < (b === -2 ? 6 : 5)).sort((a, b) => a[0] - b[0]).slice(0, 3);
  return { v: k.v, b, t: R.map(r => Math.round((r.t - k.t) * 100)), f: ids.map(i => R.flatMap(r => r.f[i])), z: near.map(([, id, ty]) => [ty, ...R.flatMap(r => (r.z.get(id) || R.find(q => q.z.has(id)).z.get(id)).slice(1))]), s: shots.filter(s => ids.includes(s.i)).slice(-14).map(s => [Math.round((s.t - k.t) * 100), s.i === k.v ? 0 : 1, s.sup, r10(s.x), r10(s.z), Math.round(s.a * 50), r10(s.d)]) };
}
function ev(v) { const e = [++evId, ...v]; S.ev.push({ v: e, at: now() }); lastEv = evId; applyEv(e); }
function applyEv(e) {
  const f = S.f[e[2]];
  switch (e[1]) {
    case 's': if (f && (isHost || e[2] !== S.me)) fire(f, e[3], e[4] / 10, e[5] / 10, e[6] / 50, e[7] / 10); break;
    case 'h': FX.hit(e[2], e[3], e[4], e[5]); break;
    case 'k': if (S.f[e[2]]?.pl !== 1) S.kill = { v: e[2], by: e[3], t: S.t }; FX.kill(e[2], e[3]); break;
    case 'r': if (f) { FX.boom(f.x, f.z, 2.4, 2); if (e[2] === S.me) FX.toast('Teimoso! Você voltou à vida.'); } break;
    case 'v': if (f && !f.dash && (e[2] === S.me ? !f.bot || isHost : isHost && f.bot)) f.step = { vx: e[3] / 2.5, vz: e[4] / 2.5, t: .25 }; break;
    case 'l': if (f) { if (e[3] === 0 || e[3] === 3) f.hst = S.t + 2.5; if (e[3] === 3) f.shT = S.t + 3; if (e[3] === 2) f.conf = S.t + 1.8; FX.luck(f, e[3]); } break;
    case 'b': if (f) mark(e[2], CH[f.ch].sp, e[3] / 10, e[4] / 10, e[5]); break;
    case 'x': FX.boom(e[2] / 10, e[3] / 10, e[4] / 10, e[5]); break;
  }
}

// ---------- Tiros (rodam em todos; só o host causa dano) ----------
function fire(f, sup, x, z, a, dist) {
  const c = CH[f.ch]; let w = sup ? c.sp : c.atk;
  f.cmb = now() - (f.shot || 0) < 1600 ? f.cmb + 1 : 1; const big = w.combo && f.cmb % 3 === 0;
  if (S.ph === 1) shots.push({ t: S.t, i: f.i, sup: sup ? 1 : 0, x, z, a, d: dist });
  f.shot = now(); f.sup1 = !!sup; f.face = a; f.rev = S.t + 1; FX.fire(f, sup);
  if (w.fx) {
    if (w.t) { f.buf = S.t + w.t; f.bfx = w.fx; f.spinT = 0; }
    if (w.fx === 'veil') return veil(f, w, x, z, a, dist);
    if (w.fx === 'luck') for (let i = 0; i < 9; i++) { const A = i * .7 + a; P.push({ by: f.i, w: { vis: ['burger', 'flask', 'medkit', 'can', 'brick'][i % 5], lob: 1, sp: 7, d: 0, r: .3 }, x, z, a: A, dx: Math.sin(A), dz: Math.cos(A), wait: 0, trav: 0, max: 2.6 + i % 3, hit: null, pow: 0, s: i }); }
    if (isHost && S.ph === 1 && c.pas === 'luck') luck(f);
    if (w.fx === 'vanish') { f.rev = 0; FX.boom(x, z, w.r, 1); }
    if (w.fx === 'dash' || w.dash) { const L = clamp(dist, 3, w.rg), T0 = w.low ? .55 : .42; f.dash = { vx: Math.sin(a) * L / T0, vz: Math.cos(a) * L / T0, t: T0, T: T0 }; if (isHost) allow(f, L * 1.1); }
    else if (w.fx !== 'spin') {
      FX.boom(x, z, w.r, w.bc ?? (w.fx === 'heal' ? 2 : 1));
      if (isHost && w.fx === 'summon') for (let i = 0; i < 3; i++) { const t = a + (i - 1) * .9, q = { x: f.x, z: f.z }; for (let k = 0; k < 4; k++) slide(q, Math.sin(t) * .45, Math.cos(t) * .45, .5); const id = nid++; S.z.set(id, { id, ty: 3, o: f.i, end: S.t + ALLY_T, x: q.x, z: q.z, tx: q.x, tz: q.z, a, hp: ZT[3].hp, cd: 0, ai: 0, wx: q.x, wz: q.z }); }
      if (isHost && w.d) { area(x, z, w.r, w.d * power(f), f.i, w.stun ?? (w.fx === 'slam' ? 1.2 : 0)); if (w.knock) push(x, z, w.r + .5, f.i, w.knock); if (w.fx === 'heal') for (const o of S.f) if (!o.pl && mate(o.i, f.i) && hyp(o.x - x, o.z - z) < w.r + 1) o.hp = Math.min(maxHp(o), o.hp + w.heal); }
    }
    return;
  }
  if (w.beam) { if (w.hold) { f.buf = S.t + w.hold; f.bfx = 'beam'; } P.push({ by: f.i, w, x, z, a, wait: w.wait, left: w.beam, pow: power(f) }); return; }
  if (isHost && S.ph === 1 && c.pas === 'luck') luck(f);
  if (w.step && isHost) allow(f, w.step * 1.1);
  if (w.step) f.step = { vx: Math.sin(a) * w.step / .12, vz: Math.cos(a) * w.step / .12, t: .12 };
  if (w.arc) { P.push({ by: f.i, w, arc: big ? TAU : w.arc, x, z, a, wait: .08, pow: power(f) * (big ? 1.4 : 1) }); return; }
  if (w.rand) w = w.rand[Math.abs(r10(x) * 7 + r10(z) * 13 + Math.round(a * 50) * 3) % w.rand.length]; // mesmo sorteio em todos os aparelhos
  for (let i = 0; i < w.n; i++) {
    if (w.scat) { const k = w.scat * Math.sqrt(i / w.n), D = clamp(dist, 1.5, w.rg), tx = Math.sin(a) * D + Math.sin(i * 2.4) * k, tz = Math.cos(a) * D + Math.cos(i * 2.4) * k, A = Math.atan2(tx, tz); P.push({ by: f.i, w, x, z, a: A, dx: Math.sin(A), dz: Math.cos(A), wait: w.gap * i, trav: 0, max: Math.max(1, hyp(tx, tz)), hit: null, pow: power(f), sup, s: 0 }); continue; }
    const ang = a + (w.n > 1 ? (w.gap ? Math.sin(i * 2.4) * w.spread / 2 : (i / (w.n - 1) - .5) * w.spread) : 0);
    P.push({ by: f.i, w, x, z, a: ang, dx: Math.sin(ang), dz: Math.cos(ang), wait: (w.gap || 0) * i, trav: w.lob ? 0 : .5, max: w.lob ? clamp(dist, 1.5, w.rg) : w.rg, hit: null, pow: power(f), sup, s: rnd(9) });
  }
}
// Véu Espectral: o alvo do raio é escolhido na hora e o ponto fica marcado; o raio não persegue. Sem alvo, nenhum raio cai
function veil(f, w, x, z, a, dist) {
  if (S.ph !== 1) { if (dist > 0) mark(f.i, w, x + Math.sin(a) * dist, z + Math.cos(a) * dist); return; } // replay
  if (!isHost) return; const t = nearest(f, S.f, w.rg, o => !o.pl && !mate(o.i, f.i) && !ghost(o) && canSee(f, o) && sight(x, z, o.x, o.z)), s = shots[shots.length - 1];
  s.d = t ? hyp(t.o.x - x, t.o.z - z) : 0; if (t) { s.a = Math.atan2(t.o.x - x, t.o.z - z); ev(['b', f.i, r10(t.o.x), r10(t.o.z), t.o.i]); }
}
function mark(by, w, x, z, to) { P.push({ by, w, bolt: 1, x, z, wait: w.wait, pow: power(S.f[by]) }); FX.omen(S.f[by], x, z, w.r, w.wait, to); }
function strike(p) { // parede entre o impacto e a pessoa segura o raio
  const r = p.w.r; FX.bolt(p.x, p.z, r, p.by); if (!isHost || S.ph !== 1) return;
  for (const o of S.f) if (!o.pl && !mate(o.i, p.by) && hyp(o.x - p.x, o.z - p.z) < r + F_R * .5 && sight(p.x, p.z, o.x, o.z)) hurt(0, o.i, p.w.d * p.pow, p.by);
  for (const q of [...S.z.values()]) if (!mate(q.o ?? -1, p.by) && hyp(q.x - p.x, q.z - p.z) < r + .4 && sight(p.x, p.z, q.x, q.z)) hurt(1, q.id, p.w.d * p.pow, p.by);
}
function stepProj(dt) {
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i], w = p.w; if (p.wait > 0) { p.wait -= dt; continue; }
    if (p.arc) { P.splice(i, 1); swing(p); continue; }
    if (p.bolt) { P.splice(i, 1); strike(p); continue; }
    if (w.beam) { if (beam(p)) P.splice(i, 1); else p.wait = .1; continue; }
    let left = w.sp * dt, end = false;
    while (left > 0 && !end) {
      const s = Math.min(left, .45); left -= s; p.x += p.dx * s; p.z += p.dz * s; p.trav += s;
      if (w.back) { // bumerangue: vai, vira e volta para a mão
        const o = S.f[p.by]; if (!p.ret && (p.trav >= p.max || shotWall(p.x, p.z))) { p.ret = 1; p.hit = null; }
        if (p.ret) { const X = o.x - p.x, Z = o.z - p.z, l = hyp(X, Z); if (l < 1 || p.trav > p.max * 3 || o.pl) { end = true; break; } p.dx = X / l; p.dz = Z / l; }
      } else if (p.trav >= p.max) { end = true; break; }
      if (w.lob) continue;
      if (!p.ret && shotWall(p.x, p.z)) { end = true; FX.spark(p.x, p.z); break; }
      const hit = (k, id) => { const key = k * 1000 + id; if (p.hit?.has(key)) return; (p.hit ||= new Set()).add(key); if (isHost && !w.ex) { hurt(k, id, w.d * p.pow, p.by); status(k, id, w, p.by); charge(p.by, k); } if (!w.pierce) end = true; };
      for (const f of S.f) if (!mate(f.i, p.by) && (f.pl === 0 || f.rp === 1) && !ghost(f) && hyp(f.x - p.x, f.z - p.z) < F_R * CH[f.ch].sz + w.r) { hit(0, f.i); if (end) break; }
      if (!end) for (const z of S.z.values()) if (!mate(z.o, p.by) && hyp(z.x - p.x, z.z - p.z) < ZT[z.ty].r + w.r) { hit(1, z.id); if (end) break; }
      if (!end) for (let c = 0; c < M.crates.length; c++) if (M.alive[c] && Math.abs(M.crates[c][0] - p.x) < 1 + w.r * .6 && Math.abs(M.crates[c][1] - p.z) < 1 + w.r * .6) { hit(2, c); if (end) break; }
    }
    if (end) {
      if (w.vis === 'spell') FX.hex(p.x, p.z, p.trav < p.max);
      if (w.ex) {
        FX.boom(p.x, p.z, w.ex, w.lob ? 3 : 0);
        if (isHost) { area(p.x, p.z, w.ex, w.d * p.pow, p.by, 0); if (w.pud) puddle(p.x, p.z, w.pud, p.by, p.pow, false); }
      }
      P.splice(i, 1);
    }
  }
}
// laser: acerta na hora tudo que estiver na linha (ou só o primeiro); devolve true quando acaba
function beam(p) {
  const f = S.f[p.by], w = p.w; if (f.pl && S.ph === 1) return true; const sx = Math.sin(p.a), sz = Math.cos(p.a); let L = .5; while (L < w.rg && !shotWall(f.x + sx * L, f.z + sz * L)) L += .25;
  const T = [], see = (k, id, x, z, r) => { const X = x - f.x, Z = z - f.z, d = X * sx + Z * sz; if (d > 0 && d - r < L && Math.abs(X * sz - Z * sx) < r + w.r) T.push([d, k, id]); };
  for (const o of S.f) if (!mate(o.i, p.by) && (o.pl === 0 || o.rp === 1) && !ghost(o)) see(0, o.i, o.x, o.z, F_R * CH[o.ch].sz);
  for (const o of S.z.values()) if (!mate(o.o, p.by)) see(1, o.id, o.x, o.z, ZT[o.ty].r);
  M.crates.forEach((c, i) => { if (M.alive[i]) see(2, i, c[0], c[1], .9); });
  T.sort((a, b) => a[0] - b[0]); if (!w.pierce && T.length) { T.length = 1; L = Math.min(L, T[0][0]); }
  FX.beam(f, p.a, L, w); if (isHost) for (const [d, k, id] of T) hurt(k, id, w.d * p.pow * (CH[f.ch].pas === 'sniper' ? 1 + .35 * Math.min(1, d / w.rg) : 1), p.by);
  return --p.left <= 0;
}
function knock(k, id, x, z, pow) { // só host. pow > 0 empurra, < 0 puxa; quem anda é o aparelho do dono
  const o = k ? S.z.get(id) : S.f[id]; if (!o || o.pl) return; const dx = o.x - x, dz = o.z - z, l = hyp(dx, dz) || 1, D = pow < 0 ? -Math.min(-pow, Math.max(0, l - 1.5)) : pow; if (Math.abs(D) < .1) return;
  if (k) { const q = D * (o.ty === 2 ? .3 : 1) / 6 / l; for (let i = 0; i < 6; i++) slide(o, dx * q, dz * q, Math.min(ZT[o.ty].r, .9)); }
  else if (CH[o.ch].pas !== 'heavy' && !active(o, 'guard') && !active(o, 'revive') && !ghost(o)) { allow(o, Math.abs(D) * 1.1); ev(['v', id, r10(dx / l * D), r10(dz / l * D)]); }
}
function push(x, z, r, by, pow) { for (const f of S.f) if (!f.pl && !mate(f.i, by) && hyp(f.x - x, f.z - z) < r) knock(0, f.i, x, z, pow); for (const q of [...S.z.values()]) if (!mate(q.o ?? -1, by) && hyp(q.x - x, q.z - z) < r) knock(1, q.id, x, z, pow); }
function luck(f) { // Azar Sempre: às vezes corre, cura ou confunde quem está perto
  if (Math.random() > .24) return; const k = Math.random() * 3 | 0, T = S.f.filter(o => !o.pl && !mate(o.i, f.i) && !ghost(o) && hyp(o.x - f.x, o.z - f.z) < 6);
  if (k === 2 && T.length) for (const o of T) ev(['l', o.i, 2]); else if (k) { f.hp = Math.min(maxHp(f), f.hp + 500); ev(['l', f.i, 1]); } else ev(['l', f.i, 0]);
}
function swing(p) { // golpe corpo a corpo: tudo dentro do arco
  const f = S.f[p.by], w = p.w; if (f.pl && S.ph === 1) return; FX.slash(f, p.a, w, p.arc); const sm = w.smash, cx = f.x + Math.sin(p.a) * (w.rg - sm), cz = f.z + Math.cos(p.a) * (w.rg - sm);
  if (!isHost) return; const inArc = (x, z, r) => { if (sm) return (hyp(x - cx, z - cz) < sm + r || hyp(x - f.x, z - f.z) < 1.4 + r) && sight(f.x, f.z, x, z); const d = hyp(x - f.x, z - f.z); return d < w.rg + r && (d < 1.2 || Math.abs(angDiff(p.a, Math.atan2(x - f.x, z - f.z))) < p.arc / 2 + r / d) && sight(f.x, f.z, x, z); };
  const go = (k, id) => { hurt(k, id, w.d * p.pow, p.by); status(k, id, w, p.by); if (w.knock && k < 2) knock(k, id, f.x, f.z, w.knock); };
  for (const o of S.f) if (!mate(o.i, p.by) && !o.pl && inArc(o.x, o.z, F_R * CH[o.ch].sz)) go(0, o.i);
  for (const o of [...S.z.values()]) if (!mate(o.o, p.by) && inArc(o.x, o.z, ZT[o.ty].r)) go(1, o.id);
  M.crates.forEach((c, i) => { if (M.alive[i] && inArc(c[0], c[1], .9)) go(2, i); });
  if (w.pud) puddle(f.x + Math.sin(p.a) * w.pud.at, f.z + Math.cos(p.a) * w.pud.at, w.pud, p.by, p.pow, true);
}
function puddle(x, z, u, by, pow, fire) { S.d.push({ id: nid++, x, z, r: u.r, end: S.t + u.t, by, d: u.d * pow, next: S.t + .5, fire }); if (S.d.length > 16) S.d.shift(); }
function status(k, id, w, by) { // queimar e deixar lento (só host)
  const o = k === 0 ? S.f[id] : k === 1 ? S.z.get(id) : null; if (!o || o.pl || (k === 0 && ghost(o))) return;
  if (w.burn) o.burn = { end: S.t + w.burn, by, next: S.t + .5 }; if (w.slow) o.slow = S.t + w.slow; if (w.stun) o.stun = S.t + w.stun;
}
function burnTick(o, k, id) { const b = o.burn; if (!b) return; if (S.t >= b.next) { b.next += .5; hurt(k, id, 110, b.by); } if (S.t > b.end) o.burn = null; }
function area(x, z, r, d, by, stun, w) {
  if (w) { for (const f of S.f) if (!mate(f.i, by) && hyp(f.x - x, f.z - z) < r) status(0, f.i, w, by); }
  for (const f of S.f) if (!mate(f.i, by) && f.pl === 0 && hyp(f.x - x, f.z - z) < r + F_R * .5) { hurt(0, f.i, d, by); if (stun && !ghost(f)) f.stun = S.t + stun; }
  for (const q of [...S.z.values()]) if (!mate(q.o ?? -1, by) && hyp(q.x - x, q.z - z) < r + .4) { hurt(1, q.id, d, by); if (stun) q.stun = S.t + stun; }
  M.crates.forEach((c, i) => { if (M.alive[i] && hyp(c[0] - x, c[1] - z) < r + .8) hurt(2, i, d, by); });
}
function hurt(k, id, d, by) { // só host. by: -1 gás, -2 horda, >=0 lutador
  const src = by >= 0 ? S.f[by] : null; if (S.ph !== 1) return;
  if (k === 0 && src?.bot) d *= S.f[id]?.bot ? .55 : .7; // bots pegam leve: partidas mais longas
  const key = k + ':' + id + ':' + by; let o;
  if (k === 0) { o = S.f[id]; if (!o || o.pl || S.t < 0 || (by !== -1 && ghost(o))) return;
    if (by !== -1) { if (CH[o.ch].pas === 'armor') d *= .85; if (CH[o.ch].pas === 'heavy') d *= .85; if (o.shT > S.t && o.sh > 0) { const q = Math.min(o.sh, d); o.sh -= q; d -= q; if (!d) return; } if (active(o, 'guard')) d *= .15; if (active(o, 'revive')) return; } o.hurt = S.t; o.rev = Math.max(o.rev, S.t + .6); }
  else if (k === 1) { o = S.z.get(id); if (!o) return; o.ang = by; }
  else { if (!M.alive[id]) return; o = (hostT.ch ||= {})[id] ||= { hp: CRATE_HP }; }
  hits.set(key, (hits.get(key) || 0) + d); o.hp -= d;
  if (src && k < 2 && src.pl === 0 && !CH[src.ch].chg) src.sup = Math.min(100, src.sup + d / SUPER_NEED * 100 * (k ? .5 : 1));
  if (src && k < 2 && !src.pl && CH[src.ch].pas === 'leech') src.hp = Math.min(maxHp(src), src.hp + d * .15);
  if (k === 0 && o.hp > 0 && o.hp < maxHp(o) * .35 && CH[o.ch].pas === 'luck' && !(S.t < o.shCd)) { o.shCd = S.t + 14; o.sh = 800; ev(['l', id, 3]); }
  if (o.hp > 0) return;
  if (k === 0 && CH[o.ch].pas === 'revive' && !o.rv && by !== -1) { o.rv = 1; o.hp = maxHp(o) * .35; o.buf = S.t + 1; o.bfx = 'revive'; o.burn = null; ev(['r', id]); return; }
  if (k === 0) {
    o.dn = 1; o.hp = 0; if (S.md === 1) o.pl = nAlive(); else { o.pl = 99; o.back = S.t + BACK_T; if (!S.f.some(f => !f.pl && mate(f.i, id))) { const n = nTeams() + 1; for (const f of S.f) if (mate(f.i, id)) f.pl = n; } }
    if (src) src.ki++; ev(['k', id, by]); FX.death(o);
    for (let i = 0; i < 1 + (o.br >> 1); i++) drop(o.x, o.z);
  } else if (k === 1) { S.z.delete(id); FX.zdeath(o); if (o.ty === 2) for (let i = 0; i < 4; i++) drop(o.x, o.z); else if (o.ty !== 3 && Math.random() < .12) drop(o.x, o.z); }
  else { M.alive[id] = 0; FX.crate(id); drop(...M.crates[id], .3); }
}
function charge(by, k) { const f = S.f[by], n = CH[f.ch].chg; if (n && k < 2 && !f.pl && S.ph === 1) f.sup = Math.min(100, f.sup + 100 / n * (k ? .5 : 1)); } // carga por acerto
function drop(x, z, s = 1.3) { for (let i = 0; i < 9; i++) { const X = x + rnd(-s, s), Z = z + rnd(-s, s); if (!solid(X, Z) || i === 8) { const id = nid++; S.p.set(id, { id, x: X, z: Z }); return; } } }

function spawnZ(ty) {
  const R = Math.min(28, zoneR(S.t) - 2); if (R < 3) return;
  for (let k = 0; k < 20; k++) {
    const a = rnd(TAU), r = Math.sqrt(Math.random()) * R, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (blocked(x, z, ZT[ty].r) || S.f.some(f => f.pl === 0 && hyp(f.x - x, f.z - z) < 8)) continue;
    const id = nid++; S.z.set(id, { id, ty, x, z, tx: x, tz: z, a: rnd(TAU), hp: ZT[ty].hp, cd: 0, ai: 0, wx: x, wz: z }); return;
  }
}

const fuel = (f, dt) => { f.ammo = Math.min(3, f.ammo + dt / CH[f.ch].re * CH[f.ch].vig); f.cd -= dt; };
function stepStep(f, dt) { const s = f.step; if (!s) return; const k = Math.min(dt, s.t); slide(f, s.vx * k, s.vz * k, F_R); s.t -= dt; if (s.t <= 0) f.step = null; }
function dashStep(f, dt) { // devolve true enquanto salta
  if (!f.dash) return false;
  const st = Math.min(dt, f.dash.t); slide(f, f.dash.vx * st, f.dash.vz * st, F_R); f.dash.t -= dt;
  if (f.dash.t <= 0) f.dash = null; return true;
}
// jogador local aperta o gatilho
function tryFire(f, sup, a, dist) {
  if (S.ph !== 1 || S.t < 0 || f.pl || f.dash || f.stun > S.t || f.cd > 0 || ghost(f)) return false;
  if (sup ? f.sup < 100 : f.ammo < 1) return false;
  const c = CH[f.ch]; f.cd = c.cd; if (sup) { f.sup = 0; f.supLock = now() + 600; } else f.ammo -= 1;
  const v = [sup ? 1 : 0, r10(f.x), r10(f.z), Math.round(a * 50), r10(dist)];
  if (isHost) ev(['s', f.i, ...v]);
  else { fire(f, sup, f.x, f.z, a, dist); my.q.push([++my.n, ...v]); my.q = my.q.slice(-5); my.dirty = true; }
  return true;
}
const my = { q: [], n: 0, dirty: false, k: 0, at: 0, ep: 0 };
function sendMe() {
  const f = S.f[S.me]; if (!f || isHost) return;
  if (my.ep !== S.ep) { my.ep = S.ep; my.q = []; my.n = 0; }
  if (!my.dirty && now() - my.at < 50) return; my.at = now(); my.dirty = false;
  Net.set({ m: [S.ep, ++my.k, r10(f.x), r10(f.z), Math.round(f.a * 50), f.lf, f.fix], q: my.q });
}

// ---------- Passo do host ----------
const through = (x, z, X, Z) => { const n = Math.ceil(hyp(X - x, Z - z) / .4); for (let i = 1; i < n; i++) if (solid(lerp(x, X, i / n), lerp(z, Z, i / n))) return true; return false; };
const allow = (f, d) => { f.bud += d; f.xtra = (f.xtra || 0) + d; }; // folga de deslocamento por salto, avanço ou empurrão
function hostStep(dt, peers) {
  const h = hostT;
  if (S.ph === 1) {
    record();
    for (const f of S.f) { // entrada dos aparelhos remotos
      if (!f.peer || f.i === S.me) continue;
      const q = peers.find(p => p.peer === f.peer), T = q?.p.t?.length ? q.p.t.splice(0) : [q?.p.m]; // o servidor guarda todas as posições que chegaram juntas
      f.bud = Math.min(speed(f) + 3 + (f.xtra || 0), f.bud + (f.stun > S.t ? 0 : speed(f) * 1.15 * dt)); f.xtra = Math.max(0, (f.xtra || 0) - dt * 8); f.sc = f.stun > S.t ? f.sc + dt : 0;
      for (const m of T) if (Array.isArray(m) && m[0] === S.ep) {
        if (m[1] !== f.k) { f.k = m[1]; if (f.act < now()) f.act = now(); else if (f.act > now() + 100) f.act = now();
          if (!f.pl && !f.bot && ((m[5] | 0) === f.lf || S.t > f.back + 3)) { const x = m[2] / 10, z = m[3] / 10; if ((m[6] | 0) === f.fix && isFinite(x + z)) { const d = hyp(x - f.tx, z - f.tz); if (d > f.bud + .4 || (solid(x, z) && !solid(f.tx, f.tz)) || (d >= 2 && through(f.tx, f.tz, x, z))) f.fix = (f.fix + 1) & 63; else { f.bud -= d; f.tx = x; f.tz = z; f.ta = m[4] / 50 || 0; } } } }
        for (const s of Array.isArray(q.p.q) ? q.p.q : []) if (s[0] > f.qn) {
          f.qn = s[0]; if (f.pl || f.bot || S.t < 0 || f.sc > .35 || (ghost(f) && f.buf - S.t > .3)) continue; // a folga cobre a oscilação da internet
          if (s[1] ? f.sup < 99 : f.ammo < .5) continue;
          if (s[1]) f.sup = 0; else f.ammo -= 1;
          const far = hyp(s[2] / 10 - f.tx, s[3] / 10 - f.tz) > 2.5 || through(f.tx, f.tz, s[2] / 10, s[3] / 10); // tiro longe do corpo sai de onde o corpo está
          ev(['s', f.i, s[1] ? 1 : 0, far ? r10(f.tx) : s[2], far ? r10(f.tz) : s[3], s[4], s[5]]);
        }
      }
      const was = f.bot; f.bot = !q || now() - f.act > 4000; if (was && !f.bot) { f.tx = f.x; f.tz = f.z; }
    }
    if (S.t >= 0) {
      for (const f of S.f) {
        if (f.pl) continue;
        const d0 = f.dash;
        if (f.bot) { fuel(f, dt); if (!dashStep(f, dt)) { stepStep(f, dt); if (f.stun < S.t) botStep(f, dt); } }
        else if (f.i !== S.me) { fuel(f, dt); if (f.dash) { f.dash.t -= dt; if (f.dash.t <= 0) f.dash = null; } const k = Math.min(1, dt * 18); f.x = lerp(f.x, f.tx, k); f.z = lerp(f.z, f.tz, k); f.a = f.ta; }
        if (d0 && !f.dash || f.land) { f.land = false; const w = CH[f.ch].sp; ev(['x', r10(f.x), r10(f.z), r10(w.r), w.bc ?? 1]); if (w.d) area(f.x, f.z, w.r, w.d * power(f), f.i, .4, w); if (w.knock) push(f.x, f.z, w.r, f.i, w.knock); }
        const sp = CH[f.ch].sp; if (f.dash && sp.trail && !(S.t < f.trT)) { f.trT = S.t + .09; puddle(f.x, f.z, { r: 1.3, t: 3, d: 300 }, f.i, power(f), true); }
        if (active(f, 'spin') && (f.spinT = (f.spinT || 0) - dt) <= 0) { f.spinT = .3; area(f.x, f.z, sp.r, sp.d * power(f), f.i, 0); if (sp.pull) push(f.x, f.z, sp.r + 1.5, f.i, -sp.pull); }
        burnTick(f, 0, f.i); if (f.pl) continue;
        if (hyp(f.x, f.z) > zoneR(S.t)) { f.gas = (f.gas || 0) + dt; if (f.gas > .5) { f.gas = 0; hurt(0, f.i, 280 + S.t * 3, -1); if (f.pl) continue; } }
        if (!(S.story && f.bot) && S.t - f.hurt > 3 && S.t - (f.rev - 1) > 1.5 && f.hp < maxHp(f)) f.hp = Math.min(maxHp(f), f.hp + maxHp(f) * .13 * CH[f.ch].vig * dt);
        for (const [id, p] of S.p) if (hyp(p.x - f.x, p.z - f.z) < 1.25) { S.p.delete(id); FX.pick(p); f.br++; f.hp += BRAIN_HP; }
      }
      stepZ(dt);
      for (const d of S.d) if (S.t >= d.next) { d.next += .5; area(d.x, d.z, d.r, d.d, d.by, 0); }
      S.d = S.d.filter(d => d.end > S.t);
      if (S.story) S.story(dt); else h.spawn -= dt; if (!S.story && h.spawn < 0) { h.spawn = 1.7; if (S.z.size < Math.min(18, 11 + S.t / 12)) spawnZ(Math.random() < .3 ? 1 : 0); }
      if (!S.story && S.t > BOSS_AT && !h.boss) { h.boss = 1; if (S.t < BOSS_AT + 5) spawnZ(2); }
      if (S.md > 1) for (const f of S.f) if (f.pl === 99 && f.back < BACK_END + BACK_T && S.t >= f.back) { const o = S.f.find(q => !q.pl && mate(q.i, f.i)); if (!o) continue;
        const q = { x: o.x, z: o.z }, a = rnd(TAU); for (let k = 0; k < 5; k++) slide(q, Math.sin(a) * .4, Math.cos(a) * .4, F_R);
        Object.assign(f, { pl: 0, dn: 0, lf: (f.lf + 1) & 63, br: f.br >> 1, x: q.x, z: q.z, tx: q.x, tz: q.z, ammo: 3, cd: 0, dash: null, step: null, burn: null, stun: 0, slow: 0, hst: 0, conf: 0, sh: 0, shT: 0, shCd: 0, hurt: S.t, rev: S.t + 1, buf: S.t + 2, bfx: 'revive', ai: { t: 0 } }); f.hp = maxHp(f) * .7; FX.back(f, q.x, q.z); }
      const al = S.f.filter(f => !f.pl);
      if (!S.story && (nTeams() <= 1 || S.t > 900)) { const ts = [...new Set(al.sort((a, b) => b.hp - a.hp).map(f => team(f.i)))]; for (const f of S.f) { const n = ts.indexOf(team(f.i)); if (n >= 0) f.pl = n + 1; } S.ph = 2; S.clip = makeClip(); S.ff = false; S.z.clear(); S.p.clear(); S.d = []; h.end = now(); h.snap = 0; }
    }
  }
  h.snap -= dt;
  if (h.snap <= 0 && !(S.ff && now() - h.sent < 66)) { h.sent = now(); h.snap = S.ph === 1 ? 1 / 15 : .5; Net.set({ W: encode() }); }
  if (S.ph === 2 && now() - h.end > 9000) { isHost = false; Net.set({ W: null }); }
}

function stepZ(dt) {
  for (const z of [...S.z.values()]) {
    const Z = ZT[z.ty], ally = z.ty === 3; z.cd -= dt; burnTick(z, 1, z.id); if (!S.z.has(z.id)) continue;
    if (ally && (S.t > z.end || S.f[z.o]?.pl)) { S.z.delete(z.id); FX.zdeath(z); continue; } if (z.stun > S.t) continue;
    z.ai -= dt;
    if (z.ai <= 0) {
      z.ai = rnd(.35, .6); let b = null, bd = z.ty === 2 ? 40 : 11;
      for (const f of S.f) { if (f.pl || mate(f.i, z.o) || (!ally && CH[f.ch].pas === 'friend' && !(f.rev > S.t))) continue; const d = hyp(f.x - z.x, f.z - z.z); if (d < bd && canSee(z, f)) { bd = d; b = f; } }
      if (ally) for (const q of S.z.values()) { if (q.ty === 3) continue; const d = hyp(q.x - z.x, q.z - z.z) + 3; if (d < bd) { bd = d; b = q; } }
      z.tg = b;
      if (b) [z.wx, z.wz] = bd < 3.5 && sight(z.x, z.z, b.x, b.z) ? [b.x, b.z] : pathStep(z.x, z.z, b.x, b.z);
      else if (ally) { const o = S.f[z.o]; [z.wx, z.wz] = hyp(o.x - z.x, o.z - z.z) > 3 ? pathStep(z.x, z.z, o.x, o.z) : [z.x, z.z]; }
      else if (hyp(z.x, z.z) > zoneR(S.t) - 3) [z.wx, z.wz] = pathStep(z.x, z.z, 0, 0);
      else if (Math.random() < .3) { z.wx = z.x + rnd(-4, 4); z.wz = z.z + rnd(-4, 4); }
    }
    const t = z.tg && !z.tg.pl && (z.tg.id === undefined || S.z.has(z.tg.id)) ? z.tg : null, d = t ? hyp(t.x - z.x, t.z - z.z) : 99, reach = Z.r + F_R + .35 + (t?.ty === 2 ? .7 : 0);
    if (t && d < reach) {
      z.a = Math.atan2(t.x - z.x, t.z - z.z);
      if (z.cd <= 0) { z.cd = Z.cd; if (z.ty === 2) { ev(['x', r10(z.x), r10(z.z), 32, 1]); for (const f of S.f) if (!f.pl && hyp(f.x - z.x, f.z - z.z) < 3.4) hurt(0, f.i, Z.d, -2); } else if (t.id !== undefined) hurt(1, t.id, Z.d, z.o); else hurt(0, t.i, Z.d, ally ? z.o : -2); }
    } else {
      const dx = z.wx - z.x, dz = z.wz - z.z, l = hyp(dx, dz);
      if (l > .15) { z.a = Math.atan2(dx, dz); const s = Z.spd * (t || ally ? 1 : .4) * (z.slow > S.t ? .5 : 1) * dt / l; slide(z, dx * s, dz * s, Math.min(Z.r, .9)); }
    }
    for (const o of S.z.values()) if (o !== z) { const dx = z.x - o.x, dz = z.z - o.z, l = hyp(dx, dz), m = Z.r + ZT[o.ty].r; if (l < m && l > .01) slide(z, dx / l * (m - l) * .3, dz / l * (m - l) * .3, Math.min(Z.r, .9)); }
  }
}

function nearest(f, list, max, ok) { let b = null, bd = max; for (const o of list) { if (o === f || (ok && !ok(o))) continue; const d = hyp(o.x - f.x, o.z - f.z); if (d < bd) { bd = d; b = o; } } return b && { o: b, d: bd }; }
function botStep(f, dt) {
  const ai = f.ai, c = CH[f.ch], w = c.atk; ai.t -= dt; ai.sh = (ai.sh || 0) - dt;
  if (ai.t <= 0) {
    ai.t = rnd(.22, .42);
    const pal = S.md > 1 ? nearest(f, S.f, 99, o => !o.pl && mate(o.i, f.i)) : null, e = nearest(f, S.f, 17, o => !o.pl && !mate(o.i, f.i) && canSee(f, o)), pk = nearest(f, S.p.values(), 12), z = nearest(f, foeZ(f), Math.min(w.rg, 7)), low = f.hp < maxHp(f) * .35;
    const cr = nearest(f, M.crates.map((q, i) => ({ x: q[0], z: q[1], i })), 22, o => M.alive[o.i] && hyp(o.x, o.z) < zoneR(S.t + 8));
    ai.e = e; ai.z = z; ai.cr = cr; let gx, gz, direct = false; const zr = zoneR(S.t + 5);
    if (Math.random() < .2) ai.side = Math.random() < .5 ? 1 : -1;
    if (hyp(f.x, f.z) > zr - 1.5) { gx = f.x * .3; gz = f.z * .3; }
    else if (low && e && e.d < w.rg + 5) { gx = f.x + (f.x - e.o.x) / e.d * 7; gz = f.z + (f.z - e.o.z) / e.d * 7; const L = hyp(gx, gz); if (L > zr - 2) { const k = Math.max(0, zr - 2) / L; gx *= k; gz *= k; } }
    else if (pk && hyp(pk.o.x, pk.o.z) < zr) { gx = pk.o.x; gz = pk.o.z; }
    else if (e && (S.t > 14 || e.d < 6) && e.d < 15) {
      if (e.d > w.rg * .7 || !(w.lob || sight(f.x, f.z, e.o.x, e.o.z))) { gx = e.o.x; gz = e.o.z; }
      else { const s = ai.side || 1; gx = f.x - (e.o.z - f.z) / e.d * 3 * s; gz = f.z + (e.o.x - f.x) / e.d * 3 * s; direct = true; }
    } else if (S.story && f.i && S.f[0] && !S.f[0].pl) { gx = S.f[0].x; gz = S.f[0].z; } // na história os inimigos vão atrás do herói
    else if (pal && pal.d > 7) { gx = pal.o.x; gz = pal.o.z; }
    else if (cr && !S.story) { if (cr.d > Math.min(w.rg * .7, 7)) { gx = cr.o.x; gz = cr.o.z; } else { gx = f.x; gz = f.z; } }
    else { if (!ai.g || hyp(ai.g[0] - f.x, ai.g[1] - f.z) < 3 || hyp(...ai.g) > zr - 3 || Math.random() < .03) { const a = rnd(TAU), r = rnd(Math.max(0, zr * .6)); ai.g = [clamp(Math.sin(a) * r, -30, 30), clamp(Math.cos(a) * r, -30, 30)]; } [gx, gz] = ai.g; }
    [ai.x, ai.y] = direct ? [gx, gz] : pathStep(f.x, f.z, gx, gz);
  }
  const cf = f.conf > S.t ? -1 : 1, dx = (ai.x - f.x) * cf, dz = (ai.y - f.z) * cf, l = hyp(dx, dz);
  if (l > .2) { const s = speed(f) * .9 * dt / l; if (!slide(f, dx * s, dz * s, F_R)) ai.side = -(ai.side || 1); if (!(now() - f.shot < 300)) f.a += angDiff(f.a, Math.atan2(dx, dz)) * Math.min(1, dt * 12); }
  if (ai.sh > 0 || f.cd > 0) return;
  let t = null, sup = false; const { e, z, cr } = ai;
  if (e && !e.o.pl && (w.lob || sight(f.x, f.z, e.o.x, e.o.z))) { const d = hyp(e.o.x - f.x, e.o.z - f.z); if (f.sup >= 100 && d < c.sp.rg * .85) { sup = true; t = e.o; } else if (d < w.rg * .95 + .3) t = e.o; }
  if (!t && c.sp.fx === 'heal' && f.sup >= 100 && f.hp < maxHp(f) * .4) { sup = true; t = { x: f.x, z: f.z + 1 }; }
  if (c.sp.fx === 'veil' && f.sup >= 100 && S.t - f.hurt < .25) { sup = true; t ||= { x: f.x, z: f.z + 1 }; } // apanhou: some
  if (!t && z && S.z.has(z.o.id) && sight(f.x, f.z, z.o.x, z.o.z)) t = z.o;
  if (!t && cr && M.alive[cr.o.i] && f.ammo > 1.5 && hyp(cr.o.x - f.x, cr.o.z - f.z) < w.rg * .9 && (w.lob || sight(f.x, f.z, cr.o.x, cr.o.z))) t = cr.o;
  if (!t || (!sup && f.ammo < 1)) return;
  const d = hyp(t.x - f.x, t.z - f.z), a = Math.atan2(t.x - f.x, t.z - f.z) + rnd(-.2, .2);
  if (tryFire(f, sup, a, d)) { f.a = a; ai.sh = rnd(.5, 1.5) * clamp(c.re / c.vig / 1.3, .45, 1.2) * (S.story && f.i ? .6 : 1); }
}

// ---------- Rede por quadro ----------
let hostSeen = 0, seenKey = '';
function netStep() { // escolhe o retrato vigente, assume o host se ele sumiu
  const ps = Net.peers(); let best = null;
  if (Net.mode === 'ws') { // quem comanda é o servidor
    const W = Net.room?.W, key = W && W.ep + ':' + W.tk;
    if (W && key !== seenKey) { seenKey = key; hostSeen = now(); try { decode(W); } catch (e) { console.warn('retrato inválido', e); } }
    if (!Net.up || document.hidden) hostSeen = now(); if (S.ph === 1 && now() - hostSeen > (W ? 8000 : 1500)) { S.ph = 0; Net.cut(); }
    return ps;
  }
  for (const q of ps) { const W = q.p.W; if (q.me || !W || typeof W !== 'object' || !Array.isArray(W.f) || !Array.isArray(W.r) || !Array.isArray(W.z)) continue;
    if (!best || W.ep > best.W.ep || (W.ep === best.W.ep && (W.hs > best.W.hs || (W.hs === best.W.hs && q.peer < best.peer)))) best = { W, peer: q.peer }; }
  if (best) {
    const W = best.W, newer = W.ep > S.ep || (W.ep === S.ep && (W.hs > S.hs || (W.hs === S.hs && (!isHost || best.peer < Net.self))));
    if (newer) {
      if (isHost) { isHost = false; Net.set({ W: null }); }
      const key = best.peer + W.ep + ':' + W.hs + ':' + W.tk;
      if (key !== seenKey) { seenKey = key; hostSeen = now(); try { decode(W); } catch (e) { console.warn('retrato inválido', e); } }
    }
  }
  if (!Net.up) hostSeen = now(); // sem internet: não assume a partida, espera voltar
  if (!isHost && S.ph === 1 && S.me >= 0 && Net.code) {
    const alive = ps.filter(q => q.me || S.r.some(r => r[0] === q.peer)).filter(q => q.peer !== best?.peer).map(q => q.peer).sort();
    if (now() - hostSeen > 2500 + alive.indexOf(Net.self) * 1500) {
      isHost = true; S.hs++; evId = lastEv + 1000; nid = 1e5 * S.hs + 1; hostT = { snap: 0, spawn: 2, boss: S.t > BOSS_AT ? 1 : 0 };
      for (const f of S.f) { f.act = now() + 1500; if (f.pl === 99) f.back = Math.max(f.back, S.t + 1); const q = ps.find(p => p.peer === f.peer); f.qn = Math.max(0, ...(q?.p.q || []).map(s => s[0])); f.ai = { t: 0 }; }
      for (const f of S.f) if (f.burn) f.burn = { end: S.t + 1, by: -2, next: S.t + .5 };
      S.d.forEach(d => { d.by = -2; d.d = 260; d.next = S.t + .5; });
      for (const z of S.z.values()) { z.wx = z.x; z.wz = z.z; }
      FX.toast('O host caiu. Este aparelho assumiu a partida!');
    }
  }
  return ps;
}
function clientStep(dt) {
  for (const f of S.f) { if (f.i === S.me && !f.bot) continue; const far = hyp(f.tx - f.x, f.tz - f.z) > 6, k = far ? 1 : Math.min(1, dt * 14); f.x = lerp(f.x, f.tx, k); f.z = lerp(f.z, f.tz, k); f.a += angDiff(f.a, f.ta) * k; if (f.dash) { f.dash.t -= dt; if (f.dash.t <= 0) f.dash = null; } }
  for (const z of S.z.values()) { const k = Math.min(1, dt * 9), dx = z.tx - z.x, dz = z.tz - z.z; if (hyp(dx, dz) > .12) z.a += angDiff(z.a, Math.atan2(dx, dz)) * k; z.x += dx * k; z.z += dz * k; }
}

// ---------- Mira ----------
// Três modos com as mesmas regras de alcance, dano e recarga: só muda quem escolhe a direção.
// auto: o alvo válido mais próximo. hyb: a pessoa aponta e recebe uma ajuda limitada. man: exatamente onde a pessoa apontou.
const leadTo = (f, o, w, d) => { const l = w.lob ? 0 : d / (w.sp || 99) * .6; return Math.atan2(o.x + (o.vx || 0) * l - f.x, o.z + (o.vz || 0) * l - f.z); };
const targets = f => S.f.filter(o => !o.pl && !mate(o.i, f.i) && !ghost(o) && canSee(f, o)), reach = w => Math.min(w.rg * 1.12, w.rg + .8); // a folga é o corpo do alvo
function autoAim(f, sup) { // prioridade: lutador, depois horda, depois caixão; sempre à vista e no alcance
  const w = sup ? CH[f.ch].sp : CH[f.ch].atk, rg = reach(w), ok = o => w.lob || sight(f.x, f.z, o.x, o.z);
  const t = nearest(f, targets(f), rg, ok) || nearest(f, foeZ(f), rg, ok) || nearest(f, M.crates.map((c, i) => ({ x: c[0], z: c[1], i })), rg, o => M.alive[o.i] && ok(o));
  if (!t) return { a: f.a, dist: w.rg * .7 }; return { a: leadTo(f, t.o, w, t.d), dist: t.d, o: t.o };
}
function assist(f, sup, A, pow) { // encosta a mira em quem já está quase nela; pow 0 desliga
  const w = sup ? CH[f.ch].sp : CH[f.ch].atk, lob = w.lob, X = f.x + Math.sin(A.a) * A.dist, Z = f.z + Math.cos(A.a) * A.dist; let best = null, bk = 1; if (!pow) return A;
  for (const o of [...targets(f), ...foeZ(f)]) { const d = hyp(o.x - f.x, o.z - f.z); if (d > reach(w) || d < .3) continue; const L = leadTo(f, o, w, d), da = Math.abs(Math.atan2(Math.sin(L - A.a), Math.cos(L - A.a))), k = lob ? hyp(o.x - X, o.z - Z) / (1.5 * pow) : da / (Math.min(.3, .1 + .7 / d) * pow); if (k < bk && (lob || sight(f.x, f.z, o.x, o.z))) { bk = k; best = { L, d }; } }
  return best ? { a: best.L, dist: lob ? best.d : A.dist } : A;
}
function aimFor(mode, f, sup, A, pow) { if (mode === 'auto') { const T = autoAim(f, sup); return T.o ? T : A; } return mode === 'hyb' ? assist(f, sup, A, pow) : A; }
const tapAim = (mode, f, sup) => mode === 'man' ? { a: f.a, dist: (sup ? CH[f.ch].sp : CH[f.ch].atk).rg * .7 } : autoAim(f, sup); // toque sem arrastar
