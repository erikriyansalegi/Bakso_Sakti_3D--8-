/* puppet.js - Karakter Hantu (stickman wajah pucat retak, mata menyala, rambut hitam panjang lurus, gaun hitam panjang). Menghasilkan SVG dari state pose.
   Kepala = bola 3D hitam; wajah, rambut spiky & telinga "dibungkus" ke bola lalu diproyeksikan.
   Badan = hoodie merah sederhana (tampak depan/samping/belakang), tangan & kaki = garis stick.
   Parameter pose sama dengan Karakter Merah v3, jadi pustaka pose-nya kompatibel.
   Dipakai di browser (<script>) dan Node (require). */
(function (g) {
'use strict';
const R = 130, HS = .754, RW = R * HS;                 // R = jari-jari kepala (satuan lokal kepala), HS = skala kepala ke dunia
const BX = 179, BASE = 527, LEG = 172, BL = 225, W0 = 76, W1 = 66, HD = 76, SW = 3.6, SWH = SW / HS, HR = 22, LA = 196, DEP = .78, D = Math.PI / 180;
const SEATH = 90;                                       // tinggi dudukan kursi dari lantai
const HC = [BX, BASE - LEG - BL - HD];                 // pusat kepala saat istirahat
const K = '#000', HAIR = '#1b1b1b', HAIRL = '#505050', FSK = '#ecebe5', TEE = '#262626', TEED = '#1a1a1a', CH1 = '#8f8f8f', CH2 = '#a9a9a9', CH3 = '#6b6b6b';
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
    wx: 0, wy: 0, wf: 0,                                              // v5: angin pada rambut (vektor dunia, px) + wf = getar kepak
    toe: 0, cw: 0,                                                    // v5.1 (dari v4): toe = ujung kaki menunjuk ke bawah (tanpa pijakan), cw = kain hoodie bergelombang tertiup angin (skala ~0..1+, butuh ft berubah)
    dg: 0, dgb: 1, k1: 0, k2: 0, sit: 0, sqt: 0, xl: 0, ks: 1,
    kr: 0, chair: 0,
    hem: 134,
    gape: 0, hdx: 0, hdy: 0, hdr: 0, cut: 0, glow: .6, al: 1 };   // hantu: gape = mulut menganga tak normal (0..1.2), hdx/hdy/hdr = geser/putar kepala dari leher, cut = leher putus (stump), glow = cahaya mata, al = opasitas (menghilang)   // wanita: hem = panjang kaos melewati pinggul (px, A-line); otomatis memendek saat duduk   // kaos putih: kr = bobot kaki duduk di kursi (paha mendatar, betis turun), chair = 1 tampilkan kursi      // v6: bobot preset kaki: dg menggantung di udara (dgb 1 santai/ditekuk, 0 lurus meruncing), k1 berlutut satu kaki, k2 dua lutut, sit duduk lutut ditekuk, sqt jongkok, xl bersila; ks sisi kaki depan (cermin = -1)                                            // v5: angin pada rambut (vektor dunia, px) + wf = getar kepak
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
const rho = th => R * (1.06 + .09 * Math.exp(-((th/52)**2)));
const edgeTh = ph => 52 + 56 * (1 - Math.cos(ph*D)) / 2 + 28 * Math.max(0, -Math.cos(ph*D));
const TOOTH = [8, 5, 10, 6, 11, 5, 9, 7, 11, 5, 8, 10];
const STRIPS = (() => { const out = [], dph = 7.5, ns = 360/dph;
  const th_e = j => { const ph = -180 + j*dph, front = Math.abs(ph) < 62, deep = front ? TOOTH[j % TOOTH.length] : 8 + TOOTH[(j*5) % TOOTH.length]*.8;
    return edgeTh(ph) + (j % 2 ? deep*.25 : -1); };
  for (let i = 0; i < ns; i++) { const p0 = -180 + i*dph, p1 = p0 + dph, e0 = th_e(i), e1 = th_e(i+1), P = [];
    for (let k = 0; k <= 3; k++) { const t = e0*k/3; P.push(uv(t, p0).map(a => a*rho(t))); }
    for (let k = 3; k >= 0; k--) { const t = e1*k/3; P.push(uv(t, p1).map(a => a*rho(t))); }
    const mt = (e0 + e1)/4, c = uv(mt, (p0 + p1)/2).map(a => a*rho(mt)); out.push({ P, c }); }
  return out; })();
const SPIKE_DEF = (() => { return [];
  /* jambul dimatikan (rambut wanita halus) */ const o = [], add = (th, ph, h, r, up) => o.push({ th, ph, h, r, up });
  for (let k = 0; k < 7; k++) add(26, k*51 + 14, 20 + (k*7 % 4)*4, 17, .3);                 // mahkota (spiky mengembang)
  for (let k = 0; k < 9; k++) { const ph = k*40 + 6, a = Math.abs(((ph + 180) % 360) - 180); if (a > 70) add(50, ph, 15 + (k*5 % 3)*4, 15, .15); }   // lingkar tengah (bukan di depan)
  for (const p of [-88, 88]) add(84, p, 16, 15, -.35);                                          // jambul samping
  for (const p of [-118, 118]) add(104, p, 14, 13, -.6);
  for (let k = 0; k < 5; k++) add(114, 140 + k*20, 13 + (k*3 % 3)*3, 12, -.6);                  // tengkuk
  return o; })();
const SPIKES = SPIKE_DEF.map(s => { const n = uv(s.th, s.ph), B = n.map(a => a*R*1.03), d = nrm([n[0], n[1] - s.up, n[2]]), ax = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0],
  e1 = nrm(cross(d, ax)), e2 = cross(d, e1), ring = (c, r, k = 16) => [...Array(k)].map((_, j) => { const q = j/k*2*Math.PI; return c.map((a, i) => a + r*(Math.cos(q)*e1[i] + Math.sin(q)*e2[i])); });
  let P3 = [B.map((a, i) => a + d[i]*s.h)]; for (let k = 0; k < 3; k++) P3 = P3.concat(ring(B.map((a, i) => a + d[i]*s.h*k/3), s.r*(1 - k/3)**.8));
  return { P3, B }; });


