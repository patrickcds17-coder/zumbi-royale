'use strict';
// ---------- Progresso: troféus, níveis e visuais. Fica guardado neste aparelho. ----------
const Prog = (() => {
  const KEY = 'zr-prog', LV = n => 30 * n * (n + 1); // experiência total para chegar ao nível n+1
  const SKINS = [{ n: 'Original', lv: 1, c: '#9aa3ab' }, { n: 'Sangue frio', lv: 2, c: '#3fa7d6' }, { n: 'Ouro velho', lv: 4, c: '#ffc629' }, { n: 'Assombrado', lv: 7, c: '#b07cff' }];
  const PTS = { 1: [10, 8, 6, 4, 2, 0, -1, -2, -3, -4], 2: [9, 6, 2, -1, -3], 3: [9, 4, -1, -3] };
  let d = { tro: 0, win: 0, games: 0, kills: 0, ch: {} };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') { for (const k of ['tro', 'win', 'games', 'kills']) d[k] = Math.max(0, s[k] | 0); if (s.ch && typeof s.ch === 'object') for (const c of CH) { const q = s.ch[c.short]; if (q) d.ch[c.short] = { x: Math.max(0, q.x | 0), s: clamp(q.s | 0, 0, 3), w: Math.max(0, q.w | 0) }; } } } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const of = i => d.ch[CH[i].short] ||= { x: 0, s: 0, w: 0 };
  const level = i => { let n = 1; const x = of(i).x; while (x >= LV(n)) n++; return n; };
  const part = i => { const n = level(i), a = LV(n - 1); return (of(i).x - a) / (LV(n) - a); };
  const skin = i => { const s = of(i).s; return level(i) >= SKINS[s].lv ? s : 0; };
  let done = 0;
  return { SKINS, d, level, part, skin, left: i => LV(level(i)) - of(i).x,
    choose(i, s) { if (level(i) < SKINS[s].lv) return false; of(i).s = s; save(); return true; },
    award(f, ep, md, pl) { // uma vez por partida; devolve o texto do prêmio
      if (done === ep) return null; done = ep; const a = level(f.ch), t = Math.max(-d.tro, (PTS[md] || PTS[1])[pl - 1] ?? -4), teams = PTS[md].length, x = 12 + f.ki * 8 + Math.round((teams - pl) / (teams - 1) * 30) + (pl === 1 ? 20 : 0);
      d.tro += t; d.games++; d.kills += f.ki; const q = of(f.ch); q.x += x; if (pl === 1) { d.win++; q.w++; } save(); const b = level(f.ch), nv = SKINS.find(s => s.lv > a && s.lv <= b);
      return { t, x, up: b > a ? b : 0, skin: nv?.n };
    } };
})();
