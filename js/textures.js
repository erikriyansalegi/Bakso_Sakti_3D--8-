/* textures.js - tekstur prosedural (CanvasTexture): map warna, roughnessMap, bumpMap (dibuat dari height map). Semua ber-seed. */
import * as THREE from 'three';
import { rnd, clamp } from './util.js';
const cache = new Map();
let MAXANISO = 8, QUALITY = 1;
export function setTexQuality(q, aniso) { QUALITY = q; MAXANISO = aniso || 8; }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/* value-noise 2D ber-seed + fbm */
function makeNoise(seed) {
  const r = rnd(seed), P = new Uint8Array(512), G = new Float32Array(256);
  for (let i = 0; i < 256; i++) { P[i] = i; G[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = P[i]; P[i] = P[j]; P[j] = t; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const f = t => t * t * (3 - 2 * t);
  const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const a = G[P[P[X] + Y]], b = G[P[P[X + 1] + Y]], c = G[P[P[X] + Y + 1]], d = G[P[P[X + 1] + Y + 1]], u = f(xf), v = f(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  return { n2, fbm: (x, y, o = 4) => { let s = 0, a = .5, fq = 1; for (let i = 0; i < o; i++) { s += a * n2(x * fq, y * fq); fq *= 2; a *= .5; } return s; } };
}
/* ubah height canvas -> normal map canvas (Sobel) */
export function heightToNormal(hc, strength = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, out = canvas(w, h), oc = out.getContext('2d'), id = oc.createImageData(w, h), d = id.data;
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
    const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
    let nx = -dx * strength, ny = -dy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * w + x) * 4; d[i] = (nx * .5 + .5) * 255; d[i + 1] = (ny * .5 + .5) * 255; d[i + 2] = (nz * .5 + .5) * 255; d[i + 3] = 255;
  }
  oc.putImageData(id, 0, 0); return out;
}
/* generator per jenis: mengembalikan {color, height, rough} sebagai canvas */
const GEN = {
  asphalt(S, N, R) { return per(S, (x, y) => { const n = N.fbm(x / S * 18, y / S * 18, 5), g = N.n2(x * .9, y * .9), v = 62 + n * 40 + g * 22; return { c: [v, v, v + 3], h: n * .6 + g * .4, r: .78 + g * .2 }; }); },
  paving(S, N, R) { const k = 8; return per(S, (x, y) => { const bx = (x / S * k) % 1, by = (y / S * k * 2) % 1, ix = Math.floor(x / S * k), iy = Math.floor(y / S * k * 2), off = iy % 2 ? .5 : 0, fx = (bx + off) % 1; const edge = Math.min(fx, 1 - fx, by, 1 - by) < .045; const t = R(ix * 31 + iy * 17); const v = edge ? 70 : 150 + t * 40 + N.fbm(x * .04, y * .04, 3) * 30; return { c: edge ? [55, 52, 48] : [v * 1.0, v * .93, v * .84], h: edge ? 0 : .7 + t * .2, r: edge ? .95 : .7 }; }); },
  plaster(S, N, R, o) { const b = o.base || [214, 196, 160]; return per(S, (x, y) => { const n = N.fbm(x / S * 10, y / S * 10, 5), stain = clamp((N.fbm(x / S * 4 + 9, y / S * 3, 4) - .5) * 2.2, 0, 1) * (1 - y / S * .6), moss = clamp((N.fbm(x / S * 7 + 20, y / S * 7, 4) - .62) * 4, 0, 1) * (y / S); const k = .86 + n * .22 - stain * .28; return { c: [b[0] * k - moss * 35, b[1] * k - moss * 10, b[2] * k - moss * 45], h: n, r: .88 }; }); },
  brick(S, N, R, o) { const b = o.base || [150, 70, 52], rows = 16, cols = 8; return per(S, (x, y) => { const ry = Math.floor(y / S * rows), fy = (y / S * rows) % 1, off = ry % 2 ? .5 : 0, cx = x / S * cols + off, ix = Math.floor(cx), fx = cx % 1; const mortar = fy < .1 || fx < .05; const t = R(ix * 13 + ry * 7); const v = .75 + t * .4 + N.fbm(x * .05, y * .05, 3) * .25; return { c: mortar ? [168, 160, 148] : [b[0] * v, b[1] * v, b[2] * v], h: mortar ? 0 : .6 + t * .3, r: mortar ? .95 : .82 }; }); },
  roofTile(S, N, R, o) { const b = o.base || [160, 72, 44], rows = 20, cols = 14; return per(S, (x, y) => { const fy = (y / S * rows) % 1, ry = Math.floor(y / S * rows), cx = x / S * cols + (ry % 2) * .5, fx = cx % 1, ix = Math.floor(cx); const curve = Math.sin(fx * Math.PI), edge = fx < .06 || fy > .9; const t = R(ix * 7 + ry * 3); const v = (.55 + .45 * curve) * (.85 + t * .3) * (edge ? .6 : 1) * (.9 + N.fbm(x * .03, y * .03, 3) * .25); return { c: [b[0] * v, b[1] * v, b[2] * v], h: curve * .8 + (1 - fy) * .2, r: .72 }; }); },
  wood(S, N, R, o) { const b = o.base || [112, 78, 48]; return per(S, (x, y) => { const g = N.fbm(x / S * 3, y / S * 40, 4), pl = Math.floor(x / S * 6), edge = (x / S * 6) % 1 < .03; const v = .7 + g * .5 + R(pl) * .15; return { c: edge ? [30, 22, 14] : [b[0] * v, b[1] * v, b[2] * v], h: edge ? 0 : g, r: .7 + g * .2 }; }); },
  metal(S, N, R, o) { const b = o.base || [120, 124, 130]; return per(S, (x, y) => { const n = N.fbm(x / S * 12, y / S * 12, 5), rust = clamp((N.fbm(x / S * 5 + 3, y / S * 5, 5) - .5) * 3, 0, 1); const v = .75 + n * .35; return { c: [b[0] * v * (1 - rust) + 130 * rust, b[1] * v * (1 - rust) + 70 * rust, b[2] * v * (1 - rust) + 40 * rust], h: n * .5 + rust * .5, r: .35 + rust * .55 }; }); },
  bark(S, N, R, o) { const b = o.base || [78, 62, 48]; return per(S, (x, y) => { const g = N.fbm(x / S * 9, y / S * 2.2, 5), cr = Math.abs(N.n2(x / S * 14, y / S * 3) - .5) * 2; const v = .55 + g * .6 - (cr < .12 ? .35 : 0); const moss = clamp((N.fbm(x / S * 5 + 4, y / S * 5, 4) - .58) * 4, 0, 1); return { c: [b[0] * v - moss * 25, b[1] * v + moss * 6, b[2] * v - moss * 30], h: g * .8 + cr * .3, r: .95 }; }); },
  grass(S, N, R) { return per(S, (x, y) => { const n = N.fbm(x / S * 24, y / S * 24, 4), b = N.n2(x * 1.7, y * 1.7); const v = .55 + n * .7 + b * .2; return { c: [52 * v, 98 * v, 40 * v], h: n * .5 + b * .5, r: .95 }; }); },
  dirt(S, N, R) { return per(S, (x, y) => { const n = N.fbm(x / S * 14, y / S * 14, 5), g = N.n2(x * 1.2, y * 1.2); const v = .65 + n * .6 + g * .15; return { c: [128 * v, 104 * v, 76 * v], h: n * .6 + g * .4, r: .96 }; }); },
  gravel(S, N, R) { return per(S, (x, y) => { const n = N.n2(x * .35, y * .35), m = N.n2(x * .9 + 40, y * .9), v = .45 + n * .5 + m * .25; const c = R(Math.floor(x / 3) * 91 + Math.floor(y / 3)); return { c: [118 * v + c * 14, 114 * v + c * 12, 106 * v + c * 10], h: n * .7 + m * .3, r: .98 }; }); },
  concrete(S, N, R, o) { const b = o.base || [160, 158, 152]; return per(S, (x, y) => { const n = N.fbm(x / S * 12, y / S * 12, 5), st = clamp((N.fbm(x / S * 4 + 11, y / S * 3, 4) - .5) * 2, 0, 1); const v = .8 + n * .35 - st * .25; return { c: [b[0] * v, b[1] * v, b[2] * v], h: n, r: .9 }; }); },
  cloth(S, N, R, o) { const b = o.base || [20, 20, 28]; return per(S, (x, y) => { const w = (Math.sin(x * .6) * Math.sin(y * .6)) * .5 + .5, n = N.fbm(x / S * 8, y / S * 8, 4); const v = .6 + w * .25 + n * .4; return { c: [b[0] * v, b[1] * v, b[2] * v], h: w, r: .85 }; }); },
  banner(S, N, R, o) { return per(S, (x, y) => { const n = N.fbm(x / S * 6, y / S * 6, 3); return { c: [o.base[0] * (.9 + n * .2), o.base[1] * (.9 + n * .2), o.base[2] * (.9 + n * .2)], h: n * .3, r: .8 }; }); },
};
function per(S, fn) { return { S, fn }; }
function bake(spec, N, S, rseed) {
  const cc = canvas(S, S), hc = canvas(S, S), rc = canvas(S, S); const cx = cc.getContext('2d'), hx = hc.getContext('2d'), rx = rc.getContext('2d');
  const ci = cx.createImageData(S, S), hi = hx.createImageData(S, S), ri = rx.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = spec.fn(x, y), i = (y * S + x) * 4;
    ci.data[i] = clamp(o.c[0], 0, 255); ci.data[i + 1] = clamp(o.c[1], 0, 255); ci.data[i + 2] = clamp(o.c[2], 0, 255); ci.data[i + 3] = 255;
    const hv = clamp(o.h * 255, 0, 255), rv = clamp(o.r * 255, 0, 255); hi.data[i] = hi.data[i + 1] = hi.data[i + 2] = hv; hi.data[i + 3] = 255; ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = rv; ri.data[i + 3] = 255; }
  cx.putImageData(ci, 0, 0); hx.putImageData(hi, 0, 0); rx.putImageData(ri, 0, 0); return { cc, hc, rc };
}
const mkTex = (c, srgb, rep) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.repeat.set(rep[0], rep[1]); return t; };
/* material PBR dari generator: texMat('brick', {repeat:[4,4], base:[..], rough:1, metal:0, bump:1.2, size:1024, color:0xffffff}) */
export function texMat(kind, o = {}) {
  const S = Math.max(128, Math.min(2048, (o.size || 1024) * (QUALITY >= 1 ? 1 : .5))), key = kind + '|' + S + '|' + JSON.stringify(o.base || null) + '|' + (o.seed || 1);
  let e = cache.get(key);
  if (!e) { const N = makeNoise(o.seed || 1), R = ((rr) => (k) => { const r = rnd(k * 2654435761 + (o.seed || 1)); r(); return r(); })(); const spec = GEN[kind](S, N, R, o); e = bake(spec, N, S); cache.set(key, e); }
  const map = mkTex(e.cc, true, o.repeat), rough = mkTex(e.rc, false, o.repeat), bump = mkTex(e.hc, false, o.repeat);
  const m = new THREE.MeshStandardMaterial({ map, roughnessMap: rough, bumpMap: bump, bumpScale: o.bump == null ? 1.0 : o.bump, roughness: o.rough == null ? 1 : o.rough, metalness: o.metal || 0, color: o.color == null ? 0xffffff : o.color, side: o.side || THREE.FrontSide });
  if (o.normal) { m.normalMap = mkTex(heightToNormal(e.hc, o.normal), false, o.repeat); m.normalScale = new THREE.Vector2(1, 1); }
  if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.emissiveIntensity || 1; }
  return m;
}
/* kanvas bebas -> tekstur (spanduk, plat, papan nama) */
export function labelTex(w, h, draw, srgb = true) { const c = canvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXANISO; return t; }
/* tekstur jendela: peta emissive acak ber-seed (sebagian menyala) */
export function windowGlowTex(seed, cols = 6, rows = 4, lit = .45) { const r = rnd(seed); return labelTex(cols * 32, rows * 32, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (r() < lit) { const t = r(); g.fillStyle = t < .6 ? '#ffd9a0' : t < .85 ? '#ffeec8' : '#bcd8ff'; g.fillRect(x * 32 + 4, y * 32 + 4, 24, 24); } }); }
/* tekstur marka jalan (transparan) */
export function roadMarkTex(kind) { return labelTex(1024, 256, (g, w, h) => { g.clearRect(0, 0, w, h);
  if (kind === 'dash') { g.fillStyle = 'rgba(235,225,170,.92)'; for (let i = 0; i < 8; i++) g.fillRect(i * 128 + 10, 118, 70, 20); }
  if (kind === 'zebra') { g.fillStyle = 'rgba(240,240,235,.92)'; for (let i = 0; i < 12; i++) g.fillRect(40 + i * 80, 0, 44, h); }
  if (kind === 'stop') { g.fillStyle = 'rgba(240,240,235,.92)'; g.fillRect(0, 100, w, 40); }
  const id = g.getImageData(0, 0, w, h), r = rnd(5); for (let i = 0; i < id.data.length; i += 4) if (id.data[i + 3] > 0 && r() < .28) id.data[i + 3] *= .35; g.putImageData(id, 0, 0); }); }
/* tekstur gradien langit equirect (untuk scene.environment & latar) */
export function skyTex(stops, w = 512, h = 256, stars = 0) { const t = labelTex(w, h, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); for (const [p, c] of stops) gr.addColorStop(p, c); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (stars) { const r = rnd(77); for (let i = 0; i < stars; i++) { const y = r() * H * .55; g.fillStyle = `rgba(255,255,255,${.3 + r() * .7})`; g.fillRect(r() * W, y, 1 + (r() < .1), 1 + (r() < .1)); } } });
  t.mapping = THREE.EquirectangularReflectionMapping; return t; }
export function glowSprite(c0 = 'rgba(255,230,160,1)', c1 = 'rgba(255,200,80,0)') { return labelTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, c0); gr.addColorStop(.35, c0.replace(/[\d.]+\)$/, '.35)')); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }
