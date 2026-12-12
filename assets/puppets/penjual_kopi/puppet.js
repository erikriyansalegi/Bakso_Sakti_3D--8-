/* puppet.js - mesin puppet stickman berkepala bola hitam, DIATUR LEWAT IDENTITAS KARAKTER (CFG di bawah).
   Menghasilkan SVG dari state pose. Kepala = bola 3D hitam; wajah, rambut, topi & telinga "dibungkus" ke bola lalu
   diproyeksikan. Badan = pakaian sederhana (tampak depan/samping/belakang), tangan & kaki = garis stick.
   Dipakai di browser (<script>) dan Node (require). Semua fungsi murni terhadap waktu (tanpa Math.random). */
(function (g) {
'use strict';
const CFG_IN = {"gender":"laki","tinggi_cm":162,"umur":60,"badan":"standar","rambut":{"gaya":"keriting","warna":"#141414"},"atasan":{"jenis":"singlet","warna":"#8d5524"},"bawahan":{"jenis":"pendek","warna":"#3b4a6b"},"sepatu":{"warna":"#3a3a3a"},"aksesori":[{"jenis":"bandana","warna":"#2a9d8f"},{"jenis":"kumis","warna":"#141414"}]};
const FACE = {"es": -0.05, "lid": -0.1, "bLa": -2, "bLy": 0, "sm": 0.45, "mw": 1.2};
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const hex2 = h => { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const toHex = a => '#' + a.map(v => clampN(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const shade = (h, k) => { const c = hex2(h); return toHex(k >= 0 ? c.map(v => v + (255 - v) * k) : c.map(v => v * (1 + k))); };
const CFG = Object.assign({ gender: 'netral', tinggi_cm: 170, umur: 25, badan: 'standar',
  rambut: { gaya: 'spiky', warna: '#ff8a1c' }, atasan: { jenis: 'hoodie', warna: '#d42b2b' }, bawahan: { jenis: 'stick', warna: '#2f3b52' },
  sepatu: { warna: '#000000' }, aksesori: [] }, CFG_IN);
const GENDER = CFG.gender, AGE = +CFG.umur || 25, TALL = +CFG.tinggi_cm || 170;
const SC = clampN(TALL / 170, .42, 1.3);                                           // skala tinggi badan
const HEADK = AGE <= 5 ? 1.5 : AGE <= 9 ? 1.36 : AGE <= 12 ? 1.24 : AGE <= 17 ? 1.08 : 1;     // anak: kepala relatif lebih besar
const LEGK = AGE <= 9 ? .86 : AGE <= 12 ? .93 : 1;                                 // anak: kaki relatif lebih pendek
const STOOP = AGE >= 60 ? 6 + Math.min(6, (AGE - 60) / 5) : 0;                      // lansia: sedikit membungkuk
const BUILD = { kurus: { w0: .8, w1: .8, lim: .86, dep: .74 }, standar: { w0: 1, w1: 1, lim: 1, dep: .78 }, atletis: { w0: .94, w1: 1.2, lim: 1.18, dep: .82 }, gemuk: { w0: 1.38, w1: 1.28, lim: 1.25, dep: .92 } }[CFG.badan] || { w0: 1, w1: 1, lim: 1, dep: .78 };
const GW = GENDER === 'perempuan' ? { w0: 1.02, w1: .86 } : GENDER === 'laki' ? { w0: .98, w1: 1.06 } : { w0: 1, w1: 1 };
const R = 130, HS = .754 * clampN(Math.pow(SC, .55) * HEADK, .5, 1.6), RW = R * HS;     // R = jari-jari kepala (satuan lokal kepala), HS = skala kepala ke dunia
const BX = 179, BASE = 527, LEG = 172 * SC * LEGK, BL = 225 * SC, W0 = 76 * Math.pow(SC, .8) * BUILD.w0 * GW.w0, W1 = 66 * Math.pow(SC, .8) * BUILD.w1 * GW.w1, HD = 76 * Math.pow(SC, .6) * (HEADK > 1.1 ? 1 + (HEADK - 1) * .35 : 1), SW = 3.6, SWH = SW / HS, HR = 22 * Math.pow(SC, .5) * Math.min(1.15, BUILD.lim), LA = 196 * SC, DEP = BUILD.dep, D = Math.PI / 180;
const LW = 10.5 * BUILD.lim * Math.pow(SC, .4), AW = 9.5 * BUILD.lim * Math.pow(SC, .4);   // tebal kaki & lengan
const HC = [BX, BASE - LEG - BL - HD];                 // pusat kepala saat istirahat
const K = '#000';
const SKINW = '#f2efe9';   // NPC: kulit putih
const ORG = CFG.rambut.warna || '#ff8a1c', TOPC = CFG.atasan.warna || '#d42b2b', RED = TOPC, TOPL = shade(TOPC, .14), TOPD = shade(TOPC, -.2), REDD = TOPD, TOPDD = shade(TOPC, -.5), TOPPALE = shade(TOPC, .85);
const BOTC = CFG.bawahan.warna || '#2f3b52', BOTD = shade(BOTC, -.25), SHOEC = (CFG.sepatu && CFG.sepatu.warna) || '#000000';
const TOP = CFG.atasan.jenis || 'hoodie', BOT = TOP === 'gaun' ? 'gaun' : (CFG.bawahan.jenis || 'stick'), HAIRSTYLE = CFG.rambut.gaya || 'spiky';
const ACC = (CFG.aksesori || []).map(a => typeof a === 'string' ? { jenis: a } : a), accOf = k => ACC.find(a => a.jenis === k), accC = (k, d) => (accOf(k) && accOf(k).warna) || d;
const HOOD = TOP === 'hoodie' || TOP === 'hoodie_lengan';
const SLV = { hoodie: 0, hoodie_lengan: .95, kaos: .36, lengan_panjang: .95, kemeja: .95, jaket: .96, jas: .96, singlet: 0, gaun: .2 }[TOP] || 0;   // panjang lengan baju (0 = lengan stick telanjang)
const HEM = HOOD || TOP === 'jaket' || TOP === 'lengan_panjang';
const HAT = accOf('topi') ? 'topi' : accOf('kupluk') ? 'kupluk' : accOf('bandana') ? 'bandana' : accOf('headphone') ? 'headphone' : '';
const f = n => Math.round(n * 100) / 100;
const f1 = n => Math.round(n * 10) / 10;
const pd = (P, c) => P.length > 1 ? 'M' + P.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + (c ? 'Z' : '') : '';
const area2 = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i+1)%P.length]; a += p[0]*q[1] - q[0]*p[1]; } return a; };
const pd1 = P => { if (area2(P) < 0) P = P.slice().reverse(); return 'M' + P.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z'; };
const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const circ = (cx, cy, r, n = 40) => [...Array(n)].map((_, i) => [cx + r*Math.cos(i/n*2*Math.PI), cy + r*Math.sin(i/n*2*Math.PI)]);

function defaults() {
  return { x: 0, jh: 0, by: 0, lean: 0, bend: 0, sq: 0,              // badan
    hy: 0, hp: 0, hr: 0,                                              // kepala: putar, angguk, miring
    hLx: -100, hLy: 12, hLz: 100, hRx: 100, hRy: 12, hRz: 100,        // tangan (kiri/kanan layar pada tampak depan)
    px: 0, py: 0, lidL: .52, lidR: .52, lt: 0,                        // mata
    bLy: 0, bLa: 0, bRy: 0, bRa: 0,                                   // alis (samar)
    sm: 0, op: 0, mw: 1, sk: 0, cx: 0, ps: 1,                         // mulut
    rz: 0, es: 0, etype: 0, vein: 0, pale: 0, teeth: 0, tongue: 0, mz: 0, my: 0,
    sweat: 0, tear: 0, blush: 0, mark: '', ft: 0,
    spd: 0, shock: 0, dust: 0, feet: 0, fp: 0,
    fr: 0, fLx: 0, fLy: 0, fRx: 0, fRy: 0,                           // v5: fr = putar badan penuh (salto), fL*/fR* = geser kaki kiri/kanan (tendangan)
    wx: 0, wy: 0, wf: 0,
    toe: 0, cw: 0 };                                                  // v5.1: toe = ujung kaki menunjuk ke bawah (tanpa pijakan), cw = kain hoodie bergelombang tertiup angin                                            // v5: angin pada rambut (vektor dunia, px) + wf = getar kepak
}

const ph_ = a => a - Math.floor(a);
const ell = (cx, cy, rx, ry, n = 28) => [...Array(n)].map((_, i) => [cx + rx*Math.cos(i/n*2*Math.PI), cy + ry*Math.sin(i/n*2*Math.PI)]);
const heartPts = (cx, cy, s, n = 36) => [...Array(n)].map((_, i) => { const t = i/n*2*Math.PI; return [cx + s*16*Math.sin(t)**3/16, cy - s*(13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t))/16]; });
function hull2(P) {
  P = P.slice().sort((a, b) => a[0]-b[0] || a[1]-b[1]);
  const cr = (o, a, b) => (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length > 1 && cr(lo[lo.length-2], lo[lo.length-1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of P.slice().reverse()) { while (up.length > 1 && cr(up[up.length-2], up[up.length-1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
const dens = (P, c, st = 4) => { const o = [], n = P.length;
  for (let i = 0; i < (c ? n : n-1); i++) { const a = P[i], b = P[(i+1)%n], k = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1])/st));
    for (let j = 0; j < k; j++) o.push([a[0]+(b[0]-a[0])*j/k, a[1]+(b[1]-a[1])*j/k]); }
  if (!c) o.push(P[n-1]); return o; };
const lerp3 = (a, b) => { const t = a[2]/(a[2]-b[2]); return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, 0]; };
function clipPoly(P) { const o = [];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i+1)%P.length], ia = a[2] >= 0, ib = b[2] >= 0;
    if (ia) o.push(a); if (ia !== ib) o.push(lerp3(a, b)); } return o; }
