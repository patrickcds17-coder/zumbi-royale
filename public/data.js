'use strict';
// ---------- Utilidades e dados do jogo ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const hyp = Math.hypot;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const BRAIN_HP = 400, BRAIN_DMG = .1, F_R = .62;

/* Ataque: n projéteis, spread (rad), sp velocidade, rg alcance, d dano, r raio, gap intervalo na rajada,
   pierce atravessa, lob voa por cima de paredes, ex explode com raio, pud deixa poça, fx efeito do super,
   arc golpe corpo a corpo em arco (rad), combo 3º golpe gira, step avança ao bater, back volta como bumerangue,
   scat espalha em volta do alvo, burn queima (s), slow deixa lento (s), stun atordoa (s)
   Lutador: vig vigor (recupera vida e munição), pas dom passivo, gift texto do dom */
const CH = [
  { name: 'Zé Miolo', short: 'Zé', kind: 'Zumbi', role: 'Escopeta de ossos', sup: 'Chama a turma: 3 zumbis aliados', gift: 'Um dos nossos: a horda só ataca se ele atirar', pas: 'friend', color: '#7ed957', hp: 5750, spd: 6, vig: 1, re: 1.5, cd: .45,
    atk: { n: 5, spread: .62, sp: 19, rg: 8, d: 460, r: .3, vis: 'bone' },
    sp: { fx: 'summon', rg: 9, d: 0, r: 2.4, bc: 3 } },
  { name: 'Sir Flechado', short: 'Flechado', kind: 'Esqueleto', role: 'Combo de espada: o 3º golpe gira', sup: 'Pião de aço: gira cortando tudo', gift: 'Teimoso: revive uma vez por partida', pas: 'revive', color: '#4aa3ff', hp: 3500, spd: 6.3, vig: 1.1, re: 1.05, cd: .32,
    atk: { arc: 2.1, combo: 1, n: 1, rg: 3.6, d: 800, r: .4, step: 1, vis: 'slash' },
    sp: { fx: 'spin', t: 2.4, rg: 4, d: 490, r: 3.1, bc: 1 } },
  { name: 'Barão Rubro', short: 'Barão', kind: 'Esqueleto', role: 'Onda de corte que atravessa', sup: 'Muralha: escudo de 3 s que empurra', gift: 'Armadura: recebe 15% menos dano', pas: 'armor', color: '#e0364f', hp: 5500, spd: 5.5, vig: .8, re: 1.35, cd: .55,
    atk: { n: 1, spread: 0, sp: 16, rg: 7.5, d: 1060, r: .95, pierce: 1, vis: 'crescent' },
    sp: { fx: 'guard', t: 3, rg: 4.2, d: 750, r: 4.2, stun: .5, knock: 3.5, bc: 1 } },
  { name: 'Cutelo', short: 'Cutelo', kind: 'Esqueleto', role: 'Cutelada brutal com avanço', sup: 'Cutelo bumerangue: vai e volta', gift: 'Fúria: bate 30% mais forte com pouca vida', pas: 'rage', color: '#ff9a2f', hp: 5000, spd: 5.9, vig: .85, re: 1.6, cd: .6,
    atk: { arc: 1.5, n: 1, rg: 3.7, d: 1250, r: .4, step: 2, vis: 'slash' },
    sp: { n: 1, spread: 0, sp: 17, rg: 11, d: 1050, r: 1.1, pierce: 1, back: 1, vis: 'cleaver' } },
  { name: 'Sombra', short: 'Sombra', kind: 'Esqueleto', role: 'Flecha certeira de longe', sup: 'Chuva de flechas numa área', gift: 'Pé de mato: corre mais nos arbustos', pas: 'bush', color: '#35c9a5', hp: 3100, spd: 6.2, vig: 1.1, re: 1.5, cd: .45,
    atk: { n: 1, spread: 0, sp: 29, rg: 14, d: 1040, r: .38, vis: 'arrow' },
    sp: { n: 12, spread: 0, sp: 24, rg: 14, d: 520, r: .3, lob: 1, ex: 1.5, scat: 3, gap: .1, vis: 'arrow' } },
  { name: 'Mestre Brasa', short: 'Brasa', kind: 'Zumbi', role: 'Martelo que deixa fogo no chão', sup: 'Investida: corre deixando rastro de fogo', gift: 'Incendiário: os golpes queimam o alvo', pas: 'burn', color: '#ff6a1f', hp: 5900, spd: 5.6, vig: .9, re: 1.8, cd: .6,
    atk: { arc: 1.9, n: 1, rg: 3.8, d: 1180, r: .4, step: .8, burn: 2, pud: { r: 1.5, t: 2, d: 270, at: 2.6 }, vis: 'hammer' },
    sp: { fx: 'dash', low: 1, trail: 1, rg: 11, d: 1240, r: 2.8, burn: 3, bc: 0 } },
  { name: 'Breu', short: 'Breu', kind: 'Macaco', role: 'Socos relâmpago com avanço', sup: 'Sumiço: salta e fica invisível', gift: 'Quatro patas: o mais veloz de todos', pas: 'fast', color: '#7b6cff', hp: 5300, spd: 7, vig: 1.3, re: .85, cd: .22,
    atk: { arc: 1.7, n: 1, rg: 3.3, d: 1010, r: .4, step: 1.5, vis: 'punch' },
    sp: { fx: 'vanish', dash: 1, t: 4, rg: 9, d: 0, r: 1.6, bc: 1 } },
  { name: 'Rubi Berro', short: 'Rubi', kind: 'Zumbi', role: 'Grito em ondas que deixa lento', sup: 'Berrão: atordoa todos em volta', gift: 'Fã-clube: cura 15% do dano que causa', pas: 'leech', color: '#ff4f9a', hp: 3400, spd: 5.9, vig: 1, re: 1.45, cd: .5,
    atk: { n: 3, spread: .5, sp: 15, rg: 7.5, d: 420, r: .5, pierce: 1, slow: 1.2, vis: 'wave' },
    sp: { fx: 'slam', rg: 6, d: 1060, r: 6, stun: 1.6, bc: 2 } },
  { name: 'Bia Faísca', short: 'Bia', vig: 1.1, gift: 'Mochila cheia: recarrega mais rápido', kind: 'Sobrevivente', role: 'Rajada de pregos', sup: 'Chuva de pregos: 12 tiros longos', color: '#ff7a3d', hp: 2850, spd: 5.9, re: 1.4, cd: .5,
    atk: { n: 5, spread: .05, sp: 24, rg: 14, d: 240, r: .24, gap: .07, vis: 'nail' },
    sp: { n: 12, spread: .14, sp: 28, rg: 17, d: 270, r: .3, gap: .05, pierce: 1, vis: 'nail' } },
  { name: 'Tonhão', short: 'Tonhão', vig: 0.9, gift: 'Casca grossa: a maior vida do jogo', kind: 'Zumbi', fist: 1, role: 'Soco pesado de perto', sup: 'Pisão: dano e atordoa em volta', color: '#4fb8c9', hp: 6050, spd: 5.9, re: 1.1, cd: .35,
    atk: { n: 3, spread: .7, sp: 17, rg: 4.6, d: 440, r: .65, pierce: 1, vis: 'fist' },
    sp: { fx: 'slam', rg: 5, d: 1340, r: 5 } },
  { name: 'Gosma', short: 'Gosma', vig: 1, gift: 'Ácido fica no chão e queima quem pisa', kind: 'Zumbi', role: 'Arremessa ácido por cima do muro', sup: 'Pântano: poça gigante', color: '#c9e335', hp: 3150, spd: 5.8, re: 1.7, cd: .55,
    atk: { n: 1, spread: 0, sp: 15, rg: 12, d: 600, r: .45, lob: 1, ex: 2.1, pud: { r: 1.9, t: 2.5, d: 260 }, vis: 'goo' },
    sp: { n: 1, spread: 0, sp: 15, rg: 13, d: 880, r: .8, lob: 1, ex: 3.8, pud: { r: 3.8, t: 6, d: 410 }, vis: 'goo' } },
  { name: 'Dona Cida', short: 'Cida', vig: 1.15, gift: 'Saúde de ferro: recupera vida depressa', kind: 'Sobrevivente', role: 'Frigideira que atravessa', sup: 'Canja da vovó: cura e queima em volta', color: '#ff6fa5', hp: 3350, spd: 5.9, re: 1.5, cd: .5,
    atk: { n: 1, spread: 0, sp: 17, rg: 11, d: 870, r: .75, pierce: 1, vis: 'pan' },
    sp: { fx: 'heal', rg: 4.5, d: 720, r: 4.5, heal: 2000 } },
  { name: 'Pipoco', short: 'Pipoco', vig: 0.9, gift: 'Olho de abóbora: o tiro mais longo', kind: 'Esqueleto', role: 'Tiro único de longe', sup: 'Foguete de abóbora: explosão enorme', color: '#ffc629', hp: 2850, spd: 6.0, re: 1.9, cd: .6,
    atk: { n: 1, spread: 0, sp: 32, rg: 16, d: 1350, r: .38, vis: 'candy' },
    sp: { n: 1, spread: 0, sp: 22, rg: 20, d: 2150, r: .6, ex: 3.4, vis: 'pumpkin' } },
  { name: 'Cyclo', short: 'Cyclo', title: 'O Olho da Morte', vig: 1, kind: 'Zumbi', role: 'Laser ocular: acerta na hora, em linha reta', sup: 'Visão destruidora: laser que atravessa todos', gift: 'Olho clínico: de longe, dói até 35% mais', pas: 'sniper', color: '#ff3b4e', hp: 3350, spd: 5.9, re: 1.4, cd: .45,
    atk: { beam: 1, n: 1, rg: 13.5, d: 980, r: .32, wait: .1, vis: 'laser' },
    sp: { beam: 5, pierce: 1, hold: 1, rg: 19, d: 510, r: .75, wait: .4, vis: 'laser' } },
  { name: 'Medusa', short: 'Medusa', title: 'A Rainha dos Cabelos', vig: 1.05, kind: 'Zumbi', role: 'Chicote de cabelo com alcance de sobra', sup: 'Furacão: gira, corta e puxa os inimigos', gift: 'Cabelo vivo: cada chicotada prende o passo', color: '#b43cff', hp: 4100, spd: 6.2, re: 1.15, cd: .4,
    atk: { arc: 1.7, n: 1, rg: 4.7, d: 780, r: .4, slow: .8, vis: 'whip' },
    sp: { fx: 'spin', t: 2.6, rg: 5, d: 300, r: 4.2, pull: 1.3, bc: 1 } },
  { name: 'Tankz', short: 'Tankz', title: 'O Robô Possuído', vig: .9, kind: 'Robô', role: 'Soco mecânico que acerta uma área', sup: 'Terremoto: salta, racha o chão e arremessa', gift: 'Blindagem: 15% menos dano e ninguém o empurra', pas: 'heavy', color: '#ff9d2e', hp: 5400, spd: 5.55, re: 1.3, cd: .5,
    atk: { arc: 2, smash: 1.9, n: 1, rg: 4.5, d: 1080, r: .4, knock: .5, vis: 'mech' },
    sp: { fx: 'dash', dash: 1, rg: 7, d: 1200, r: 4.8, knock: 5, bc: 4 } },
  { name: 'Zombryer', short: 'Zombryer', title: 'O Azarão Divertido', vig: 1.05, kind: 'Zumbi', role: 'Tropeça e joga tijolo, lata ou tábua', sup: 'Sorte grande: cai e atordoa todos em volta', gift: 'Azar sempre: cura, corre ou confunde. Com pouca vida, ganha escudo', pas: 'luck', color: '#a6e22e', hp: 4000, spd: 5.8, re: 1.4, cd: .5,
    atk: { n: 1, spread: 0, sp: 18, rg: 10, d: 890, r: .45, step: .7, vis: 'brick', rand: [{ vis: 'brick', d: 990, stun: .25 }, { vis: 'can', sp: 25, rg: 12, d: 770, r: .35, ex: 1.6 }, { vis: 'plank', d: 820, r: .8, pierce: 1 }] },
    sp: { fx: 'luck', t: .75, rg: 4.8, d: 990, r: 4.8, stun: 1.2, bc: 0 } },
  // chg: acertos do ataque básico para encher o super; véu: t intangível, wait preparo do raio, rg alcance do raio, r raio do impacto, d dano; snd: sons próprios
  { name: 'Cinira', short: 'Cinira', title: 'A Bruxa Queimada', vig: 1, kind: 'Zumbi', role: 'Feitiço Carbonizado, em linha reta', sup: 'Véu Espectral: fica intocável e chama um raio', gift: 'Rancor: 5 acertos enchem o super', chg: 5, snd: 'w', color: '#a45cff', hp: 3900, spd: 6, re: 1.5, cd: .45,
    atk: { n: 1, spread: 0, sp: 23, rg: 12.5, d: 1100, r: .6, vis: 'spell' },
    sp: { fx: 'veil', t: 1.1, wait: .65, rg: 10, d: 1600, r: 2.2 } },
];
for (const c of CH) c.atk.rand = c.atk.rand?.map(o => ({ ...c.atk, rand: null, ...o }));
// corpo maior é mais fácil de acertar; corpo menor escapa mais
[1, .85, 1.15, 1.05, .95, 1.3, 1, .85, .9, 1.35, 1.25, .8, .9, .95, .95, 1.4, .95, .85].forEach((v, i) => CH[i].sz = v);
const SUPER_NEED = 3600;              // dano causado para encher o super
const BOTS = ['Mordida', 'Tripinha', 'Cadavérico', 'Sepulcro', 'Dedinho', 'Vovô Pó', 'Catacumba', 'Lázaro', 'Verminho', 'Caveirinha', 'Múmio', 'Fedorento', 'Defuntão', 'Ossada'];
const ZT = [ // zumbis da horda: 0 comum, 1 corredor, 2 gigante
  { hp: 1100, spd: 2.7, d: 270, r: .55, cd: 1 },
  { hp: 650, spd: 4.7, d: 190, r: .45, cd: .8 },
  { hp: 9000, spd: 2.5, d: 1050, r: 1.2, cd: 1.5 },
];
ZT.push({ hp: 950, spd: 5, d: 270, r: .55, cd: .8 }); // 3: aliado do Zé, some depois de um tempo
const CMAX = CH.length - 1, ALLY_T = 14;
const BOSS_AT = 45, CRATE_HP = 2400;

