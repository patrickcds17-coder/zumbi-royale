'use strict';
// ---------- Acabamento da imagem: oclusão nos cantos, brilho das luzes e cor ----------
const Post = (() => {
const X = THREE, VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', sc = new X.Scene(), cm = new X.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new X.Mesh(new X.BufferGeometry());
tri.geometry.setAttribute('position', new X.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.geometry.setAttribute('uv', new X.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); tri.frustumCulled = false; sc.add(tri);
const mk = (f, u, o = {}) => new X.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const V2 = () => ({ value: new X.Vector2() }), T = () => ({ value: null });
// oclusão: quanto do entorno próximo fica na frente de cada ponto
const ao = mk(`uniform sampler2D D; uniform mat4 P, I; uniform vec2 px; uniform float R;
vec3 vp(vec2 c){ vec4 q = I * vec4(vec3(c, texture2D(D, c).r) * 2. - 1., 1.); return q.xyz / q.w; }
void main(){ float d = texture2D(D, u).r; if (d > .9999) { gl_FragColor = vec4(1.); return; } vec3 p = vp(u);
  vec3 r = vp(u + vec2(px.x, 0.)) - p, l = p - vp(u - vec2(px.x, 0.)), t = vp(u + vec2(0., px.y)) - p, b = p - vp(u - vec2(0., px.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b)); float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, o = 0.; vec2 k = vec2(P[0][0], P[1][1]) * R * .5 / -p.z;
  for (int i = 0; i < 12; i++) { float q = (float(i) + .5) / 12., w = a + float(i) * 2.39996; vec3 v = vp(u + vec2(cos(w), sin(w)) * k * q) - p; float s = dot(v, v); o += max(0., dot(v, n) - .02 - .002 * -p.z) / (s + .03) * smoothstep(R * R * 1.6, R * R * .3, s) * sqrt(s + .03); }
  gl_FragColor = vec4(clamp(1. - o / 12. * 2.1, 0., 1.), 0., 0., 1.); }`, { D: T(), P: { value: null }, I: { value: null }, px: V2(), R: { value: .9 } });
const bl = mk(`uniform sampler2D A, D; uniform vec2 px; uniform float n, f; float z(vec2 c){ float d = texture2D(D, c).r; return n * f / (f - d * (f - n)); }
void main(){ float c = z(u), s = 0., w = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 q = u + (vec2(x, y) + .5) * px; float k = max(.001, 1. - abs(z(q) - c) * 1.6); s += texture2D(A, q).r * k; w += k; } gl_FragColor = vec4(s / w, 0., 0., 1.); }`, { A: T(), D: T(), px: V2(), n: { value: .1 }, f: { value: 100 } });
const dn = mk(`uniform sampler2D A; uniform vec2 px; uniform float th; vec3 g(vec2 o){ return min(texture2D(A, u + o * px).rgb, vec3(24.)); }
void main(){ vec3 a = g(vec2(-1.)), b = g(vec2(1., -1.)), c = g(vec2(-1., 1.)), d = g(vec2(1.)); if (th > 0.) { vec4 w = 1. / (1. + vec4(max(a.r, max(a.g, a.b)), max(b.r, max(b.g, b.b)), max(c.r, max(c.g, c.b)), max(d.r, max(d.g, d.b)))); vec3 q = (a * w.x + b * w.y + c * w.z + d * w.w) / (w.x + w.y + w.z + w.w); float m = max(q.r, max(q.g, q.b)); gl_FragColor = vec4(q * smoothstep(th, th * 2.2, m), 1.); } else gl_FragColor = vec4((a + b + c + d) * .125 + g(vec2(0.)) * .5, 1.); }`, { A: T(), px: V2(), th: { value: 0 } });
const up = mk(`uniform sampler2D A; uniform vec2 px; void main(){ vec3 s = vec3(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) s += texture2D(A, u + vec2(x, y) * px).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(s / 16., 1.); }`, { A: T(), px: V2() }, { blending: X.CustomBlending, blendSrc: X.OneFactor, blendDst: X.OneFactor, blendEquation: X.AddEquation, transparent: true });
const out = mk(`uniform sampler2D A, B, O; uniform vec2 px; uniform vec3 lo, hi; uniform float bk, ok, sat, con, vig, t, ex;
vec3 aces(vec3 c){ c *= ex / .6; c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
void main(){ vec3 c = texture2D(A, u).rgb, e = (texture2D(A, u + vec2(px.x, 0.)).rgb + texture2D(A, u - vec2(px.x, 0.)).rgb + texture2D(A, u + vec2(0., px.y)).rgb + texture2D(A, u - vec2(0., px.y)).rgb) * .25; c = max(c + clamp((c - e) * .38, -.12, .12), 0.);
  float l = dot(c, vec3(.3, .6, .1)); if (ok > 0.) { float a = texture2D(O, u).r; c *= mix(vec3(1.), mix(vec3(.10, .07, .13), vec3(1.), a), ok * smoothstep(2.4, .9, l)); }
  c += texture2D(B, u).rgb * bk; vec2 q = u - .5; c *= 1. - vig * smoothstep(.16, .62, dot(q, q) * 1.35);
  c = aces(c); c = pow(c, vec3(1. / 2.2)); float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, sat); c = mix(c, c * c * (3. - 2. * c), con); c = c * hi + lo * (1. - g) * (1. - g); 
  c += (fract(sin(dot(gl_FragCoord.xy + t, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014; gl_FragColor = vec4(c, 1.); }`, { A: T(), B: T(), O: T(), px: V2(), lo: { value: new X.Vector3() }, hi: { value: new X.Vector3(1, 1, 1) }, bk: { value: .1 }, ok: { value: 1 }, sat: { value: 1.1 }, con: { value: .3 }, vig: { value: .5 }, t: { value: 0 }, ex: { value: 1 } });
let q = -1, W = 0, H = 0, main, aoA, aoB, mips = [], ok;
const rt = (w, h, o) => new X.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: X.HalfFloatType, depthBuffer: false, generateMipmaps: false, ...o });
function free() { for (const r of [main, aoA, aoB, ...mips]) if (r) { r.depthTexture?.dispose(); r.dispose(); } main = aoA = aoB = null; mips = []; W = H = 0; q = -1; }
function size(R, w, h, Q) { if (w === W && h === H && Q === q) return; free(); W = w; H = h; q = Q; const dt = Q > 1 ? new X.DepthTexture(w, h, X.UnsignedIntType) : null; main = rt(w, h, { samples: Q > 1 ? 4 : 2, depthBuffer: true, ...(dt ? { depthTexture: dt } : {}) }); if (Q > 1) { aoA = rt(w / 2, h / 2, { type: X.UnsignedByteType }); aoB = rt(w / 2, h / 2, { type: X.UnsignedByteType }); } let k = Q > 1 ? 2 : 4; for (let i = 0; i < (Q > 1 ? 5 : 4) && Math.min(w, h) / k > 6; i++, k *= 2) mips.push(rt(w / k, h / k)); }
function pass(R, m, to) { tri.material = m; R.setRenderTarget(to); R.render(sc, cm); }
const GRADE = [ // sombras, luzes, saturação por cenário; o último é o menu
  { lo: [-.004, .004, .022], hi: [1.03, 1, .96], sat: 1.13, ex: 1.04 }, { lo: [-.006, .010, .016], hi: [1, 1.01, 1.02], sat: 1.12, ex: .56 }, { lo: [.012, 0, .02], hi: [1.02, .99, .99], sat: 1.14, ex: .64 }, { lo: [-.002, .006, .008], hi: [1.03, 1.01, .95], sat: 1.05, ex: 1.05 }, { lo: [-.004, .002, .024], hi: [1.03, 1, .97], sat: 1.15, ex: .98 }];
function render(R, scene, cam, Q, g) {
  if (ok === undefined) ok = R.extensions.has('EXT_color_buffer_half_float') || R.extensions.has('EXT_color_buffer_float'); if (!Q || !ok) { R.setRenderTarget(null); R.render(scene, cam); return; }
  const s = R.getDrawingBufferSize(new X.Vector2()); size(R, s.x, s.y, Q); R.setRenderTarget(main); R.render(scene, cam); const ac = R.autoClear, sh = R.shadowMap.autoUpdate; R.autoClear = false; R.shadowMap.autoUpdate = false;
  if (Q > 1) { const u = ao.uniforms, b = bl.uniforms; u.D.value = b.D.value = main.depthTexture; u.P.value = cam.projectionMatrix; u.I.value = cam.projectionMatrixInverse; u.px.value.set(1 / W, 1 / H); pass(R, ao, aoA); b.A.value = aoA.texture; b.px.value.set(2 / W, 2 / H); b.n.value = cam.near; b.f.value = cam.far; pass(R, bl, aoB); }
  let src = main; mips.forEach((m, i) => { dn.uniforms.A.value = src.texture; dn.uniforms.px.value.set((i ? .9 : Q > 1 ? .5 : 1.2) / src.width, (i ? .9 : Q > 1 ? .5 : 1.2) / src.height); dn.uniforms.th.value = i ? 0 : .95; pass(R, dn, m); src = m; });
  for (let i = mips.length - 1; i > 0; i--) { up.uniforms.A.value = mips[i].texture; up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); pass(R, up, mips[i - 1]); }
  const o = out.uniforms, G = GRADE[g] || GRADE[0]; o.A.value = main.texture; o.B.value = mips[0].texture; o.O.value = aoB ? aoB.texture : mips[0].texture; o.ok.value = Q > 1 ? .9 : 0; o.px.value.set(1 / W, 1 / H); o.lo.value.set(...G.lo); o.hi.value.set(...G.hi); o.sat.value = G.sat; o.bk.value = .14; o.t.value = performance.now() % 997; o.ex.value = R.toneMappingExposure * G.ex; pass(R, out, null); R.autoClear = ac; R.shadowMap.autoUpdate = sh;
}
return { render, free };
})();
