'use strict';
// ---------- Interface, controles e laço principal ----------
{
const $ = id => document.getElementById(id), LS = { get(k) { try { return localStorage.getItem('zr-' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('zr-' + k, v); } catch (e) {} } };
let screen = 'menu', ch = Math.max(0, LS.get('fighter') ? CH.findIndex(c => c.short === LS.get('fighter')) : [0, 8, 9, 10, 11, 12][+LS.get('ch')] ?? 0), spect = false, seenEp = 0, shownEnd = 0, joinedAt = 0;
const hud = $('hud'), g = hud.getContext('2d'); let W = 0, H = 0, DPR = 1;
const touch = matchMedia('(pointer:coarse)').matches; let useTouch = touch;

// ---------- Menu ----------
$('nick').value = LS.get('nick') || 'Zumbi' + (Math.random() * 90 + 10 | 0);
$('nick').oninput = e => { LS.set('nick', e.target.value); };
const nick = () => ($('nick').value.trim() || 'Zumbi').slice(0, 12);
function pickChar(i) {
  ch = i; LS.set('fighter', CH[i].short); const c = CH[i]; [...$('chars').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  const bar = (n, v, k) => `<span>${n}</span><i><b style="width:${v * 100}%;background:${k}"></b></i>`, dps = c => c.atk.n * c.atk.d * c.vig / c.re, top = Math.max(...CH.map(dps));
  $('info').innerHTML = `<h2 style="color:${c.color}">${c.name}${c.title ? `<small>${c.title}</small>` : ''}</h2><p class="bd">${Art.DEF[ch].build}, ${(Art.DEF[ch].cm / 100).toFixed(2).replace(".", ",")} m</p><p><b>Ataque</b> ${c.role}</p><p><b>Super</b> ${c.sup}</p><p><b>Dom</b> ${c.gift}</p><div class="st">${bar('Vida', c.hp / 5700, '#8dff5a')}${bar('Força', dps(c) / top, '#ff7a5c')}${bar('Vigor', c.vig / 1.3, '#ffc629')}${bar('Veloc.', (c.spd - 4.3) / 2.7, '#7fe6ff')}${bar('Alcance', c.atk.rg / 18, '#c9a8ff')}</div>`;
  drawProg(); if (Net.code) Net.set({ c: i, s: Prog.skin(i) });
}
function drawProg() {
  const n = Prog.level(ch), el = document.createElement('div'); el.innerHTML = `<div id="prog"><span>Nível ${n}</span><i><b style="width:${Prog.part(ch) * 100}%"></b></i></div><div id="skins"></div>`; $('prog')?.parentElement?.remove?.(); $('info').append(el);
  Prog.SKINS.forEach((s, k) => { const b = document.createElement('button'), ok = n >= s.lv; b.style.setProperty('--k', s.c); b.textContent = ok ? s.n : 'Nível ' + s.lv; b.className = ok ? '' : 'no'; b.setAttribute('aria-pressed', Prog.skin(ch) === k); b.setAttribute('aria-label', s.n + (ok ? '' : ', abre no nível ' + s.lv)); b.onclick = () => { Snd.init(); if (Prog.choose(ch, k)) { Snd.play('ui'); drawProg(); if (Net.code) Net.set({ s: k }); } else V.toast(`O visual ${s.n} abre no nível ${s.lv} de ${CH[ch].short}.`); }; $('skins').append(b); });
  $('tro').textContent = '🏆 ' + Prog.d.tro;
}
// ---------- Modo, mapa e times ----------
const opt = { m: clamp(+LS.get('mode') || 1, 1, 3), p: LS.get('map') === null ? -1 : clamp(+LS.get('map'), -1, MAPS.length - 1) };
$('map').append(...['Mapa surpresa', ...MAPS.map(m => m.name)].map((n, i) => { const o = document.createElement('option'); o.value = i - 1; o.textContent = n; return o; }));
const lead = () => lobby()[0], myRoom = () => !Net.code || !!lead()?.me && !Net.pub;
function setOpt(m, p, own) { if (m !== opt.m && Net.code && !own) Net.set({ g: null }); opt.m = m; opt.p = p; if (own) { LS.set('mode', m); LS.set('map', p); if (Net.code) Net.set({ o: [m, p], g: null }); } for (const b of $('modes').children) b.setAttribute('aria-pressed', +b.dataset.m === m); $('map').value = p; lobbyKey = ''; }
for (const b of $('modes').children) b.onclick = () => { Snd.init(); Snd.play('ui'); if (myRoom()) setOpt(+b.dataset.m, opt.p, true); };
$('map').onchange = e => { if (myRoom()) setOpt(opt.m, +e.target.value, true); };
const ONE = () => MODES[opt.m].one, seats = () => MODES[opt.m].n / opt.m;
function teamsOf(ps) { // id -> time; quem não escolheu (ou perdeu a vaga) entra no primeiro lugar livre
  const T = Array(seats()).fill(0), out = new Map(), rest = []; for (const q of ps.slice(0, MODES[opt.m].n)) { const g = q.p.g; if (Number.isInteger(g) && T[g] < opt.m) { T[g]++; out.set(q.peer, g); } else rest.push(q); }
  for (const q of rest) { const g = T.findIndex(n => n < opt.m); if (g >= 0) { T[g]++; out.set(q.peer, g); } } return out;
}
// Quem me ouve e quem eu ouço: em equipe, só o meu time
function group() {
  if (!Net.code || Net.mode !== 'ws') return []; const ps = lobby(), on = S.f.length && (S.ph === 1 || (S.ph === 2 && screen === 'game')), size = on ? S.md : opt.m;
  if (size === 1) return Net.pub ? [] : ps.filter(q => !q.me).map(q => q.peer);
  const T = teamsOf(ps), k = id => { const i = on ? S.r.findIndex(r => r[0] === id) : -1; return i >= 0 ? 'p' + (i / size | 0) : on ? 'fora' : 'l' + T.get(id); }, mine = k(Net.self); if (mine === 'lundefined') return [];
  return ps.filter(q => !q.me && k(q.peer) === mine).map(q => q.peer);
}
let toastT; V.toast = t => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 3500); };
const click = (id, f) => $(id).onclick = () => { Snd.init(); Snd.play('ui'); f(); };
click('bHelp', () => $('help').hidden = false); click('bOk', () => { $('help').hidden = true; LS.set('help', 1); });
{ const L = ['leve', 'médio', 'alto'], q0 = V.q, show = () => { $('bGfx').textContent = 'Gráficos: ' + (V.auto ? 'auto' : L[V.q]); }; show(); click('bGfx', () => { const c = V.auto ? 2 : V.q - 1; V.auto = c < 0; V.setQ(V.auto ? q0 : c); try { V.auto ? localStorage.removeItem('zr-gfx') : localStorage.setItem('zr-gfx', c); } catch (e) { } show(); }); }
click('bSnd', () => { Snd.on = !Snd.on; $('bSnd').textContent = Snd.on ? 'Som: sim' : 'Som: não'; });
click('bSolo', () => { Net.solo(); S.ph = 0; hostStart([['solo', nick(), ch, Prog.skin(ch), 0]], opt.m, opt.p); seenEp = S.ep; show('game'); });
click('bNew', () => { const A = 'ABCDEFGHJKLMNPRSTUVXZ'; enter(window.ZR_PIN ? '' : Array.from({ length: 4 }, () => A[Math.random() * A.length | 0]).join('')); });
click('bJoin', () => { const c = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) return V.toast('Digite o código da sala.'); enter(c); });
$('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
click('bLeave', leave); click('quit', () => { const f = S.f[S.me]; if (f && S.ph === 1 && S.t > 0 && (!f.pl || f.pl === 99)) Prog.award(f, S.ep, S.md, S.md > 1 ? nTeams() : nAlive()); if (Net.code) { back(); if (!isHost) leave(); } else { isHost = false; S.ph = 0; show('menu'); } });
click('bSpec', () => { spect = true; $('end').hidden = true; }); click('bBack', back); click('bSkip', () => Cine.skip());
click('bStart', begin); click('bQuick', quick);
function begin() { const ps = lobby(); if (!ps.length || S.ph === 1) return; const T = teamsOf(ps); hostStart(ps.map(q => [q.peer, String(q.p.n || 'Jogador').slice(0, 12), q.p.c | 0, q.p.s | 0, T.get(q.peer) ?? -1]), opt.m, opt.p); }
// ---------- Partida rápida ----------
let hunting = false, due = 0, last_n = 0, wasLead = false;
async function quick() {
  if (hunting) return; hunting = true; $('bQuick').disabled = true; $('net').textContent = 'Procurando gente para jogar…';
  try { const size = opt.m; for (const [code] of (await Net.probe(size)).slice(0, 3)) if (await enter(code, size, true)) return; await enter('', size); } catch (e) { V.toast('Não deu para procurar agora. Tente de novo.'); } finally { hunting = false; $('bQuick').disabled = false; netText(); }
}
setInterval(async () => { // sozinho numa sala pública: junta-se a outra que esteja esperando
  if (!Net.pub || !Net.up || hunting || document.hidden || S.ph === 1 || lobby().length !== 1 || due - now() < 3000) return; hunting = true;
  try { const me = Net.code, size = Net.pub, L = (await Net.probe(size, 3, 1300)).find(([c, n]) => c !== me && (n > 1 || c < me)); if (L && Net.code === me && lobby().length === 1 && S.ph !== 1) { Net.leave(); if (!await enter(L[0], size, true)) await enter('', size); } } catch (e) {} finally { hunting = false; }
}, 4000);
function autoStart() { // o primeiro da fila conta o tempo da sala pública
  const ps = lobby(), me = ps[0]?.me; if (!Net.pub || !Net.code || S.ph === 1 || !me || isHost) { wasLead = false; return; }
  const n = ps.length; if (!wasLead) { wasLead = true; last_n = n; due = now() + (n > 1 ? 10000 : 25000); } if (n > last_n) due = Math.max(now() + 7000, Math.min(due, now() + 12000)); last_n = n; if (n >= MODES[Net.pub].n) due = Math.min(due, now() + 1500);
  const s = Math.max(0, Math.ceil((due - now()) / 1000)); if (Net.mine.w !== s) Net.set({ w: s }); if (due <= now()) { wasLead = false; opt.p = -1; begin(); }
}
function back() { spect = false; if (!Net.code) { isHost = false; S.ph = 0; } show('menu'); }
async function enter(code, pub = 0, hush = false) {
  $('bNew').disabled = $('bJoin').disabled = true; $('net').textContent = code ? 'Entrando na sala ' + code + '…' : 'Criando a sala…';
  try { joinedAt = Date.now(); isHost = false; S.ph = 0; S.ep = 0; S.f = []; const real = await Net.join(code.toLowerCase(), { n: nick(), c: ch, j: joinedAt, s: Prog.skin(ch), l: Prog.level(ch), o: [opt.m, opt.p] }, pub); $('log').replaceChildren(); if (Net.pub) setOpt(Net.pub, -1); $('lcodeb').hidden = !!Net.pub; $('lcode').textContent = real.toUpperCase(); $('bInvite').hidden = Net.mode !== 'ws' || !!Net.pub; show('menu'); try { history.replaceState(null, '', Net.pub ? '#' : '#sala-' + real); } catch (e) {} netText(); return true; }
  catch (e) { if (!hush) V.toast(/^(not_granted|not_permitted|revoked)$/.test(e?.code) ? 'Esta conta ainda não foi convidada. Peça ao dono do jogo para convidar seu e-mail.' : e?.code === 'gone' ? 'Essa sala não está mais aberta. Peça um código novo.' : 'Não deu para entrar na sala. Confira a internet e tente de novo.'); }
  netText();
}
function leave() { isHost = false; S.ph = 0; S.ep = 0; Net.leave(); try { history.replaceState(null, '', '#'); } catch (e) {} show('menu'); }
Net.lost = () => { if (!Net.code) return; Net.room = null; leave(); V.toast('A conexão com a sala caiu. Entre de novo com o código.'); };
{ let off = false; setInterval(() => { if (Net.code && !Net.up) { off = true; V.toast('Internet oscilou. Voltando para a sala…'); } }, 1000); Net.onback = () => { if (off) V.toast('Conexão de volta!'); off = false; }; }
click('bInvite', async () => { const url = location.href.split('#')[0] + '#sala-' + Net.code; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ title: 'Zumbi Royale', text: 'Entra na minha sala do Zumbi Royale!', url }); await navigator.clipboard.writeText(url); V.toast('Link da sala copiado. Mande para os amigos!'); } catch (e) { if (e?.name !== 'AbortError') V.toast('Não deu para copiar. Passe o código da sala.'); } });
function netText() { const ok = Net.mode === 'room' || Net.mode === 'ws'; $('bNew').disabled = $('bJoin').disabled = !ok; $('bQuick').hidden = Net.mode !== 'ws'; $('bSolo').className = Net.mode === 'ws' ? '' : 'go'; $('net').textContent = ok ? 'Jogar agora junta você com quem estiver procurando partida. Para jogar com amigos, crie uma sala e passe o código.' : Net.mode === 'wait' ? 'Conectando o modo com amigos…' : 'Aqui dá para jogar com bots. As salas são só para quem entrou na conta Claude e foi convidado pelo dono do jogo.'; }
Net.onmode = () => { netText(); const m = /^#sala-([a-z0-9]{4,5})$/.exec(location.hash); if (m && (Net.mode === 'room' || Net.mode === 'ws')) enter(m[1].toUpperCase()); };
function lobby() { return Net.peers().filter(q => q.p.n || q.p.j).sort((a, b) => (a.p.j || 0) - (b.p.j || 0) || (a.peer < b.peer ? -1 : 1)); }
let lobbyKey = '';
function drawLobby() {
  $('home').hidden = !!Net.code; $('lobby').hidden = !Net.code; const own = myRoom(); for (const b of $('modes').children) b.disabled = !own && +b.dataset.m !== opt.m; $('map').disabled = !own; if (!Net.code) return;
  const ps = lobby(), L = ps[0], busy = S.ph === 1, ws = Net.mode === 'ws';
  if (!Net.pub && L && !L.me && Array.isArray(L.p.o) && (L.p.o[0] !== opt.m || L.p.o[1] !== opt.p) && MODES[L.p.o[0]]) setOpt(L.p.o[0], clamp(L.p.o[1] | 0, -1, MAPS.length - 1));
  if (!Net.pub && L?.me && (Net.mine.o?.[0] !== opt.m || Net.mine.o?.[1] !== opt.p)) Net.set({ o: [opt.m, opt.p] });
  const T = opt.m > 1 ? teamsOf(ps) : null, g = T?.get(Net.self); if (g !== undefined && Net.mine.g !== g) Net.set({ g });
  const hear = group(), key = JSON.stringify([ps.map(q => [q.peer, q.p.n, q.p.c, q.p.v, q.p.l, T?.get(q.peer), Social.speaking(q.peer), Social.muted.has(q.peer)]), hear.length, busy, S.me, opt, L?.p.w, Social.mic]); if (key === lobbyKey) return; lobbyKey = key;
  const li = (t, k = '') => { const e = document.createElement('li'); e.className = k; e.append(t); return e; }, who = q => { const e = li(String(q.p.n || 'Jogador').slice(0, 12) + (q.me ? ' (você)' : ''), Social.speaking(q.peer) ? 'on' : ''), c = CH[clamp(q.p.c | 0, 0, CMAX)], s = document.createElement('small'); e.style.setProperty('--c', c.color); s.textContent = c.short + (q.p.l > 1 ? ' nv. ' + (q.p.l | 0) : ''); if (q.p.v) e.insertAdjacentHTML('beforeend', $('bMic').querySelector('svg').outerHTML); e.append(s); if (!q.me && ws) { const b = document.createElement('button'), m = Social.muted.has(q.peer); b.textContent = m ? 'Ouvir' : 'Calar'; b.onclick = () => Social.mute(q.peer); e.append(b); } return e; };
  const rows = []; if (!T) rows.push(...ps.map(who)); else { const NM = ONE()[0].toUpperCase() + ONE().slice(1); for (let t = 0; t < seats(); t++) { const m = ps.filter(q => T.get(q.peer) === t); if (m.length) rows.push(li(`${NM} ${t + 1}` + (m.length < opt.m ? `, ${opt.m - m.length === 1 ? 'falta 1' : 'faltam ' + (opt.m - m.length)}` : ''), 't'), ...m.map(who)); } if (ps.length > 1 && !busy) { const b = document.createElement('button'), e = li('', 't'); b.textContent = 'Trocar de ' + ONE(); b.onclick = swap; e.append(b); rows.push(e); } rows.push(...ps.filter(q => !T.has(q.peer)).map(who)); }
  $('plist').replaceChildren(...rows);
  $('bStart').hidden = !!Net.pub || (!L?.me && !busy); $('bStart').disabled = busy; $('bStart').textContent = busy ? 'Partida rolando' : 'Começar';
  $('lhint').textContent = busy ? 'Você entra na próxima partida.' : Net.pub ? (L?.p.w >= 0 ? `Começa em ${L.p.w | 0} s. ` : '') + 'Quem procurar partida cai aqui; bots completam.' : L?.me ? `Bots completam as vagas até ${MODES[opt.m].n}.` : 'Esperando ' + String(L?.p.n || 'o líder').slice(0, 12) + ' começar.';
  $('chat').hidden = $('f1').hidden = !ws; $('bMic').hidden = !ws || (Net.pub && opt.m === 1); micText();
}
function swap() { const ps = lobby(), T = teamsOf(ps), n = seats(), a = T.get(Net.self) ?? 0; for (let k = 1; k < n; k++) { const t = (a + k) % n; if ([...T.values()].filter(x => x === t).length < opt.m) { Net.set({ g: t }); lobbyKey = ''; return; } } V.toast('Os outros times estão cheios.'); }
// ---------- Conversa e voz ----------
function micText() { const t = opt.m > 1 ? `só ${opt.m === 2 ? 'sua dupla' : 'seu trio'} ouve` : 'a sala toda ouve'; $('bMic').classList.toggle('on', Social.mic); $('bMic2').classList.toggle('on', Social.mic); $('bMic').querySelector('span').textContent = Social.mic ? `Microfone aberto: ${t}` : 'Abrir microfone'; }
async function mic() { if (Social.mic) Social.micOff(); else try { await Social.micOn(); if (S.ph !== 1 && !group().length) V.toast(opt.m > 1 ? 'Microfone aberto. Ainda não há ninguém no seu time para ouvir.' : 'Microfone aberto. Ainda não há mais ninguém na sala.'); } catch (e) { V.toast(e.name === 'NotAllowedError' ? 'O navegador bloqueou o microfone. Libere nas permissões do site.' : e.name === 'NotFoundError' ? 'Nenhum microfone encontrado neste aparelho.' : 'Não deu para abrir o microfone neste navegador.'); } lobbyKey = ''; micText(); }
click('bMic', mic); click('bMic2', mic);
const nameOf = id => String(Net.peers().find(q => q.peer === id)?.p.n || 'Jogador').slice(0, 12), colOf = id => CH[clamp(Net.peers().find(q => q.peer === id)?.p.c | 0, 0, CMAX)].color;
function line(id, t, tm) { const mk = () => { const d = document.createElement('div'), b = document.createElement('b'); b.style.setProperty('--c', colOf(id)); b.textContent = nameOf(id) + ': '; if (tm) { const i = document.createElement('i'); i.textContent = `[${ONE()}] `; d.append(i); } d.append(b, t); return d; }; const L = $('log'); L.append(mk()); while (L.children.length > 60) L.firstChild.remove(); L.scrollTop = 1e6; if (screen === 'game') { const e = mk(); $('talk').append(e); while ($('talk').children.length > 4) $('talk').firstChild.remove(); setTimeout(() => e.remove(), 7000); } }
function send(inp) { const t = inp.value.trim().slice(0, 160); inp.value = ''; if (!t || !Net.code) return; const tm = S.ph === 1 && S.me >= 0 ? S.md > 1 : false; Net.say({ t }, tm ? group() : null); line(Net.self, t, tm); } // na partida em equipe, a mensagem vai só para o time
$('f1').onsubmit = e => { e.preventDefault(); send($('i1')); }; $('say2').onsubmit = e => { e.preventDefault(); send($('i2')); $('say2').hidden = true; $('i2').blur(); };
click('bTalk', () => { const h = $('say2').hidden = !$('say2').hidden; $('emos').hidden = true; $('i2').placeholder = S.md > 1 ? `Só ${S.md === 2 ? 'sua dupla' : 'seu trio'} lê` : 'Todos na sala leem'; if (!h) $('i2').focus(); });
const emo = V.emo = new Map(), putEmo = (i, e) => { if (i >= 0) { emo.set(i, { e, t: now() }); Snd.play('ui'); } };
Social.EMO.forEach((e, k) => { const b = document.createElement('button'); b.textContent = e; b.setAttribute('aria-label', 'Reação ' + e); b.onclick = () => { $('emos').hidden = true; if (now() - (emo.get(S.me)?.t || -9e9) < 1200) return; putEmo(S.me, k); if (Net.code) Net.say({ e: k }); }; $('emos').append(b); });
click('bEmo', () => { $('emos').hidden = !$('emos').hidden; $('say2').hidden = true; });
Social.bind(group, (id, t, tm) => { if (Net.peers().some(q => q.peer === id)) { line(id, t, tm); Snd.play('tick', .5); } }, (id, e) => putEmo(S.r.findIndex(r => r[0] === id), e));
setInterval(() => { Social.step(); autoStart(); if (screen === 'game') { $('bTalk').hidden = !Net.code || Net.mode !== 'ws'; $('bMic2').hidden = !Net.code || Net.mode !== 'ws' || (Net.pub && S.md === 1); micText(); } }, 200);
// ---------- Celular ----------
if (document.documentElement.requestFullscreen && matchMedia('(pointer:coarse)').matches && !matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches) { $('bFull').hidden = false; click('bFull', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screenLock()).catch(() => {})); document.addEventListener('fullscreenchange', () => $('bFull').textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'); }
const screenLock = () => window.screen.orientation?.lock?.('landscape').catch(() => {});
V.buzz = p => { try { if (Snd.on) navigator.vibrate?.(p); } catch (e) {} };
let wake = null; setInterval(async () => { const on = screen === 'game' && !document.hidden; if (on && !wake) { wake = 1; try { wake = await navigator.wakeLock?.request('screen') || 1; wake.addEventListener?.('release', () => wake = null); } catch (e) {} } else if (!on && wake) { try { await wake.release?.(); } catch (e) {} wake = null; } }, 3000);
function show(s) { Cine.stop(); screen = s; $('menu').hidden = s !== 'menu'; $('game').hidden = s !== 'game'; $('end').hidden = true; $('feed').replaceChildren(); $('talk').replaceChildren(); $('emos').hidden = $('say2').hidden = true; if (s === 'menu') drawProg(); $('mid').textContent = ''; sticks.clear(); lobbyKey = ''; if (s === 'game') { spect = false; shownEnd = 0; document.activeElement?.blur?.(); } }
V.feed = (id, by) => { const a = S.f[id], d = document.createElement('div'); d.textContent = by >= 0 ? `${S.f[by].name} eliminou ${a.name}` : `${a.name} ${by === -1 ? 'sumiu no gás' : 'virou lanche da horda'}`; if (id === S.me || by === S.me) d.style.color = '#ffc629'; $('feed').append(d); while ($('feed').children.length > 4) $('feed').firstChild.remove(); setTimeout(() => d.remove(), 5000); };

// ---------- Controles ----------
const keys = new Set(), sticks = new Map(), mouse = { x: 0, y: 0, down: false, sup: false };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys.add(e.code); if (screen === 'game') { if (/Space|Arrow/.test(e.code)) e.preventDefault(); useTouch = false; if (e.code === 'Space' && !e.repeat) mouse.sup = true; } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); mouse.down = false; sticks.clear(); }); addEventListener('contextmenu', e => { if (screen === 'game') e.preventDefault(); });
const supBtn = () => { const r = clamp(Math.min(W, H) * .095, 34, 52); return W < H ? { x: W - r * 1.7, y: H - r * 7.2, r } : { x: W - r * 4.1, y: H - r * 1.55, r }; }, fireBtn = () => { const r = clamp(Math.min(W, H) * .13, 46, 72); return { x: W - r * 1.5, y: H - r * 1.75, r }; }, moveBtn = () => { const r = clamp(Math.min(W, H) * .13, 46, 72); return { x: r * 1.7, y: H - r * 1.75, r }; };
const gl = $('gl');
gl.addEventListener('pointerdown', e => {
  Snd.init(); if (screen !== 'game') return; e.preventDefault(); try { gl.setPointerCapture(e.pointerId); } catch (x) {}
  if (e.pointerType === 'mouse') { useTouch = false; mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 2) mouse.sup = true; else if (e.button === 0) mouse.down = true; return; }
  useTouch = true; const x = e.clientX, y = e.clientY, sb = supBtn(), me = S.f[S.me], has = k => [...sticks.values()].some(s => s.k === k);
  if (me?.sup >= 100 && hyp(x - sb.x, y - sb.y) < sb.r * 1.35) sticks.set(e.pointerId, { k: 'sup', ox: x, oy: y, x, y, R: sb.r * 1.3 });
  else if (x < W * .45) { if (!has('mv')) sticks.set(e.pointerId, { k: 'mv', ox: x, oy: y, x, y, R: moveBtn().r }); }
  else if (!has('atk')) sticks.set(e.pointerId, { k: 'atk', ox: x, oy: y, x, y, R: fireBtn().r });
});
gl.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; return; } const s = sticks.get(e.pointerId); if (!s) return; s.x = e.clientX; s.y = e.clientY; const d = hyp(s.x - s.ox, s.y - s.oy); if (d > s.R * .3) s.drag = true; if (s.k === 'mv' && d > s.R * 1.4) { const k = 1 - s.R * 1.4 / d; s.ox += (s.x - s.ox) * k; s.oy += (s.y - s.oy) * k; } });
const up = e => { if (e.pointerType === 'mouse') { if (e.button === 0) mouse.down = false; return; } const s = sticks.get(e.pointerId); sticks.delete(e.pointerId); if (!s || s.k === 'mv' || e.type === 'pointercancel') return; const f = S.f[S.me]; if (!f) return;
  const d = hyp(s.x - s.ox, s.y - s.oy); if (s.drag && d < s.R * .3) return; // voltou ao centro: cancela
  const A = s.drag ? stickAim(f, s) : autoAim(f, s.k === 'sup'); tryFire(f, s.k === 'sup', A.a, A.dist); };
