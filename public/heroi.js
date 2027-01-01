'use strict';
// ---------- O herói do modo história: humano montado a partir das escolhas da pessoa ----------
const Hero = (() => {
  const K = Art.kit, X = THREE;
  const SKINS = [['#a86a48', '#d9a07c'], ['#8a5534', '#bd8058'], ['#6b4028', '#a86c48'], ['#4a2a1a', '#7a4a30'], ['#b98468', '#edc4a6']];
  const HAIR = [['#140e0c', '#332620'], ['#3a2010', '#6e4224'], ['#5a2010', '#a8481c'], ['#a8802c', '#e6c46a'], ['#9aa0aa', '#e2e6ec'], ['#3a1a6a', '#8a4cd8'], ['#0f4a5a', '#2fb4c4']];
  const CLOTH = [['#5c1c22', '#a8343c'], ['#1f3a5c', '#3a6ca8'], ['#2a4a26', '#538a42'], ['#5c4a26', '#a88a44'], ['#1c1e24', '#444a56'], ['#48245c', '#8448a8'], ['#7a3c10', '#d8761c'], ['#8a8a90', '#d8d8dc']];
  // o que a pessoa pode escolher (a ordem é a que fica salva)
  const OPT = {
    sex: ['Mulher', 'Homem'], skin: SKINS.map((s, i) => s[1]), hair: ['Curto', 'Moicano', 'Longo', 'Rabo de cavalo', 'Black power', 'Raspado', 'Tranças'], hairC: HAIR.map(s => s[1]),
    eyes: ['#3f8a5a', '#3a6ab0', '#6e4a24', '#8a8f98', '#a83a3a'], face: ['Limpo', 'Cicatriz', 'Pintura de guerra', 'Barba', 'Óculos', 'Máscara'],
    top: ['Jaqueta', 'Colete', 'Moletom', 'Armadura'], topC: CLOTH.map(s => s[1]), legs: CLOTH.map(s => s[1]), boots: ['Coturno', 'Bota longa', 'Tênis'], extra: ['Nada', 'Cachecol', 'Bandana', 'Mochila', 'Capa', 'Chapéu'],
  };
  const fix = o => { const r = {}; for (const k in OPT) r[k] = clamp(o?.[k] | 0, 0, OPT[k].length - 1); return r; };

  // arma ao longo de +z (de fogo) ou +y (lâmina), no referencial da mão
  function gun(kind) {
    const { P3, box, cyl, ball, tube, ring } = K, M = 'm#5d6470', D = 'm#2d3038', W = 'w#6a3c22';
    const stock = P3(tube([[0, .12, -.02], [0, .06, -.2], [0, -.04, -.32]], [.05, .06, .075]), W), grip = P3(box(.07, .18, .09, .015), 'l#3a281c', [0, -.02, .1]);
    if (kind === 'rifle') return [stock, grip, P3(box(.09, .12, .5, .02), W, [0, .1, .3]), P3(cyl(.035, .035, .85, 10), M, [0, .14, .92], [1.57, 0, 0]), P3(cyl(.05, .05, .36, 10), D, [0, .25, .38], [1.57, 0, 0]), P3(ring(.052, .012), 'e#7fd0e8', [0, .25, .57]), P3(ring(.045, .016), 'm#c9a452', [0, .14, 1.33])];
    if (kind === 'escopeta') return [stock, grip, P3(box(.13, .15, .36, .03), M, [0, .1, .24]), ...K.both(k => P3(cyl(.052, .058, .56, 12), D, [k * .055, .13, .68], [1.57, 0, 0])), P3(box(.16, .08, .2, .02), W, [0, .04, .6]), ...K.both(k => P3(ring(.056, .016), 'm#c9a452', [k * .055, .13, .96]))];
    if (kind === 'besta') return [stock, grip, P3(box(.08, .09, .66, .015), W, [0, .11, .42]), P3(tube([[-.48, .13, .5], [-.3, .14, .7], [0, .14, .76], [.3, .14, .7], [.48, .13, .5]], [.018, .035, .045, .035, .018]), M), P3(tube([[-.48, .13, .5], [0, .15, .28], [.48, .13, .5]], .008), '#d8d0c0'), P3(cyl(.016, .016, .62, 6), 'w#b8945a', [0, .18, .56], [1.57, 0, 0]), P3(K.cone(.04, .12, 6), 'm#d0d4da', [0, .18, .92], [1.57, 0, 0])];
    return [grip, P3(box(.09, .11, .34, .02), M, [0, .1, .22]), P3(cyl(.034, .034, .18, 10), D, [0, .11, .46], [1.57, 0, 0]), P3(ball(.025), 'g#5fe0ff', [0, .17, .34])];
  }
  function blade(kind) {
    const { P3, box, cyl, ball, cone, ring } = K;
    if (kind === 'espada') return K.sword(1.15, .2, 'm#aab2be', 'm#e2e8f0', 'm#c9a452', 'l#3a281c', { rune: 'g#6ad8ff', nick: .03 });
    if (kind === 'machado') return [P3(cyl(.045, .052, 1.25, 8), 'w#5a3a24', [0, .45, 0]), ...K.both(k => P3(K.plate([[0, -.16], [.22, -.34], [.44, -.3], [.38, 0], [.44, .3], [.22, .34], [0, .16]], .05, .025), k > 0 ? 'm#aab2be' : 'm#7c848e', [k * .03, .92, 0], [0, k > 0 ? 0 : Math.PI, 0])), P3(cone(.06, .22, 6), 'm#d0d4da', [0, 1.2, 0]), ...K.many(4, i => P3(ring(.052, .016), 'l#8a5a30', [0, -.08 + i * .09, 0], [1.57, 0, 0]))];
    if (kind === 'martelo') return [P3(cyl(.05, .055, 1.2, 8), 'w#5a3a24', [0, .42, 0]), P3(box(.62, .34, .34, .06), 'm#6b727e', [0, 1.05, 0]), ...K.both(k => P3(box(.08, .4, .4, .03), 'm#c9a452', [k * .3, 1.05, 0])), P3(ball(.09), 'g#ffd060', [0, 1.05, .17]), P3(ball(.08), 'm#4a505c', [0, -.2, 0])];
    if (kind === 'adagas') return K.sword(.6, .13, 'm#c2cad4', 'g#b0f0ff', 'm#6a4c9a', 'l#22180f', { nick: .01 });
    return [P3(box(.24, .14, .2, .04), 'm#555c68', [0, .04, 0]), ...K.many(3, i => P3(cone(.035, .46, 6), 'm#dfe5ec', [(i - 1) * .08, .34, .02], [.08, 0, 0]))]; // garras
  }

  function make(look, weapon, tier = 0) {
    const o = fix(look), m = o.sex === 1, { P3, loft, limb, both, many, lock, tube, ball, ring, cyl, box, cone, line, dot } = K;
    const s = SKINS[o.skin].map(c => 'h' + c), h = HAIR[o.hairC].map(c => 'f' + c), c = CLOTH[o.topC], lg = CLOTH[o.legs], iris = 'e' + OPT.eyes[o.eyes];
    const ranged = ['rifle', 'escopeta', 'besta', 'pistolas'].includes(weapon), fast = weapon === 'adagas' || weapon === 'garras';
    const d = {
      hip: [m ? .17 : .15, 1.12], kn: .54, sh: [m ? .39 : .29, m ? 1.86 : 1.8], el: .45, wr: .86, hd: [m ? 2.34 : 2.26, .04, .5], mv: 'run', at: ranged ? 'gun' : fast ? 'fists' : weapon === 'espada' ? 'sword' : 'cleave', build: 'Herói', cm: m ? 178 : 170,
    };
    d.head = () => {
      const p = [P3(loft(m ? [[-.56, .17, .25, .14, .06], [-.44, .3, .36, .28, .02], [-.2, .38, .38, .4], [.08, .4, .38, .44], [.34, .37, .33, .42], [.5, .2, .18, .24]] : [[-.56, .12, .22, .12, .06], [-.44, .23, .33, .26, .02], [-.2, .34, .37, .4], [.08, .39, .38, .44], [.34, .36, .33, .42], [.5, .2, .18, .24]], { nu: 26 }), s),
        ...both(k => [...K.eye(k * .155, -.01, .315, m ? .078 : .092, { h: .8, w: ['e#d8d0c4', 'e#f7f3ec'], iris, p: .24, lid: s, open: 1.05, tilt: k * -.1 }), P3(tube([[k * .05, .12, .385], [k * .16, .165, .378], [k * .29, .11, .29]], m ? [.026, .038, .012] : [.014, .022, .007]), h, undefined, undefined, undefined, .1), P3(ball(.05, .09, .06), s, [k * .39, -.06, -.02]), ...(m ? [] : [line([[k * .08, .045, .41], [k * .19, .07, .405], [k * .27, .06, .34]], 'h#1a0e0c', .009)])]).flat(),
        P3(tube([[0, .06, .36], [0, -.08, .42], [0, -.14, .39]], [.03, .036, m ? .062 : .048]), s),
        P3(tube([[-.11, -.3, .315], [0, -.285, .37], [.11, -.29, .315]], [.012, m ? .022 : .034, .012]), m ? 'h#7a3a34' : 'h#a83a48'), P3(tube([[-.09, -.318, .32], [0, -.342, .36], [.09, -.315, .32]], [.012, m ? .026 : .036, .012]), m ? 'h#8a463c' : 'h#b8485a')];
      const cap = (low, f = .3) => P3(ball(.45, .44, .5, (x, y, z) => [x, Math.max(y, low), z > .3 ? .3 + (z - .3) * .4 : z], 18), h, [0, .2, -.08]);
      const fringe = (n = 9) => many(n, i => { const u = (i - (n - 1) / 2) / ((n - 1) / 2); return lock([[u * .1, .58, .06], [u * .32, .46, .3], [u * .4 + .05, .27 - Math.abs(u) * .14, .33 - u * u * .16]], [.07, .072, .006], i % 3 ? h : h[1]); });
      const hat = o.extra === 5;
      if (o.hair === 0) p.push(cap(-.3), ...fringe());
      else if (o.hair === 1) p.push(cap(.3), ...many(9, i => { const a = -.6 + i * .3; return lock([[0, .2 + Math.cos(a) * .4, -.08 - Math.sin(a) * .4], [0, .2 + Math.cos(a) * .62, -.08 - Math.sin(a) * .54], [0, .2 + Math.cos(a - .18) * (hat ? .6 : .82), -.08 - Math.sin(a - .18) * .68]], [.08, .06, .006], i % 2 ? h[0] : h[1]); }));
      else if (o.hair === 2) p.push(cap(-.3), ...fringe(), ...many(13, i => { const a = 1.15 + i / 12 * (TAU - 2.3); return lock([[Math.sin(a) * .34, .44, Math.cos(a) * .4 - .08], [Math.sin(a) * .54, .02, Math.cos(a) * .52 - .08], [Math.sin(a) * .5, -.55, Math.cos(a) * .5 - .1], [Math.sin(a) * .42, -.92, Math.cos(a) * .4 - .06]], [.09, .13, .1, .008], i % 3 ? h : h[1]); }));
      else if (o.hair === 3) p.push(cap(-.3), ...fringe(), P3(ring(.1, .045), 'l#c8323c', [0, .42, -.54], [.6, 0, 0]), ...many(10, i => { const a = i / 10 * TAU; return lock([[0, .44, -.54], [Math.sin(a) * .16, .5 + Math.cos(a) * .12, -.8], [Math.sin(a) * .18, .1 + Math.cos(a) * .14, -.96], [Math.sin(a) * .12, -.5 + Math.cos(a) * .18, -.86]], [.06, .1, .09, .006], i % 3 ? h : h[1]); }));
      else if (o.hair === 4) p.push(cap(-.1), ...many(34, i => { const y = 1 - (i + .5) / 34 * 1.35, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, x = Math.sin(a) * r, z = Math.cos(a) * r; return z > .45 && y < .5 ? [] : P3(ball(.2, .19, .2), i % 3 ? h[0] : h[1], [x * .45, .24 + y * (hat ? .34 : .48), z * .46 - .1]); }).flat());
      else if (o.hair === 5) p.push(P3(ball(.41, .4, .455, (x, y, z) => [x, Math.max(y, .12), z > .3 ? .3 + (z - .3) * .35 : z], 18), h[0], [0, .15, -.045]));
      else p.push(cap(-.2), ...fringe(7), ...both(k => [...many(9, i => P3(ball(.1 - i * .006, .085, .1 - i * .006), i % 2 ? h[0] : h[1], [k * (.4 + i * .012), -.08 - i * .12, -.02 + Math.sin(i * .6) * .05])), P3(ring(.06, .03), 'l#c8323c', [k * .5, -1.14, 0], [1.57, 0, 0])]).flat());
      if (o.face === 1) p.push(line([[.1, .3, .37], [.19, .14, .41], [.22, -.06, .38], [.28, -.2, .31]], 'h#8a4a46', .016), ...[.2, .08, -.08].map(y => line([[.13, y, .41], [.27, y + .03, .37]], 'h#7a3a3a', .01)));
      if (o.face === 2) p.push(...both(k => [0, 1].map(i => line([[k * .1, -.11 - i * .055, .4], [k * .22, -.1 - i * .055, .375], [k * .33, -.06 - i * .055, .3]], i ? '#e8e0d0' : '#c8202c', .017))).flat());
      if (o.face === 3) p.push(P3(loft([[-.64, .16, .28, .08, .08], [-.5, .32, .41, .2, .04], [-.36, .35, .39, .2, .01], [-.3, .33, .33, .2]], { nu: 20 }), h), ...both(k => lock([[k * .02, -.23, .42], [k * .13, -.24, .41], [k * .21, -.32, .35]], [.04, .035, .008], h)), ...many(9, i => { const u = (i - 4) / 4; return lock([[u * .25, -.46, .34 - u * u * .12], [u * .28, -.66, .36 - u * u * .14], [u * .24, -.8 + Math.abs(u) * .12, .3 - u * u * .12]], [.06, .05, .006], h); }));
      if (o.face === 4) p.push(...both(k => [P3(ring(.105, .018), 'm#2a2d34', [k * .155, -.01, .43]), line([[k * .26, 0, .43], [k * .39, .02, .2], [k * .42, -.02, -.02]], 'm#2a2d34', .012), P3(ball(.09, .09, .012), 'e#9adcf0', [k * .155, -.01, .418], undefined, undefined, 0)]).flat(), line([[-.05, .02, .44], [0, .045, .455], [.05, .02, .44]], 'm#2a2d34', .012));
      if (o.face === 5) p.push(P3(loft([[-.52, .22, .35, .1, .03], [-.36, .36, .45, .2], [-.2, .38, .45, .2], [-.08, .37, .4, .2]], { nu: 22 }), ['#1c1e24', '#3a404c']), ...both(k => [P3(cyl(.07, .08, .07, 12), 'm#5d6470', [k * .17, -.3, .43], [1.57, 0, k * -.4]), line([[k * .32, -.16, .34], [k * .42, -.05, 0]], 'l#22150f', .018)]).flat());
      if (o.extra === 2) p.push(P3(loft([[.22, .425, .4, .46], [.33, .4, .37, .44]], { nu: 26, nv: 3 }), ['#8a1c28', '#d8323c']), ...both(k => lock([[0, .26, -.5], [k * .12, .1, -.66], [k * .18, -.14, -.7]], [.05, .06, .008], '#c02a34')));
      if (hat) p.push(P3(cyl(.72, .74, .05, 24), 'l#4a3020', [0, .43, -.04], [-.1, 0, 0]), P3(loft([[.44, .42, .42], [.66, .36, .36], [.76, .2, .2]], { nu: 20 }), ['l#3a2418', 'l#6b4a30'], [0, 0, -.06]), P3(ring(.4, .035), '#a8343c', [0, .5, -.05], [1.47, 0, 0]));
      return p;
    };
    const W = m ? 1 : .86, hz = d.sh[1] - 1.86;
    d.torso = () => {
      const rows = m ? [[1.06, .25, .18], [1.22, .235, .17], [1.44, .28, .2], [1.66, .36, .22], [1.82, .34, .17], [1.94, .15, .11]] : [[1.06, .25, .19], [1.22, .19, .15], [1.4, .23, .18], [1.6, .28, .2], [1.75, .26, .16], [1.86, .12, .1]];
      const chest = (x, y, z, a) => [x, y, z + (m ? 0 : Math.max(0, Math.cos(a)) * .06 * Math.exp(-(((y - 1.57) / .09) ** 2)) * Math.exp(-(((Math.abs(x) - .11) / .09) ** 2)))];
      const out = [P3(loft(rows, { nu: 26, f: chest }), c), limb([[d.sh[1] - .02, m ? .1 : .082], [d.sh[1] + .2, m ? .09 : .072]], s), P3(loft([[.98, .25 * W + .02, .19], [1.14, .23 * W + .02, .17]], { nu: 20, nv: 3 }), lg[0]), ...K.strap(1.12, .25 * W + .01, 'l#3a2418', 'm#c9a452', { h: .04 })];
      if (o.top === 0) out.push(P3(loft([[1.18, .075, .015], [d.sh[1] - .08, .09, .02]], { nu: 8, nv: 4 }), '#d8d0bc', [0, 0, .19]), ...both(k => [P3(tube([[k * .06, 1.3, .2], [k * .1, 1.66 + hz, .235], [k * .19, 1.88 + hz, .09], [k * .05, 1.94 + hz, -.1]], [.02, .05, .065, .05], { flat: .55 }), c[1]), ...K.pouch(k * .17 * W, 1.3, .17, .55, 'l#4a3020', k * .4)]).flat());
      if (o.top === 1) out.push(...both(k => [P3(tube([[k * .22 * W, 1.16, .16], [k * .24 * W, 1.52, .22], [k * .2 * W, 1.86 + hz, .06]], [.06, .08, .05], { flat: .55 }), 'l#5c3a22'), ...many(3, i => P3(ball(.022), 'm#c9a452', [k * .16 * W, 1.34 + i * .14, .235]))]).flat(), line([[-.16 * W, 1.74 + hz, .22], [0, 1.58, .24], [.2 * W, 1.3, .2]], 'l#241a12', .03), ...many(5, i => P3(cyl(.022, .022, .1, 6), 'm#d8a038', [(-.12 + i * .07) * W, 1.66 - i * .085 + hz * .5, .255], [0, 0, .9])));
      if (o.top === 2) out.push(P3(tube([[-.3 * W, 1.82 + hz, -.04], [-.24 * W, 1.9 + hz, -.24], [0, 1.9 + hz, -.34], [.24 * W, 1.9 + hz, -.24], [.3 * W, 1.82 + hz, -.04]], [.08, .14, .17, .14, .08]), c[0]), P3(ring(m ? .15 : .12, .045), c[1], [0, d.sh[1] + .05, .01], [1.45, 0, 0]), ...both(k => line([[k * .05, 1.82 + hz, .2], [k * .07, 1.52, .245]], '#e8e2d4', .012)), P3(loft([[1.16, .15, .03], [1.34, .11, .03]], { nu: 12, sq: .6 }), c[0], [0, 0, .17 * W]));
      if (o.top === 3) out.push(P3(loft(rows.slice(2, 5).map(r => [r[0], r[1] * 1.06, r[2] * 1.14]), { nu: 26, f: chest }), ['m#4a505e', 'm#a3acbc']), line([[0, 1.46, m ? .24 : .22], [0, 1.7 + hz, m ? .265 : .25]], 'm#c9a452', .016), ...many(3, i => P3(loft([[-.04, .25 * W, .2 - i * .005], [.03, .23 * W, .18]], { nu: 20, nv: 3 }), i % 2 ? 'm#6b7280' : 'm#8a93a4', [0, 1.38 - i * .09, 0])), ...both(k => P3(ball(.03), 'm#c9a452', [k * .2 * W, 1.72 + hz, .2])));
      if (o.extra === 1) out.push(P3(ring(m ? .17 : .14, .075), ['#a8343c', '#e0525a'], [0, d.sh[1] + .04, .01], [1.52, 0, 0]), P3(tube([[.08, d.sh[1], .17], [.14, 1.6, .27], [.12, 1.34, .24]], [.07, .065, .055], { flat: .35 }), '#c23c46'));
      if (o.extra === 3) out.push(P3(loft([[1.22, .22 * W, .11], [1.5, .24 * W, .15], [1.78, .19 * W, .11]], { nu: 16, sq: .6 }), ['l#33413a', 'l#5a6b58'], [0, hz, -.3]), P3(cyl(.08, .08, .5 * W, 10), '#8a6a44', [0, 1.88 + hz, -.3], [0, 0, 1.57]), ...both(k => P3(tube([[k * .2 * W, 1.18, .14], [k * .2 * W, 1.6, .22], [k * .22 * W, 1.86 + hz, -.02]], .022, { flat: 1.6 }), 'l#33241c')));
      // evolução visível: ombreiras, capa e o sino aceso no peito
      const cape = o.extra === 4 || tier >= 2;
      if (cape) out.push(P3(K.rag(.32 * W, .6, .7, 1.16 + hz, 9, { sz: .34, jag: .28, seed: 7 }), tier >= 3 ? ['#3a1060', '#8a3ad8'] : ['#4a101a', '#9a2430'], [0, 0, -.2]), ...both(k => P3(ball(.055), 'm#c9a452', [k * .24 * W, 1.84 + hz, .08])));
      if (tier >= 3) out.push(P3(ring(.07, .018), 'm#c9a452', [0, 1.62, .29]), P3(ball(.045), 'g#ffe27a', [0, 1.62, .29], undefined, undefined, 0));
      return out;
    };
    d.arm = (k, d) => {
      const r = m ? 1.14 : .94, out = [K.flesh(d, [.082 * r, .066 * r, .052 * r, .056 * r, .038 * r], s)], long = o.top !== 1;
      out.push(long ? limb([[-.8, .056 * r], [-.5, .07 * r], [-.42, .074 * r], [-.2, .094 * r], [.03, .098 * r], [.09, .055]], c) : limb([[-.16, .092 * r], [.03, .096 * r], [.09, .055]], '#d8d0bc'));
      out.push(limb([[-.82, .055 * r], [-.72, .064 * r], [-.52, .072 * r]], ['l#2a1c14', 'l#5c3f28']), ...K.fist(d, k, 'l#3a281c', .66, {}, 0));
      if (o.top === 3 || tier >= 1) out.push(P3(ball(.15 * r, .11, .16 * r), tier >= 3 ? 'm#c9a452' : ['m#4a505e', 'm#a3acbc'], [k * .03, .02, 0]), P3(ring(.1 * r, .018), 'm#c9a452', [k * .03, -.06, 0], [1.57, 0, 0]), ...(tier >= 2 ? [P3(cone(.045, .18, 6), 'm#d0d4da', [k * .09, .14, 0], [0, 0, -k * .5])] : []));
      const hand = weapon === 'adagas' || weapon === 'garras' || weapon === 'pistolas' ? true : k > 0;
      if (hand) out.push(...(ranged ? K.tag(k < 0 ? 5 : 8, K.sc([gun(weapon)], .95, [0, -d.wr - .1, .05], [Math.PI / 2, 0, 0])) : K.fist(d, k, 'l#3a281c', .66, {}, blade(weapon))));
      return out;
    };
    d.leg = (k, d) => [K.shank(d, [(m ? .13 : .128), .085, .088, .058], lg), ...K.pant(d, [m ? .145 : .14, .11, .1], .74, lg, 0), P3(loft([[-.08, .072, .04], [.08, .084, .048]], { nu: 10, nv: 3, sq: .6 }), 'l#4a3324', [0, -d.kn, .085]), ...(k > 0 ? K.pouch(.13, -.26, 0, .5, 'l#4a3020', 1.57) : []),
      ...K.boots(d, o.boots === 2 ? ['#c8ccd4', '#f0f2f6'] : ['l#33231a', 'l#6b4a34'], o.boots === 2 ? c[1] : 'l#1a120d', [.68, o.boots === 1 ? 1.25 : .9, .74], o.boots === 2 ? {} : { cuff: 'l#80604a' })];
    return d;
  }
  return { OPT, make, fix };
})();
