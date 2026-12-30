'use strict';
// ---------- Ajustes de controle no celular (guardados no aparelho) ----------
const Pad = (() => {
  const P = { left: false, size: 1, hold: true, help: true, vib: true, full: true, touch: matchMedia('(pointer:coarse)').matches, safe: { l: 0, r: 0, t: 0, b: 0 } };
  const K = ['left', 'size', 'hold', 'help', 'vib', 'full'];
  try { const o = JSON.parse(localStorage.getItem('zr-pad') || '{}'); for (const k of K) if (typeof o[k] === typeof P[k]) P[k] = o[k]; } catch (e) {}
  P.size = Math.min(1.25, Math.max(.8, P.size || 1));
  const save = () => { try { localStorage.setItem('zr-pad', JSON.stringify(Object.fromEntries(K.map(k => [k, P[k]])))); } catch (e) {} };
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
  P.build = (box, canFull) => box.append(
    put('Andar com a mão', [['Esquerda', false], ['Direita', true]], 'left'), put('Tamanho dos botões', [['Pequeno', .8], ['Médio', 1], ['Grande', 1.25]], 'size'),
    put('Segurar para atirar sem parar', yn, 'hold'), put('Ajuda na mira', yn, 'help'),
    ...(navigator.vibrate ? [put('Vibração', yn, 'vib', v => v && V.buzz?.(40))] : []), ...(canFull ? [put('Tela cheia ao jogar', yn, 'full')] : []));
  return P;
})();