gl.addEventListener('pointerup', up); gl.addEventListener('pointercancel', up);
const stickAim = (f, s) => { const w = s.k === 'sup' ? CH[f.ch].sp : CH[f.ch].atk; return { a: Math.atan2(s.x - s.ox, s.y - s.oy), dist: Math.min(1, hyp(s.x - s.ox, s.y - s.oy) / s.R) * w.rg, sup: s.k === 'sup' }; };
function autoAim(f, sup) {
  const w = sup ? CH[f.ch].sp : CH[f.ch].atk, rg = w.rg * 1.12, ok = o => w.lob || sight(f.x, f.z, o.x, o.z);
  const t = nearest(f, S.f, rg, o => !o.pl && !mate(o.i, f.i) && canSee(f, o) && ok(o)) || nearest(f, foeZ(f), rg, ok) || nearest(f, M.crates.map((c, i) => ({ x: c[0], z: c[1], i })), rg, o => M.alive[o.i] && ok(o));
  if (!t) return { a: f.a, dist: w.rg * .7 }; const o = t.o, lead = w.lob ? 0 : t.d / (w.sp || 99) * .6, vx = o.vx || 0, vz = o.vz || 0; return { a: Math.atan2(o.x + vx * lead - f.x, o.z + vz * lead - f.z), dist: t.d };
}
function control(f, dt) { // move o meu lutador neste aparelho; devolve a mira para desenhar
  if (!f || f.pl || S.ph !== 1) return null; fuel(f, dt);
  if (f.dash) { dashStep(f, dt); if (!f.dash && isHost) f.land = true; return null; }
  stepStep(f, dt);
  let x = 0, z = 0, A = null; const K = (...c) => c.some(k => keys.has(k));
  if (K('KeyA', 'ArrowLeft')) x--; if (K('KeyD', 'ArrowRight')) x++; if (K('KeyW', 'ArrowUp')) z--; if (K('KeyS', 'ArrowDown')) z++;
  for (const s of sticks.values()) { if (s.k === 'mv') { const d = hyp(s.x - s.ox, s.y - s.oy); if (d > s.R * .14) { const k = Math.min(1, d / (s.R * .75)) / d; x = (s.x - s.ox) * k; z = (s.y - s.oy) * k; } } else if (s.drag && hyp(s.x - s.ox, s.y - s.oy) >= s.R * .3) A = stickAim(f, s); }
  const l = hyp(x, z); if (l > 1) { x /= l; z /= l; } if (f.conf > S.t) { x = -x; z = -z; }
  if (S.t >= 0 && f.stun < S.t) { if (l > .05) { const v = speed(f); slide(f, x * v * dt, z * v * dt, F_R); f.a = Math.atan2(x, z); }
    if (!useTouch) { const p = V.ground(mouse.x, mouse.y); if (p) { const a = Math.atan2(p[0] - f.x, p[1] - f.z), dist = hyp(p[0] - f.x, p[1] - f.z), sup = mouse.sup && f.sup >= 100; if (mouse.sup) { if (sup) tryFire(f, true, a, dist); mouse.sup = false; } else if (mouse.down) tryFire(f, false, a, dist); if (!touch) A = { a, dist, sup: false }; if (l < .05 && !touch) f.a = a; } } }
  return A;
}