// raio da área segura em função do tempo (s)
function zoneR(t) {
  if (t < 20) return 47;
  if (t < 80) return lerp(47, 20, (t - 20) / 60);
  if (t < 95) return 20;
  if (t < 140) return lerp(20, 6, (t - 95) / 45);
  if (t < 155) return 6;
  return Math.max(0, lerp(6, 0, (t - 155) / 20));
}

// ---------- Mapa ----------
const N = 32, T = 2, HALF = N * T / 2;
const c2w = i => (i + .5) * T - HALF, w2c = x => Math.floor((x + HALF) / T);
const MAPS = [
  { name: 'Cemitério', fog: '#38424a', gnd: '#434a2b', sky: '#b9c8e6', sun: '#ffe6c4', mini: ['', '#23252c', '#3f5a24', '#9ad63a'] },
  { name: 'Hospital', fog: '#3a4a50', gnd: '#2e383b', sky: '#d3ecf2', sun: '#f1fbff', mini: ['', '#26343a', '#2f7f6d', '#c6e23a'] },
  { name: 'Shopping', fog: '#4a3f52', gnd: '#322a38', sky: '#e6d4f2', sun: '#ffe9cf', mini: ['', '#3a2a44', '#3f8a3a', '#4fc3e8'] },
  { name: 'Esgoto', fog: '#26332c', gnd: '#1c2621', sky: '#a9c8b0', sun: '#e9ffd0', mini: ['', '#1b221e', '#55534a', '#7fae2a'] },
];
// Prêmio de uma partida, usado pelo aparelho (sem conta) e pelo servidor (com conta).
const PTS = { 1: [10, 8, 6, 4, 2, 0, -1, -2, -3, -4], 2: [9, 6, 2, -1, -3], 3: [9, 4, -1, -3] };
const premio = (ki, md, pl) => { const P = PTS[md] || PTS[1], n = P.length; return { t: P[pl - 1] ?? -4, x: Math.max(0, 12 + ki * 8 + Math.round((n - pl) / (n - 1) * 30) + (pl === 1 ? 20 : 0)) }; };
const MODES = [0, { name: 'Cada um por si', n: 10, one: 'jogador' }, { name: 'Duplas', n: 10, one: 'dupla' }, { name: 'Trios', n: 12, one: 'trio' }];
const M = { seed: -1, map: 0, size: 1, g: new Uint8Array(N * N), crate: new Int16Array(N * N), crates: [], alive: [], spawns: [] };
const FLOOR = 0, WALL = 1, BUSH = 2, SWAMP = 3;

