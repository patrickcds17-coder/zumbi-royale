// Imita o que o jogo usa do Supabase (entrada e funções do banco), só para os testes.
const http = require('http'), { createHash } = require('crypto');
module.exports = () => {
  const B = { perfis: {}, partidas: new Map(), falhas: 0, premios: 0, codigos: {}, n: 0, google: true, vence: 3600 };
  const tk = id => 'aa.' + Buffer.from(id + '|' + ++B.n).toString('base64url') + '.cc', quem = q => { try { return Buffer.from((q.headers.authorization || '').split('.')[1], 'base64url').toString().split('|')[0] || null; } catch { return null; } };
  const ses = id => ({ access_token: tk(id), refresh_token: 'r|' + id, expires_in: B.vence });
  B.id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'); B.token = id => tk(id); B.pessoa = 1;
  B.srv = http.createServer((q, r) => {
    let b = ''; q.on('data', d => b += d); q.on('end', () => {
      const u = new URL(q.url, 'http://x'), out = (s, o) => { r.writeHead(s, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }); r.end(JSON.stringify(o)); }, d = b ? JSON.parse(b) : {};
      if (q.method === 'OPTIONS') return out(200, {}); const p = u.pathname, id = quem(q);
      if (p === '/auth/v1/settings') return out(200, { external: { google: B.google } });
      if (p === '/auth/v1/authorize') { const c = 'c' + ++B.n; B.codigos[c] = { h: u.searchParams.get('code_challenge'), id: B.id(B.pessoa) }; r.writeHead(302, { location: u.searchParams.get('redirect_to') + '?code=' + c }); return r.end(); }
      if (p === '/auth/v1/token') { if (d.auth_code) { const c = B.codigos[d.auth_code]; delete B.codigos[d.auth_code]; if (!c || createHash('sha256').update(d.code_verifier).digest('base64url') !== c.h) return out(400, {}); return out(200, ses(c.id)); } return d.refresh_token?.startsWith('r|') ? out(200, ses(d.refresh_token.slice(2))) : out(400, {}); }
      if (p === '/auth/v1/logout') return out(200, {}); if (p === '/auth/v1/user') return id ? out(200, { id }) : out(401, {});
      const f = p.split('/').pop();
      if (f === 'partida_premiar') { if (d.chave !== 'teste') return out(403, {}); if (B.falhas-- > 0) return out(503, {}); const P = B.perfis[d.pessoa]; if (!P) return out(200, null); const k = d.partida + d.pessoa; if (B.partidas.has(k)) return out(200, { repetida: true, perfil: P }); B.partidas.set(k, d.r); P.tro += d.r.t; P.games++; P.kills += d.r.ki; const c = P.ch[d.r.ch] ||= { x: 0, s: 0, w: 0 }; c.x += d.r.x; return out(200, { t: d.r.t, x: d.r.x, antes: 1, nivel: c.x >= 60 ? 2 : 1, perfil: P }); }
      if (!id) return out(401, {}); const P = B.perfis[id] ||= { apelido: d.apelido, tro: 0, win: 0, games: 0, kills: 0, importado: false, ch: {} };
      if (f === 'conta_entrar') return out(200, P); if (f === 'conta_apelido') { P.apelido = d.apelido; return out(200, null); } if (f === 'conta_visual') { P.ch[d.lutador].s = d.visual; return out(200, null); }
      if (f === 'conta_importar') { if (!P.importado) { P.importado = true; P.tro += d.d.tro; P.games += d.d.games; Object.assign(P.ch, d.d.ch); } return out(200, P); } if (f === 'conta_apagar') { delete B.perfis[id]; return out(200, null); }
      out(404, {});
    });
  });
  return B;
};
