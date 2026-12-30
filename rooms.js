// Salas por WebSocket. Usado pelo server.js e pela função api/ws.js (Vercel).
// O servidor comanda as partidas (partida.js); dos aparelhos só aceita dados da pessoa, posição e tiros.
const { createHash, randomUUID } = require('crypto'), { WebSocketServer } = require('ws'), Partida = require('./partida'), Contas = require('./contas');
const GRACE = 10000, SIZE = [0, 10, 10, 12], A = 'abcdefghjklmnprstuvxz';
// Onde há várias cópias do servidor (Vercel), o código da sala começa com o nome da cópia e o jogo procura por ela.
const INSTANCE = Array.from({ length: 3 }, () => A[Math.random() * A.length | 0]).join('');
const PROXY = !!(process.env.VERCEL || process.env.RENDER), JOINS = +process.env.ZR_JOINS || 60; // entradas por minuto e por endereço
const int = (a, b) => v => Number.isInteger(v) && v >= a && v <= b, nums = (v, n) => Array.isArray(v) && v.length <= n && v.every(Number.isFinite);
// Tudo que um aparelho pode publicar. O que não estiver aqui, ou vier no formato errado, é ignorado.
const OK = {
  n: v => typeof v === 'string' && v.length <= 40, c: int(0, 99), s: int(0, 9), l: int(0, 9999), g: int(0, 5), v: v => v === true || v === false || int(0, 1)(v),
  o: v => Array.isArray(v) && v.length === 2 && int(1, 3)(v[0]) && int(-1, 9)(v[1]), m: v => nums(v, 8) && v.length > 4, q: v => Array.isArray(v) && v.length <= 5 && v.every(s => nums(s, 6) && s.length === 6),
};
const QUIET = new Set(['m', 'q', 't']); // vai só para a partida; os outros aparelhos recebem pelo retrato
const holder = globalThis[Symbol.for('@vercel/request-context')]; // na Vercel, segura a função até o prêmio ser gravado
module.exports = server => {
  // Sala: id -> { ws, p, gone }. O id vem de uma chave secreta do aparelho, então quem cai e volta continua sendo a mesma pessoa.
  const rooms = new Map(), visits = new Map();
  const busy = R => !!R.game, order = R => [...R].sort((a, b) => a[1].p.j - b[1].p.j || (a[0] < b[0] ? -1 : 1));
  // Salas públicas (partida rápida) que ainda esperam gente: [código, pessoas]
  const open = () => [...rooms].filter(([, R]) => R.pub && R.size && R.size < SIZE[R.pub] && !busy(R)).map(([k, R]) => [k, R.size, R.pub]).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const all = (R, s, max = 65536) => { for (const c of R.values()) if (c.ws.readyState === 1 && c.ws.bufferedAmount < max) c.ws.send(s); };
  const start = (R, md, mp) => {
    if (R.game) return; const L = order(R).map(([id, c]) => [id, c.p.n || 'Jogador', c.p.c || 0, c.p.s || 0, c.p.g ?? -1]);
    try { R.game = Partida(L, md, mp, s => all(R, s || '{"W":null}')); R.gid = randomUUID(); R.paid = new Set(); } catch (e) { console.error('partida não começou', e); }
  };
  // Prêmio de quem entrou com conta: uma vez por partida, com a colocação calculada aqui.
  const pay = (R, id, c, pl) => {
    const f = R.game.S.f.find(f => f.peer === id); if (!f || !c.u || R.paid.has(id)) return; R.paid.add(id);
    const S = R.game.S, w = Contas.premiar(R.gid, c.u, { ...R.game.premio(f.ki, S.md, pl), ch: R.game.nome(f.ch), pl, ki: f.ki, md: S.md, mp: S.mp }).then(r => { const o = R.get(id); if (o?.ws.readyState === 1) o.ws.send(JSON.stringify({ pr: r || { erro: 1 } })); });
    c.hold?.(w);
  };
  const settle = R => { for (const [id, c] of R) if (c.u && !R.paid.has(id)) { const f = R.game.S.f.find(f => f.peer === id); if (f && f.pl && f.pl !== 99) pay(R, id, c, f.pl); } };
  const step = () => { for (const [code, R] of rooms) {
    if (R.game) { let on = false; try { on = R.game.passo([...R].map(([peer, c]) => ({ peer, p: c.p }))); settle(R); } catch (e) { console.error('partida interrompida', code, e); all(R, '{"W":null}'); } if (!on) { R.game = null; R.due = 0; } }
    else if (R.pub && R.size) { // sala pública: o servidor conta o tempo
      const t = Date.now(), n = R.size; if (!R.due) { R.last = n; R.due = t + (n > 1 ? 10000 : 25000); } if (n > R.last) R.due = Math.max(t + 7000, Math.min(R.due, t + 12000)); R.last = n; if (n >= SIZE[R.pub]) R.due = Math.min(R.due, t + 1500);
      const s = Math.max(0, Math.ceil((R.due - t) / 1000)); if (s !== R.w) all(R, JSON.stringify({ w: R.w = s })); if (R.due <= t) start(R, R.pub, -1);
    }
  } };
  let clock = null; const tick = () => { if (rooms.size && !clock) clock = setInterval(() => { if (!rooms.size) { clearInterval(clock); clock = null; } else step(); }, 33); };
  const wss = new WebSocketServer({ server, maxPayload: 6144 });
  wss.on('connection', (ws, q) => {
    const ip = PROXY && String(q.headers['x-forwarded-for'] || '').split(',')[0].trim() || q.socket.remoteAddress;
    let room = null, code = '', me = ''; ws.live = true; ws.on('pong', () => ws.live = true); ws.on('error', () => {}); ws.send(JSON.stringify({ at: INSTANCE, open: open() }));
    const idle = setTimeout(() => { if (!room) ws.terminate(); }, 15000);
    // freios contra enxurrada: um para conversa e voz, outro para posição e dados da sala
    const tank = (max, rate) => { let f = max, last = Date.now(); return n => { const t = Date.now(); f = Math.min(max, f + (t - last) / 1000 * rate); last = t; if (f < n) return false; f -= n; return true; }; }, spend = tank(60, 25), move = tank(120, 50); let over = 0, checks = 0; const wait = holder?.get?.()?.waitUntil, hold = wait && (p => { try { wait(p); } catch { } });
    const cast = m => { const s = JSON.stringify(m); for (const c of room.values()) if (c.ws !== ws && c.ws.readyState === 1 && c.ws.bufferedAmount < 65536) c.ws.send(s); };
    const seen = c => { const o = {}; for (const k in c.p) if (!QUIET.has(k)) o[k] = c.p[k]; return o; };
    const put = (c, p) => { let show = false; for (const k in OK) { if (!Object.hasOwn(p, k)) continue; if (p[k] === null) delete c.p[k]; else if (OK[k](p[k])) { c.p[k] = p[k]; if (k === 'm') { (c.p.t ||= []).push(p.m); if (c.p.t.length > 24) c.p.t.shift(); } } else continue; if (!QUIET.has(k)) show = true; } return show; };
    const drop = () => { const c = room.get(me); if (!c || c.ws !== ws) return; clearTimeout(c.gone); const G = room.game; if (G?.rolando && G.S.t > 0) pay(room, me, c, G.vivos()); room.delete(me); cast({ left: me }); if (!room.size) rooms.delete(code); };
    ws.on('message', (d, bin) => {
      if (bin) { // voz: vai só para quem o aparelho indicou (a própria equipe)
        const c = room?.get(me); if (!c || c.ws !== ws || !c.vt || d.length > 1400 || !spend(1)) return;
        const out = Buffer.concat([Buffer.from(me), d]); for (const id of c.vt) { const o = room.get(id); if (o && o !== c && o.ws.readyState === 1 && o.ws.bufferedAmount < 24576) o.ws.send(out); } return;
      }
      if (!move(1)) { if (++over > 600) ws.terminate(); return; }
      let m; try { m = JSON.parse(d); } catch { return; }
      if (!m || typeof m !== 'object') return;
      const p = m.p && typeof m.p === 'object' ? m.p : {};
      if (!room) {
        if (typeof m.join !== 'string' || !/^[a-z0-9]{1,20}$/.test(m.join) || typeof m.key !== 'string' || !/^[a-z0-9]{16,64}$/.test(m.key)) return ws.close();
        const v = visits.get(ip) || 0; visits.set(ip, v + 1); if (v >= JOINS) { ws.send('{"full":1}'); return ws.close(); }
        code = m.join; me = 'p' + createHash('sha256').update(m.key).digest('hex').slice(0, 12);
        const R = rooms.get(code) || new Map(); if (!rooms.has(code) && [1, 2, 3].includes(m.pub)) R.pub = m.pub; const old = R.get(me);
        if (!old && (R.size >= (R.pub ? SIZE[R.pub] : 20) || (R.pub && busy(R)))) { ws.send('{"full":1}'); return ws.close(); }
        rooms.set(code, R); room = R; clearTimeout(idle); tick();
        if (old) { clearTimeout(old.gone); if (old.ws !== ws) old.ws.terminate(); }
        const c = { ws, p: { j: old?.p.j || Date.now() }, gone: 0, vt: old?.vt, u: old?.u, hold }; put(c, p); // a ordem de chegada, que define o líder, é do servidor
        R.set(me, c); ws.send(JSON.stringify({ you: me, pub: R.pub || 0, w: R.w, all: [...R].map(([k, v]) => [k, seen(v)]) }));
        return cast({ peer: me, p: seen(c) });
      }
      const c = room.get(me); if (!c || c.ws !== ws) return;
      if (m.bye) { drop(); return ws.close(); }
      if ('tk' in m) { // entrada da conta: só o servidor vê, nunca vai para os outros aparelhos
        const n = c.ask = ++checks; if (m.tk === null) { c.u = null; return; } if (checks > 8) return;
        Contas.quem(m.tk).then(u => { if (c.ask !== n) return; c.u = u || c.u; if (ws.readyState === 1) ws.send(JSON.stringify({ ct: c.u ? 1 : 0 })); }); return;
      }
      if (Array.isArray(m.go)) { if (!room.pub && !room.game && order(room)[0][0] === me && OK.o(m.go)) start(room, m.go[0], m.go[1]); return; } // só o líder começa
      if (Array.isArray(m.vt)) { c.vt = m.vt.filter(x => typeof x === 'string').slice(0, 19); return; }
      if (m.say && typeof m.say === 'object') { // conversa e reações; com "to", só esses aparelhos recebem
        const t = typeof m.say.t === 'string' ? m.say.t.slice(0, 160) : undefined, e = Number.isInteger(m.say.e) ? m.say.e : undefined; if ((t === undefined && e === undefined) || !spend(8)) return;
        const s = JSON.stringify({ from: me, say: { t, e, team: Array.isArray(m.to) ? 1 : 0 } }); for (const [id, o] of room) if (id !== me && (!Array.isArray(m.to) || m.to.includes(id)) && o.ws.readyState === 1) o.ws.send(s); return;
      }
      if (put(c, p)) cast({ peer: me, p: seen(c) });
    });
    ws.on('close', () => { clearTimeout(idle); const c = room?.get(me); if (c && c.ws === ws) c.gone = setTimeout(drop, GRACE); });
  });
  setInterval(() => visits.clear(), 60000).unref();
  setInterval(() => wss.clients.forEach(w => { if (!w.live) return w.terminate(); w.live = false; w.ping(); if (w.readyState === 1) w.send('{"hb":1}'); }), 5000);
  return { rooms };
};
