const test = require('node:test'), assert = require('node:assert'), motor = require('./motor');
for (const md of [1, 2, 3]) for (let mp = 0; mp < 4; mp++) test(`partida inteira: modo ${md}, mapa ${mp}`, () => {
  const j = motor(); j.hostStart([], md, mp); let n = 0;
  while (j.S.ph === 1 && n++ < 20000) { j.passo(); for (const f of j.S.f) assert(isFinite(f.x + f.z + f.hp), 'número inválido'); }
  assert.equal(j.S.ph, 2, 'a partida precisa terminar'); assert.equal(j.S.f.length, j.MODES[md].n);
  assert.equal(j.S.f.filter(f => f.pl === 1).length, md, 'um único time vencedor'); assert(j.S.f.every(f => f.pl >= 1 && f.pl <= j.MODES[md].n / md));
  assert(j.maior() <= 4096, 'retrato maior que 4 KiB: ' + j.maior());
});
const J = motor(), nomes = J.CH.map(c => c.name);
test('são 17 personagens e 4 mapas', () => { assert.equal(nomes.length, 17); assert.equal(J.MAPS.length, 4); });
nomes.forEach((nome, ch) => { for (const sup of [false, true]) test(`${nome}: ${sup ? 'super' : 'ataque'}`, () => {
  const j = motor(); j.hostStart([], 1, 0); const S = j.S; while (S.t < .1) j.passo();
  j.M.g.fill(0); j.M.alive.fill(0); S.z.clear(); S.f.forEach((f, i) => { f.x = f.tx = 20; f.z = f.tz = -24 + i * 5; f.stun = 1e9; f.act = 0; });
  const [f, a] = S.f; Object.assign(f, { ch, x: 0, z: 0, tx: 0, tz: 0, hp: j.CH[ch].hp, sup: 100, ammo: 3, cd: 0, stun: 0 }); a.ch = 0; a.x = a.tx = 0; a.z = a.tz = 2.5; a.hp = 50000;
  assert(j.tryFire(f, sup, 0, 2.5), 'não atirou'); if (sup) assert(f.sup < 100, 'super não foi gasto'); else assert.equal(f.ammo, 2); assert(!j.tryFire(f, sup, 0, 2.5), 'atirou de novo sem recarga');
  f.stun = 1e9; for (let k = 0; k < 40; k++) j.passo();
  if (sup && nome === 'Breu') assert.equal(a.hp, 50000); else assert(a.hp < 50000, 'o alvo não perdeu vida');
}); });
test('ninguém nasce trancado: 1.200 mapas', () => {
  const j = motor(), N = 32, cel = v => Math.floor((v + 32) / 2);
  for (let s = 0; s < 1200; s++) { j.genMap(s * 7919 + 1, s % 4, 1 + s % 3); const g = j.M.g, v = new Uint8Array(N * N), q = [15 * N + 15]; v[q[0]] = 1;
    while (q.length) { const c = q.pop(), x = c % N, y = c / N | 0; for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const n = Y * N + X; if (X < 0 || Y < 0 || X >= N || Y >= N || v[n] || g[n] & 1) continue; v[n] = 1; q.push(n); } }
    for (const [x, z] of j.M.spawns) assert(v[cel(z) * N + cel(x)], `semente ${s}, mapa ${s % 4}`); }
});