// ---------- HUD ----------
const FONT = "'Lilita One',Impact,sans-serif";
function text(s, x, y, z, c = '#fff', al = 'center') { g.font = z + 'px ' + FONT; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = Math.max(3, z * .24); g.strokeStyle = '#14171b'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
function bar(x, y, w, h, k, c) { g.fillStyle = '#14171b'; g.beginPath(); g.roundRect(x - 2, y - 2, w + 4, h + 4, 4); g.fill(); g.fillStyle = c; if (k > 0) { g.beginPath(); g.roundRect(x, y, w * clamp(k, 0, 1), h, 2); g.fill(); } }
function drawHud(dt, foc) {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H); if (screen !== 'game') return; const z = clamp(Math.min(W, H) / 560, .72, 1.15), bw = 62 * z;
  if (V.ci) { (V.ci.labels || []).forEach(([x, y, u], i) => text(i + 1 + 'º', x, y, clamp(u * .62, 18, 60), ['#ffd84a', '#dfe8f5', '#e09a5c'][i])); return; }
  for (const q of S.z.values()) if (q.ty >= 2 || q.hp < ZT[q.ty].hp) { if (inBush(q.x, q.z)) continue; const [x, y, d] = V.project(q.x, q.ty === 2 ? 5.4 : 2.7, q.z); if (d < 1) { bar(x - bw * .35, y, bw * .7, 5 * z, q.hp / ZT[q.ty].hp, '#ff5c5c'); if (q.o >= 0 && q.o === S.me) text('Aliado', x, y - 5, 12 * z, '#b8ff3d'); if (q.ty === 2) text('Gigante', x, y - 8, 15 * z, '#ff8f8f'); } }
  for (const f of S.f) { if (!live(f) || !f.vis) continue; const [x, y, d] = V.project(f.x, (f.dash && !CH[f.ch].sp.low ? 4 : 3) + V.tall(f.ch), f.z), me = f.i === S.me, pal = !me && S.me >= 0 && mate(f.i, S.me); if (d > 1 || x < -60 || x > W + 60) continue;
    text(f.name, x, y - 7 * z, 15 * z, me ? '#8dff5a' : pal ? '#8fd8ff' : '#fff'); bar(x - bw / 2, y, bw, 9 * z, f.hp / maxHp(f), me ? '#6dea48' : pal ? '#3fa9f5' : '#ff5c5c'); g.lineWidth = 2; text(Math.max(0, Math.round(f.hp)), x, y + 9 * z, 11 * z);
    if (f.br) text('+' + f.br, x + bw / 2 + 13 * z, y + 9 * z, 14 * z, '#ff9ecb'); if (me) for (let i = 0; i < 3; i++) bar(x - bw / 2 + i * bw / 3 + 1, y + 14 * z, bw / 3 - 4, 5 * z, clamp(f.ammo - i, 0, 1), f.ammo >= i + 1 ? '#ffa02f' : '#a8643a');
    const em = emo.get(f.i), eu = em ? (now() - em.t) / 2600 : 1; if (eu < 1) { const r = 23 * z * Math.min(1, eu * 12), Y = y - 48 * z; g.globalAlpha = Math.min(1, (1 - eu) * 5); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, Y, r, 0, TAU); g.moveTo(x - 7 * z, Y + r * .8); g.lineTo(x, Y + r * 1.4); g.lineTo(x + 7 * z, Y + r * .8); g.fill(); g.font = r * 1.25 + 'px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(Social.EMO[em.e], x, Y + r * .43); g.globalAlpha = 1; }
    const pid = f.peer && Net.code && Social.speaking(f.peer); if (pid) { for (let k = 0; k < 3; k++) bar(x + bw / 2 + 5 * z + k * 6 * z, y - 9 * z - k * 4 * z, 3 * z, (6 + k * 5) * z, 1, '#b8ff3d'); } }
  for (let i = V.nums.length - 1; i >= 0; i--) { const n = V.nums[i]; n.l -= dt * 1.5; if (n.l <= 0) { V.nums.splice(i, 1); continue; } const [x, y] = V.project(n.x, n.y + (1 - n.l) * 1.6, n.z); g.globalAlpha = Math.min(1, n.l * 2); text(n.d, x, y, (n.d > 900 ? 26 : 19) * z, n.me ? '#ff6a5c' : '#fff45c'); g.globalAlpha = 1; }
  // minimapa
  const ms = clamp(Math.min(W, H) * .23, 84, 128), mx = W - ms - 12, my_ = 10, mp = v => (v + HALF) / (HALF * 2) * ms; g.save(); g.beginPath(); g.roundRect(mx, my_, ms, ms, 12); g.clip(); g.drawImage(V.miniMap, mx, my_, ms, ms); g.fillStyle = 'rgba(190,60,200,.6)'; g.beginPath(); g.rect(mx, my_, ms, ms); g.arc(mx + ms / 2, my_ + ms / 2, zoneR(S.t) / HALF * ms / 2, 0, TAU, true); g.fill();
  M.crates.forEach((c, i) => { if (M.alive[i]) { g.fillStyle = '#ffe08a'; g.fillRect(mx + mp(c[0]) - 1.5, my_ + mp(c[1]) - 1.5, 3, 3); } }); for (const q of S.z.values()) if (q.ty === 2) { g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(mx + mp(q.x), my_ + mp(q.z), 4.5, 0, TAU); g.fill(); }
  if (S.md > 1 && S.me >= 0) for (const f of S.f) if (f.i !== S.me && !f.pl && mate(f.i, S.me)) { g.fillStyle = '#3fa9f5'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(mx + mp(f.x), my_ + mp(f.z), 4, 0, TAU); g.fill(); g.stroke(); }
  if (foc) { g.fillStyle = '#fff'; g.strokeStyle = '#14171b'; g.lineWidth = 2; g.beginPath(); g.arc(mx + mp(foc.x), my_ + mp(foc.z), 4.5, 0, TAU); g.fill(); g.stroke(); } g.restore(); g.strokeStyle = '#14171b'; g.lineWidth = 3; g.beginPath(); g.roundRect(mx, my_, ms, ms, 12); g.stroke();
  const me = S.f[S.me]; if (!me || me.pl || S.ph !== 1) return;
  if (hyp(me.x, me.z) > zoneR(S.t) && S.t > 0) { g.fillStyle = `rgba(200,60,200,${.18 + Math.sin(now() / 120) * .08})`; g.fillRect(0, 0, W, H); text('Saia do gás!', W / 2, H * .3, 34 * z, '#ff9ef0'); }
  const sb = supBtn(), full = me.sup >= 100, st = k => [...sticks.values()].find(s => s.k === k), disc = (x, y, r, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; };
  if (useTouch) for (const [k, b, c] of [['mv', moveBtn(), '#7fe6ff'], ['atk', fireBtn(), '#ff5c5c']]) { const s = st(k), ox = s ? s.ox : b.x, oy = s ? s.oy : b.y; disc(ox, oy, b.r, '#14171b', .35); let dx = 0, dy = 0; if (s) { dx = s.x - s.ox; dy = s.y - s.oy; const d = hyp(dx, dy), m = Math.min(1, b.r / (d || 1)); dx *= m; dy *= m; } disc(ox + dx, oy + dy, b.r * .5, c, .9); }
  { const r = sb.r, s = st('sup'), p = full ? 1 + Math.sin(now() / 140) * .05 : 1; let dx = 0, dy = 0; if (s) { dx = s.x - s.ox; dy = s.y - s.oy; const d = hyp(dx, dy), m = Math.min(1, s.R / (d || 1)); dx *= m; dy *= m; disc(sb.x, sb.y, s.R, '#14171b', .35); }
    const X = sb.x + dx, Y = sb.y + dy; disc(X, Y, r * p + 4, '#14171b', 1); disc(X, Y, r * p, full ? '#ffc629' : '#3c444c', 1); if (!full) { g.strokeStyle = '#ffc629'; g.lineWidth = 7; g.beginPath(); g.arc(X, Y, r - 5, -Math.PI / 2, -Math.PI / 2 + TAU * me.sup / 100); g.stroke(); }
    // caveira do super
    g.fillStyle = full ? '#14171b' : '#8d86b5'; g.beginPath(); g.arc(X, Y - r * .1, r * .42, 0, TAU); g.roundRect(X - r * .24, Y + r * .12, r * .48, r * .34, 4); g.fill(); g.fillStyle = full ? '#ffc629' : '#3c444c'; for (const q of [-1, 1]) { g.beginPath(); g.arc(X + q * r * .16, Y - r * .08, r * .11, 0, TAU); g.fill(); } if (!useTouch) text('Espaço', X, Y + r + 18, 14); }
}
let lastSec = 99;
function texts() {
  if (screen !== 'game') return; const put = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  const nt = nTeams(), one = MODES[S.md].one; put('tAlive', S.md > 1 ? nt + ' ' + one + (nt === 1 ? '' : 's') : S.ph === 2 ? '1 vivo' : nAlive() + ' vivos'); const t = S.t, w = t < 20 ? ['Gás em ', 20] : t < 80 ? ['Gás fechando ', 80] : t < 95 ? ['Gás em ', 95] : t < 140 ? ['Gás fechando ', 140] : t < 155 ? ['Gás em ', 155] : null; put('tGas', S.ph === 1 && t > 0 ? (w ? w[0] + Math.ceil(w[1] - t) + 's' : 'Gás final!') : '');
  const sec = Math.ceil(-t); if (S.ph === 1 && S.ff) put('mid', 'Avançando até o golpe final'); else if (S.ph === 1 && t < 1) { put('mid', sec > 0 ? String(sec) : 'Sobreviva!'); if (sec !== lastSec && sec >= 0) { lastSec = sec; Snd.play(sec ? 'tick' : 'go'); } } else { put('mid', t > BOSS_AT && t < BOSS_AT + 3 && S.ph === 1 ? 'O gigante acordou!' : ''); lastSec = 99; }
  const me = S.f[S.me], down = me && me.pl === 99 && S.ph === 1; if (down) put('mid', me.back < BACK_END + BACK_T ? `Você volta em ${Math.max(1, Math.ceil(me.back - t))}` : S.md === 2 ? 'Torça pela sua dupla' : 'Torça pelo seu trio');
  const done = S.ph === 2 || (me && me.pl > 0 && !down), stage = S.ph === 2 ? 2 : done ? 1 : 0;
  if (stage === 2 && shownEnd < 2) { shownEnd = 2; $('end').hidden = true; sticks.clear(); mouse.down = mouse.sup = false; Cine.start(() => { ranking(); if (Net.pub) { const ep = S.ep; setTimeout(() => { if (Net.pub && screen === 'game' && S.ph === 2 && S.ep === ep) back(); }, 16000); } }); }
  if (stage === 1 && !shownEnd && !spect) { const first = !shownEnd; shownEnd = stage; const win = S.f.find(f => f.pl === 1), mine = me?.pl; prize(me); $('eT').textContent = !me ? (win?.name || '') + ' venceu!' : mine === 1 ? 'Você venceu!' : mine + 'º lugar';
    $('eS').textContent = (me ? `${me.ki} ${me.ki === 1 ? 'eliminação' : 'eliminações'} e ${me.br} ${me.br === 1 ? 'cérebro' : 'cérebros'}.` : '') + (stage === 2 && mine !== 1 && me ? ` ${win?.name} foi quem sobrou.` : ''); $('bSpec').hidden = stage === 2; $('bBack').textContent = Net.code ? 'Voltar à sala' : 'Voltar ao menu';
    setTimeout(() => { if (screen === 'game' && shownEnd === 1 && !spect) { $('rank').hidden = true; $('end').hidden = false; if (first || mine === 1) Snd.play(mine === 1 ? 'win' : 'lose'); } }, 900); }
}

