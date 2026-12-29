'use strict';
// ---------- Conversa, reações e voz da sala ----------
// Quem recebe é decidido por Social.group(): em duplas e trios, só a própria equipe. O servidor entrega apenas aos aparelhos indicados.
const Social = (() => {
  const EMO = ['😂', '😡', '👍', '😱', '💀', '🧠', '❤️', '👋'];
  const muted = new Set(), heard = new Map(); let groupOf = () => [], onText = () => {}, onEmote = () => {};
  Net.onsay = (from, say) => { if (muted.has(from)) return; if (typeof say.t === 'string') onText(from, say.t.slice(0, 160), !!say.team); else if (EMO[say.e]) onEmote(from, say.e); };

  // Voz: 16 kHz, ADPCM de 4 bits em blocos de 60 ms, pelo mesmo WebSocket da sala
  const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], IDX = [-1, -1, -1, -1, 2, 4, 6, 8];
  const RATE = 16000, LEN = 960;
  const next = (s, n) => { const st = STEP[s.i]; let d = st >> 3; if (n & 4) d += st; if (n & 2) d += st >> 1; if (n & 1) d += st >> 2; s.p = clamp(s.p + (n & 8 ? -d : d), -32768, 32767); s.i = clamp(s.i + IDX[n & 7], 0, 88); return s.p; };
  const enc = { p: 0, i: 0 };
  function encode(f) { const out = new Uint8Array(3 + LEN / 2), v = new DataView(out.buffer); v.setInt16(0, enc.p); out[2] = enc.i; for (let k = 0; k < LEN; k++) { let d = Math.round(clamp(f[k], -1, 1) * 32767) - enc.p, n = 0, st = STEP[enc.i]; if (d < 0) { n = 8; d = -d; } if (d >= st) { n |= 4; d -= st; } st >>= 1; if (d >= st) { n |= 2; d -= st; } st >>= 1; if (d >= st) n |= 1; next(enc, n); out[3 + (k >> 1)] |= k & 1 ? n << 4 : n; } return out; }
  function decode(b) { const v = new DataView(b.buffer, b.byteOffset, b.byteLength), s = { p: v.getInt16(0), i: Math.min(88, b[2]) }, f = new Float32Array((b.length - 3) * 2); for (let k = 0; k < f.length; k++) f[k] = next(s, k & 1 ? b[3 + (k >> 1)] >> 4 : b[3 + (k >> 1)] & 15) / 32768; return f; }
  const WORK = `class I extends AudioWorkletProcessor{constructor(){super();this.o=new Float32Array(${LEN});this.n=0;this.a=0;this.c=0;this.t=0}
process(q){const x=q[0][0];if(x)for(let i=0;i<x.length;i++){this.a+=x[i];this.c++;this.t+=${RATE};if(this.t>=sampleRate){this.t-=sampleRate;this.o[this.n++]=this.a/this.c;this.a=this.c=0;if(this.n===${LEN}){this.port.postMessage(this.o);this.n=0}}}return true}}
registerProcessor('zr-in',I);
class O extends AudioWorkletProcessor{constructor(){super();this.q=[];this.s=0;this.k=0;this.on=false;this.z=0;this.port.onmessage=e=>{this.q.push(e.data);this.s+=e.data.length;while(this.s>${RATE * .6}){this.s-=this.q.shift().length;this.k=0}}}
process(_,o){const y=o[0][0],r=${RATE}/sampleRate;if(!this.on&&this.s>=${LEN * 2})this.on=true;for(let i=0;i<y.length;i++){if(this.on){let f=this.q[0],j=this.k|0;if(j>=f.length){this.k-=f.length;this.s-=f.length;this.q.shift();f=this.q[0];j=this.k|0;if(!f){this.on=false;this.k=0;this.s=0;y[i]=this.z*=.99;continue}}const b=j+1<f.length?f[j+1]:this.q[1]?this.q[1][0]:f[j],u=this.k-j;y[i]=this.z=f[j]+(b-f[j])*u;this.k+=r}else y[i]=this.z*=.99}return true}}
registerProcessor('zr-out',O);`;
  let ready = null, mic = null, open = 0, floor = .006, talk = 0;
  const load = () => { Snd.init(); const c = Snd.ctx; if (!c?.audioWorklet) return Promise.reject(new Error('worklet')); return ready ||= c.audioWorklet.addModule(URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' }))).catch(e => { ready = null; throw e; }); };
  const outs = new Map();
  Net.onvoice = (from, b) => {
    if (muted.has(from) || b.length !== 3 + LEN / 2 || !groupOf().includes(from) || !Snd.ctx || Snd.ctx.state !== 'running') return; heard.set(from, now());
    const o = outs.get(from); if (o) return void o.port?.postMessage(decode(b)); const h = { port: null, node: null }; outs.set(from, h);
    load().then(() => { if (outs.get(from) !== h) return; const n = new AudioWorkletNode(Snd.ctx, 'zr-out', { numberOfInputs: 0, outputChannelCount: [1] }), g = Snd.ctx.createGain(); g.gain.value = 1.5; n.connect(g).connect(Snd.ctx.destination); h.port = n.port; h.node = g; }).catch(() => outs.delete(from));
  };
  const drop = id => { const o = outs.get(id); if (o?.node) o.node.disconnect(); outs.delete(id); };
  function frame(f) { let e = 0; for (const x of f) e += x * x; e = Math.sqrt(e / f.length); floor = e < floor ? lerp(floor, e, .3) : Math.min(.02, floor * 1.01 + 1e-6); if (e > Math.max(.007, floor * 2.6)) open = now() + 420; if (now() < open && Net.up && Net.vt?.length) { Net.voice(encode(f)); talk = now(); } }
  async function micOn() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('mic'), { name: 'NoMic' });
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    try { await load(); const c = Snd.ctx, s = c.createMediaStreamSource(st), n = new AudioWorkletNode(c, 'zr-in', { numberOfOutputs: 1 }), z = c.createGain(); z.gain.value = 0; s.connect(n).connect(z).connect(c.destination); n.port.onmessage = e => { if (mic) frame(e.data); }; mic = { st, off() { n.port.onmessage = null; s.disconnect(); n.disconnect(); z.disconnect(); for (const t of st.getTracks()) t.stop(); } }; st.getAudioTracks()[0].onended = () => micOff(); }
    catch (e) { for (const t of st.getTracks()) t.stop(); throw e; }
    Net.set({ v: 1 });
  }
  function micOff() { if (!mic) return; mic.off(); mic = null; if (Net.code) Net.set({ v: null }); }
  let key = '';
  return { EMO, muted, micOn, micOff, get mic() { return !!mic; }, speaking: id => id === Net.self ? now() - talk < 350 : now() - (heard.get(id) || -9e9) < 350,
    bind(g, t, e) { groupOf = g; onText = t; onEmote = e; },
    step() { const ids = mic ? groupOf() : [], k = Net.self + ids.join(); if (k !== key) { key = k; Net.voiceTo(ids); } for (const id of outs.keys()) if (!Net.peers().some(q => q.peer === id)) drop(id); if (mic && !Net.code) micOff(); },
    mute(id) { muted.has(id) ? muted.delete(id) : (muted.add(id), drop(id)); }, _: { encode, decode, LEN } };
})();
