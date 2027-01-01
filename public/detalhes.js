'use strict';
// ---------- Acabamento dos lutadores: peças que abraçam o corpo de cada um ----------
// As peças são encostadas na superfície de verdade (um raio sai do eixo até a pele ou a roupa), então servem em qualquer porte.
const Trim = (() => {
  const X = THREE, TAU = Math.PI * 2;
  // cinto, alça (bandoleira), braçadeira, joelheira, costura e o adereço de cada um
  const K = [
    { belt: 'l#6a3f22', strap: 'l#4a2c18', cuff: '#c9c2a8', knee: 'l#7a4a28', seam: 'l#2c1a10', pin: 'pouch' }, // Zé
    { belt: 'l#5a3018', strap: 'l#7a4424', cuff: 'l#5a3018', knee: 'b#f0e2c0', pin: 'teeth' }, // Flechado
    { belt: 'm#b08a3a', cuff: 'm#b08a3a', knee: 'm#8a94a8', stud: 'm#ffd66a', pin: 'medal' }, // Barão
    { belt: 'l#4a2818', strap: 'l#5a3420', cuff: '#a83a30', knee: 'm#7a7f8a', pin: 'teeth' }, // Cutelo
    { belt: 'l#2c2018', strap: 'l#3a2a1c', cuff: 'l#3a2a1c', knee: 'l#2c3a2a', stud: 'm#c9d0da', pin: 'pouch' }, // Sombra
    { belt: 'l#5a2e14', strap: 'l#6a3a1a', cuff: 'm#5a5f6a', knee: 'm#6a6f7a', stud: 'g#ff8a1f', pin: 'medal' }, // Brasa
    { belt: 'l#2a1a14', cuff: '#7a2430', knee: 'l#3a2418', stud: 'm#d0b060', seam: 'l#1c100c', pin: 'teeth' }, // Breu
    { belt: 'l#3a0c14', cuff: 'm#ffcf4a', seam: 'l#2a0a10', stud: 'm#ffcf4a', pin: 'medal' }, // Rubi
    { belt: 'l#6a4020', strap: 'l#5a3418', cuff: 'l#7a4a24', knee: 'l#4a3a2a', stud: 'm#c9a04a', pin: 'pouch' }, // Bia
    { belt: 'l#2a2a30', cuff: 'm#8a929e', knee: 'l#2a2a30', stud: 'm#e0e6ee', seam: 'l#1a1a20', pin: 'medal' }, // Tonhão
    { cuff: 'l#5a6a18', seam: 'l#3a4a0c' }, // Gosma
    { belt: '#e8e0d0', cuff: '#e8e0d0', seam: 'l#5a2a3a', stud: 'm#ffd66a', pin: 'pouch' }, // Cida
    { belt: 'l#4a2a14', strap: 'l#6a4a1c', cuff: '#d8541a', knee: 'l#5a3a1a', stud: 'g#ffd23a', pin: 'vial' }, // Pipoco
    { belt: 'l#241c30', strap: 'l#3a2c4a', cuff: 'm#9aa4b8', knee: 'm#6a7488', stud: 'g#ff3048', pin: 'pouch' }, // Cyclo
    { belt: 'm#c9a04a', cuff: 'm#c9a04a', stud: 'g#d060ff', pin: 'medal' }, // Medusa
    { belt: 'm#3a3f4a', cuff: 'm#c9ced8', knee: 'm#c9ced8', stud: 'g#5fd8ff' }, // Tankz
    { belt: 'l#5a3a1c', strap: 'l#6a4624', cuff: '#e8e0d0', knee: '#3a5a8a', seam: 'l#2a3a14', pin: 'pouch' }, // Zombryer
    { belt: 'l#2c1638', cuff: '#c9a04a', stud: 'g#8dff5a', seam: 'l#1a0c22', pin: 'vial' }, // Cinira
  ];
  // pontos da superfície ao redor do eixo vertical (cx, cz), na altura y: corta a malha naquela altura uma vez só e mede no plano
  function loop(T, y, cx, cz, max, n, a0 = 0, a1 = TAU) {
    const cut = [], q = [0, 0, 0, 0];
    for (let i = 0; i < T.length; i += 9) {
      const y0 = T[i + 1] - y, y1 = T[i + 4] - y, y2 = T[i + 7] - y; if ((y0 > 0 && y1 > 0 && y2 > 0) || (y0 <= 0 && y1 <= 0 && y2 <= 0)) continue; let k = 0;
      for (let e = 0; e < 3; e++) { const A = i + e * 3, B = i + (e + 1) % 3 * 3, u = T[A + 1] - y, v = T[B + 1] - y; if ((u > 0) !== (v > 0) && k < 4) { const t = u / (u - v); q[k++] = T[A] + (T[B] - T[A]) * t - cx; q[k++] = T[A + 2] + (T[B + 2] - T[A + 2]) * t - cz; } }
      if (k === 4) cut.push(q[0], q[1], q[2], q[3]);
    }
    const out = [];
    for (let j = 0; j < n; j++) {
      const a = a0 + (a1 - a0) * j / (a1 - a0 >= TAU ? n : n - 1), dx = Math.sin(a), dz = Math.cos(a); let r = 0;
      for (let i = 0; i < cut.length; i += 4) { const ex = cut[i + 2] - cut[i], ez = cut[i + 3] - cut[i + 1], den = dx * ez - dz * ex; if (!den) continue; const t = (cut[i] * ez - cut[i + 1] * ex) / den, u = (cut[i] * dz - cut[i + 1] * dx) / den; if (u >= 0 && u <= 1 && t > r && t <= max) r = t; }
      if (r > 0) out.push({ p: new X.Vector3(cx + dx * r, y, cz + dz * r), n: new X.Vector3(dx, 0, dz), a });
    }
    return out.length >= n * .75 ? out : null;
  }
  // ponto mais à frente (ou mais atrás) da superfície em (x, y)
  function zhit(T, x, y, front) {
    let best = null;
    for (let i = 0; i < T.length; i += 9) {
      const ax = T[i] - x, ay = T[i + 1] - y, bx = T[i + 3] - x, by = T[i + 4] - y, cx = T[i + 6] - x, cy = T[i + 7] - y;
      const u = bx * cy - by * cx, v = cx * ay - cy * ax, w = ax * by - ay * bx; if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue; const d = u + v + w; if (!d) continue;
      const z = (u * T[i + 2] + v * T[i + 5] + w * T[i + 8]) / d; if (best === null || (front ? z > best : z < best)) best = z;
    }
    return best === null ? null : new X.Vector3(x, y, best);
  }
  // todos os triângulos das peças, em uma lista só de posições
  const meshOf = list => { const a = list.map(g => (g.index ? g.toNonIndexed() : g).attributes.position.array), T = new Float32Array(a.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of a) { T.set(x, o); o += x.length; } return T; };
  function band(out, P3, pts, color, th, lift, closed) { if (!pts || pts.length < 3) return; const c = new X.CatmullRomCurve3(pts.map(q => q.p.clone().addScaledVector(q.n, lift)), closed); out.push(P3(new X.TubeGeometry(c, pts.length * 2, th, 6, closed), color)); }
  const ball = (r, s = 8) => new X.SphereGeometry(r, s, 6), at = (p, n, k) => [p.x + n.x * k, p.y + n.y * k, p.z + n.z * k];
  function torso(i, d, list, P3) {
    const k = K[i], out = []; if (!k) return out; const m = meshOf(list), w = d.sh[0], hy = d.hip[1], sy = d.sh[1], R = w * 1.35 + .25, th = .022 + w * .045, yb = hy + (sy - hy) * .12;
    const B = loop(m, yb, 0, 0, R, 22);
    if (B) {
      if (k.belt) { band(out, P3, B, k.belt, th, th * .5, true); const f = B[0]; out.push(P3(new X.BoxGeometry(th * 4.2, th * 3.4, th * 1.4), 'm#d8b45a', at(f.p, f.n, th * 1.7)), P3(new X.BoxGeometry(th * 2, th * 1.5, th * 1.6), k.belt, at(f.p, f.n, th * 2))); }
      if (k.stud) for (let j = 2; j < B.length - 1; j += 2) out.push(P3(ball(th * .75), k.stud, at(B[j].p, B[j].n, th * 1.6)));
      const s = B[Math.round(B.length * .22) % B.length];
      if (k.pin === 'pouch') { const a = Math.atan2(s.n.x, s.n.z); out.push(P3(new X.BoxGeometry(th * 5, th * 5.4, th * 3), 'l#7a5230', at(s.p, s.n, th * 1.8), [0, a, 0]), P3(new X.BoxGeometry(th * 5.3, th * 1.8, th * 3.4), 'l#5a3818', [s.p.x + s.n.x * th * 2, s.p.y + th * 2.2, s.p.z + s.n.z * th * 2], [0, a, 0]), P3(ball(th * .6), 'm#d8b45a', [s.p.x + s.n.x * th * 3.9, s.p.y + th * 1.5, s.p.z + s.n.z * th * 3.9])); }
      if (k.pin === 'teeth') for (let j = -3; j <= 3; j++) { const q = B[(j + B.length) % B.length]; out.push(P3(new X.ConeGeometry(th * .8, th * 3.6, 6), 'b#fff1d0', [q.p.x + q.n.x * th * 1.4, q.p.y - th * 2.2, q.p.z + q.n.z * th * 1.4], [Math.PI, 0, 0])); }
      if (k.pin === 'vial') for (const j of [-4, -3, 3, 4]) { const q = B[(j + B.length) % B.length], p = at(q.p, q.n, th * 2.2); out.push(P3(new X.CylinderGeometry(th, th, th * 3.6, 8), i === 12 ? 'm#c03028' : 'g#5fd84a', [p[0], p[1] - th, p[2]]), P3(new X.CylinderGeometry(th * .6, th * .6, th * .9, 8), 'w#8a5a2c', [p[0], p[1] + th * 1.2, p[2]])); }
    }
    if (k.strap) for (const back of [0, 1]) { const pts = []; for (let j = 0; j <= 8; j++) { const u = j / 8, x = lerp(-w * .55, w * .5, u), y = lerp(sy - (sy - hy) * .1, yb + th * 2, u); const h = zhit(m, x, y, !back); if (h) pts.push({ p: h, n: new X.Vector3(0, 0, back ? -1 : 1) }); }
      if (pts.length > 5) { band(out, P3, pts, k.strap, th * .8, th * .45, false); if (!back) for (let j = 2; j < pts.length - 1; j += 2) out.push(P3(new X.CylinderGeometry(th * .55, th * .55, th * 2.6, 7), 'm#d8b45a', at(pts[j].p, pts[j].n, th * 1.3))); } }
    if (k.pin === 'medal') { const y = hy + (sy - hy) * .68, h = zhit(m, 0, y, true); if (h) { const z = h.z + th * 1.2; out.push(P3(new X.CylinderGeometry(th * 2.6, th * 2.6, th, 14), 'm#e0b84a', [0, y, z], [Math.PI / 2, 0, 0]), P3(ball(th * 1.3, 10), k.stud || 'g#ff4a4a', [0, y, z + th * .6])); } }
    return out;
  }
  // braço e perna: coordenadas a partir do ombro / do quadril, para baixo
  function limb(i, d, list, P3, leg, side) {
    const k = K[i], out = []; if (!k) return out; const color = leg ? k.knee : k.cuff; const m = meshOf(list), w = d.sh[0], th = .016 + w * .034, max = w * .55 + .16;
    if (color) {
      if (!leg) for (const [j, f] of [.74, .82, .9].entries()) { const L = loop(m, -d.wr * f, 0, 0, max, 12); if (L) band(out, P3, L, color, th * (j === 1 ? 1.15 : .8), th * .4, true); }
      else { const L = loop(m, -d.kn, 0, 0, max, 12); if (L) { band(out, P3, L, k.belt, th * .7, th * .3, true); const f = L[0]; out.push(P3(ball(th * 3, 12), color, at(f.p, f.n, th * .2), undefined, [1, 1.15, .6]), P3(ball(th * .8), 'm#d8b45a', at(f.p, f.n, th * 2.2))); }
        const A = loop(m, -d.hip[1] + (d.hip[1] - d.kn) * .36, 0, 0, max, 12); if (A) band(out, P3, A, k.belt, th * .8, th * .35, true); }
    }
    if (!leg && side < 0 && (k.knee || '')[0] === 'm') { const L = loop(m, -d.el * .18, 0, 0, max, 12); if (L) { band(out, P3, L, k.knee, th * 1.6, th * .6, true); for (let j = 0; j < L.length; j += 2) out.push(P3(new X.ConeGeometry(th, th * 4, 6), 'm#e8eef5', [L[j].p.x + L[j].n.x * th * 2.6, L[j].p.y + th, L[j].p.z + L[j].n.z * th * 2.6], [L[j].n.z * 1.1, 0, -L[j].n.x * 1.1])); } }
    return out;
  }
  // cabeça: costura de remendo atravessando um lado do rosto
  function head(i, list, P3) {
    const k = K[i], out = []; if (!k || !k.seam) return out; const m = meshOf(list), pts = [];
    for (let j = 0; j <= 7; j++) { const u = j / 7, x = lerp(.08, .34, u), y = lerp(.36, .02, u); const h = zhit(m, x, y, true); if (h && h.z > 0) pts.push(h); }
    for (let j = 1; j < pts.length; j++) { const a = pts[j - 1], b = pts[j]; if (a.distanceTo(b) > .16) continue; const mid = a.clone().add(b).multiplyScalar(.5), ang = Math.atan2(b.y - a.y, b.x - a.x); out.push(P3(new X.BoxGeometry(a.distanceTo(b) * 1.1, .014, .016), k.seam, [mid.x, mid.y, mid.z + .006], [0, 0, ang]), P3(new X.BoxGeometry(.014, .075, .018), k.seam, [mid.x, mid.y, mid.z + .01], [0, 0, ang])); }
    return out;
  }
  // ---------- Anatomia: volume de músculo, ombro, quadril e pescoço ----------
  const FLESH = new Set([0, 5, 6, 7, 8, 9, 10, 11, 13, 14, 16, 17]); // os outros são esqueletos, espantalho e robô
  const bump = (y, c, w) => Math.exp(-(((y - c) / w) ** 2));
  function shape(list, f) { for (const g of list) { if (g.userData.b !== undefined) continue; const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = f(P.getX(i), P.getY(i), P.getZ(i)); if (v) P.setXYZ(i, v[0], v[1], v[2]); } } return list; }
  function arm(i, d, list) { if (!FLESH.has(i)) return list; const max = d.sh[0] * .45 + .16, el = d.el, fo = d.wr - d.el;
    return shape(list, (x, y, z) => { if (y < -d.wr || y > .12 || Math.hypot(x, z) > max) return null; const k = 1 + .22 * bump(y, -el * .45, el * .2) + .2 * bump(y, -el - fo * .25, fo * .2) - .1 * bump(y, -d.wr + fo * .08, fo * .14); return [x * k, y, z * k]; }); }
  function leg(i, d, list) { if (!FLESH.has(i)) return list; const max = d.hip[0] * .9 + .18, kn = d.kn, ca = d.hip[1] - kn;
    return shape(list, (x, y, z) => { if (y > .1 || y < -d.hip[1] + ca * .18 || Math.hypot(x, z) > max) return null; const k = 1 + .18 * bump(y, -kn * .38, kn * .28) - .06 * bump(y, -kn, kn * .1), calf = bump(y, -kn - ca * .28, ca * .18); return [x * k * (1 + .1 * calf), y, z * k * (z < 0 ? 1 + .4 * calf : 1)]; }); }
  function chest(i, d, list) { if (!FLESH.has(i)) return list; const hy = d.hip[1], h = d.sh[1] - hy, max = d.sh[0] * 1.1 + .2;
    return shape(list, (x, y, z) => { if (y < hy || y > d.sh[1] + .15 || Math.hypot(x, z) > max) return null; const u = (y - hy) / h, pec = bump(u, .72, .18), waist = bump(u, .22, .18); return [x * (1 + .08 * pec - .07 * waist), y, z * (1.08 + (z > 0 ? .13 : .09) * pec - .05 * waist)]; }); }
  // copia cor e material do vértice mais próximo, para o volume novo parecer parte da mesma pele ou roupa
  function paint(g, list, px, py, pz) { let best = 1e9, src = null, at = 0; for (const o of list) { const P = o.attributes.position; if (!o.attributes.color) continue; for (let i = 0; i < P.count; i += 3) { const q = (P.getX(i) - px) ** 2 + (P.getY(i) - py) ** 2 + (P.getZ(i) - pz) ** 2; if (q < best) { best = q; src = o; at = i; } } }
    if (!src) return null; g = g.index ? g.toNonIndexed() : g; for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const n = g.attributes.position.count;
    const fill = (k, size, v) => { const a = new Float32Array(n * size); for (let i = 0; i < n; i++) a.set(v, i * size); g.setAttribute(k, new X.BufferAttribute(a, size)); }, C = src.attributes.color, M = src.attributes.mt;
    fill('color', 3, [C.getX(at), C.getY(at), C.getZ(at)]); fill('mt', 2, [M.getX(at), 1]); fill('ink', 1, [.6]); return g; }
  const oval = (rx, ry, rz, x, y, z) => new X.SphereGeometry(1, 14, 10).scale(rx, ry, rz).translate(x, y, z);
  function radius(list, y) { const m = meshOf(list), L = loop(m, y, 0, 0, .6, 8); return L ? L.reduce((s, q) => s + Math.hypot(q.p.x, q.p.z), 0) / L.length : 0; }
  function deltoid(i, d, list, side) { if (!FLESH.has(i)) return []; const r = radius(list, -d.el * .25); if (!r) return []; return [paint(oval(r * 1.28, r * 1.75, r * 1.22, side * r * .12, -r * .55, 0), list, side * r, -r * .8, 0)].filter(Boolean); }
  function glute(i, d, list) { if (!FLESH.has(i)) return []; const r = radius(list, -d.kn * .3); if (!r) return []; return [paint(oval(r * 1.08, r * 1.3, r * 1.15, 0, -r * .45, -r * .22), list, 0, -r, -r)].filter(Boolean); }
  function neck(i, d, torso, head) { if (!FLESH.has(i)) return []; const [y, z, s] = d.hd, a = new X.Vector3(0, d.sh[1] - .06, 0), b = new X.Vector3(0, y - .3 * s, z * .8); if (b.y - a.y < .04) return [];
    const r = Math.min(d.sh[0] * .24, s * .2), len = a.distanceTo(b), g = new X.CylinderGeometry(r * .85, r * 1.2, len, 12, 1, true); g.applyQuaternion(new X.Quaternion().setFromUnitVectors(new X.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    return [paint(g, head, 0, -.4, -.1)].filter(Boolean); }
  return { torso, limb, head, arm, leg, chest, deltoid, glute, neck };
})();