function prize(me) { const a = me && Prog.award(me, S.ep, S.md, me.pl); if (a) { $('eP').textContent = `${a.t >= 0 ? '+' : ''}${a.t} troféus, +${a.x} de experiência` + (a.up ? `. ${CH[me.ch].short} subiu para o nível ${a.up}!` : '') + (a.skin ? ` Visual novo: ${a.skin}.` : ''); } $('eP').hidden = !me; }
function ranking() { // painel do pódio: os 3 primeiros e a minha colocação
  if (S.md > 1) return rankTeams(); prize(S.f[S.me]);
  const me = S.f[S.me], top = [...S.f].sort((a, b) => a.pl - b.pl).slice(0, 3), el = (t, s) => { const e = document.createElement(t); e.textContent = s; return e; };
  $('rank').replaceChildren(...top.map(f => { const li = el('li', ''), b = el('b', f.pl + 'º'), d = document.createElement('div'); if (f === me) li.className = 'me'; d.append(el('strong', f.name), el('small', CH[f.ch].name), el('small', `${f.ki} ${f.ki === 1 ? 'eliminação' : 'eliminações'}`)); li.append(b, d); return li; }));
  $('eT').textContent = !me ? top[0].name + ' venceu!' : me.pl === 1 ? 'Você venceu!' : me.pl + 'º lugar'; $('eS').textContent = me && me.pl > 3 ? `Você fez ${me.ki} ${me.ki === 1 ? 'eliminação' : 'eliminações'} e pegou ${me.br} ${me.br === 1 ? 'cérebro' : 'cérebros'}.` : '';
  $('eS').hidden = !$('eS').textContent; $('rank').hidden = false; $('bSpec').hidden = true; $('bBack').textContent = Net.code ? 'Voltar à sala' : 'Voltar ao menu'; $('end').hidden = false; if (me && me.pl > 1) Snd.play('lose');
}