function clipLine(P) { const runs = []; let c = [];
  for (let i = 0; i < P.length; i++) { const a = P[i];
    if (a[2] >= 0) { if (!c.length && i > 0) c.push(lerp3(P[i-1], a)); c.push(a); }
    else if (c.length) { c.push(lerp3(P[i-1], a)); runs.push(c); c = []; } }
  if (c.length) runs.push(c); return runs; }

/* ======================= RAMBUT: geometri statis pada bola kepala (koordinat kepala, Y ke bawah, Z ke penonton) ======================= */
const uv = (th, ph) => { th *= D; ph *= D; return [Math.sin(th)*Math.sin(ph), -Math.cos(th), Math.sin(th)*Math.cos(ph)]; };
const smoothS = (a, b, x) => { const u = clampN((x - a)/(b - a), 0, 1); return u*u*(3 - 2*u); };
const rho0 = th => R * (1.075 + .16 * Math.exp(-((th/52)**2)));
const edgeTh = ph => 47 + 82 * (1 - Math.cos(ph*D)) / 2;
const TOOTH = [8, 5, 10, 6, 11, 5, 9, 7, 11, 5, 8, 10];
/* mkStrips: tutup rambut = irisan meridian pada bola kepala. o.edge(ph,j) = sudut tepi (deg dari ubun-ubun), o.rho(th) = jari-jari,
   o.hang(ph) = (opsional) batas bawah Y lokal untuk rambut panjang yang menjuntai. */
function mkStrips(o) { const out = [], dph = o.dph || 7.5, ns = 360/dph, rf = o.rho || rho0;
  const thE = j => o.edge(-180 + j*dph, j);
  for (let i = 0; i < ns; i++) { const p0 = -180 + i*dph, p1 = p0 + dph, e0 = thE(i), e1 = thE(i + 1), P = [];
    for (let k = 0; k <= 3; k++) { const t = e0*k/3; P.push(uv(t, p0).map(a => a*rf(t))); }
    if (o.hang) { for (const [pp, ee] of [[p0, e0], [p1, e1]]) { const h = o.hang(pp + dph/2); if (h == null) continue; const q = uv(ee, pp).map(a => a*rf(ee)); P.push([q[0]*.97, Math.max(q[1], h), q[2]*.97]); } }
    for (let k = 3; k >= 0; k--) { const t = e1*k/3; P.push(uv(t, p1).map(a => a*rf(t))); }
    const mt = (e0 + e1)/4, c = uv(mt, (p0 + p1)/2).map(a => a*rf(mt)); out.push({ P, c }); }
  return out; }
const SPIKE_DEF = (() => { const o = [], add = (th, ph, h, r, up) => o.push({ th, ph, h, r, up });
  for (let k = 0; k < 7; k++) add(26, k*51 + 14, 48 + (k*7 % 4)*5, 22, .3);
  for (let k = 0; k < 9; k++) { const ph = k*40 + 6, a = Math.abs(((ph + 180) % 360) - 180); if (a > 70) add(50, ph, 42 + (k*5 % 3)*5, 20, .15); }
  for (const p of [-88, 88]) add(84, p, 40, 20, -.35);
  for (const p of [-118, 118]) add(104, p, 34, 16, -.6);
  for (let k = 0; k < 5; k++) add(114, 140 + k*20, 32 + (k*3 % 3)*4, 15, -.6);
  return o; })();
function hairGeom(style, hat) {
  const capHat = hat === 'topi' || hat === 'kupluk';
  let o = null, sp = [];
  const fr = (ph, j, amp) => (Math.abs(ph) < 55 && j % 2 ? amp : 0);
  switch (style) {
    case 'botak': return { STRIPS: [], SPIKES: [], long: false };
    case 'pendek': o = { edge: (ph, j) => 50 + 72*smoothS(8, 172, Math.abs(ph)) + fr(ph, j, 4), rho: th => R*(1.07 + .05*Math.exp(-((th/60)**2))) }; break;
    case 'panjang': o = { edge: (ph, j) => 50 + 62*smoothS(25, 120, Math.abs(ph)) + fr(ph, j, 3), rho: th => R*(1.08 + .06*Math.exp(-((th/60)**2))),
      hang: ph => { const a = Math.abs(ph); return a < 28 ? null : 20 + 150*smoothS(28, 85, a); } }; break;
    case 'sebahu': o = { edge: (ph, j) => 50 + 55*smoothS(25, 110, Math.abs(ph)) + fr(ph, j, 3), rho: th => R*(1.08 + .06*Math.exp(-((th/60)**2))),
      hang: ph => { const a = Math.abs(ph); return a < 28 ? null : 15 + 105*smoothS(28, 85, a); } }; break;
    case 'kucir': o = { edge: (ph, j) => 48 + 64*smoothS(8, 172, Math.abs(ph)) + fr(ph, j, 4), rho: th => R*(1.07 + .05*Math.exp(-((th/60)**2))) };
      sp.push({ th: 100, ph: 180, h: 175, r: 26, up: -.75 }); break;
    case 'cepol': o = { edge: (ph, j) => 48 + 64*smoothS(8, 172, Math.abs(ph)) + fr(ph, j, 4), rho: th => R*(1.07 + .05*Math.exp(-((th/60)**2))) };
      sp.push({ blob: 1, th: 34, ph: 180, d: 1.2, r: 44 }); break;
    case 'keriting': o = { edge: (ph, j) => 46 + 56*(1 - Math.cos(ph*D))/2, rho: th => R*(1.2 + .12*Math.exp(-((th/60)**2))) };
      for (let k = 0; k < 9; k++) sp.push({ blob: 1, th: 44, ph: k*40 + 20, d: 1.2, r: 34 });
      for (const p of [-100, 100, 130, -130, 180]) sp.push({ blob: 1, th: 84, ph: p, d: 1.12, r: 34 });
      for (let k = 0; k < 3; k++) sp.push({ blob: 1, th: 12, ph: k*120 + 40, d: 1.3, r: 36 }); break;
    default: {
      const deep = j => TOOTH[j % TOOTH.length];
      o = { edge: (ph, j) => { const front = Math.abs(ph) < 62, d = front ? deep(j) : 8 + TOOTH[(j*5) % TOOTH.length]*.8; return edgeTh(ph) + (j % 2 ? d : -2); }, rho: rho0 };
      sp = SPIKE_DEF.slice();
    }
  }
  if (capHat) sp = sp.filter(s => s.th > 75 || s.blob && s.th > 60);
  const STRIPS = mkStrips(o);
  const SPIKES = sp.map(mkSpike);
  return { STRIPS, SPIKES, long: !!o.hang || style === 'kucir' };
}
function mkSpike(s) {
    if (s.blob) { const n = uv(s.th, s.ph), c = n.map(a => a*R*s.d), P3 = [c];
      for (const lt of [-75, -40, 0, 40, 75]) for (let j = 0; j < 28; j++) { const q = j/28*2*Math.PI, rr = Math.cos(lt*D); P3.push([c[0] + s.r*rr*Math.cos(q), c[1] + s.r*Math.sin(lt*D), c[2] + s.r*rr*Math.sin(q)]); }
      return { P3, B: c.map(a => a/s.d*1.0) }; }
    const n = uv(s.th, s.ph), B = n.map(a => a*R*1.03), d = nrm([n[0], n[1] - s.up, n[2]]), ax = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0],
    e1 = nrm(cross(d, ax)), e2 = cross(d, e1), ring = (c, r, k = 16) => [...Array(k)].map((_, j) => { const q = j/k*2*Math.PI; return c.map((a, i) => a + r*(Math.cos(q)*e1[i] + Math.sin(q)*e2[i])); });
    let P3 = [B.map((a, i) => a + d[i]*s.h)]; for (let k = 0; k < 3; k++) P3 = P3.concat(ring(B.map((a, i) => a + d[i]*s.h*k/3), s.r*(1 - k/3)**.8));
    return { P3, B };
}
const HAIRG = hairGeom(HAIRSTYLE, HAT), STRIPS = HAIRG.STRIPS, SPIKES = HAIRG.SPIKES;
const NOEARS = ['panjang', 'sebahu', 'keriting'].includes(HAIRSTYLE) || HAT === 'kupluk' || HAT === 'headphone';
function bandStrips(th0, th1, rf, dph = 7.5) { const out = [];
  for (let p = -180; p < 180; p += dph) { const q = p + dph, pts = [[th0(p), p], [th0(q), q], [th1(q), q], [th1(p), p]], P = pts.map(([th, ph]) => uv(th, ph).map(a => a*rf(th))), c = [0, 1, 2].map(i => (P[0][i] + P[1][i] + P[2][i] + P[3][i])/4); out.push({ P, c }); }
  return out; }
