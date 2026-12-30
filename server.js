// Servidor do Zumbi Royale: entrega o jogo e retransmite as salas por WebSocket.
// Uso: npm install && npm start  ->  http://localhost:3000
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), { createHash } = require('crypto');
const PORT = process.env.PORT || 3000, DIR = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp' };
const files = new Map();
for (const name of fs.readdirSync(DIR)) {
  const type = TYPES[path.extname(name)]; if (!type) continue;
  let b = fs.readFileSync(path.join(DIR, name));
  if (name === 'index.html') b = Buffer.from(b.toString().replace('<body>', '<body><script>window.ZR_WS="/ws"' + (process.env.ZR_PIN ? ';window.ZR_PIN=1' : '') + (process.env.ZR_CONTAS ? ';window.ZR_CONTAS=' + JSON.stringify(process.env.ZR_CONTAS) : '') + '</script>'));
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
require('./rooms')(srv);
srv.listen(PORT, () => console.log('Zumbi Royale na porta ' + PORT));
