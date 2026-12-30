// Contas no servidor: confere quem é a pessoa e grava o prêmio da partida. O banco só aceita prêmio com a chave ZR_CHAVE.
const URL = process.env.ZR_CONTAS || 'https://exdqlmfgdcexhamkhgih.supabase.co', KEY = 'sb_publishable_XbnJri8-kT3YmyWpK6V3QA_Z78BSm_n'; // chave pública, feita para aparecer no navegador
const go = (path, body, token) => fetch(URL + path, { method: body ? 'POST' : 'GET', headers: { apikey: KEY, 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(7000) });
const espera = ms => new Promise(r => setTimeout(r, ms)), ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
module.exports = {
  // devolve o número da conta, ou null se a entrada não valer
  async quem(token) {
    if (!process.env.ZR_CHAVE || typeof token !== 'string' || token.length > 4000 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return null;
    try { const r = await go('/auth/v1/user', null, token); if (!r.ok) return null; const id = (await r.json()).id; return ID.test(id) ? id : null; } catch { return null; }
  },
  // repete se a rede falhar; o banco reconhece a partida repetida e não paga duas vezes
  async premiar(partida, pessoa, r) {
    for (let n = 0; n < 4; n++) {
      if (n) await espera(400 * 3 ** (n - 1));
      try { const q = await go('/rest/v1/rpc/partida_premiar', { chave: process.env.ZR_CHAVE, partida, pessoa, r }); if (q.ok) return await q.json(); if (q.status < 500 && q.status !== 429) { console.error('prêmio recusado', q.status); return null; } } catch { }
    }
    console.error('prêmio não gravado: sem contato com o banco'); return null;
  },
};