function hatGeom() {
  const out = [], k = HAT, c = accC(k, k === 'topi' ? '#2b6fd6' : k === 'kupluk' ? '#c0392b' : k === 'bandana' ? '#e8e8e8' : '#333333');
  if (k === 'topi') {
    const edge = ph => 52 + 40*smoothS(25, 160, Math.abs(ph)), rf = th => R*(1.27 + .04*Math.exp(-((th/60)**2)));
    out.push({ kind: 'strips', list: mkStrips({ edge: (ph) => edge(ph), rho: rf }), fill: c });
    const P = [], Q = []; for (let ph = -66; ph <= 66; ph += 6) { const e = edge(ph), v = uv(e, ph).map(a => a*rf(e)), sc = 1 + .62*Math.pow(Math.cos(ph*D*1.36), 2); P.push(v); Q.push([v[0]*sc, v[1] + 20*(sc - 1)/.62, v[2]*sc]); }
    out.push({ kind: 'poly', P: P.concat(Q.reverse()), fill: shade(c, -.18) }); }
  else if (k === 'kupluk') {
    const edge = ph => 72 + 30*smoothS(25, 160, Math.abs(ph)), rf = th => R*(1.3 + .04*Math.exp(-((th/60)**2)));
    out.push({ kind: 'strips', list: mkStrips({ edge: (ph) => edge(ph), rho: rf }), fill: c });
    out.push({ kind: 'strips', list: bandStrips(ph => edge(ph) - 17, ph => edge(ph) + 2, () => R*1.34), fill: shade(c, -.2) });
    const top = [0, -R*1.33, 0], pts = []; for (const lt of [-70, -30, 0, 30, 70]) for (let j = 0; j < 20; j++) { const q = j/20*2*Math.PI, rr = Math.cos(lt*D); pts.push([top[0] + 26*rr*Math.cos(q), top[1] - 6 + 26*Math.sin(lt*D), top[2] + 26*rr*Math.sin(q)]); }
    out.push({ kind: 'solid', pts, fill: shade(c, .25) }); }
  else if (k === 'bandana') {
    out.push({ kind: 'strips', list: bandStrips(() => 49, () => 64, () => R*1.2), fill: c });
    for (const ph of [160, 200]) { const sp = mkSpike({ th: 62, ph, h: 74, r: 11, up: -.55 }); out.push({ kind: 'solid', pts: sp.P3, fill: c, B: sp.B }); } }
  else if (k === 'headphone') {
    const pts = []; for (let a = -92; a <= 92; a += 6) pts.push([Math.sin(a*D)*R*1.13, -Math.cos(a*D)*R*1.13 + 6, 0]);
    out.push({ kind: 'line', pts, w: 15, fill: c });
    for (const sg of [-1, 1]) { const P = []; for (const x of [1.06, 1.24]) for (let j = 0; j < 24; j++) { const q = j/24*2*Math.PI; P.push([sg*R*x, 6 + 36*Math.sin(q), 30*Math.cos(q)]); } out.push({ kind: 'solid', pts: P, fill: shade(c, -.2) }); } }
  return out; }
const HATG = hatGeom();

const bodyPtFn = null;