/* ---- rambut samping (menjuntai ke bahu, ujung melengkung keluar) & kuncir rendah di belakang ---- */
const LOCKS = [-1, 1].map(sg => { const o = [], n = 14, b0 = uv(64, sg*112).map(a => a*R*1.1);
  for (let i = 0; i <= n; i++) { const t = i/n; o.push({ t, sg, c: [b0[0]*(1 + .1*t) + sg*8*Math.sin(Math.PI*t), b0[1] + t*(282 - b0[1]), b0[2]*(1 - .35*t) + 6*t], r: 21 - 15*Math.pow(t, 2.2) + 3*Math.sin(Math.PI*t) }); }
  return o; });
const CURT = (() => { const o = [];
  for (let k = 0; k < 11; k++) { const ph0 = -68 + k*13.6, phi = ph0*D, bp = uv(80, 180 + ph0).map(a => a*R*1.06), yEnd = 372 - Math.abs(ph0)*1.4, n = 14, T = [];
    for (let i = 0; i <= n; i++) { const t = i/n; T.push({ t, sg: Math.sin(phi) >= 0 ? 1 : -1, k, c: [bp[0]*(1 + .1*t), bp[1] + t*(yEnd - bp[1]), bp[2]*(1 + .02*t) - 6*t], r: 22 - 17*Math.pow(t, 2.4) }); }
    o.push(T); }
  return o; })();

const bodyPtFn = null;