function rankTeams() {
  const me = S.f[S.me], el = (t, s) => { const e = document.createElement(t); e.textContent = s; return e; }, w = S.md === 2 ? 'dupla' : 'trio'; prize(me);
  $('rank').replaceChildren(...[1, 2, 3].map(n => { const T = S.f.filter(f => f.pl === n), li = el('li', ''), d = document.createElement('div'), k = T.reduce((a, f) => a + f.ki, 0); if (T.includes(me)) li.className = 'me'; d.append(el('strong', T.map(f => f.name).join(' e ').replace(/ e (?=.* e )/, ', ')), el('small', T.map(f => CH[f.ch].short).join(', ')), el('small', `${k} ${k === 1 ? 'eliminação' : 'eliminações'}`)); li.append(el('b', n + 'º'), d); return li; }));
  $('eT').textContent = !me ? `Fim: ${S.f.filter(f => f.pl === 1).map(f => f.name).join(' e ')}` : me.pl === 1 ? (S.md === 2 ? 'Sua dupla venceu!' : 'Seu trio venceu!') : me.pl + 'º lugar'; $('eS').textContent = me && me.pl > 3 ? `Sua equipe ficou em ${me.pl}º. Você fez ${me.ki} ${me.ki === 1 ? 'eliminação' : 'eliminações'}.` : '';
  $('eS').hidden = !$('eS').textContent; $('rank').hidden = false; $('bSpec').hidden = true; $('bBack').textContent = Net.code ? 'Voltar à sala' : 'Voltar ao menu'; $('end').hidden = false; if (me && me.pl > 1) Snd.play('lose');
}

