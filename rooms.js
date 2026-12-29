// Retransmissão das salas por WebSocket. Usado pelo server.js e pela função api/ws.js (Vercel).
const { createHash } = require('crypto'), { WebSocketServer } = require('ws');
const GRACE = 10000, SIZE = [0, 10, 10, 12], A = 'abcdefghjklmnprstuvxz';
// Onde há várias cópias do servidor (Vercel), o código da sala começa com o nome da cópia e o jogo procura por ela.
const INSTANCE = Array.from({ length: 3 }, () => A[Math.random() * A.length | 0]).join('');
module.exports = server => {
  // Sala: id -> { ws, p, gone }. O id vem de uma chave secreta do aparelho, então quem cai e volta continua sendo a mesma pessoa.
  const rooms = new Map();
  // Salas públicas (partida rápida) que ainda esperam gente: [código, pessoas]
  const busy = R => [...R.values()].some(c => c.p.W && c.p.W.ph), open = () => [...rooms].filter(([, R]) => R.pub && R.size && R.size < SIZE[R.pub] && !busy(R)).map(([k, R]) => [k, R.size, R.pub]).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const wss = new WebSocketServer({ server, maxPayload: 8192 });
  wss.on('connection', ws => {
    let room = null, code = '', me = ''; ws.live = true; ws.on('pong', () => ws.live = true); ws.on('error', () => {}); ws.send(JSON.stringify({ at: INSTANCE, open: open() }));
    let fuel = 40, last = Date.now(); const spend = n => { const t = Date.now(); fuel = Math.min(60, fuel + (t - last) / 1000 * 25); last = t; if (fuel < n) return false; fuel -= n; return true; }; // freio contra enxurrada
    const cast = m => { const s = JSON.stringify(m); for (const c of room.values()) if (c.ws !== ws && c.ws.readyState === 1 && c.ws.bufferedAmount < 65536) c.ws.send(s); };
    const drop = () => { const c = room.get(me); if (!c || c.ws !== ws) return; clearTimeout(c.gone); room.delete(me); cast({ left: me }); if (!room.size) rooms.delete(code); };
    ws.on('message', (d, bin) => {
      if (bin) { // voz: vai só para quem o aparelho indicou (a própria equipe)
        const c = room?.get(me); if (!c || c.ws !== ws || !c.vt || d.length > 1400 || !spend(1)) return;
        const out = Buffer.concat([Buffer.from(me), d]); for (const id of c.vt) { const o = room.get(id); if (o && o !== c && o.ws.readyState === 1 && o.ws.bufferedAmount < 24576) o.ws.send(out); } return;
      }
      let m; try { m = JSON.parse(d); } catch { return; }
      if (!m || typeof m !== 'object') return;
      const p = m.p && typeof m.p === 'object' ? m.p : {};
      if (!room) {
        if (typeof m.join !== 'string' || !/^[a-z0-9]{1,20}$/.test(m.join) || typeof m.key !== 'string' || !/^[a-z0-9]{16,64}$/.test(m.key)) return ws.close();
        code = m.join; me = 'p' + createHash('sha256').update(m.key).digest('hex').slice(0, 12);
        const R = rooms.get(code) || new Map(); if (!rooms.has(code) && [1, 2, 3].includes(m.pub)) R.pub = m.pub; const old = R.get(me);
        if (!old && (R.size >= (R.pub ? SIZE[R.pub] : 20) || (R.pub && busy(R)))) { ws.send('{"full":1}'); return ws.close(); }
        rooms.set(code, R); room = R;
        if (old) { clearTimeout(old.gone); if (old.ws !== ws) old.ws.terminate(); }
        const c = { ws, p: {}, gone: 0, vt: old?.vt }; for (const k of Object.keys(p).slice(0, 16)) if (p[k] !== null) c.p[k] = p[k];
        R.set(me, c); ws.send(JSON.stringify({ you: me, pub: R.pub || 0, all: [...R].map(([k, v]) => [k, v.p]) }));
        return cast({ peer: me, p: c.p });
      }
      const c = room.get(me); if (!c || c.ws !== ws) return;
      if (m.bye) { drop(); return ws.close(); }
      if (Array.isArray(m.vt)) { c.vt = m.vt.filter(x => typeof x === 'string').slice(0, 19); return; }
      if (m.say && typeof m.say === 'object') { // conversa e reações; com "to", só esses aparelhos recebem
        const t = typeof m.say.t === 'string' ? m.say.t.slice(0, 160) : undefined, e = Number.isInteger(m.say.e) ? m.say.e : undefined; if ((t === undefined && e === undefined) || !spend(8)) return;
        const s = JSON.stringify({ from: me, say: { t, e, team: Array.isArray(m.to) ? 1 : 0 } }); for (const [id, o] of room) if (id !== me && (!Array.isArray(m.to) || m.to.includes(id)) && o.ws.readyState === 1) o.ws.send(s); return;
      }
      for (const k of Object.keys(p).slice(0, 16)) if (p[k] === null) delete c.p[k]; else if (k in c.p || Object.keys(c.p).length < 16) c.p[k] = p[k];
      cast({ peer: me, p: c.p });
    });
    ws.on('close', () => { const c = room?.get(me); if (c && c.ws === ws) c.gone = setTimeout(drop, GRACE); });
  });
  setInterval(() => wss.clients.forEach(w => { if (!w.live) return w.terminate(); w.live = false; w.ping(); if (w.readyState === 1) w.send('{"hb":1}'); }), 5000);
};
