'use strict';
// ---------- Conta (opcional): entrada pelo Google e progresso guardado na nuvem ----------
const Conta = (() => {
  const URL0 = window.ZR_CONTAS || 'https://exdqlmfgdcexhamkhgih.supabase.co', KEY = 'sb_publishable_XbnJri8-kT3YmyWpK6V3QA_Z78BSm_n'; // chave pública
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const go = (path, body, token) => fetch(URL0 + path, { method: body ? 'POST' : 'GET', headers: { apikey: KEY, 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout?.(9000) });
  const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  const C = { on: false, state: 'fora', perfil: null, change: () => {}, note: () => {} }; // state: fora | abrindo | dentro | falha
  let ses = null; const keep = r => { ses = { a: r.access_token, r: r.refresh_token, at: Date.now() + r.expires_in * 1000 }; put('zr-conta', ses); };
  const set = (s, p) => { C.state = s; C.perfil = p || null; Prog.use(p || null); C.change(); };
  const lock = f => navigator.locks ? navigator.locks.request('zr-conta', f) : f(); // duas abas não renovam ao mesmo tempo
  C.token = async (force = false) => {
    if (!ses) return null; if (!force && ses.at - Date.now() > 60000) return ses.a; const old = ses.a;
    return lock(async () => {
      ses = get('zr-conta'); if (!ses) { set('fora'); return null; } if (ses.a !== old && ses.at - Date.now() > 60000) return ses.a;
      const r = await go('/auth/v1/token?grant_type=refresh_token', { refresh_token: ses.r });
      if (r.ok) { keep(await r.json()); return ses.a; }
      if (r.status >= 400 && r.status < 500 && r.status !== 429) { ses = null; put('zr-conta', null); set('fora'); C.note('Sua entrada venceu. Entre de novo na conta.'); return null; }
      throw new Error('conta ' + r.status);
    });
  };
  const rpc = async (name, body) => {
    for (let n = 0; n < 2; n++) { const t = await C.token(n > 0); if (!t) throw new Error('fora'); const r = await go('/rest/v1/rpc/' + name, body, t); if (r.status === 401 && !n) continue; if (!r.ok) throw new Error(name + ' ' + r.status); const x = await r.text(); return x ? JSON.parse(x) : null; }
  };
  C.load = async nick => { if (!ses) return; if (C.state !== 'dentro') { C.state = 'abrindo'; C.change(); } try { const p = await rpc('conta_entrar', { apelido: nick }); set('dentro', p); } catch (e) { if (ses && C.state !== 'dentro') set('falha'); } };
  C.login = async () => {
    const v = b64(crypto.getRandomValues(new Uint8Array(48))), h = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))));
    put('zr-ida', { v, h: location.hash, t: Date.now() });
    location.href = URL0 + '/auth/v1/authorize?' + new URLSearchParams({ provider: 'google', redirect_to: location.origin + '/', code_challenge: h, code_challenge_method: 's256' });
  };
  C.logout = async () => { const t = ses?.a; ses = null; put('zr-conta', null); set('fora'); if (t) try { await go('/auth/v1/logout?scope=local', {}, t); } catch (e) {} };
  C.erase = async () => { await rpc('conta_apagar', {}); ses = null; put('zr-conta', null); set('fora'); };
  C.nick = apelido => rpc('conta_apelido', { apelido }).catch(() => {});
  C.skin = (lutador, visual) => rpc('conta_visual', { lutador, visual }).catch(() => C.note('Não deu para guardar o visual na conta.'));
  C.canImport = () => C.state === 'dentro' && !C.perfil.importado && !get('zr-importado') && Prog.local.games > 0;
  C.import = async () => { const p = await rpc('conta_importar', { d: Prog.local }); put('zr-importado', 1); set('dentro', p); };
  C.take = p => { if (p && C.state === 'dentro') set('dentro', p); }; // progresso novo que veio do servidor
  C.start = async nick => { // a primeira parte roda antes da rede da sala, para não perder o convite
    if (!window.ZR_WS) return; const q = new URLSearchParams(location.search), code = q.get('code'), err = q.get('error_description') || q.get('error'), ida = get('zr-ida'); ses = get('zr-conta');
    if (ida && (code || err)) { put('zr-ida', null); for (const k of ['code', 'error', 'error_code', 'error_description', 'state']) q.delete(k); const s = q.toString(); history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + (/^#sala-[a-z0-9]{4,8}$/.test(ida.h) ? ida.h : '')); }
    if (ida && code) { C.on = true; C.state = 'abrindo'; C.change(); try { const r = await go('/auth/v1/token?grant_type=pkce', { auth_code: code, code_verifier: ida.v }); if (!r.ok) throw new Error(r.status); keep(await r.json()); } catch (e) { C.state = 'fora'; C.note('Não deu para entrar na conta. Tente de novo.'); } }
    else if (ida && err) C.note('A entrada na conta foi cancelada.');
    if (ses) { C.on = true; return C.load(nick()); }
    try { const r = await go('/auth/v1/settings'); C.on = r.ok && !!(await r.json()).external?.google; } catch (e) {} C.change(); // o botão só aparece quando a entrada estiver funcionando
  };
  return C;
})();
