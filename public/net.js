'use strict';
// ---------- Rede: três transportes com a mesma interface ----------
// peers() -> [{peer, p, me}]   set(patch)   join(código)   leave()
// Só usamos "presença" (estado absoluto), então mensagens perdidas não quebram nada.
const Net = {
  mode: 'wait', room: null, code: null, base: null, self: 'solo', mine: {}, onmode: () => {},
  async init() {
    if (window.ZR_WS) { this.mode = 'ws'; return this.onmode(); }
    if (!window.claude?.use) { this.mode = 'off'; return this.onmode(); }
    try { this.base = await claude.use('room'); } catch (e) { this.base = null; }
    this.mode = this.base ? 'room' : 'off'; this.onmode();
  },
  solo() { this.code = null; this.self = 'solo'; this.room = null; this.mine = {}; },
  async join(code, presence) {
    this.mine = { ...presence };
    if (this.mode === 'ws') code = await this.wsJoin(code);
    else {
      let r;
      try { r = await this.base.join('zr-' + code); }
      catch (e) { if (e?.code !== 'not_permitted') throw e; r = this.base; code = 'geral'; } // sem salas nomeadas: usa a sala única
      this.room = r; r.presence(this.mine).catch(() => {});
      r.onPeers(() => {}, () => { if (this.room === r) this.lost(); });
    }
    this.code = code; return code;
  },
  lost: () => {},
  // window.ZR_PIN: há várias cópias do servidor; as 3 primeiras letras do código dizem em qual a sala está.
  wsJoin(code) {
    // A chave fica só na memória desta página: com ela o servidor devolve o mesmo lugar a quem caiu e voltou.
    const key = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    const pin = !!window.ZR_PIN, url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + window.ZR_WS, A = 'abcdefghjklmnprstuvxz';
    const quiet = ws => { ws.onmessage = ws.onclose = null; try { ws.close(); } catch (e) {} };
    const seek = (limit, win, fail) => { // abre conexões até cair na cópia certa
      const end = Date.now() + limit, open = new Set(); let over = false, other = false;
      const stop = () => { over = true; for (const w of open) quiet(w); open.clear(); };
      const one = () => {
        if (over) return;
        if (Date.now() > end) { if (!open.size) { over = true; fail(other); } return; }
        const ws = new WebSocket(url); open.add(ws);
        const next = wait => { if (!open.delete(ws)) return; clearTimeout(slow); quiet(ws); setTimeout(one, wait); }, slow = setTimeout(next, 6000, 0);
        ws.onclose = () => next(400);
        ws.onmessage = e => { const at = JSON.parse(e.data).at; if (!at) return; if (pin && code && code.slice(0, 3) !== at) { other = true; return next(50); } clearTimeout(slow); open.delete(ws); stop(); win(ws, at); };
      };
      one(); if (pin && code) setTimeout(one, 80);
      return stop;
    };
    return new Promise((ok, bad) => {
      const room = { ws: null, map: new Map(), up: false, left: false, leave() { end(); try { room.ws.send('{"bye":1}'); } catch (e) {} quiet(room.ws); } };
      let done = false, heard = 0, born = 0, tries = 0, seeking = null;
      const end = () => { room.left = true; clearInterval(watch); if (seeking) seeking(); seeking = null; };
      const fail = other => { end(); if (!done) bad(Object.assign(new Error('ws'), { code: other ? 'gone' : 'ws' })); else if (this.room === room) this.lost(); };
      const down = () => { if (room.left || !room.up) return; room.up = false; quiet(room.ws); if (seeking) seeking(); go(25000); };
      const use = (ws, at) => {
        if (!code) code = at + A[Math.random() * A.length | 0] + A[Math.random() * A.length | 0];
        const late = () => { // caiu ou emudeceu antes de confirmar a entrada
          clearTimeout(slow); if (ws === room.ws) return down(); quiet(ws); if (room.left) return;
          if (room.up) born = Date.now() - RENEW + 15000; else if (++tries < 4) go(10000); else fail(false);
        }, slow = setTimeout(late, 6000);
        ws.onclose = late;
        ws.onmessage = e => {
          heard = Date.now(); const m = JSON.parse(e.data);
          if (m.you) {
            clearTimeout(slow); tries = 0; const old = room.ws; room.ws = ws; if (old && old !== ws) quiet(old);
            const back = done && !room.up; born = Date.now(); this.self = m.you; this.room = room; room.map.clear(); for (const [k, p] of m.all) room.map.set(k, p); room.up = true;
            if (done) ws.send(JSON.stringify({ p: this.mine })); if (back) this.onback(); done = true; ok(code);
          } else if (ws !== room.ws) return;
          else if (m.left) room.map.delete(m.left);
          else if (m.peer) room.map.set(m.peer, m.p);
        };
        ws.send(JSON.stringify({ join: code, key, p: this.mine }));
      };
      const go = limit => { heard = Date.now(); seeking = seek(limit, (ws, at) => { seeking = null; heard = Date.now(); use(ws, at); }, other => { seeking = null; if (room.up) born = Date.now() - RENEW + 15000; else fail(other); }); };
      const RENEW = 230000; // a Vercel corta a conexão aos 300 s: troca antes, sem sair da partida
      const watch = setInterval(() => {
        if (room.up && Date.now() - heard > 13000) down();
        else if (pin && room.up && !seeking && Date.now() - born > (window.ZR_RENEW || RENEW)) { born = Date.now(); go(20000); }
      }, 1000);
      addEventListener('offline', () => { if (done) down(); });
      addEventListener('pagehide', () => { if (!room.left) try { room.ws.send('{"bye":1}'); } catch (e) {} });
      go(15000);
    });
  },
  onback: () => {},
  get up() { return this.mode !== 'ws' || !this.room || this.room.up; }, // falso enquanto tenta reconectar
  peers() {
    if (!this.code || !this.room) return [{ peer: 'solo', p: this.mine, me: true }];
    if (this.mode === 'ws') return [...this.room.map].map(([peer, p]) => ({ peer, p: peer === this.self ? this.mine : p, me: peer === this.self }));
    const out = [];
    for (const q of this.room.peers()) { if (q.kind === 'agent') continue; if (q.sameTab) this.self = q.peer; out.push({ peer: q.peer, p: q.sameTab ? this.mine : q.presence, me: q.sameTab }); }
    return out;
  },
  set(patch) {
    for (const k in patch) if (patch[k] === null) delete this.mine[k]; else this.mine[k] = patch[k];
    if (!this.room) return;
    if (this.mode === 'ws') { if (this.room.ws.readyState === 1) this.room.ws.send(JSON.stringify({ p: patch })); }
    else this.room.presence(patch).catch(() => {});
  },
  leave() {
    const r = this.room; this.room = null; this.code = null; this.self = 'solo'; this.mine = {};
    if (r?.leave) try { r.leave()?.catch?.(() => {}); } catch (e) {}
    else if (r) r.presence({ n: null, c: null, j: null, W: null, m: null, q: null, k: null }).catch(() => {});
  },
};
