'use strict';
// ---------- Progresso: troféus, níveis e visuais. Sem conta, fica neste aparelho; com conta, vale o que está na nuvem. ----------
const Prog = (() => {
  const KEY = 'zr-prog', LV = n => 30 * n * (n + 1); // experiência total para chegar ao nível n+1
  const SKINS = [{ n: 'Original', lv: 1, c: '#9aa3ab' }, { n: 'Sangue frio', lv: 2, c: '#3fa7d6' }, { n: 'Ouro velho', lv: 4, c: '#ffc629' }, { n: 'Assombrado', lv: 7, c: '#b07cff' }];
  const read = s => { const d = { tro: 0, win: 0, games: 0, kills: 0, ch: {} }; if (s && typeof s === 'object') { for (const k of ['tro', 'win', 'games', 'kills']) d[k] = Math.max(0, s[k] | 0); if (s.ch && typeof s.ch === 'object') for (const c of CH) { const q = s.ch[c.short]; if (q) d.ch[c.short] = { x: Math.max(0, q.x | 0), s: clamp(q.s | 0, 0, 3), w: Math.max(0, q.w | 0) }; } } return d; };
  let local = read(null), d, conta = false; try { local = read(JSON.parse(localStorage.getItem(KEY))); } catch (e) {} d = local;
  const save = () => { if (!conta) try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const of = i => d.ch[CH[i].short] ||= { x: 0, s: 0, w: 0 };
  const level = i => { let n = 1; const x = of(i).x; while (x >= LV(n)) n++; return n; };
  const part = i => { const n = level(i), a = LV(n - 1); return (of(i).x - a) / (LV(n) - a); };
  const skin = i => { const s = of(i).s; return level(i) >= SKINS[s].lv ? s : 0; };
  let done = 0;
  return { SKINS, get d() { return d; }, get local() { return local; }, get conta() { return conta; }, use(p) { conta = !!p; d = p ? read(p) : local; }, level, part, skin, left: i => LV(level(i)) - of(i).x,
    choose(i, s) { if (level(i) < SKINS[s].lv) return false; of(i).s = s; save(); if (conta) Conta.skin(CH[i].short, s); return true; },
    award(f, ep, md, pl) { // uma vez por partida; devolve o texto do prêmio
      if (conta || done === ep) return null; done = ep; const a = level(f.ch), r = premio(f.ki, md, pl), t = Math.max(-d.tro, r.t), x = r.x;
      d.tro += t; d.games++; d.kills += f.ki; const q = of(f.ch); q.x += x; if (pl === 1) { d.win++; q.w++; } save(); const b = level(f.ch), nv = SKINS.find(s => s.lv > a && s.lv <= b);
      return { t, x, up: b > a ? b : 0, skin: nv?.n };
    } };
})();
