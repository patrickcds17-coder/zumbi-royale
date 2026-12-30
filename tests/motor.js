// Carrega as regras do jogo (data.js + sim.js) fora do navegador, sem desenho nem rede.
const fs = require('fs'), vm = require('vm'), path = require('path'), D = path.join(__dirname, '..', 'public');
module.exports = () => {
  let clk = 1000; const c = { console, Math, TextEncoder, JSON, Date, performance: { now: () => clk }, addEventListener() {}, window: {}, maior: 0 };
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(D, 'data.js'), 'utf8') + fs.readFileSync(path.join(D, 'sim.js'), 'utf8') + `
var Net = { self: 'x', code: null, up: true, set(p) { if (p.W) maior = Math.max(maior, new TextEncoder().encode(JSON.stringify(p.W)).length); }, peers: () => [] };
FX = new Proxy({}, { get: () => () => {} });
globalThis.jogo = { genMap, CH, MODES, MAPS, S, M, hostStart, tryFire, stepProj, hostStep, hyp, autoAim, assist, aimFor, tapAim };`, c);
  const j = c.jogo; j.passo = (dt = .034) => { clk += dt * 1000; j.S.t += dt; j.stepProj(dt); j.hostStep(dt, []); }; j.maior = () => c.maior;
  return j;
};