// ---------- Laço ----------
let last = now(), slow = 0, frames = 0;
function resize() { W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2); hud.width = W * DPR; hud.height = H * DPR; V.resize(); } addEventListener('resize', resize); resize();
function tick(dt, draw) {
  const peers = Net.code ? netStep() : Net.peers();
  if (S.ph === 1 && S.ep !== seenEp && Net.code) { seenEp = S.ep; if (S.me >= 0) show('game'); }
  let A = null;
  if (S.ph) { let left = dt; while (left > 1e-4) { const d = Math.min(left, .034); left -= d; if (S.ph === 1) S.t += d; const me = S.f[S.me]; if (me && !(me.bot && !isHost)) A = control(me, d) || A; stepProj(V.ci ? d * V.ci.rate : d); if (isHost) hostStep(d, peers); else if (Net.code) clientStep(d); } sendMe(); }
  if (isHost && S.ff) for (const t0 = now(); S.ff && S.ph === 1 && now() - t0 < 9;) { S.t += .034; stepProj(.034); hostStep(.034, peers); }
  if (!draw) return;
  const me = S.f[S.me], foc = screen === 'game' && S.f.length ? (me && live(me) ? me : (me && S.f.find(f => !f.pl && mate(f.i, S.me))) || S.f.find(f => f.pl === 1 && !f.dn) || S.f.filter(f => !f.pl).sort((a, b) => b.ki - a.ki || a.i - b.i)[0]) : null;
  if (screen === 'game' && V.ci?.draw(dt)); else if (screen === 'game') V.draw(dt, V.ci ? null : foc, me && !me.pl && S.ph === 1 ? A : null); else { V.nums.length = 0; V.drawMenu(dt, ch, Prog.skin(ch)); drawLobby(); }
  drawHud(dt, foc); texts(); Snd.step(dt);
}
function frame() {
  requestAnimationFrame(frame); const t = now(), dt = Math.min(.25, (t - last) / 1000); last = t;
  if (V.auto && V.q && ++frames > 90 && screen === 'game') { slow = lerp(slow, dt, .02); if (slow > .028 && frames > 240) { V.setQ(V.q - 1); frames = 0; slow = .016; } }
  tick(dt, true);
}
// aba escondida: segue publicando devagar em vez de congelar
setInterval(() => { if (document.hidden && Net.code && now() - last > 200) { const t = now(), dt = Math.min(1, (t - last) / 1000); last = t; tick(dt, false); } }, 250);

V.portraits().forEach((c, i) => { const b = document.createElement('button'), s = document.createElement('span'); b.style.background = CH[i].color; s.textContent = CH[i].short; b.append(c, s); if (CH[i].title) { b.className = 'new'; } b.setAttribute('aria-label', CH[i].name + (CH[i].title ? ', novo' : '')); b.onclick = () => { Snd.init(); Snd.play('ui'); pickChar(i); }; $('chars').append(b); });
setOpt(opt.m, opt.p); pickChar(ch); $('chars').children[ch].scrollIntoView({ block: 'nearest', inline: 'center' }); show('menu'); $('load').remove(); if (!LS.get('help')) $('help').hidden = false;
netText(); requestAnimationFrame(frame); Net.init();
window.ZR = { S, M, Net, my, tick, get isHost() { return isHost; }, get P() { return P; }, autoAim, CH, opt, group, lobby, teamsOf, setOpt, quick, get screen() { return screen; } };
}