function svgRaw(st0, o = {}) {
  const st = Object.assign(defaults(), st0); if (STOOP) { st.lean += STOOP; st.hp += STOOP * .8; }
  if (FACE) { st.es += FACE.es; st.lidL += FACE.lid; st.lidR += FACE.lid; st.bLa += FACE.bLa; st.bRa += FACE.bLa; st.bLy += FACE.bLy; st.bRy += FACE.bLy; st.sm += FACE.sm; st.mw *= FACE.mw; }
  const yw = st.hy*D, pt = st.hp*D, cy = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(pt), sp = Math.sin(pt);
  const rot = ([X, Y, Z]) => { let x = X*cy + Z*sy, z = -X*sy + Z*cy; const y = Y*cp + z*sp; z = -Y*sp + z*cp; return [x, y, z]; };
  const sph = (X, Y) => rot([X, Y, Math.sqrt(Math.max(0, R*R - X*X - Y*Y))]);
  const wp = P => pd(clipPoly(dens(P, 1).map(p => sph(p[0], p[1]))), 1);
  const wl = P => clipLine(dens(P, 0).map(p => sph(p[0], p[1]))).map(r => pd(r, 0)).join('');
  const pa = (d, a) => d ? `<path d="${d}" ${a}/>` : '';

  const palA = st.pale*.5, vg = Math.round(190*palA), SK = palA > 0 ? shade(SKINW, -palA*.28) : SKINW;   // warna kulit (hitam; pucat = abu)
  const byw = st.by*D, cb = Math.cos(byw), sb = Math.sin(byw);

  /* ---------- badan: tulang punggung lentur + penampang oval (hoodie) ---------- */
  const N = 24, s = 1 + st.sq, L = BL*s, wk = 1/Math.sqrt(s), bx = BX + st.x, legH = LEG*(1 + .5*st.sq), hipY = BASE - st.jh - legH;
  const halfW = t => (W0 + (W1 - W0)*t)*wk, sil = t => Math.hypot(halfW(t)*cb, halfW(t)*DEP*sb);
  const sp_ = []; let px = bx, py = hipY;
  for (let i = 0; i <= N; i++) { const t = i/N, a = (st.lean*t + st.bend*t*t)*D;
    if (i) { const am = (st.lean*(t-.5/N) + st.bend*(t-.5/N)**2)*D; px += L/N*Math.sin(am); py -= L/N*Math.cos(am); }
    const cwv = st.cw ? st.cw*Math.pow(1 - t, 1.4) : 0;   // gelombang kain: paling besar di ujung bawah hoodie, nol di bahu
    sp_.push({ x: px + cwv*14*Math.sin(st.ft*1.9 + t*2.6), y: py, a: a + cwv*.06*Math.sin(st.ft*2.3 + 1), r: sil(t)*(1 + cwv*.05*Math.sin(st.ft*2.7 + t*4)) }); }
  const at = t => sp_[Math.max(0, Math.min(N, Math.round(t*N)))];
  // titik pada permukaan badan: t = tinggi (0 pinggang..1 bahu), X lateral, Z kedepan (koordinat badan) -> [x, y, kedalaman]
  const bpt = (t, X, Z) => { const p = at(t), u = (X*cb + Z*sb)*wk; return [p.x + Math.cos(p.a)*u, p.y + Math.sin(p.a)*u, -X*sb + Z*cb]; };
  const surfZ = (t, X) => { const W = W0 + (W1 - W0)*t; return DEP*W*Math.sqrt(Math.max(0, 1 - (X/W)**2)); };
  const Lf = sp_.map(p => [p.x - Math.cos(p.a)*p.r, p.y - Math.sin(p.a)*p.r]);
  const Rt = sp_.map(p => [p.x + Math.cos(p.a)*p.r, p.y + Math.sin(p.a)*p.r]);
  const r0 = sp_[0].r, bodyD = pd(Lf.concat(Rt.slice().reverse()), 0) + `A${f(r0)} 9 0 0 1 ${f(Lf[0][0])} ${f(Lf[0][1])}Z`;
  const top = sp_[N], hs = 1 + st.sq*.5, ang = top.a/D + st.hr;
  const hcx = top.x + HD*hs*Math.sin(top.a), hcy = top.y - HD*hs*Math.cos(top.a);

  /* ---------- rambut, telinga ---------- */
  const hairBack = [], hairFront = [];
  for (const s_ of STRIPS) { const c = rot(s_.c), d = pd1(s_.P.map(rot)); (c[2] >= -10 ? hairFront : hairBack).push(d); }
  // v5 angin: vektor dunia (wx,wy) diputar balik oleh putaran badan+kepala jadi koordinat lokal kepala; ujung duri terseret searah angin
  const WA = -((top.a/D + st.hr + st.fr)*D), wlx = (st.wx*Math.cos(WA) - st.wy*Math.sin(WA))/HS, wly = (st.wx*Math.sin(WA) + st.wy*Math.cos(WA))/HS, wOn = st.wx || st.wy;
  SPIKES.forEach((sk, si) => { let P3 = sk.P3;
    if (wOn) { const fl = 1 + st.wf*.35*Math.sin(st.ft*38 + si*1.7), fl2 = st.wf*.25*Math.sin(st.ft*29 + si*2.9 + 1);
      P3 = P3.map((q, qi) => { const w = qi === 0 ? 1 : qi > 32 ? .42 : qi > 16 ? .13 : 0; return w ? [q[0] + wlx*fl*w, q[1] + (wly*fl + wlx*fl2*.35)*w, q[2]] : q; }); }
    const b = rot(sk.B), hl = hull2(P3.map(rot).map(p => [p[0], p[1]])); (b[2] >= -10 ? hairFront : hairBack).push(pd1(hl)); });
  const HB = hairBack.join(''), HF = hairFront.join('');
  const earsSVG = NOEARS ? '' : [-1, 1].map(sg => { const c = rot([sg*R*.985, 8, 0]); if (c[2] < 28) return '';
    const k_ = Math.min(1, (c[2] - 28)/50); return `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(8 + 17*Math.min(1, c[2]/R)*k_)}" ry="${f(24*k_ + 2)}" fill="${SK}" stroke="${K}" stroke-width="${f(SWH)}"/>`; }).join('');

  /* ---------- wajah (putih di atas kepala hitam) ---------- */
  const eye = sg => { const k_ = 1 + st.es, rx = 50*k_, ry = 33*k_, E = [sg*(56 + st.es*40), -2], id = sg < 0 ? 'L' : 'R', et = st.etype | 0;
    const lid = et === 1 ? 1 : (sg < 0 ? st.lidL : st.lidR);
    const ly = (35 - lid*72)*k_ - st.es*38, yl = x => ly - sg*st.lt*.4*x, c = ell(E[0], E[1], rx, ry, 36);
    const lidP = [[E[0]-56*k_, E[1]+yl(-56*k_)], [E[0]+56*k_, E[1]+yl(56*k_)], [E[0]+56*k_, E[1]-60*k_], [E[0]-56*k_, E[1]-60*k_]];
    const pc = [E[0] + (st.px + (sg < 0 ? st.cx : -st.cx))*14, E[1] + st.py*12];
    if (et === 5 || et === 6) { const d = 24*k_; let Pe;
      if (et === 5) Pe = sg < 0 ? [[E[0]-d, E[1]-d*.9], [E[0]+d*.55, E[1]], [E[0]-d, E[1]+d*.9]] : [[E[0]+d, E[1]-d*.9], [E[0]-d*.55, E[1]], [E[0]+d, E[1]+d*.9]];
      else Pe = [...Array(13)].map((_, i) => { const u = i/12; return [E[0] - 30 + 60*u, E[1] - 8 + 18*(1 - (2*u - 1)**2)]; });
      return `<g id="eye-${id}">` + pa(wl(Pe), `fill="none" stroke="#111" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"`) + `</g>`; }
    let inner = '';
    if (st.vein > 0) { const n = 9; for (let i = 0; i < n; i++) { const an = (i/n)*2*Math.PI + .4 + sg*.3, len = (.3 + .35*((i*7)%5)/4)*st.vein*ry*1.1, p0 = [E[0] + Math.cos(an)*rx*.98, E[1] + Math.sin(an)*ry*.98],
        pm = [p0[0] + Math.cos(an+Math.PI+.12)*len*.55, p0[1] + Math.sin(an+Math.PI+.12)*len*.55], p1 = [p0[0] + Math.cos(an+Math.PI-.05)*len, p0[1] + Math.sin(an+Math.PI-.05)*len];
      inner += pa(wl([p0, pm, p1]), `fill="none" stroke="#d11a1a" stroke-width="2.2" stroke-linecap="round"`); } }
    if (et === 1) { const d = 24*k_; inner += pa(wl([[E[0]-d, E[1]-d], [E[0]+d, E[1]+d]]), `fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"`) + pa(wl([[E[0]+d, E[1]-d], [E[0]-d, E[1]+d]]), `fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"`); }
    else if (et === 2) { const pts = [], dir = sg < 0 ? 1 : -1, rot0 = st.ft*6*dir; for (let i = 0; i <= 70; i++) { const th = i/70*3.4*2*Math.PI, rr = th/(3.4*2*Math.PI)*36*k_; pts.push([E[0] + Math.cos(th*dir + rot0)*rr, E[1] + Math.sin(th*dir + rot0)*rr]); }
      inner += pa(wl(pts), `fill="none" stroke="${K}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"`); }
    else if (et === 3) { const pu = 1 + .14*Math.sin(st.ft*9); inner += pa(wp(heartPts(pc[0], pc[1] + 3, 34*pu)), `fill="#ff2a55" stroke="${K}" stroke-width="3"`) + pa(wp(circ(pc[0]-9, pc[1]-8, 5, 12)), 'fill="#fff" opacity=".9"'); }
    else { const look = Math.hypot(st.px, st.py) > .35, small = st.ps < .95;
      if (et === 4 || small || look) { const pr = et === 4 ? 36*st.ps : (small ? 28*st.ps : 17), pup = circ(pc[0], pc[1], pr); inner += pa(wp(pup), `fill="${K}"`);
        if (et === 4) inner += pa(wp(circ(pc[0]-pr*.32, pc[1]-pr*.34, pr*.26, 16)), 'fill="#fff"') + pa(wp(circ(pc[0]+pr*.3, pc[1]+pr*.3, pr*.13, 12)), 'fill="#fff"'); } }
    return `<g id="eye-${id}"><clipPath id="ce${id}">${pa(wp(c), '')}</clipPath><g clip-path="url(#ce${id})">` +
      pa(wp(c), 'fill="#111"') + inner + pa(wp(lidP), `fill="${SK}"`) + `</g></g>`; };
  const brow = (sg, dy, a) => { const c = Math.cos(a*D), sn = Math.sin(a*D), cx = -54, cyy = -70, Q = [[-88, -68], [-52, -84], [-20, -51]];
    const pt_ = t => { const x = (1-t)**2*Q[0][0] + 2*t*(1-t)*Q[1][0] + t*t*Q[2][0], y = (1-t)**2*Q[0][1] + 2*t*(1-t)*Q[1][1] + t*t*Q[2][1];
      const X = x-cx, Y = y-cyy; return [cx + X*c - Y*sn, cyy + X*sn + Y*c + dy]; };
    const up = [], dn = [];
    for (let i = 0; i <= 14; i++) { const t = i/14, p = pt_(t), q = pt_(Math.min(1, t+.01)), p0 = pt_(Math.max(0, t-.01));
      const tx = q[0]-p0[0], ty = q[1]-p0[1], l = Math.hypot(tx, ty) || 1, w = (.8 + 3.6*Math.sin(Math.PI*t**.7))/2;
      up.push([p[0] + ty/l*w, p[1] - tx/l*w]); dn.push([p[0] - ty/l*w, p[1] + tx/l*w]); }
    let P = up.concat(dn.reverse()); if (sg > 0) P = P.map(p => [-p[0], p[1]]);
    return pa(wp(P), `id="brow-${sg < 0 ? 'L' : 'R'}" fill="#2a2a2a"`); };
  const mouth = () => { const w = 36*st.mw, sm = st.sm, op = st.op, sk = st.sk, lift = op > 1 ? (op-1)*22 : 0, cyc = 70 + st.my - lift, hgt = op <= 1 ? op*34 : 34 + (op-1)*26,
      cl = cyc - 9*sm + 3*sk, cr = cyc - 9*sm - 7*sk, mid = cyc + 5*sm, Cy = 2*mid - (cl + cr)/2, up = [], lo = [], zz = i => (st.mz === 1 && i > 0 && i < 14) ? (i % 2 ? 2.8 : -2.8) : 0;
    for (let i = 0; i <= 14; i++) { const t = i/14, y = (1-t)**2*cl + 2*t*(1-t)*Cy + t*t*cr + zz(i), x = 1 - w + 2*w*t;
      up.push([x, y]); lo.push([x, y + hgt*Math.sin(Math.PI*t)**.7]); }
    if (op <= .04) return pa(wl(up), `id="mouth" fill="none" stroke="#111" stroke-width="5" stroke-linecap="round"`);
    const M = up.concat(lo.slice().reverse()), Mw = wp(M), solid = st.teeth > 0 || (sm > .25 && op <= 1.05); let ins = '';
    if (st.tongue > 0) { const tg = Math.min(1, st.tongue), ym = (cl + 2*Cy + cr)/4 + hgt, ry = Math.max(6, hgt*.42*tg), pts = ell(1, ym - ry*.45, Math.min(w*.7, 12 + hgt*.3), ry);
      ins += pa(wp(pts), `fill="#ee4f78" stroke="${K}" stroke-width="2.2"`) + pa(wl([[1, ym - ry*1.35], [1, ym - ry*.35]]), `fill="none" stroke="#a82244" stroke-width="2" stroke-linecap="round"`); }
    if (st.teeth > 0 && !solid) { const th = 11*Math.min(1.3, st.teeth), top_ = up.map(p => [p[0], p[1] + th]);
      ins += pa(wp(up.concat(top_.slice().reverse())), `fill="#fff"`);
      if (hgt > 36) { const bot = lo.map(p => [p[0], p[1] - th*.85]); ins += pa(wp(lo.concat(bot.slice().reverse())), `fill="#fff"`); } }
    return `<g id="mouth">` + pa(Mw, `fill="${solid ? '#111' : '#25080c'}"`) + (ins ? `<clipPath id="mclip">${pa(Mw, '')}</clipPath><g clip-path="url(#mclip)">${ins}</g>` : '') +
      pa(Mw, `fill="none" stroke="#111" stroke-width="${solid ? 2 : 3.4}" stroke-linejoin="round"`) + `</g>`; };
  const cheeks = () => st.blush > 0 ? [-1, 1].map(sg => pa(wp(ell(sg*86, 52, 21, 11.5)), `fill="#ff8fa6" opacity="${f(Math.min(1, st.blush)*.6)}"`)).join('') : '';
  const lum_ = h => { const c = hex2(h); return .3*c[0] + .59*c[1] + .11*c[2]; }, vis_ = h => lum_(h) < 70 ? shade(h, .3 + (70 - lum_(h))/160) : h;
  const hairC = vis_(accC('jenggot', ORG)), mouC = vis_(accC('kumis', ORG));
  const beard = () => { if (!accOf('jenggot')) return ''; const outer = []; for (let a = 0; a <= 180; a += 10) outer.push([128*Math.cos(a*D), 128*Math.sin(a*D)]);
    const inner = [[-100, 26], [-96, 52], [-70, 90], [-36, 102], [0, 106], [36, 102], [70, 90], [96, 52], [100, 26]];
    return pa(wp(outer.concat(inner)), 'id="beard" fill="' + hairC + '" stroke="' + K + '" stroke-width="3"'); };
  const moustache = () => { if (!accOf('kumis')) return ''; const R_ = [[0, 38], [18, 34], [40, 39], [58, 52], [64, 66], [48, 58], [28, 50], [0, 48]], L_ = R_.map(p => [-p[0], p[1]]).reverse();
    return pa(wp(R_.concat(L_)), 'id="moustache" fill="' + mouC + '" stroke="' + K + '" stroke-width="2.6" stroke-linejoin="round"'); };
  const maskSvg = () => { if (!accOf('masker')) return ''; const mc = accC('masker', '#9fd3e6'), P = [[-98, 26], [98, 26], [92, 62], [72, 104], [32, 130], [-32, 130], [-72, 104], [-92, 62]];
    let o = pa(wp(P), 'id="mask" fill="' + mc + '" stroke="' + K + '" stroke-width="3" stroke-linejoin="round"');
    for (const k of [44, 64, 84]) o += pa(wl([[-90 + (k - 44)*.1, k], [0, k + 7], [90 - (k - 44)*.1, k]]), 'fill="none" stroke="' + shade(mc, -.22) + '" stroke-width="2.4" stroke-linecap="round"');
    return o; };
  const glassesSvg = () => { const g1 = accOf('kacamata'), g2 = accOf('kacamata_hitam'); if (!g1 && !g2) return ''; const c = (g1 || g2).warna || (g2 ? '#1f2a44' : '#f4f4f4'); let o = '';
    for (const sg of [-1, 1]) { const E = ell(sg*56, -2, 60, 42, 36), E1 = E.concat([E[0]]);
      if (g2) o += pa(wp(E), 'fill="' + shade(c, -.1) + '" opacity=".86"') + pa(wl([[sg*30, -22], [sg*50, -28]]), 'fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"');
      o += pa(wl(E1), 'fill="none" stroke="' + (g2 ? '#dcdcdc' : c) + '" stroke-width="6" stroke-linejoin="round"'); }
    o += pa(wl([[-8, -8], [0, -12], [8, -8]]), 'fill="none" stroke="' + (g2 ? '#dcdcdc' : c) + '" stroke-width="6" stroke-linecap="round"');
    for (const sg of [-1, 1]) { const Rr = Math.sqrt(R*R - 64), arc = []; for (let p_ = 62; p_ <= 104; p_ += 6) arc.push(rot([sg*Rr*Math.sin(p_*D), -8, Rr*Math.cos(p_*D)]));
      o += clipLine(arc).map(r => pa(pd(r, 0), 'fill="none" stroke="' + (g2 ? '#dcdcdc' : c) + '" stroke-width="5" stroke-linecap="round"')).join(''); }
    return '<g id="glasses">' + o + '</g>'; };
  const lashes = () => { if (GENDER !== 'perempuan') return ''; let o = ''; for (const sg of [-1, 1]) for (const a of [-72, -48, -24]) { const bx = sg*56 + sg*50*Math.cos(a*D), by_ = -2 + 33*Math.sin(a*D), ang = (a - 14)*D;
    o += pa(wl([[bx, by_], [bx + sg*16*Math.cos(ang), by_ + 16*Math.sin(ang)]]), 'fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round"'); } return o; };
  const face = `<g id="face">${cheeks()}${beard()}${eye(-1)}${eye(1)}${lashes()}${brow(-1, st.bLy, st.bLa)}${brow(1, st.bRy, st.bRa)}${mouth()}${moustache()}${maskSvg()}${glassesSvg()}</g>`;

  /* ---------- efek v3: keringat, air mata, simbol, garis kecepatan/kejut, debu ---------- */
  const fxs = (() => { const R = RW;
  /* ---------- efek v3: keringat, air mata, simbol (di kepala), garis kecepatan/kejut/debu (di belakang), kaki ---------- */
  const ft = st.ft, drop = (x, y, sc = 1, o = 1) => o <= .02 ? '' : `<g transform="translate(${f(x)} ${f(y)}) scale(${f(sc)})" opacity="${f(o)}"><path d="M0 -15C6 -6 11 0 11 6A11 11 0 1 1 -11 6C-11 0 -6 -6 0 -15Z" fill="#8fdcff" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="-4" cy="6" r="3" fill="#fff" opacity=".85"/></g>`;
  const outl = (d, wOut, wIn) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${wOut}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${wIn}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dotO = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r + 4}" fill="${K}"/><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="#fff"/>`;
  const starP = (cx, cy, s) => { const q = []; for (let i = 0; i < 10; i++) { const a_ = -Math.PI/2 + i*Math.PI/5, r_ = i % 2 ? s*.42 : s; q.push([cx + Math.cos(a_)*r_, cy + Math.sin(a_)*r_]); } return pd(q, 1); };
  const fxHead = () => { let o = '';
    const sw = st.sweat;
    if (sw > 0 && sw < 1.5) { const spots = [[-96, -58, 0], [100, -34, .37], [72, -92, .7], [-70, -92, .55]], n = sw < .75 ? 1 : (sw < 1.2 ? 3 : 4);
      for (let i = 0; i < n; i++) { const [x, y, p0] = spots[i], u = ph_(ft*.45 + p0); o += drop(x, y + u*60, 1 - .25*u, Math.min(1, u*7)*(1 - Math.max(0, u - .7)*3.3)); } }
    if (sw >= 1.5) for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, u = ph_(ft*1.7 + i*.19), al = side > 0 ? -.45 - (i >> 1)*.38 : Math.PI + .45 + (i >> 1)*.38, r_ = 120 + u*95;
      o += drop(Math.cos(al)*r_, Math.sin(al)*r_ + 70*u*u, .9 - .3*u, 1 - u*u); }
    if (st.tear > 0 && st.tear < 1.5) for (const sg of [-1, 1]) for (let k = 0; k < 2; k++) { const u = ph_(ft*.8 + k*.5 + (sg > 0 ? .27 : 0)); o += drop(sg*(66 + u*10), 56 + u*88, .85, Math.min(1, u*8)*(1 - Math.max(0, u - .8)*5)); }
    if (st.tear >= 1.5) for (const sg of [-1, 1]) for (let k = 0; k < 6; k++) { const u = ph_(ft*1.4 + k/6 + (sg > 0 ? .08 : 0)); o += drop(sg*(72 + u*105), 58 - 70*u + 150*u*u, .85, 1 - u*.7); }
    const mk = st.mark, bob = 6*Math.sin(ft*5), my0 = -232 + bob;
    if (mk === '?') o += `<g transform="translate(26 ${f(my0)}) rotate(8)">${outl('M-24 -22C-24 -58 24 -58 24 -24C24 0 0 2 0 24', 20, 10)}${dotO(0, 50, 8)}</g>`;
    else if (mk === '!' || mk === '!!') { const one = (x, sc) => `<g transform="translate(${x} ${f(my0)}) scale(${sc})"><path d="M-11 -54L11 -54L6 18L-6 18Z" fill="#fff" stroke="${K}" stroke-width="5" stroke-linejoin="round"/>${dotO(0, 42, 8)}</g>`; o += mk === '!' ? one(24, 1) : one(-8, .9) + one(40, .9); }
    else if (mk === 'bulb') { let r_ = ''; for (let i = 0; i < 7; i++) { const a_ = (-150 + i*20)*D; r_ += `<path d="M${f(Math.cos(a_)*46)} ${f(Math.sin(a_)*46 - 8)}L${f(Math.cos(a_)*66)} ${f(Math.sin(a_)*66 - 8)}" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`; }
      o += `<g transform="translate(0 ${f(my0 + 10)})" opacity="${f(.72 + .28*(Math.sin(ft*22) > -.3 ? 1 : 0))}">${r_}<rect x="-13" y="14" width="26" height="20" rx="4" fill="#cfcfcf" stroke="${K}" stroke-width="3.5"/><circle cx="0" cy="-8" r="28" fill="#ffe14d" stroke="${K}" stroke-width="3.5"/><path d="M-10 6L-5 -8L0 2L5 -8L10 6" fill="none" stroke="#c98a00" stroke-width="2.6" stroke-linejoin="round"/></g>`; }
    else if (mk === 'zzz') for (let k = 0; k < 3; k++) { const u = ph_(ft*.35 + k/3), sc = .55 + u*.55; o += `<g transform="translate(${f(34 + u*60 + k*6)} ${f(-170 - u*80)}) scale(${f(sc)})" opacity="${f(Math.min(1, u*5)*(1 - Math.max(0, u - .75)*4))}">${outl('M-16 -15H16L-16 15H16', 13, 6)}</g>`; }
    else if (mk === 'hati') for (let k = 0; k < 3; k++) { const u = ph_(ft*.5 + k/3); o += `<g opacity="${f(Math.min(1, u*6)*(1 - Math.max(0, u - .7)*3.3))}">` + pa(pd(heartPts([-70, 10, 78][k], -175 - u*90, 22 + 6*Math.sin(ft*6 + k)), 1), `fill="#ff5a8a" stroke="${K}" stroke-width="3" stroke-linejoin="round"`) + `</g>`; }
    else if (mk === 'bintang') { const arr = []; for (let k = 0; k < 4; k++) { const an = ft*3 + k*Math.PI/2; arr.push([Math.cos(an)*115, -150 + Math.sin(an)*28, Math.sin(an)]); } arr.sort((a, b) => a[2] - b[2]);
      for (const [x, y, z] of arr) o += `<path d="${starP(x, y, 17 + z*4)}" fill="#ffe14d" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`; }
    else if (mk === 'marah') { const sc = 1 + .15*Math.sin(ft*14); let cl = ''; for (let k = 0; k < 4; k++) cl += `<path transform="rotate(${k*90})" d="M5 5C22 3 32 14 32 32C21 21 14 15 5 5Z" fill="#e00000" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/>`; o += `<g transform="translate(98 -108) scale(${f(sc)})">${cl}</g>`; }
    else if (mk === 'gloom') for (let k = 0; k < 5; k++) o += `<path d="M${-74 + k*20} -84L${-74 + k*20} ${-40 + ((k*37) % 5)*9 + 5*Math.sin(ft*3 + k)}" stroke="#9fb0ff" stroke-width="4.2" stroke-linecap="round" opacity=".85"/>`;
    return o; };
  const fxBack = () => { let o = '';
    if (st.shock > 0) { for (let i = 0; i < 14; i++) { const a_ = i/14*2*Math.PI + .1, pu = 6*Math.sin(ft*30 + i*1.7), r1 = R + 30 + pu, r2 = R + 58 + pu*1.6 + (i % 3)*10;
      o += `<path d="M${f(hcx + Math.cos(a_)*r1)} ${f(hcy + Math.sin(a_)*r1)}L${f(hcx + Math.cos(a_)*r2)} ${f(hcy + Math.sin(a_)*r2)}" stroke="${K}" stroke-width="4.2" stroke-linecap="round" opacity="${f(Math.min(1, st.shock))}"/>`; } }
    if (st.spd) { const sgn = Math.sign(st.spd), a_ = Math.min(1, Math.abs(st.spd)); for (let i = 0; i < 8; i++) { const u = ph_(ft*3.2 + i*.29), y = 120 + i*49 + ((i*53) % 17), len = 70 + ((i*37) % 60), x0 = bx - sgn*(70 + u*190 + (i % 3)*20);
      o += `<path d="M${f(x0)} ${f(y)}L${f(x0 - sgn*len)} ${f(y)}" stroke="${K}" stroke-width="${f(3 + (i % 2)*1.5)}" stroke-linecap="round" opacity="${f(a_*.55*(1 - u*.6))}"/>`; } }
    if (st.dust > 0) { const sgn = st.spd ? Math.sign(st.spd) : 1; for (let k = 0; k < 3; k++) { const u = ph_(ft*2.2 + k/3);
      o += `<circle cx="${f(bx - sgn*(46 + k*38 + u*34))}" cy="${f(BASE - 2 - u*16)}" r="${f(13 + u*17)}" fill="#f2e9d6" stroke="${K}" stroke-width="2.4" opacity="${f(Math.min(1, st.dust)*.9*(1 - u))}"/>`; } }
    return o; };

    return { fxHead, fxBack }; })();
  const { fxHead, fxBack } = fxs;

  /* ---------- kaki & sepatu ---------- */
  const limb = (...a) => { const s_ = limb0(...a); return s_.replace(/<path d="([^"]+)" fill="none" stroke="[^"]+" stroke-width="([^"]+)"/, (m, d, w) => '<path d="' + d + '" fill="none" stroke="#000" stroke-width="' + (+w + 3.6) + '" stroke-linecap="round"/>' + m); };
  const limb0 = (A, B, Ln, dx, dy, sw, bendK = 1.6) => { const vx = B[0] - A[0], vy = B[1] - A[1], d = Math.hypot(vx, vy) || 1;
    if (d >= Ln) return `<path d="M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}" fill="none" stroke="${SK}" stroke-width="${sw}" stroke-linecap="round"/>`;
    const h = Math.sqrt(Ln*Ln/4 - d*d/4)*Math.min(1, (Ln - d)/(Ln*.05)); let nx = -vy/d, ny = vx/d; if (nx*dx + ny*dy < 0) { nx = -nx; ny = -ny; }
    const Cx = (A[0] + B[0])/2 + nx*h*bendK, Cy = (A[1] + B[1])/2 + ny*h*bendK;
    return `<path d="M${f(A[0])} ${f(A[1])}Q${f(Cx)} ${f(Cy)} ${f(B[0])} ${f(B[1])}" fill="none" stroke="${SK}" stroke-width="${sw}" stroke-linecap="round"/>`; };
  const limbD = (A, B, Ln, dx, dy, bendK, t0, t1) => { const vx = B[0] - A[0], vy = B[1] - A[1], d = Math.hypot(vx, vy) || 1;
    if (d >= Ln) return 'M' + f(A[0] + vx*t0) + ' ' + f(A[1] + vy*t0) + 'L' + f(A[0] + vx*t1) + ' ' + f(A[1] + vy*t1);
    const h = Math.sqrt(Ln*Ln/4 - d*d/4)*Math.min(1, (Ln - d)/(Ln*.05)); let nx = -vy/d, ny = vx/d; if (nx*dx + ny*dy < 0) { nx = -nx; ny = -ny; }
    const C = [(A[0] + B[0])/2 + nx*h*bendK, (A[1] + B[1])/2 + ny*h*bendK], Q = t => [(1-t)**2*A[0] + 2*t*(1-t)*C[0] + t*t*B[0], (1-t)**2*A[1] + 2*t*(1-t)*C[1] + t*t*B[1]],
      P0 = Q(t0), P2 = Q(t1), g = [(1-t0)*(C[0] - A[0]) + t0*(B[0] - C[0]), (1-t0)*(C[1] - A[1]) + t0*(B[1] - C[1])], C2 = [P0[0] + (t1 - t0)*g[0], P0[1] + (t1 - t0)*g[1]];
    return 'M' + f(P0[0]) + ' ' + f(P0[1]) + 'Q' + f(C2[0]) + ' ' + f(C2[1]) + ' ' + f(P2[0]) + ' ' + f(P2[1]); };
  const cloth = (d, w, col, edge) => '<path d="' + d + '" fill="none" stroke="' + K + '" stroke-width="' + f(w + 5) + '" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + f(w) + '" stroke-linecap="round"/>' + (edge || '');
  const legsSVG = () => [-1, 1].map(sg => { const fa = st.feet, p_ = st.fp + (sg > 0 ? Math.PI : 0), swg = fa ? Math.sin(p_)*36*fa : 0, lf = fa ? Math.max(0, Math.cos(p_))*28*fa : 0,
      ox = sg < 0 ? st.fLx : st.fRx, oy = sg < 0 ? st.fLy : st.fRy, kick = !!(ox || oy), Ln = (LEG - 6)*1.012,
      A = [bx + sg*26*cb*wk + sg*2*sb, hipY - 6]; let FX = bx + sg*28*cb + sg*2*sb + swg + ox, FY = BASE - st.jh*.8 - lf + oy, ang = 0;
    if (kick) { const vx = FX - A[0], vy = FY - 12 - A[1], dd = Math.hypot(vx, vy) || 1; if (dd > Ln) { FX = A[0] + vx/dd*Ln; FY = A[1] + vy/dd*Ln + 12; } ang = Math.atan2(FY - 12 - A[1], FX - A[0])/D - 90; }
    const lift = kick && oy < -25, so = lift ? 0 : sg*22*cb + 20*sb, sx = FX + so, sy0 = FY - 13, rx0 = (34 + 9*Math.abs(sb))*Math.pow(SC, .5), tg = st.toe || 0, tsb = Math.abs(sb), ta = 72*tg*Math.sign(sb || 1)*tsb, rx = rx0*(1 - .5*tg*(1 - tsb)), sy = sy0 + 8*tg*(1 - tsb);
    return { z: -sg*sb, d: `<g id="leg-${sg < 0 ? 'L' : 'R'}">` + limb(A, [FX, FY - 12], Ln, sb + sg*.35*cb, .1, LW) + ((BOT === 'panjang' || BOT === 'pendek') ? cloth(limbD(A, [FX, FY - 12], Ln, sb + sg*.35*cb, .1, 1.6, 0, BOT === 'panjang' ? .97 : .46), LW + 12, BOTC) : '') +
      `<ellipse cx="${f(sx)}" cy="${f(sy)}" rx="${f(rx)}" ry="${f(14*Math.pow(SC, .5))}" fill="${SHOEC === '#000000' ? SK : SHOEC}" stroke="${SHOEC === '#000000' ? 'none' : K}" stroke-width="2.4"${tg ? ` transform="rotate(${f(ta)} ${f(FX)} ${f(FY - 12)})"` : lift ? ` transform="rotate(${f(ang)} ${f(FX)} ${f(FY - 12)}) translate(${f(sb*14)} 4)"` : ''}/></g>` }; }).sort((a, b) => a.z - b.z).map(l => l.d).join('');

  /* ---------- tangan: lengan stick + telapak bulat ---------- */
  const shT = .9, chS = at(shT), shH = W0 + (W1 - W0)*shT, RESTD = 185;
  const arms = [['L', -1, st.hLx, st.hLy, st.hLz], ['R', 1, st.hRx, st.hRy, st.hRz]].map(([id, sg, X, Y, Z]) => {
    const Ze = (Z - 100)*1.2 + 24, S = bpt(shT, sg*shH*.97, 0), sx = X*cb + Ze*sb, sz = -X*sb + Ze*cb;
    let H = [chS.x + sx, chS.y + (Y < 12 ? (Y - 12)*1.4 : (Y - 12)) + RESTD]; const vx = H[0] - S[0], vy = H[1] - S[1], dd = Math.hypot(vx, vy); if (dd > LA) H = [S[0] + vx/dd*LA, S[1] + vy/dd*LA];
    return { id, sg, z: sz, S, H }; });
  const armSVG = a => `<g id="arm-${a.id}">` + limb(a.S, a.H, LA, a.sg*cb - .9*sb, .35, AW, 1.1) + (SLV ? cloth(limbD(a.S, a.H, LA, a.sg*cb - .9*sb, .35, 1.1, 0, SLV), AW + 6, TOPC, SLV > .8 ? `<path d="${limbD(a.S, a.H, LA, a.sg*cb - .9*sb, .35, 1.1, SLV - .05, SLV)}" fill="none" stroke="${TOPD}" stroke-width="${f(AW + 7)}" stroke-linecap="butt"/>` : '') : '') + `</g>`;
  const handSVG = a => `<g id="hand-${a.id}" transform="translate(${f(a.H[0])} ${f(a.H[1])})"><circle r="${f(HR)}" fill="${SK}" stroke="#000" stroke-width="2.8"/><circle cx="${f(-a.sg*15*Math.abs(cb)*HR/22)}" cy="${f(9*HR/22)}" r="${f(11*HR/22)}" fill="${SK}"/></g>`;

  /* ---------- hoodie (sederhana): badan, kerah/tudung, tali, kantong, rib bawah ---------- */
  const bodyGrad = `<linearGradient id="bs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${TOPL}"/><stop offset=".45" stop-color="${RED}"/><stop offset="1" stop-color="${shade(TOPC, -.14)}"/></linearGradient>`;
  const bg2 = '<linearGradient id="bg2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + shade(BOTC, .12) + '"/><stop offset=".5" stop-color="' + BOTC + '"/><stop offset="1" stop-color="' + shade(BOTC, -.15) + '"/></linearGradient>';
  const palOv = (d) => palA > 0 ? `<path d="${d}" fill="${TOPPALE}" opacity="${f(palA)}"/>` : '';
  const hemOn = HEM, hemLine = (t) => { const P = []; for (let i = 0; i <= 16; i++) { const X = -W0*.99 + 2*W0*.99*i/16; P.push(bpt(t, X*(W0+(W1-W0)*t)/W0, surfZ(t, X*(W0+(W1-W0)*t)/W0))); } return clipLine(P).map(r => pd(r, 0)).join(''); };
  const body = `<g id="body"><path d="${bodyD}" fill="url(#bs)"/>${palOv(bodyD)}` +
    (hemOn ? pa(hemLine(.11), `fill="none" stroke="${REDD}" stroke-width="2.6" stroke-linecap="round"`) : '') +
    `<path d="${bodyD}" fill="none" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/></g>`;
  const rTop = sp_[N].r, rMid = sp_[Math.round(N*.5)].r;
  const hoodPouch = () => { const pw = Math.hypot(W1*1.0*cb, 52*sb)*wk, ox = -44*sb, cx = top.x + ox, ty = top.y - 4, dep = 92 + 6*Math.abs(cb), tk = Math.sin(top.a), lx = cx - pw, rx = cx + pw;
    const d = `M${f(lx)} ${f(ty + 22)}Q${f(lx)} ${f(ty)} ${f(lx + 26)} ${f(ty)}L${f(rx - 26)} ${f(ty)}Q${f(rx)} ${f(ty)} ${f(rx)} ${f(ty + 22)}C${f(rx + pw*.04)} ${f(ty + dep*.55)} ${f(cx + pw*.45)} ${f(ty + dep)} ${f(cx)} ${f(ty + dep)}C${f(cx - pw*.45)} ${f(ty + dep)} ${f(lx - pw*.04)} ${f(ty + dep*.55)} ${f(lx)} ${f(ty + 22)}Z`;
    return `<g id="hood-back"><path d="${d}" fill="url(#bs)"/>${palOv(d)}<path d="M${f(cx)} ${f(ty + 22)}L${f(cx)} ${f(ty + dep - 14)}" stroke="${REDD}" stroke-width="2.4" stroke-linecap="round" fill="none" opacity="${f(Math.max(0, Math.abs(cb)))}"/><path d="${d}" fill="none" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/></g>`; };
  const frontCollar = () => { if (!HOOD) { if (TOP === 'kaos' || TOP === 'lengan_panjang') return ringCollar(.66, 12, TOPD); if (TOP === 'singlet' || TOP === 'gaun') return ringCollar(.84, 14, TOPL); if (TOP === 'kemeja' || TOP === 'jas') return ringCollar(.72, 12, TOP === 'jas' ? '#f2f2f2' : TOPL); if (TOP === 'jaket') return ringCollar(1, 17, TOPD); } if (cb < .12) return ''; const ex = rTop + 3, ey = 17 + 4*cb, ix = ex*.56, a_ = Math.cos(top.a) < 0 ? 0 : 1;
    const cx = top.x, cyy = top.y + 3, rotA = f(top.a/D);
    return `<g id="collar" transform="rotate(${rotA} ${f(cx)} ${f(cyy)})"><ellipse cx="${f(cx)}" cy="${f(cyy)}" rx="${f(ex)}" ry="${f(ey)}" fill="url(#bs)" stroke="${K}" stroke-width="${SW}"/>` +
      `<ellipse cx="${f(cx)}" cy="${f(cyy - 1)}" rx="${f(ix)}" ry="${f(ey*.58)}" fill="${TOPDD}" stroke="${K}" stroke-width="2.4"/></g>`; };
  const neck = () => `<path id="neck" d="M${f(top.x - 14)} ${f(top.y + 4)}L${f(top.x - 13)} ${f(hcy)}L${f(top.x + 13)} ${f(hcy)}L${f(top.x + 14)} ${f(top.y + 4)}Z" fill="${SK}" stroke="${SK}" stroke-width="2"/>`;
  const strings = () => { let o = ''; for (const sg of [-1, 1]) { const X = sg*15, A = bpt(.93, X, surfZ(.93, X)), Bt = bpt(.62 - (sg > 0 ? .06 : 0), X*1.05, surfZ(.62, X*1.05));
      if (st.cw) Bt[0] += st.cw*9*Math.sin(st.ft*2.3 + sg*1.4);
      if (A[2] < 6 || Bt[2] < 6) continue; const dx = Bt[0] - A[0], dy = Bt[1] - A[1], l = Math.hypot(dx, dy) || 1;
      o += `<path d="M${f(A[0])} ${f(A[1])}L${f(Bt[0])} ${f(Bt[1])}" stroke="${REDD}" stroke-width="3" stroke-linecap="round" fill="none"/>` +
        `<path d="M${f(Bt[0])} ${f(Bt[1])}L${f(Bt[0] + dx/l*11)} ${f(Bt[1] + dy/l*11)}" stroke="${TOPDD}" stroke-width="6.5" stroke-linecap="round" fill="none"/>`; } return o; };
  const pocket = () => { const E = [[-47, .42], [47, .42], [54, .15], [-54, .15]], P = []; for (let e = 0; e < 4; e++) { const a = E[e], b = E[(e+1)%4];
      for (let i = 0; i < 8; i++) { const u = i/8, X = a[0] + (b[0]-a[0])*u, t = a[1] + (b[1]-a[1])*u; P.push(bpt(t, X, surfZ(t, X) + .5)); } }
    const d = pd(clipPoly(P), 1); if (!d) return ''; return `<path id="pocket" d="${d}" fill="${shade(TOPC, -.06)}" stroke="${REDD}" stroke-width="2.4" stroke-linejoin="round"/>`; };
  const bline = (pts, col, w, close) => { const P = clipLine(pts.map(([t, X, dz]) => bpt(t, X, surfZ(t, X) + (dz || 1)))); return P.map(r => '<path d="' + pd(r, 0) + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>').join(''); };
  const bpoly = (pts, fill, stroke, w) => { const P = pts.map(([t, X, dz]) => bpt(t, X, surfZ(t, X) + (dz == null ? 1.5 : dz))); if (P.some(p => p[2] < 4)) return ''; return '<path d="' + pd(P, 1) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (w || 2.2) + '" stroke-linejoin="round"/>'; };
  const dots = (ts, X, col) => ts.map(t => { const p = bpt(t, X, surfZ(t, X) + 2); return p[2] < 4 ? '' : '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="3" fill="' + col + '" stroke="' + K + '" stroke-width="1.2"/>'; }).join('');
  const ringCollar = (rxk, ryk, fill) => { const cx = top.x, cyy = top.y + 3, rotA = f(top.a/D); return '<g id="collar" transform="rotate(' + rotA + ' ' + f(cx) + ' ' + f(cyy) + ')"><ellipse cx="' + f(cx) + '" cy="' + f(cyy) + '" rx="' + f((rTop + 2)*rxk) + '" ry="' + f(ryk) + '" fill="' + fill + '" stroke="' + K + '" stroke-width="' + SW + '"/><ellipse cx="' + f(cx) + '" cy="' + f(cyy - 1) + '" rx="' + f((rTop + 2)*rxk*.62) + '" ry="' + f(ryk*.55) + '" fill="' + SK + '"/></g>'; };
  const frontDetail = () => { if (cb < .12) return ''; let o = '';
    if (TOP === 'kemeja') o += bline([[.96, 0], [.12, 0]], TOPD, 2.2) + dots([.8, .6, .4, .2], 0, '#f1f1f1') + bpoly([[.62, 22, 1], [.62, 46, 1], [.5, 46, 1], [.5, 22, 1]], TOPL, TOPD, 2);
    else if (TOP === 'jaket') o += bline([[.97, 0], [.04, 0]], '#d8d8d8', 3) + bline([[.3, 30], [.3, 52], [.1, 50]], TOPD, 2.4) + bline([[.3, -30], [.3, -52], [.1, -50]], TOPD, 2.4);
    else if (TOP === 'jas') { const sh = bpoly([[.97, -20, 1], [.97, 20, 1], [.5, 0, 1]], '#f2f2f2', K, 2.2), lp = (sg) => bpoly([[.98, sg*14, 2], [.98, sg*40, 2], [.55, sg*8, 2], [.74, sg*4, 2]], TOPD, K, 2.2);
      o += sh + lp(-1) + lp(1) + dots([.38, .2], 0, TOPDD) + bline([[.45, -34], [.45, -54]], TOPDD, 2.2); }
    else if (TOP === 'gaun') o += bline([[.46, -64], [.46, 64]], TOPD, 5);
    else if (TOP === 'kaos' || TOP === 'lengan_panjang' || TOP === 'singlet') { }
    return o; };
  const floorK = Math.min(1, st.jh/180), frx = 95*(1 - .5*floorK);
  const floor = `<ellipse id="floor-shadow" cx="${f(bx)}" cy="${BASE + 4}" rx="${f(frx)}" ry="${f(frx*.14)}" fill="url(#fs)" opacity="${f(1 - .6*floorK)}"/>`;
  const defs = `<defs>${bg2}<radialGradient id="fs"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".6" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>${bodyGrad}<clipPath id="hd"><circle r="${R}"/></clipPath></defs>`;

  /* ---------- kepala (lapisan: kontur rambut -> rambut belakang -> bola kepala -> wajah -> rambut depan -> telinga -> efek) ---------- */
  const OL = `stroke="${K}" stroke-width="${f(SWH*2)}" stroke-linejoin="round" fill="none"`;
  const hatF = [], hatB = [];
  for (const it of HATG) {
    const o2 = (d, fill) => '<path d="' + d + '" ' + OL + '/><path d="' + d + '" fill="' + fill + '"/>';
    if (it.kind === 'strips') { const dF = [], dB = []; for (const s_ of it.list) { const c = rot(s_.c), d = pd1(s_.P.map(rot)); (c[2] >= -10 ? dF : dB).push(d); }
      if (dB.length) hatB.push(o2(dB.join(''), it.fill)); if (dF.length) hatF.push(o2(dF.join(''), it.fill)); }
    else if (it.kind === 'poly') { const Pr = it.P.map(rot), z = Pr.reduce((a, p) => a + p[2], 0)/Pr.length; (z >= -10 ? hatF : hatB).push(o2(pd1(Pr), it.fill)); }
    else if (it.kind === 'solid') { const Pr = it.pts.map(rot), z = Pr.reduce((a, p) => a + p[2], 0)/Pr.length; (z >= -10 ? hatF : hatB).push(o2(pd1(hull2(Pr.map(p => [p[0], p[1]]))), it.fill)); }
    else if (it.kind === 'line') { const d = pd(it.pts.map(rot), 0); hatF.push('<path d="' + d + '" fill="none" stroke="' + K + '" stroke-width="' + f(it.w + SWH*2) + '" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="' + it.fill + '" stroke-width="' + it.w + '" stroke-linecap="round" stroke-linejoin="round"/>'); }
  }
  const HATB = hatB.join(''), HATF = hatF.join('');
  const headT = `translate(${f(top.x)} ${f(top.y)}) rotate(${f(ang)}) translate(0 ${f(-HD*hs)}) scale(${HS})`;
  const behindBody = HAIRG.long && cb >= -.05;     // rambut panjang/kucir: bagian belakang digambar di belakang badan
  const hairBehind = behindBody ? `<g id="hair-behind" transform="${headT}"><path d="${HB}" ${OL}/><path d="${HB}" fill="${ORG}"/></g>` : '';
  const head = `<g id="head" transform="${headT}">` +
    (behindBody ? '' : `<g id="hair-outline"><path d="${HB}" ${OL}/></g><path id="hair-back" d="${HB}" fill="${ORG}"/>`) +
    `<g id="hair-outline-f"><path d="${HF}" ${OL}/></g>` + HATB +
    `<circle id="head-sphere" r="${R}" fill="${SK}" stroke="${K}" stroke-width="${f(SWH)}"/>` +
    `<g clip-path="url(#hd)">${face}</g>` +
    `<path id="hair-front" d="${HF}" fill="${ORG}"/>` + HATF +
    `<g id="ears">${earsSVG}</g>` +
    (h_ => h_ ? `<g id="fx-head">${h_}</g>` : '')(fxHead()) + `</g>`;

  const hip0 = sp_[0], silW = hip0.r;
  const pelvis = (BOT === 'panjang' || BOT === 'pendek') ? '<ellipse id="pelvis" cx="' + f(hip0.x) + '" cy="' + f(hip0.y + 9) + '" rx="' + f(silW*.99) + '" ry="17" fill="' + BOTC + '" stroke="' + K + '" stroke-width="' + SW + '"/>' : '';
  const skirt = (() => { if (BOT !== 'rok' && BOT !== 'gaun') return ''; const L_ = LEG*(BOT === 'gaun' ? .62 : .4), fl = (.55 + .45*Math.abs(cb))*(BOT === 'gaun' ? 30 : 24)*Math.pow(SC, .6), y0 = hip0.y - 6, x0 = hip0.x, wt = silW*1.02, wb = silW*1.02 + fl, fill = BOT === 'gaun' ? 'url(#bs)' : 'url(#bg2)', ec = BOT === 'gaun' ? TOPD : BOTD;
    const d = 'M' + f(x0 - wt) + ' ' + f(y0) + 'L' + f(x0 - wb) + ' ' + f(y0 + L_) + 'Q' + f(x0) + ' ' + f(y0 + L_ + 12) + ' ' + f(x0 + wb) + ' ' + f(y0 + L_) + 'L' + f(x0 + wt) + ' ' + f(y0) + 'Z';
    return '<g id="skirt"><path d="' + d + '" fill="' + fill + '"/><path d="M' + f(x0 - wb + 2) + ' ' + f(y0 + L_ - 7) + 'Q' + f(x0) + ' ' + f(y0 + L_ + 5) + ' ' + f(x0 + wb - 2) + ' ' + f(y0 + L_ - 7) + '" fill="none" stroke="' + ec + '" stroke-width="2.4" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="' + K + '" stroke-width="' + SW + '" stroke-linejoin="round"/></g>'; })();
  const packC = accC('ransel', '#3d6b3a'), backFacing_ = cb < -.05;
  const pack = (() => { if (!accOf('ransel')) return ''; const W_ = t => W0 + (W1 - W0)*t + 7, Zf = t => -(DEP*(W0 + (W1 - W0)*t) + 4), Zb = t => -(DEP*(W0 + (W1 - W0)*t) + 36), pts = [];
    for (const t of [.06, .99]) for (const sg of [-1, 1]) for (const zf of [Zf, Zb]) pts.push(bpt(t, sg*W_(t), zf(t)));
    const d = pd(hull2(pts.map(p => [p[0], p[1]])), 1);
    let o = '<g id="backpack"><path d="' + d + '" fill="' + packC + '" stroke="' + K + '" stroke-width="' + SW + '" stroke-linejoin="round"/>';
    if (Math.abs(cb) > .3) { const q = [[.5, -.62], [.5, .62], [.1, .62], [.1, -.62]].map(([t, u]) => bpt(t, u*W_(t), Zb(t) - (cb > 0 ? 0 : -72)));
      if (cb < 0) o += '<path d="' + pd([[.5, -.62], [.5, .62], [.1, .62], [.1, -.62]].map(([t, u]) => bpt(t, u*W_(t), Zb(t))), 1) + '" fill="' + shade(packC, -.18) + '" stroke="' + K + '" stroke-width="2" stroke-linejoin="round"/>'; }
    return o + '</g>'; })();
  const straps = () => { if (!accOf('ransel') || cb < .12) return ''; const c_ = shade(packC, -.25); return [-1, 1].map(sg => bline([[.97, sg*30, 2], [.55, sg*38, 2], [.18, sg*44, 2]], K, 11) + bline([[.97, sg*30, 2], [.55, sg*38, 2], [.18, sg*44, 2]], c_, 6.5)).join(''); };
  const scarfC = accC('syal', '#e0b43a');
  const scarf = () => { if (!accOf('syal')) return ''; const cx = top.x, cyy = top.y + 8, rotA = f(top.a/D);
    let o = '<g id="scarf" transform="rotate(' + rotA + ' ' + f(cx) + ' ' + f(cyy) + ')"><ellipse cx="' + f(cx) + '" cy="' + f(cyy) + '" rx="' + f(rTop + 9) + '" ry="' + f(17 + 4*Math.abs(cb)) + '" fill="' + scarfC + '" stroke="' + K + '" stroke-width="' + SW + '"/><ellipse cx="' + f(cx) + '" cy="' + f(cyy - 2) + '" rx="' + f((rTop + 9)*.72) + '" ry="' + f(8 + 3*Math.abs(cb)) + '" fill="' + shade(scarfC, -.22) + '"/></g>';
    const zs = cb >= 0 ? 1 : -1; if (Math.abs(cb) > .12) { const P = [[.95, 8], [.95, 34], [.5, 40], [.46, 14]].map(([t, X]) => bpt(t, X, zs*(surfZ(t, X) + 3)));
      o += '<path d="' + pd(P, 1) + '" fill="' + scarfC + '" stroke="' + K + '" stroke-width="' + SW + '" stroke-linejoin="round"/><path d="' + pd([bpt(.62, 12, zs*(surfZ(.62, 12) + 3)), bpt(.6, 38, zs*(surfZ(.6, 38) + 3))], 0) + '" stroke="' + shade(scarfC, -.25) + '" stroke-width="3" fill="none"/>'; }
    return o; };
  const tieC = accC('dasi', '#b02a2a');
  const tie = () => { if (!accOf('dasi') || cb < .12 || TOP === 'hoodie' || TOP === 'hoodie_lengan') return ''; return bpoly([[.9, -8, 3], [.9, 8, 3], [.84, 6, 3], [.84, -6, 3]], tieC, K, 2) + bpoly([[.85, -6, 3], [.85, 6, 3], [.5, 13, 3], [.42, 0, 3], [.5, -13, 3]], tieC, K, 2.2); };
  const bodyAcc = () => scarf() + tie();
  const backFacing = cb < -.05;
  const legs = legsSVG(), nearArms = arms.filter(a => a.z >= 0), farArms = arms.filter(a => a.z < 0);
  const armsL = a => armSVG(a) + handSVG(a);
  const hoodBehind = HOOD && cb >= -.05 ? hoodPouch() : '', hoodOver = HOOD && backFacing ? hoodPouch() : '';
  const nearHand = o.noHands ? '' : nearArms.map(armsL).join(''), farHand = o.noHands ? '' : farArms.map(armsL).join('');
  const fb = fxBack(), rig0 = `${hairBehind}${legs}${pelvis}${skirt}${backFacing ? '' : pack}${farHand}${hoodBehind}${body}${frontCollar()}${backFacing ? '' : (HOOD ? strings() + pocket() : frontDetail())}${hoodOver}${backFacing ? pack : ''}${backFacing ? '' : straps()}${bodyAcc()}${neck()}${head}${nearHand}`,
    rig_ = st.fr ? `<g id="flip" transform="rotate(${f(st.fr)} ${f(bx)} ${f(hipY - BL*.42)})">${rig0}</g>` : rig0;
  return defs + `<g id="puppet">${o.noFloor ? '' : floor}${fb}${st.rz ? `<g id="rig" transform="translate(${f(-Math.sin(st.rz*D)*110)} ${f(Math.abs(Math.sin(st.rz*D))*(legH - 70))}) rotate(${f(st.rz)} ${f(bx)} ${f(hipY)})">${rig_}</g>` : rig_}</g>`;
}
// uid: awalan id unik. WAJIB dipakai bila ada lebih dari satu karakter di satu halaman (id clip-path/gradien bentrok).
function svg(st0, o) {
  const s = svgRaw(st0, o); if (!o || !o.uid) return s;
  const ids = new Set(); s.replace(/ id="([^"]+)"/g, (m_, i) => { ids.add(i); return m_; });
  let r = s; for (const i of ids) r = r.split(` id="${i}"`).join(` id="${o.uid}-${i}"`).split(`url(#${i})`).join(`url(#${o.uid}-${i})`);
  return r;
}
const doc = (st, o = {}) => `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.vb || '-30 -130 420 700'}" width="${o.w || 420}" height="${o.h || 700}">${o.title ? `<title>${o.title}</title>` : ''}${svg(st, o)}</svg>`;
const api = { svg, doc, defaults, consts: { R, HS, HC, BASE, BL, LEG, W0, W1, HD, HR, LA, HAIR: ORG, TOP: TOPC }, config: CFG, VB_WIDE: '-150 -300 660 880', version: 5 };
if (typeof module !== 'undefined') module.exports = api; else g.Puppet = api;
})(this);
