// Partida comandada pelo servidor: roda as mesmas regras do jogo (public/data.js e public/sim.js), sem desenho.
// Cada partida vive num contexto próprio; os aparelhos só mandam onde estão e quando atiram.
const fs = require('fs'), path = require('path'), vm = require('vm');
const CODE = new vm.Script(fs.readFileSync(path.join(__dirname, 'public', 'data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'public', 'sim.js'), 'utf8') + `
;var Net = { self: 'servidor', code: 'servidor', up: true, set(p) { if ('W' in p) publicar(p.W ? JSON.stringify({ W: p.W }) : null); }, peers: () => [] };
FX = new Proxy({}, { get: () => () => {} });
globalThis.iniciar = (gente, md, mp) => hostStart(gente, md, mp);
globalThis.passo = (dt, gente) => {
  const um = d => { if (S.ph === 1) S.t += d; stepProj(d); hostStep(d, gente); };
  while (dt > 1e-4 && isHost) { const d = Math.min(dt, .034); dt -= d; um(d); }
  for (const t0 = now(); isHost && S.ff && S.ph === 1 && now() - t0 < 4;) um(.034); // só bots de pé: acelera até o fim
  return isHost;
};
globalThis.S = S; globalThis.M = M; globalThis.premio = premio; globalThis.nome = i => CH[i].short;
globalThis.vivos = () => S.md > 1 ? nTeams() : nAlive();`, { filename: 'partida' });
module.exports = (gente, md, mp, publicar) => {
  const c = vm.createContext({ performance, TextEncoder, console, publicar }); CODE.runInContext(c);
  let last = performance.now(); c.iniciar(gente, md, mp);
  return { S: c.S, M: c.M, premio: c.premio, vivos: c.vivos, nome: c.nome, get rolando() { return c.S.ph === 1; }, passo(g) { const t = performance.now(), dt = Math.min(.5, (t - last) / 1000); last = t; return c.passo(dt, g); } };
};