function genMap(seed, map = 0, size = 1) {
  const R = rng(seed), g = M.g; g.fill(0); M.seed = seed; M.map = map; M.size = size; M.crate.fill(-1); M.crates = [];
  const ri = (a, b) => a + Math.floor(R() * (b - a));
  const put = (x, y, v) => { // simetria de 4 lados: justo para todos
    for (let k = 0; k < 4; k++) { if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = v; [x, y] = [N - 1 - y, x]; }
  };
  const rect = (x, y, w, h, v, p = 1) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (R() < p) put(x + i, y + j, v); };
  if (map === 1) { // hospital: quartos com portas e corredores largos
    for (const [X, Y] of [[2, 2], [9, 3], [2, 9], [9, 9]]) {
      const w = ri(4, 6), h = ri(4, 6), d = ri(0, 4), d2 = (d + 2) % 4, m = ri(1, w - 2), n = ri(1, h - 2);
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
        const s = j === 0 ? 0 : i === w - 1 ? 1 : j === h - 1 ? 2 : i === 0 ? 3 : -1; if (s < 0) continue;
        const q = s & 1 ? j - n : i - m; if ((s === d || s === d2) && q >= 0 && q < 2) continue; if (R() < .1) continue; put(X + i, Y + j, WALL);
      }
      if (R() < .8) rect(X + 1, Y + 1, 2, ri(1, 3), BUSH);
    }
    for (let k = 0; k < 4; k++) rect(ri(0, 15), ri(0, 15), ri(2, 4), 1, BUSH, .9);
    rect(ri(5, 9), ri(5, 8), 2, 2, SWAMP, .85);
  } else if (map === 2) { // shopping: fileiras de lojas, canteiros e chafariz
    const y0 = ri(2, 4); for (let r = 0; r < 4; r++) { const y = y0 + r * 3, x = ri(1, 4); for (let k = 0; k < 3; k++) { const X = x + k * 5, L = ri(2, 4); if (X > 14 || R() < .12) continue; if (r === 3 && k === 2) continue; rect(X, y, L, R() < .3 ? 2 : 1, WALL); if (R() < .5) rect(X, y + 1, L, 1, BUSH, .9); } }
    for (let k = 0; k < 4; k++) rect(ri(0, 14), ri(0, 15), ri(1, 3), ri(2, 4), BUSH, .95);
    rect(12, 12, 2, 2, SWAMP); g[13 * N + 13] = 0; put(13, 13, FLOOR); rect(ri(5, 8), ri(5, 8), 2, 2, SWAMP);
  } else if (map === 3) { // esgoto: canais compridos com passagens e blocos de tijolo
    for (const y of [ri(4, 6), ri(9, 12)]) { const gap = ri(3, 7), gap2 = gap + ri(4, 6); for (let x = 1; x < 15; x++) if (Math.abs(x - gap) > 1 && Math.abs(x - gap2) > 1) { put(x, y, SWAMP); if (R() < .25) put(x, y + 1, SWAMP); } }
    for (let k = 0; k < 9; k++) { const hz = R() < .5, L = ri(2, 4); rect(ri(1, 14), ri(1, 14), hz ? L : 1, hz ? 1 : L, WALL); }
    for (let k = 0; k < 3; k++) rect(ri(1, 13), ri(1, 13), 2, 2, WALL);
    for (let k = 0; k < 8; k++) rect(ri(0, 14), ri(0, 15), ri(2, 4), ri(1, 3), BUSH, .9);
  } else {
  for (let k = 0; k < 8; k++) { const x = ri(0, 14), y = ri(0, 15), w = ri(2, 4), h = ri(1, 4); for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (R() > .1) put(x + i, y + j, BUSH); }
  for (let k = 0; k < 2; k++) { const x = ri(3, 12), y = ri(3, 12); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if ((i !== 0 || j) && R() > .1) put(x + i, y + j, SWAMP); }
  for (let k = 0; k < 11; k++) {
    let x = ri(1, 15), y = ri(1, 15); const hz = R() < .5, L = ri(2, 5);
    for (let i = 0; i < L; i++) put(x + (hz ? i : 0), y + (hz ? 0 : i), WALL);
    if (R() < .45) put(x + (hz ? 0 : 1), y + (hz ? 1 : 0), WALL);
  }
  }
  const clear = (cx, cy, r) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (x >= 0 && y >= 0 && x < N && y < N && g[y * N + x] !== BUSH) g[y * N + x] = 0; };
  clear(15, 15, 1); clear(16, 16, 1);
  M.spawns = [];
  const F = MODES[size].n; for (let i = 0; i < F; i++) { const a = (size > 1 ? ((i / size | 0) + .5) * size / F + (i % size - (size - 1) / 2) * .021 : i / F) * TAU + .2, cx = w2c(Math.sin(a) * 26), cy = w2c(Math.cos(a) * 26); clear(cx, cy, 1); g[cy * N + cx] = 0; M.spawns.push([c2w(cx), c2w(cy)]); }
  // fecha bolsões inalcançáveis
  const seen = new Uint8Array(N * N), flood = q => { for (const c of q) seen[c] = 1; while (q.length) { const c = q.pop(), x = c % N, y = c / N | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, n = ny * N + nx; if (nx < 0 || ny < 0 || nx >= N || ny >= N || seen[n] || g[n] === WALL || g[n] === SWAMP) continue; seen[n] = 1; q.push(n); } } };
  flood([15 * N + 15]);
  for (const [X, Z] of M.spawns) { // ninguém nasce trancado: abre caminho até o centro
    let x = w2c(X), y = w2c(Z); const cut = []; while (!seen[y * N + x]) { const c = y * N + x; if (g[c] !== BUSH) g[c] = 0; cut.push(c); if (Math.abs(x - 15) > Math.abs(y - 15)) x += Math.sign(15 - x); else y += Math.sign(15 - y); } if (cut.length) flood(cut);
  }
  for (let i = 0; i < N * N; i++) if (!seen[i] && g[i] !== SWAMP) g[i] = WALL;
  let tries = 0;
  while (M.crates.length < 20 && tries++ < 900) {
    const x = ri(1, N - 1), y = ri(1, N - 1); if (g[y * N + x]) continue;
    let free = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!(g[(y + j) * N + x + i] & 1) && M.crate[(y + j) * N + x + i] < 0) free++;
    if (free < 8 || M.spawns.some(s => hyp(s[0] - c2w(x), s[1] - c2w(y)) < 4)) continue;
    M.crate[y * N + x] = M.crates.length; M.crates.push([c2w(x), c2w(y)]);
  }
  M.alive = M.crates.map(() => 1);
}
const cell = (x, z) => { const i = w2c(x), j = w2c(z); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
const solid = (x, z) => { const c = cell(x, z); return c < 0 || M.g[c] === WALL || M.g[c] === SWAMP || (M.crate[c] >= 0 && M.alive[M.crate[c]] === 1); };
const shotWall = (x, z) => { const c = cell(x, z); return c < 0 || M.g[c] === WALL; };
const inBush = (x, z) => { const c = cell(x, z); return c >= 0 && M.g[c] === BUSH; };
const blocked = (x, z, r) => solid(x - r, z - r) || solid(x + r, z - r) || solid(x - r, z + r) || solid(x + r, z + r);
function slide(o, dx, dz, r) { // move com deslize nas paredes
  let mv = false;
  if (!blocked(o.x + dx, o.z, r)) { o.x += dx; mv = true; }
  if (!blocked(o.x, o.z + dz, r)) { o.z += dz; mv = true; }
  if (blocked(o.x, o.z, r)) { const i = w2c(o.x), j = w2c(o.z); let best = 1e9, bx = o.x, bz = o.z; // destrava
    for (let y = j - 2; y <= j + 2; y++) for (let x = i - 2; x <= i + 2; x++) { const wx = c2w(x), wz = c2w(y), d = hyp(wx - o.x, wz - o.z); if (d < best && !solid(wx, wz)) { best = d; bx = wx; bz = wz; } }
    o.x = lerp(o.x, bx, .25); o.z = lerp(o.z, bz, .25); }
  return mv;
}
function sight(x, z, X, Z) { const d = hyp(X - x, Z - z), n = Math.ceil(d / .7); for (let i = 1; i < n; i++) if (shotWall(lerp(x, X, i / n), lerp(z, Z, i / n))) return false; return true; }
// próximo passo de um caminho (busca em largura a partir do destino)
const _d = new Int16Array(N * N), _q = new Int16Array(N * N);
function pathStep(x, z, X, Z) {
  const s = cell(clamp(x, -HALF + .1, HALF - .1), clamp(z, -HALF + .1, HALF - .1)), e = cell(clamp(X, -HALF + .1, HALF - .1), clamp(Z, -HALF + .1, HALF - .1));
  if (s === e) return [X, Z];
  _d.fill(-1); let h = 0, t = 0; _q[t++] = e; _d[e] = 0;
  while (h < t && _d[s] < 0) { const c = _q[h++], cx = c % N, cy = c / N | 0; for (let k = 0; k < 4; k++) { const nx = cx + (k === 0) - (k === 1), ny = cy + (k === 2) - (k === 3), n = ny * N + nx; if (nx < 0 || ny < 0 || nx >= N || ny >= N || _d[n] >= 0) continue; if (n !== s && solid(c2w(nx), c2w(ny))) continue; _d[n] = _d[c] + 1; _q[t++] = n; } }
  if (_d[s] < 0) return [X, Z];
  const sx = s % N, sy = s / N | 0; let b = _d[s], bx = sx, by = sy;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const nx = sx + i, ny = sy + j; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const v = _d[ny * N + nx]; if (v < 0 || v >= b) continue; if (i && j && (_d[sy * N + nx] < 0 || _d[ny * N + sx] < 0)) continue; b = v; bx = nx; by = ny; }
  return [c2w(bx), c2w(by)];
}