function svgRaw(st0, o = {}) {
  const st = Object.assign(defaults(), st0);
  const yw = st.hy*D, pt = st.hp*D, cy = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(pt), sp = Math.sin(pt);
  const rot = ([X, Y, Z]) => { let x = X*cy + Z*sy, z = -X*sy + Z*cy; const y = Y*cp + z*sp; z = -Y*sp + z*cp; return [x, y, z]; };
  const sph = (X, Y) => rot([X, Y, Math.sqrt(Math.max(0, R*R - X*X - Y*Y))]);
  const wp = P => pd(clipPoly(dens(P, 1).map(p => sph(p[0], p[1]))), 1);
  const wl = P => clipLine(dens(P, 0).map(p => sph(p[0], p[1]))).map(r => pd(r, 0)).join('');
  const pa = (d, a) => d ? `<path d="${d}" ${a}/>` : '';

  const palA = st.pale*.5, vg = Math.round(190*palA), SK = palA > 0 ? `rgb(${vg},${vg},${vg})` : K;   // warna kulit (hitam; pucat = abu)
  const byw = st.by*D, cb = Math.cos(byw), sb = Math.sin(byw);

  /* ---------- badan: tulang punggung lentur + penampang oval (hoodie) ---------- */
  const N = 24, s = 1 + st.sq, L = BL*s, wk = 1/Math.sqrt(s), bx = BX + st.x, legH0 = LEG*(1 + .5*st.sq);
  // v6 preset kaki: bobot + tinggi pinggul tiap preset (menggantung & bersila: pinggul tidak turun)
  const PRE = [['dg', st.dg, legH0], ['k1', st.k1, 92], ['k2', st.k2, 92], ['sit', st.sit, 24], ['sqt', st.sqt, 82], ['xl', st.xl, legH0], ['kr', st.kr, SEATH + 4]].filter(q => q[1] > 0);
  let Wt = 0, Hs = 0; for (const q of PRE) { Wt += q[1]; Hs += q[1]*q[2]; }
  const Wc = Math.min(1, Wt), legH = Wt > 0 ? legH0 + (Hs/Wt - legH0)*Wc : legH0, hipY = BASE - st.jh - legH;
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
  const r0 = sp_[0].r, hemK = Math.max(0, 1 - Math.min(1, .5*st.kr + .4*st.sit + .4*st.xl + .3*st.sqt)), HM = st.hem*hemK*s, fl_ = HM > 1 ? 9 + HM*.17 : 0,
    bodyD = HM > 1 ? pd(Lf.concat(Rt.slice().reverse()), 0) + `L${f(Rt[0][0] + fl_)} ${f(Rt[0][1] + HM)}A${f(r0 + fl_)} 10 0 0 1 ${f(Lf[0][0] - fl_)} ${f(Lf[0][1] + HM)}Z` : pd(Lf.concat(Rt.slice().reverse()), 0) + `A${f(r0)} 9 0 0 1 ${f(Lf[0][0])} ${f(Lf[0][1])}Z`;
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
  const sway = (q, i) => { const hw = (wlx || 0)*.9*q.t*q.t, sw = (4 + 5*q.t)*q.t*Math.sin(st.ft*1.35 + (q.k || 0)*.7 + (q.sg || 0)*1.3 + q.t*2.2); return [q.c[0] + hw + sw, q.c[1] + Math.abs(hw)*.12, q.c[2]]; };
  const tube = TB => { const pr = TB.map((q, i) => ({ p: rot(sway(q, i)), r: q.r })), out = [];
    for (let i = 0; i < pr.length - 1; i++) { const A = pr[i], B = pr[i+1], pts = []; for (const q of [A, B]) for (let k = 0; k < 14; k++) { const a_ = k/14*2*Math.PI; pts.push([q.p[0] + q.r*Math.cos(a_), q.p[1] + q.r*Math.sin(a_)]); } out.push(pd1(hull2(pts))); }
    return { d: out.join(''), z: pr[Math.floor(pr.length/2)].p[2] }; };
  const lockT = LOCKS.map(tube), curT = CURT.map(tube), TAILP = { d: curT.map(c => c.d).join(''), z: curT.reduce((a, c) => a + c.z, 0)/curT.length }, tailFront = TAILP.z >= -35;
  const lockFrontD = lockT.filter(l => l.z >= -34).map(l => l.d).join(''), lockBackD = lockT.filter(l => l.z < -34).map(l => l.d).join('');
  const extraOut = lockFrontD + lockBackD + (tailFront ? TAILP.d : '');
  const HB = hairBack.join(''), HF = hairFront.join('');
  const earBumps = [-1, 1].map(sg => { const c = rot([sg*R*.985, 8, 0]); if (c[2] >= 28 || c[2] < -60) return '';
    return `<circle cx="${f(c[0] + sg*(c[0] ? Math.sign(c[0])*sg : 1)*10)}" cy="${f(c[1])}" r="${f(20 - Math.max(0, c[2])*.15)}" fill="${FSK}" stroke="${K}" stroke-width="${f(SWH)}"/>`; }).join('');
  const earsSVG = [-1, 1].map(sg => { const c = rot([sg*R*.985, 8, 0]); if (c[2] < 28) return '';
    const k_ = Math.min(1, (c[2] - 28)/50); return `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(8 + 17*Math.min(1, c[2]/R)*k_)}" ry="${f(24*k_ + 2)}" fill="${FSK}" stroke="${K}" stroke-width="${f(SWH)}"/>`; }).join('');

  /* ---------- wajah (putih di atas kepala hitam) ---------- */
  const eye = sg => { const k_ = 1 + st.es, rx = 46*k_, ry = 40*k_, E = [sg*(62 + st.es*40), -2], id = sg < 0 ? 'L' : 'R', et = st.etype | 0, glowy = et === 0 || et === 4;
    const lid = et === 1 ? 1 : (sg < 0 ? st.lidL : st.lidR);
    const ly = (40 - lid*80)*k_ - st.es*38, yl = x => ly - sg*st.lt*.4*x, c = ell(E[0], E[1], rx, ry, 36);
    const lidP = [[E[0]-60*k_, E[1]+yl(-60*k_)], [E[0]+60*k_, E[1]+yl(60*k_)], [E[0]+60*k_, E[1]-70*k_], [E[0]-60*k_, E[1]-70*k_]];
    const pc = [E[0] + (st.px + (sg < 0 ? st.cx : -st.cx))*14, E[1] + st.py*12];
    const socket = pa(wp(ell(E[0], E[1] + 4, rx + 8, ry + 8, 36)), 'fill="#161616" opacity=".93"');
    const halo = st.glow > .02 && glowy ? pa(wp(circ(pc[0], pc[1], 70)), `fill="url(#halo)" opacity="${f(Math.min(1.2, st.glow))}"`) : '';
    if (et === 5 || et === 6) { const d = 24*k_; let Pe;
      if (et === 5) Pe = sg < 0 ? [[E[0]-d, E[1]-d*.9], [E[0]+d*.55, E[1]], [E[0]-d, E[1]+d*.9]] : [[E[0]+d, E[1]-d*.9], [E[0]-d*.55, E[1]], [E[0]+d, E[1]+d*.9]];
      else Pe = [...Array(13)].map((_, i) => { const u = i/12; return [E[0] - 34 + 68*u, E[1] - 8 + 18*(1 - (2*u - 1)**2)]; });
      return `<g id="eye-${id}">` + socket + pa(wl(Pe), `fill="none" stroke="#e9e4cf" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"`) + `</g>`; }
    let inner = '';
    if (st.vein > 0) { const n = 9; for (let i = 0; i < n; i++) { const an = (i/n)*2*Math.PI + .4 + sg*.3, len = (.3 + .35*((i*7)%5)/4)*st.vein*ry*1.1, p0 = [E[0] + Math.cos(an)*rx*.98, E[1] + Math.sin(an)*ry*.98],
        pm = [p0[0] + Math.cos(an+Math.PI+.12)*len*.55, p0[1] + Math.sin(an+Math.PI+.12)*len*.55], p1 = [p0[0] + Math.cos(an+Math.PI-.05)*len, p0[1] + Math.sin(an+Math.PI-.05)*len];
      inner += pa(wl([p0, pm, p1]), `fill="none" stroke="#d11a1a" stroke-width="2.2" stroke-linecap="round"`); } }
    if (et === 1) { const d = 24*k_; inner += pa(wl([[E[0]-d, E[1]-d], [E[0]+d, E[1]+d]]), `fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"`) + pa(wl([[E[0]+d, E[1]-d], [E[0]-d, E[1]+d]]), `fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"`); }
    else if (et === 2) { const pts = [], dir = sg < 0 ? 1 : -1, rot0 = st.ft*6*dir; for (let i = 0; i <= 70; i++) { const th = i/70*3.4*2*Math.PI, rr = th/(3.4*2*Math.PI)*36*k_; pts.push([E[0] + Math.cos(th*dir + rot0)*rr, E[1] + Math.sin(th*dir + rot0)*rr]); }
      inner += pa(wl(pts), `fill="none" stroke="${K}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"`); }
    else if (et === 3) { const pu = 1 + .14*Math.sin(st.ft*9); inner += pa(wp(heartPts(pc[0], pc[1] + 3, 34*pu)), `fill="#ff2a55" stroke="${K}" stroke-width="3"`) + pa(wp(circ(pc[0]-9, pc[1]-8, 5, 12)), 'fill="#fff" opacity=".9"'); }
    else { const rI = (et === 4 ? 31 : 25)*(1 + st.es*.25), pr = Math.max(3, 8*st.ps*(et === 4 ? 1.3 : 1));
      inner += pa(wp(circ(pc[0], pc[1], rI*1.45, 28)), 'fill="url(#irisglow)"') + pa(wp(circ(pc[0], pc[1], rI, 28)), 'fill="url(#iris)"') + pa(wp(circ(pc[0], pc[1], pr, 16)), 'fill="#141008"') + pa(wp(circ(pc[0] - rI*.3, pc[1] - rI*.34, rI*.16, 12)), 'fill="#fff" opacity=".95"'); }
    return `<g id="eye-${id}">${halo}${socket}<clipPath id="ce${id}">${pa(wp(c), '')}</clipPath><g clip-path="url(#ce${id})">` +
      pa(wp(c), `fill="${glowy ? '#0b0b0b' : '#e9e5d3'}"`) + inner + pa(wp(lidP), `fill="${FSK}"`) + `</g></g>`; };
  const brow = (sg, dy, a) => { const c = Math.cos(a*D), sn = Math.sin(a*D), cx = -62, cyy = -50, Q = [[-110, -46], [-66, -64], [-16, -42]];
    const pt_ = t => { const x = (1-t)**2*Q[0][0] + 2*t*(1-t)*Q[1][0] + t*t*Q[2][0], y = (1-t)**2*Q[0][1] + 2*t*(1-t)*Q[1][1] + t*t*Q[2][1];
      const X = x-cx, Y = y-cyy; return [cx + X*c - Y*sn, cyy + X*sn + Y*c + dy]; };
    const up = [], dn = [];
    for (let i = 0; i <= 14; i++) { const t = i/14, p = pt_(t), q = pt_(Math.min(1, t+.01)), p0 = pt_(Math.max(0, t-.01));
      const tx = q[0]-p0[0], ty = q[1]-p0[1], l = Math.hypot(tx, ty) || 1, w = (1.5 + 5.2*Math.sin(Math.PI*t**.7))/2;
      up.push([p[0] + ty/l*w, p[1] - tx/l*w]); dn.push([p[0] - ty/l*w, p[1] + tx/l*w]); }
    let P = up.concat(dn.reverse()); if (sg > 0) P = P.map(p => [-p[0], p[1]]);
    return pa(wp(P), `id="brow-${sg < 0 ? 'L' : 'R'}" fill="#161616"`); };
  const teeth = (curve, th, dir, n, proj) => { let d = ''; for (let i = 0; i < n; i++) { const a = curve[Math.round(i*(curve.length-1)/n)], b = curve[Math.round((i+1)*(curve.length-1)/n)], tip = [(a[0]+b[0])/2, (a[1]+b[1])/2 + dir*th*(i % 2 ? .78 : 1)], tri = [a, tip, b]; d += proj ? wp(tri) : pd1(tri); } return d; };
  const teethAttr = 'fill="#ddd3b0" stroke="#6b6040" stroke-width="1.2" stroke-linejoin="round"';
  const mouth = () => { const w = 24*st.mw, sm = st.sm, op = st.op, sk = st.sk, lift = op > 1 ? (op-1)*22 : 0, cyc = 70 + st.my - lift, hgt = op <= 1 ? op*34 : 34 + (op-1)*26,
      cl = cyc - 9*sm + 3*sk, cr = cyc - 9*sm - 7*sk, mid = cyc + 5*sm, Cy = 2*mid - (cl + cr)/2, up = [], lo = [], zz = i => (st.mz === 1 && i > 0 && i < 14) ? (i % 2 ? 2.8 : -2.8) : 0;
    if (st.gape > .02) return '';
    for (let i = 0; i <= 14; i++) { const t = i/14, y = (1-t)**2*cl + 2*t*(1-t)*Cy + t*t*cr + zz(i), x = 1 - w + 2*w*t;
      up.push([x, y]); lo.push([x, y + hgt*Math.sin(Math.PI*t)**.7]); }
    if (op <= .04) return pa(wl(up), `id="mouth" fill="none" stroke="#1d1d1d" stroke-width="4.5" stroke-linecap="round"`);
    const M = up.concat(lo.slice().reverse()), Mw = wp(M); let ins = '';
    if (st.tongue > 0) { const tg = Math.min(1, st.tongue), ym = (cl + 2*Cy + cr)/4 + hgt, ry = Math.max(6, hgt*.42*tg);
      ins += pa(wp(ell(1, ym - ry*.45, Math.min(w*.7, 12 + hgt*.3), ry)), `fill="#6a1a22" stroke="#120808" stroke-width="2"`); }
    const th = Math.min(24, 7 + hgt*.25), tn = Math.max(6, Math.round(w/4.2));
    ins += `<path d="${teeth(up, th, 1, tn, true)}" ${teethAttr}/>`;
    if (hgt > 14) ins += `<path d="${teeth(lo, th*.85, -1, tn - 1, true)}" ${teethAttr}/>`;
    return `<g id="mouth">` + pa(Mw, 'fill="#140c0a"') + `<clipPath id="mclip">${pa(Mw, '')}</clipPath><g clip-path="url(#mclip)">${ins}</g>` + pa(Mw, `fill="none" stroke="#101010" stroke-width="3.4" stroke-linejoin="round"`) + `</g>`; };
  // mulut menganga tak normal: rahang turun jauh melewati dagu (digambar di luar bola kepala)
  const gapeSVG = () => { const gp = Math.min(1.25, st.gape); if (gp < .02) return '';
    const c0 = rot([0, 70, Math.sqrt(R*R - 70*70)]); if (c0[2] < 8) return '';
    const xs = Math.cos(yw), W = (32 + 40*gp)*st.mw*xs, H = 28 + 185*gp, yt = c0[1] - 8 + st.my, cx0 = c0[0];
    const oval = [...Array(48)].map((_, i) => { const a = i/48*2*Math.PI, sq = Math.sin(a) > 0 ? 1 : .86; return [cx0 + W*Math.cos(a)*(Math.sin(a) > 0 ? 1 - .22*Math.sin(a)**2 : 1), yt + H/2 + (H/2)*Math.sin(a)*sq]; });
    const arc = (a0, a1, n, rr, dir) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0)*i/n; o.push([cx0 + (W - 3)*Math.cos(a), yt + H/2 + (H/2)*Math.sin(a)*(Math.sin(a) > 0 ? .86 : 1)]); } return o; };
    const th = 17 + 10*gp, topA = arc(1.1*Math.PI, 1.9*Math.PI, 10, 1), botA = arc(.18*Math.PI, .82*Math.PI, 7, 1);
    const teethD = teeth(topA, th, 1, 10, false) + teeth(botA, th*.8, -1, 7, false);
    const tongue = pd(ell(cx0, yt + H*.8, W*.5, H*.14, 20), 1);
    return `<g id="mouth-gape"><path d="${pd(oval, 1)}" fill="#0d0706" stroke="#101010" stroke-width="3.6" stroke-linejoin="round"/><path d="${tongue}" fill="#5c161d" opacity=".9"/><path d="${teethD}" ${teethAttr}/></g>`; };
  // dekorasi wajah hantu: bayangan bawah mata, retakan kulit, lipatan pipi ke sudut mulut
  const ghostFace = () => { let o = '';
    for (const sg of [-1, 1]) { o += pa(wp(ell(sg*64, 40, 50, 11, 24)), 'fill="#b9b5a8" opacity=".5"');
      o += pa(wl([[sg*30, 26], [sg*50, 46], [sg*66, 70]]), 'fill="none" stroke="#6b6b66" stroke-width="3" stroke-linecap="round"'); }
    o += pa(wl([[-26, -118], [-36, -98], [-27, -84], [-40, -66]]), 'fill="none" stroke="#8d8a82" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"');
    o += pa(wl([[58, -112], [48, -94], [55, -80]]), 'fill="none" stroke="#8d8a82" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"');
    o += pa(wl([[-112, 6], [-102, 22], [-108, 34]]), 'fill="none" stroke="#8d8a82" stroke-width="1.8" stroke-linecap="round"');
    o += pa(wl([[104, 30], [96, 44]]), 'fill="none" stroke="#8d8a82" stroke-width="1.8" stroke-linecap="round"');
    return o; };
  const cheeks = () => st.blush > 0 ? [-1, 1].map(sg => pa(wp(ell(sg*86, 52, 21, 11.5)), `fill="#ff8fa6" opacity="${f(Math.min(1, st.blush)*.6)}"`)).join('') : '';
  const face = `<g id="face">${ghostFace()}${cheeks()}${eye(-1)}${eye(1)}${brow(-1, st.bLy, st.bLa)}${brow(1, st.bRy, st.bRa)}${mouth()}</g>`;

  /* ---------- efek v3: keringat, air mata, simbol, garis kecepatan/kejut, debu ---------- */
  const fxs = (() => { const R = RW;
  /* ---------- efek v3: keringat, air mata, simbol (di kepala), garis kecepatan/kejut/debu (di belakang), kaki ---------- */
  const ft = st.ft, drop = (x, y, sc = 1, o = 1) => o <= .02 ? '' : `<g transform="translate(${f(x)} ${f(y)}) scale(${f(sc)})" opacity="${f(o)}"><path d="M0 -15C6 -6 11 0 11 6A11 11 0 1 1 -11 6C-11 0 -6 -6 0 -15Z" fill="#8a1218" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="-4" cy="6" r="3" fill="#fff" opacity=".85"/></g>`;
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
  const palOv = (d) => palA > 0 ? `<path d="${d}" fill="#e8e8e8" opacity="${f(palA)}"/>` : '';
  let limbC = null;
  const limb = (A, B, Ln, dx, dy, sw, bendK = 1.6) => { limbC = B; const vx = B[0] - A[0], vy = B[1] - A[1], d = Math.hypot(vx, vy) || 1;
    if (d >= Ln) return `<path d="M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}" fill="none" stroke="${SK}" stroke-width="${sw}" stroke-linecap="round"/>`;
    const h = Math.sqrt(Ln*Ln/4 - d*d/4)*Math.min(1, (Ln - d)/(Ln*.05)); let nx = -vy/d, ny = vx/d; if (nx*dx + ny*dy < 0) { nx = -nx; ny = -ny; }
    const Cx = (A[0] + B[0])/2 + nx*h*bendK, Cy = (A[1] + B[1])/2 + ny*h*bendK; limbC = [Cx, Cy];
    return `<path d="M${f(A[0])} ${f(A[1])}Q${f(Cx)} ${f(Cy)} ${f(B[0])} ${f(B[1])}" fill="none" stroke="${SK}" stroke-width="${sw}" stroke-linecap="round"/>`; };
  // v6: IK 2-tulang dalam koordinat badan [X lateral, Z depan, Y tinggi dari lantai]; pole = arah tekukan lutut
  const ik3 = (H, F, L1, L2, pole) => { let d = [F[0] - H[0], F[1] - H[1], F[2] - H[2]], D = Math.hypot(...d) || 1; if (D > L1 + L2 - .5) { const k = (L1 + L2 - .5)/D; d = d.map(v => v*k); D = L1 + L2 - .5; }
    const u = d.map(v => v/D), aa = (L1*L1 - L2*L2 + D*D)/(2*D), h = Math.sqrt(Math.max(0, L1*L1 - aa*aa)), dt = pole[0]*u[0] + pole[1]*u[1] + pole[2]*u[2];
    let pp = [pole[0] - u[0]*dt, pole[1] - u[1]*dt, pole[2] - u[2]*dt]; const pl = Math.hypot(...pp) || 1; pp = pp.map(v => v/pl);
    return { K: [0, 1, 2].map(i => H[i] + u[i]*aa + pp[i]*h), F: [0, 1, 2].map(i => H[i] + d[i]) }; };
  const proj3 = q => [bx + q[0]*cb + q[1]*sb, BASE - q[2]];
  const legsSVG = () => [-1, 1].map(sg => { const fa = st.feet, p_ = st.fp + (sg > 0 ? Math.PI : 0), swg = fa ? Math.sin(p_)*36*fa : 0, lf = fa ? Math.max(0, Math.cos(p_))*28*fa : 0,
      ox = sg < 0 ? st.fLx : st.fRx, oy = sg < 0 ? st.fLy : st.fRy, kick = !!(ox || oy), Ln = (LEG - 6)*1.012,
      A = [bx + sg*26*cb*wk + sg*2*sb, hipY - 6]; let FX = bx + sg*28*cb + sg*2*sb + swg + ox, FY = BASE - st.jh*.8 - lf + oy, ang = 0;
    if (kick) { const vx = FX - A[0], vy = FY - 12 - A[1], dd = Math.hypot(vx, vy) || 1; if (dd > Ln) { FX = A[0] + vx/dd*Ln; FY = A[1] + vy/dd*Ln + 12; } ang = Math.atan2(FY - 12 - A[1], FX - A[0])/D - 90; }
    const lift = kick && oy < -25, so = lift ? 0 : sg*22*cb + 20*sb, sx = FX + so, sy0 = FY - 13, rx0 = 34 + 9*Math.abs(sb), tg_ = st.toe || 0, tsb = Math.abs(sb), ta = 72*tg_*Math.sign(sb || 1)*tsb, rx = rx0*(1 - .5*tg_*(1 - tsb)), sy = sy0 + 8*tg_*(1 - tsb), z = -sg*sb;
    if (Wt <= 0) return { z, d: `<g id="leg-${sg < 0 ? 'L' : 'R'}">` + limb(A, [FX, FY - 12], Ln, sb + sg*.35*cb, .1, 10.5) +
      `<ellipse cx="${f(sx)}" cy="${f(sy)}" rx="${f(rx)}" ry="14" fill="${SK}"${tg_ ? ` transform="rotate(${f(ta)} ${f(FX)} ${f(FY - 12)})"` : lift ? ` transform="rotate(${f(ang)} ${f(FX)} ${f(FY - 12)}) translate(${f(sb*14)} 4)"` : ''}/></g>` };
    // ---- v6: kaki preset (menggantung / berlutut / duduk / jongkok / bersila), dicampur dengan kaki berdiri sesuai bobot ----
    const Fs = [FX, FY - 12], vx = Fs[0] - A[0], vy = Fs[1] - A[1], dd = Math.hypot(vx, vy) || 1; let Ks;                       // lutut kaki berdiri (titik tengah kurva)
    if (dd >= Ln) Ks = [(A[0] + Fs[0])/2, (A[1] + Fs[1])/2]; else { const h = Math.sqrt(Ln*Ln/4 - dd*dd/4)*Math.min(1, (Ln - dd)/(Ln*.05)); let nx = -vy/dd, ny = vx/dd; const ddx = sb + sg*.35*cb, ddy = .1; if (nx*ddx + ny*ddy < 0) { nx = -nx; ny = -ny; }
      Ks = [(A[0] + Fs[0])/2 + nx*h*1.6*.5, (A[1] + Fs[1])/2 + ny*h*1.6*.5]; }
    const Xh = sg*26*wk, Zh = sg*2, Hup = BASE - A[1], front = sg === -st.ks, T = st.ft, sw1 = Math.sin(T*1.7 + sg*1.3), sw2 = Math.sin(T*1.1 + sg*2.1), L2 = Ln/2;
    const tg = (n) => { switch (n) {
      case 'dg': { const b = st.dgb, th = (62 + 8*sw1)*b + 84*(1 - b), drop = (sg < 0 ? 157 : 149)*b + 166*(1 - b);          // menggantung: lutut sedikit menekuk, ujung kaki lemas ke bawah
        return { F: [Xh + sg*(9 + 3*sw2)*b, Zh - (14 - 10*sw1)*b, Hup - drop], pole: [0, 1, 0], toe: [sg*.15*b, Math.cos(th*D), -Math.sin(th*D)], ank: 0 }; }
      case 'k1': return front ? { F: [Xh + sg*4, Zh + 80, 13], pole: [0, 1, .35], toe: [0, 1, 0], ank: 1 } : { F: [Xh, Zh - 84, 13], pole: [0, 0, -1], toe: [0, -1, 0], ank: 1 };
      case 'k2': return { F: [Xh + sg*4, Zh - 84, 13], pole: [0, 0, -1], toe: [0, -1, 0], ank: 1 };
      case 'sit': return { F: [Xh + sg*8, Zh + 95, 13], pole: [0, .2, 1], toe: [0, 1, 0], ank: 1 };
      case 'kr': return { F: [Xh + sg*7, Zh + 98, 13], pole: [0, .35, 1], toe: [0, 1, 0], ank: 1 };
      case 'sqt': return { F: [Xh + sg*12, Zh + 22, 13], pole: [0, 1, .2], toe: [sg*.2, 1, 0], ank: 1 };
      default: return { F: [Xh - sg*20, Zh + 42, Hup - 62], pole: [sg, .3, -.4], toe: [-sg*.3, .6, -.7], ank: 0 }; } };   // xl: bersila
    let Km = [0, 0], Fm = [0, 0], Cx = 0, Cy = 0, Ra = 0, Rb = 0, Rg = 0;
    for (const q of PRE) { const T3 = tg(q[0]), kq = q[0] === 'kr', r = ik3([Xh, Zh - (kq ? 18 : 0), Hup], T3.F, kq ? L2*1.45 : L2, L2, T3.pole), K2 = proj3(r.K), F2 = proj3(r.F), v = [T3.toe[0]*cb + T3.toe[1]*sb, -T3.toe[2]], vl = Math.hypot(v[0], v[1]),
        a2 = Math.max(24, rx*vl), an0 = vl > .12 ? Math.atan2(v[1], v[0])/D : 0, an = an0 > 90 ? an0 - 180 : an0 < -90 ? an0 + 180 : an0, cx2 = F2[0] + (vl > .12 ? v[0]/vl : 0)*a2*.4 + sg*8*cb*(1 - vl), cy2 = F2[1] + (vl > .12 ? v[1]/vl : 0)*a2*.4 + (T3.ank ? 1 : 0);
      const w = q[1]/Wt; Km[0] += K2[0]*w; Km[1] += K2[1]*w; Fm[0] += F2[0]*w; Fm[1] += F2[1]*w; Cx += cx2*w; Cy += cy2*w; Ra += a2*w; Rg += an*w; Rb += 14*w; }
    const m = (a, b_) => a + (b_ - a)*Wc, K = [m(Ks[0], Km[0]), m(Ks[1], Km[1])], F = [m(Fs[0], Fm[0]), m(Fs[1], Fm[1])], shx = m(sx, Cx), shy = m(sy, Cy), sra = m(rx, Ra), srg = m(ang, Rg);
    return { z, d: `<g id="leg-${sg < 0 ? 'L' : 'R'}"><path d="M${f(A[0])} ${f(A[1])}L${f(K[0])} ${f(K[1])}L${f(F[0])} ${f(F[1])}" fill="none" stroke="${SK}" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<ellipse cx="${f(shx)}" cy="${f(shy)}" rx="${f(sra)}" ry="14" fill="${SK}" transform="rotate(${f(srg)} ${f(shx)} ${f(shy)})"/></g>` }; }).sort((a, b) => a.z - b.z).map(l => l.d).join('');

  /* ---------- tangan: lengan stick + telapak bulat ---------- */
  const shT = .9, chS = at(shT), shH = W0 + (W1 - W0)*shT, RESTD = 185;
  const arms = [['L', -1, st.hLx, st.hLy, st.hLz], ['R', 1, st.hRx, st.hRy, st.hRz]].map(([id, sg, X, Y, Z]) => {
    const Ze = (Z - 100)*1.2 + 24, S = bpt(shT, sg*shH*.97, 0), sx = X*cb + Ze*sb, sz = -X*sb + Ze*cb;
    let H = [chS.x + sx, chS.y + (Y < 12 ? (Y - 12)*1.4 : (Y - 12)) + RESTD]; const vx = H[0] - S[0], vy = H[1] - S[1], dd = Math.hypot(vx, vy); if (dd > LA) H = [S[0] + vx/dd*LA, S[1] + vy/dd*LA];
    const sd = S[2];   // kedalaman sendi bahu: ditentukan putaran badan (by); dipakai agar lengan+lengan baju sisi jauh pindah ke belakang torso
    return { id, sg, z: Math.abs(sd) > 3 ? sd : sz, S, H }; });
  // lengan kaos: bahan menyatu dengan badan (pangkal masuk ke torso, tanpa garis batas di pangkal); garis tepi hanya di sisi luar & ujung lengan
  const sleeve = a => '';   // hantu: gaun tanpa lengan baju (lengan stick hitam)
  const armSVG = a => `<g id="arm-${a.id}">` + limb(a.S, a.H, LA, a.sg*cb - .9*sb, .35, 9.5, 1.1) + sleeve(a) + `</g>`;
  const handSVG = a => `<g id="hand-${a.id}" transform="translate(${f(a.H[0])} ${f(a.H[1])})"><circle r="${HR}" fill="${SK}"/><circle cx="${f(-a.sg*15*Math.abs(cb))}" cy="9" r="11" fill="${SK}"/></g>`;

  /* ---------- hoodie (sederhana): badan, kerah/tudung, tali, kantong, rib bawah ---------- */
  const bodyGrad = `<linearGradient id="bs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#303030"/><stop offset=".55" stop-color="${TEE}"/><stop offset="1" stop-color="#191919"/></linearGradient>`;
  const hemLine = (t) => { const P = []; for (let i = 0; i <= 16; i++) { const X = -W0*.99 + 2*W0*.99*i/16; P.push(bpt(t, X*(W0+(W1-W0)*t)/W0, surfZ(t, X*(W0+(W1-W0)*t)/W0))); } return clipLine(P).map(r => pd(r, 0)).join(''); };
  const body = `<g id="body"><path d="${bodyD}" fill="url(#bs)"/>${palOv(bodyD)}` +
    `<path d="${bodyD}" fill="none" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/></g>`;
  const rTop = sp_[N].r;
  const neckline = () => { const ex = rTop*.5, ey = 4 + 11*Math.abs(cb), cyy = top.y + 3 + 3*cb; return `<g id="collar" transform="rotate(${f(top.a/D)} ${f(top.x)} ${f(cyy)})"><ellipse cx="${f(top.x)}" cy="${f(cyy)}" rx="${f(ex)}" ry="${f(ey)}" fill="${FSK}" stroke="${K}" stroke-width="${SW}"/></g>`; };
  const neck = () => { const hx = hcx + st.hdx, hy = hcy + st.hdy;
    if (st.cut > .5) return `<g id="neck-stump"><path d="M${f(top.x - 14)} ${f(top.y + 6)}L${f(top.x - 14)} ${f(top.y - 12)}L${f(top.x + 14)} ${f(top.y - 12)}L${f(top.x + 14)} ${f(top.y + 6)}Z" fill="${FSK}" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/><ellipse cx="${f(top.x)}" cy="${f(top.y - 12)}" rx="14" ry="5" fill="#2b0d10" stroke="${K}" stroke-width="2.6"/></g>`;
    const len = Math.hypot(hx - top.x, hy - top.y - 4), wd = 26/Math.sqrt(1 + Math.max(0, len - 78)/120);
    return `<g id="neck"><path d="M${f(top.x)} ${f(top.y + 4)}L${f(hx)} ${f(hy)}" stroke="${K}" stroke-width="${f(wd + 6)}" stroke-linecap="round" fill="none"/><path d="M${f(top.x)} ${f(top.y + 4)}L${f(hx)} ${f(hy)}" stroke="${FSK}" stroke-width="${f(wd)}" stroke-linecap="round" fill="none"/></g>`; };
  const chairSVG = part => { if (!st.chair) return '';
    const hw = 72, zb = -68, zf = 112, sT = SEATH, sB = SEATH - 13, bkTop = SEATH + 168, bkLo = SEATH + 82, pw = 7;
    const X_ = (X, Z) => bx + X*cb + Z*sb, ext = (Xs, Zs) => { const xs = []; for (const X of Xs) for (const Z of Zs) xs.push(X_(X, Z)); return [Math.min(...xs), Math.max(...xs)]; };
    const rect = (x0, x1, yT, yB, fill) => `<path d="M${f(x0)} ${f(BASE - yT)}L${f(x1)} ${f(BASE - yT)}L${f(x1)} ${f(BASE - yB)}L${f(x0)} ${f(BASE - yB)}Z" fill="${fill}" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/>`;
    let legs = '', seat = '', back = '';
    for (const X of [-1, 1]) for (const Z of [[zb + 4, zb + 4 + 2*pw], [zf - 4 - 2*pw, zf - 4]]) { const [a, b] = ext([X*(hw - 8 - pw), X*(hw - 8 + pw)], Z); legs += rect(a - 0, Math.max(b, a + 9), sB, 0, CH3); }
    { const [a, b] = ext([-hw, hw], [zb, zf]); seat = rect(a, b, sT, sB, CH1); }
    for (const X of [-1, 1]) { const [a, b] = ext([X*(hw - 8 - pw), X*(hw - 8 + pw)], [zb - 2, zb + 2*pw - 2]); back += rect(a, Math.max(b, a + 9), bkTop, sT, CH3); }
    { const [a, b] = ext([-(hw - 8), hw - 8], [zb - 2, zb + 2*pw - 2]); back += rect(a, Math.max(b, a + 6), bkTop - 6, bkLo, CH2); }
    const behind = cb >= -.05;
    return part === 'under' ? `<g id="chair">${legs}${behind ? back : ''}${seat}</g>` : (behind ? '' : `<g id="chair-back">${back}</g>`); };
  const floorK = Math.min(1, st.jh/180), frx = (st.chair ? 135 : 95)*(1 - .5*floorK);
  const floor = `<ellipse id="floor-shadow" cx="${f(bx)}" cy="${BASE + 4}" rx="${f(frx)}" ry="${f(frx*.14)}" fill="url(#fs)" opacity="${f(1 - .6*floorK)}"/>`;
  const defs = `<defs><radialGradient id="fs"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".6" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>${bodyGrad}<radialGradient id="iris"><stop offset="0" stop-color="#fffef2"/><stop offset=".55" stop-color="#f6ebb0"/><stop offset="1" stop-color="#c9b25a"/></radialGradient><radialGradient id="irisglow"><stop offset="0" stop-color="#fff6c0" stop-opacity=".75"/><stop offset="1" stop-color="#fff6c0" stop-opacity="0"/></radialGradient><radialGradient id="halo"><stop offset="0" stop-color="#fff3b0" stop-opacity=".55"/><stop offset=".5" stop-color="#fff3b0" stop-opacity=".18"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient><clipPath id="hd"><circle r="${R}"/></clipPath></defs>`;

  /* ---------- kepala (lapisan: kontur rambut -> rambut belakang -> bola kepala -> wajah -> rambut depan -> telinga -> efek) ---------- */
  const OL = `stroke="${K}" stroke-width="${f(SWH*2)}" stroke-linejoin="round" fill="none"`;
  const headTf = `translate(${f(top.x + st.hdx)} ${f(top.y + st.hdy)}) rotate(${f(ang)}) translate(0 ${f(-HD*hs)}) rotate(${f(st.hdr)}) scale(${HS})`;
  const tailBehind = tailFront ? '' : `<g id="hair-long" transform="${headTf}"><path d="${TAILP.d}" ${OL}/><path d="${TAILP.d}" fill="${HAIR}"/></g>`;
  const head = `<g id="head" transform="${headTf}">` +
    `<g id="hair-outline"><path d="${HB}" ${OL}/><path d="${HF}" ${OL}/><path d="${extraOut}" ${OL}/></g>` +
    `<path id="hair-back" d="${HB}" fill="${HAIR}" stroke="${HAIRL}" stroke-width="1" stroke-opacity=".3"/>` +
    `<g id="ear-bumps">${earBumps}</g>` +
    (lockBackD ? `<path id="hair-lock-back" d="${lockBackD}" fill="${HAIR}"/>` : '') +
    (st.cut > .5 ? `<g id="head-stub"><path d="M-17 ${R - 6}L-17 ${R + 20}L17 ${R + 20}L17 ${R - 6}Z" fill="${FSK}" stroke="${K}" stroke-width="${f(SWH)}"/><ellipse cx="0" cy="${R + 20}" rx="17" ry="6" fill="#2b0d10" stroke="${K}" stroke-width="${f(SWH*.8)}"/></g>` : '') +
    `<circle id="head-sphere" r="${R}" fill="${FSK}" stroke="${K}" stroke-width="${f(SWH)}"/>` +
    `<g clip-path="url(#hd)">${face}</g>` + gapeSVG() +
    `<path id="hair-front" d="${HF}" fill="${HAIR}" stroke="${HAIRL}" stroke-width="1" stroke-opacity=".3"/>` +
    `<g id="ears">${earsSVG}</g>` +
    (lockFrontD ? `<path id="hair-lock-front" d="${lockFrontD}" fill="${HAIR}"/>` : '') + (tailFront ? `<path id="hair-long" d="${TAILP.d}" fill="${HAIR}"/>` : '') +
    (h_ => h_ ? `<g id="fx-head">${h_}</g>` : '')(fxHead()) + `</g>`;

  const backFacing = cb < -.05;
  const legs = legsSVG(), nearArms = arms.filter(a => a.z >= 0), farArms = arms.filter(a => a.z < 0);
  const armsL = a => armSVG(a) + handSVG(a);
    const nearHand = o.noHands ? '' : nearArms.map(handSVG).join(''), nearArm = o.noHands ? '' : nearArms.map(armSVG).join(''), farHand = o.noHands ? '' : farArms.map(armsL).join('');
  const fb = fxBack(), rig0 = `${chairSVG('under')}${tailBehind}${legs}${farHand}${body}${nearArm}${neckline()}${neck()}${head}${nearHand}${chairSVG('over')}`,
    rig_ = st.fr ? `<g id="flip" transform="rotate(${f(st.fr)} ${f(bx)} ${f(hipY - BL*.42)})">${rig0}</g>` : rig0;
  return defs + `<g id="puppet"${st.al < 1 ? ` opacity="${f(Math.max(0, st.al))}"` : ''}>${o.noFloor ? '' : floor}${fb}${st.rz ? `<g id="rig" transform="translate(${f(-Math.sin(st.rz*D)*110)} ${f(Math.abs(Math.sin(st.rz*D))*(legH - 70))}) rotate(${f(st.rz)} ${f(bx)} ${f(hipY)})">${rig_}</g>` : rig_}</g>`;
}
// uid: awalan id unik. WAJIB dipakai bila ada lebih dari satu karakter di satu halaman (id clip-path/gradien bentrok).
function svg(st0, o) {
  const s = svgRaw(st0, o); if (!o || !o.uid) return s;
  const ids = new Set(); s.replace(/ id="([^"]+)"/g, (m_, i) => { ids.add(i); return m_; });
  let r = s; for (const i of ids) r = r.split(` id="${i}"`).join(` id="${o.uid}-${i}"`).split(`url(#${i})`).join(`url(#${o.uid}-${i})`);
  return r;
}
const doc = (st, o = {}) => `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.vb || '-30 -130 420 700'}" width="${o.w || 420}" height="${o.h || 700}">${o.title ? `<title>${o.title}</title>` : ''}${svg(st, o)}</svg>`;
const api = { svg, doc, defaults, consts: { R, HS, HC, BASE, BL, LEG, W0, W1, HD, HR, LA }, VB_WIDE: '-150 -300 660 880', version: 6, character: 'hantu' };
if (typeof module !== 'undefined') module.exports = api; else g.Puppet = api;
})(this);
