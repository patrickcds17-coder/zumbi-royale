'use strict';
// ---------- Ajustes de controle e mira (guardados no aparelho) ----------
const Pad = (() => {
  const P = { left: false, size: 1, hold: true, aim: '', as: 1, vib: true, full: true, touch: matchMedia('(pointer:coarse)').matches, safe: { l: 0, r: 0, t: 0, b: 0 } };
  const K = ['left', 'size', 'hold', 'aim', 'as', 'vib', 'full'];
  try { const o = JSON.parse(localStorage.getItem('zr-pad') || '{}'); for (const k of K) if (typeof o[k] === typeof P[k]) P[k] = o[k]; if (o.help === false && !('as' in o)) P.as = 0; Object.assign(P, { saved: o }); } catch (e) {}
  if (!['auto', 'hyb', 'man'].includes(P.aim)) P.aim = P.touch ? 'hyb' : 'man'; // quem já jogava continua com a mira que tinha
  if (![0, .5, 1, 1.35].includes(P.as)) P.as = 1;
  // teclas do computador: guardamos a posição da tecla e o nome que ela tem no teclado da pessoa
  const ACT = [['up', 'Cima', 'KeyW'], ['left', 'Esquerda', 'KeyA'], ['down', 'Baixo', 'KeyS'], ['right', 'Direita', 'KeyD'], ['fire', 'Atirar', 'KeyF'], ['sup', 'Super', 'Space']], DEF = Object.fromEntries(ACT.map(([k, , c]) => [k, c]));
  const FIX = { Space: 'Espaço', ArrowUp: 'Seta ↑', ArrowDown: 'Seta ↓', ArrowLeft: 'Seta ←', ArrowRight: 'Seta →', ShiftLeft: 'Shift', ShiftRight: 'Shift dir.', Enter: 'Enter', Backspace: 'Apagar', CapsLock: 'Caps' }, names = {};
  P.keys = { ...DEF }; { const o = P.saved || {}, v = o.keys && ACT.map(([k]) => o.keys[k]); delete P.saved; if (v && v.every(c => typeof c === 'string' && /^\w{1,20}$/.test(c)) && new Set(v).size === v.length) { ACT.forEach(([k], i) => P.keys[k] = v[i]); for (const c of v) if (typeof o.names?.[c] === 'string') names[c] = o.names[c].slice(0, 3); } }
  P.keyName = c => FIX[c] || names[c] || c.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ');
  P.size = Math.min(1.25, Math.max(.8, P.size || 1));
  const save = () => { try { localStorage.setItem('zr-pad', JSON.stringify({ ...Object.fromEntries(K.map(k => [k, P[k]])), keys: P.keys, names })); } catch (e) {} };
  // recorte da câmera e barra de gestos: os botões ficam sempre para dentro
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(probe);
  P.measure = () => { const c = getComputedStyle(probe); P.safe = { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0, l: parseFloat(c.paddingLeft) || 0 }; };
  P.measure();
  const seg = (name, opts, get, set) => {
    const row = document.createElement('div'), l = document.createElement('span'), s = document.createElement('div'); row.className = 'opt'; l.textContent = name; s.className = 'seg'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', name);
    const show = () => [...s.children].forEach((b, i) => b.setAttribute('aria-pressed', get() === opts[i][1]));
    for (const [t, v] of opts) { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { set(v); save(); show(); Snd.play('ui'); }; s.append(b); } show(); row.append(l, s); return row;
  };
  const yn = [['Sim', true], ['Não', false]], put = (n, o, k, after) => seg(n, o, () => P[k], v => { P[k] = v; after?.(v); });
  const WHAT = { auto: ['Mira sozinha no inimigo mais próximo à vista.', 'Mira sozinha no inimigo mais próximo à vista. Clique para atirar.'], hyb: ['Toque atira no alvo marcado. Arraste para mirar, com ajuda.', 'Você aponta com o mouse e a mira encosta em quem está perto dela.'], man: ['Arraste e solte para mirar, sem ajuda. Toque atira para a frente.', 'O tiro vai exatamente para onde o mouse aponta.'] };
  const note = t => { const e = document.createElement('small'); e.textContent = t; return e; };
  const keyRow = () => { // troca de teclas: clique na ação e aperte a tecla nova
    const box = document.createElement('div'), l = document.createElement('span'), s = document.createElement('div'), n = note(''), R = document.createElement('button'); box.className = 'opt wide'; l.textContent = 'Teclas'; s.className = 'keys'; n.setAttribute('role', 'status'); let on = null;
    const tip = 'Clique em uma ação e aperte a nova tecla. O mouse também mira, atira e usa o super (botão direito).', show = t => { ACT.forEach(([k, name], i) => { const b = s.children[i], q = on === k; b.lastChild.textContent = q ? 'Aperte…' : P.keyName(P.keys[k]); b.setAttribute('aria-pressed', q); }); n.textContent = t || tip; };
    for (const [k, name] of ACT) { const b = document.createElement('button'); b.append(note(name), document.createElement('b')); b.onclick = () => { on = on === k ? null : k; show(on && `Aperte a tecla para ${name}. Esc cancela.`); }; s.append(b); }
    R.textContent = 'Voltar às teclas originais'; R.onclick = () => { on = null; Object.assign(P.keys, DEF); save(); show('Teclas originais de volta.'); Snd.play('ui'); }; s.append(R);
    P.wait = () => { on = null; show(); };
    addEventListener('keydown', e => { if (!on) return; e.preventDefault(); e.stopImmediatePropagation(); const c = e.code; if (c === 'Escape') return P.wait(); if (e.repeat) return;
      if (!c || /^(Control|Alt|Meta|OS|Tab|F\d|Context|Escape)/.test(c)) return show('Essa tecla é usada pelo navegador. Escolha outra.');
      const old = Object.keys(P.keys).find(k => P.keys[k] === c), k = on, was = P.keys[k]; if (e.key?.length === 1) names[c] = e.key.toUpperCase(); P.keys[k] = c; if (old && old !== k) P.keys[old] = was; on = null; save(); show(old && old !== k ? `${ACT.find(a => a[0] === old)[1]} passou para ${P.keyName(was)}.` : ''); Snd.play('ui'); }, true);
    show(); box.append(l, s, n); return box;
  };
  P.build = (box, canFull) => {
    const t = P.touch, as = put('Força da ajuda', [['Sem', 0], ['Leve', .5], ['Média', 1], ['Forte', 1.35]], 'as'), n = note(''), show = () => { as.hidden = P.aim !== 'hyb'; n.textContent = WHAT[P.aim][t ? 0 : 1]; };
    const aim = put('Mira', [['Automática', 'auto'], ['Híbrida', 'hyb'], ['Manual', 'man']], 'aim', show); aim.append(n); show(); box.append(aim, as);
    if (!t) return box.append(keyRow());
    box.append(put('Segurar para atirar sem parar', yn, 'hold'), put('Andar com a mão', [['Esquerda', false], ['Direita', true]], 'left'), put('Tamanho dos botões', [['Pequeno', .8], ['Médio', 1], ['Grande', 1.25]], 'size'),
      ...(navigator.vibrate ? [put('Vibração', yn, 'vib', v => v && V.buzz?.(40))] : []), ...(canFull ? [put('Tela cheia ao jogar', yn, 'full')] : []));
  };
  return P;
})();
