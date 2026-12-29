// Servidor do Zumbi Royale: entrega o jogo e retransmite as salas por WebSocket.
// Uso: npm install && npm start  ->  http://localhost:3000
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), { createHash } = require('crypto'), { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000, DIR = path.join(__dirname, 'public'), GRACE = 10000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const files = new Map();
for (const name of fs.readdirSync(DIR)) {
  const type = TYPES[path.extname(name)]; if (!type) continue;
  let b = fs.readFileSync(path.join(DIR, name));
  if (name === 'index.html') b = Buffer.from(b.toString().replace('<body>', '<body><script>window.ZR_WS=1</script>'));
  files.set('/' + name, { type, b, gz: zlib.gzipSync(b, { level: 9 }), tag: '"' + createHash('sha1').update(b).digest('hex').slice(0, 16) + '"' });
}
files.set('/', files.get('/index.html'));
const srv = http.createServer((q, r) => {
  const f = files.get((q.url || '/').split('?')[0]);
  if (!f) { r.writeHead(404); return r.end('404'); }
  const h = { 'content-type': f.type, 'cache-control': 'no-cache', etag: f.tag, vary: 'accept-encoding' };
  if (q.headers['if-none-match'] === f.tag) { r.writeHead(304, h); return r.end(); }
  const gz = /\bgzip\b/.test(q.headers['accept-encoding'] || ''); if (gz) h['content-encoding'] = 'gzip';
  r.writeHead(200, h); r.end(q.method === 'HEAD' ? undefined : gz ? f.gz : f.b);
});
// Sala: id -> { ws, p, gone }. O id vem de uma chave secreta do aparelho, então quem cai e volta continua sendo a mesma pessoa.
const rooms = new Map();
const wss = new WebSocketServer({ server: srv, path: '/ws', maxPayload: 8192 });
wss.on('connection', ws => {
  let room = null, code = '', me = ''; ws.live = true; ws.on('pong', () => ws.live = true); ws.on('error', () => {});
  const cast = m => { const s = JSON.stringify(m); for (const c of room.values()) if (c.ws !== ws && c.ws.readyState === 1 && c.ws.bufferedAmount < 65536) c.ws.send(s); };
  const drop = () => { const c = room.get(me); if (!c || c.ws !== ws) return; clearTimeout(c.gone); room.delete(me); cast({ left: me }); if (!room.size) rooms.delete(code); };
  ws.on('message', d => {
    let m; try { m = JSON.parse(d); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const p = m.p && typeof m.p === 'object' ? m.p : {};
    if (!room) {
      if (typeof m.join !== 'string' || !/^[a-z0-9]{1,20}$/.test(m.join) || typeof m.key !== 'string' || !/^[a-z0-9]{16,64}$/.test(m.key)) return ws.close();
      code = m.join; me = 'p' + createHash('sha256').update(m.key).digest('hex').slice(0, 12);
      const R = rooms.get(code) || new Map(), old = R.get(me);
      if (!old && R.size >= 20) return ws.close();
      rooms.set(code, R); room = R;
      if (old) { clearTimeout(old.gone); if (old.ws !== ws) old.ws.terminate(); }
      const c = { ws, p: {}, gone: 0 }; for (const k of Object.keys(p).slice(0, 16)) if (p[k] !== null) c.p[k] = p[k];
      R.set(me, c); ws.send(JSON.stringify({ you: me, all: [...R].map(([k, v]) => [k, v.p]) }));
      return cast({ peer: me, p: c.p });
    }
    const c = room.get(me); if (!c || c.ws !== ws) return;
    if (m.bye) { drop(); return ws.close(); }
    for (const k of Object.keys(p).slice(0, 16)) if (p[k] === null) delete c.p[k]; else if (k in c.p || Object.keys(c.p).length < 16) c.p[k] = p[k];
    cast({ peer: me, p: c.p });
  });
  ws.on('close', () => { const c = room?.get(me); if (c && c.ws === ws) c.gone = setTimeout(drop, GRACE); });
});
setInterval(() => wss.clients.forEach(w => { if (!w.live) return w.terminate(); w.live = false; w.ping(); if (w.readyState === 1) w.send('{"hb":1}'); }), 5000);
srv.listen(PORT, () => console.log('Zumbi Royale na porta ' + PORT));
