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
    if (this.mode === 'ws') await this.wsJoin(code);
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
  wsJoin(code) {
    // A chave fica só na memória desta página: com ela o servidor devolve o mesmo lugar a quem caiu e voltou.
    const key = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    return new Promise((ok, bad) => {
      const room = { ws: null, map: new Map(), up: false, left: false, leave() { room.left = true; clearInterval(watch); try { room.ws.send('{"bye":1}'); } catch (e) {} room.ws.close(); } };
      let done = false, heard = 0, downAt = 0, tries = 0;
      const fail = () => { room.left = true; clearInterval(watch); try { room.ws.close(); } catch (e) {} if (!done) bad(new Error('ws')); else if (this.room === room) this.lost(); };
      const down = ws => {
        if (ws !== room.ws || room.left) return;
        ws.onmessage = ws.onclose = ws.onopen = null; try { ws.close(); } catch (e) {}
        room.ws = { readyState: 3, send() {}, close() {} };
        if (!done) return fail();
        if (room.up) { room.up = false; downAt = Date.now(); tries = 0; }
        if (Date.now() - downAt > 25000) return fail();
        setTimeout(() => { if (!room.left) open(); }, Math.min(3000, 250 * 2 ** tries++));
      };
      const open = () => {
        const ws = room.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + window.ZR_WS); heard = Date.now();
        ws.onopen = () => ws.send(JSON.stringify({ join: code, key, p: this.mine }));
        ws.onclose = () => down(ws);
        ws.onmessage = e => {
          heard = Date.now(); const m = JSON.parse(e.data);
          if (m.you) { this.self = m.you; this.room = room; room.map.clear(); for (const [k, p] of m.all) room.map.set(k, p); room.up = true; if (done) this.onback(); done = true; ok(); }
          else if (m.left) room.map.delete(m.left);
          else if (m.peer) room.map.set(m.peer, m.p);
        };
      };
      const watch = setInterval(() => { if (Date.now() - heard > (done ? 13000 : 20000)) down(room.ws); }, 1000);
      addEventListener('offline', () => { if (done) down(room.ws); });
      addEventListener('pagehide', () => { if (!room.left) try { room.ws.send('{"bye":1}'); } catch (e) {} });
      open();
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
