/* Motor matic 3D -> SVG (proyeksi ortografis berputar by, sama dengan puppet). Koordinat model: X lateral, Y atas, Z depan; origin di lantai di bawah pinggul pengendara. */
(function (g) { 'use strict';
const D = Math.PI/180, BASE = 527, BX = 179, TAU = 6.2832;
const V = { add: (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]], sub: (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], mul: (a, k) => [a[0]*k, a[1]*k, a[2]*k], dot: (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2],
  cross: (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; } };
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], f1 = v => Math.round(v*10)/10;
/* ---------- geometri ---------- */
const loft = (P, o) => { o = o || {}; const N = o.N || 10, ex = o.ex || .7, R = [], C = [], F = [];
  for (let i = 0; i < P.length; i++) { const p = P[i], c = [p[0], p[1], p[2]], t = V.nrm(V.sub(P[Math.min(i+1, P.length-1)], P[Math.max(i-1, 0)])); let e1, e2;
    if (!o.rod) { e1 = [1, 0, 0]; e2 = V.nrm(V.cross(t, e1)); } else { e1 = V.nrm(Math.abs(t[1]) > .92 ? V.cross(t, [0, 0, 1]) : V.cross(t, [0, 1, 0])); e2 = V.cross(t, e1); }
    const a = p[3], b = p[4] === undefined ? a : p[4], r = [];
    for (let j = 0; j < N; j++) { const th = j/N*TAU, co = Math.cos(th), si = Math.sin(th); r.push(V.add(c, V.add(V.mul(e1, a*Math.sign(co)*Math.pow(Math.abs(co), ex)), V.mul(e2, b*Math.sign(si)*Math.pow(Math.abs(si), ex))))); }
    R.push(r); C.push(c); }
  for (let i = 0; i < R.length-1; i++) for (let j = 0; j < N; j++) F.push({ v: [R[i][j], R[i][(j+1)%N], R[i+1][(j+1)%N], R[i+1][j]], c: V.mul(V.add(C[i], C[i+1]), .5) });
  F.push({ v: R[0].slice().reverse(), c: C[Math.min(1, C.length-1)] }); F.push({ v: R[R.length-1].slice(), c: C[Math.max(0, C.length-2)] });
  return F; };
const blob = (c, rx, ry, rz, N, M) => { N = N || 8; M = M || 4; const F = [], pt = (i, j) => { const la = (i/M - .5)*Math.PI, lo = j/N*TAU; return [c[0] + rx*Math.cos(la)*Math.cos(lo), c[1] + ry*Math.sin(la), c[2] + rz*Math.cos(la)*Math.sin(lo)]; };
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) F.push({ v: [pt(i, j), pt(i, j+1), pt(i+1, j+1), pt(i+1, j)], c }); return F; };
const P = (F, o) => { for (const f of F) Object.assign(f, o); return F; };
const arcPts = (cz, cy, r, a0, a1, n, w, t) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1-a0)*i/n)*D; o.push([0, cy + r*Math.cos(a), cz + r*Math.sin(a), w, t]); } return o; };
/* ---------- konstanta ---------- */
const K = 1.4, ZT = 40, G = p => [p[0]*K, p[1]*K, p[2]*K + ZT];   // skala motor terhadap pengendara & geser depan-belakang
const WR = 56, ZR = -128, ZF = 212, AY = 56, B = [0, AY, ZF], T0 = [0, 238, 126], AX = V.nrm(V.sub(T0, B)), GR = [68, 236, 108];
const PB = '#b6aed8', PB2 = '#8e86b6', BK = '#202026', GY = '#3a3c46', SV = '#c7cad3', CH = '#e6e8ee';
/* ---------- bagian statis ---------- */
const body = [], steer = [];
body.push(...P(loft([[0, 88, -84, 46, 22], [0, 80, -44, 56, 27], [0, 70, -4, 56, 26], [0, 58, 24, 44, 18], [0, 50, 38, 30, 10]], { N: 12 }), { col: PB }));                       // cover bodi tengah
body.push(...P(loft([[0, 124, -126, 46, 12], [0, 132, -156, 42, 12], [0, 146, -196, 32, 11]], { N: 12 }), { col: PB }));                                                   // cowl ekor
body.push(...P(loft([[0, 121, -148, 40, 9], [0, 120, -100, 54, 10], [0, 114, -40, 56, 9], [0, 112, 8, 48, 8], [0, 116, 36, 34, 7]], { N: 12, ex: .6 }), { col: BK, fb: 1 })); // jok
body.push(...P(loft([[0, 25, 30, 52, 5], [0, 26, 90, 54, 5], [0, 28, 140, 44, 6]], { N: 8, ex: .35 }), { col: GY, fb: 1 }));                                               // footboard
body.push(...P(loft([[0, 36, 128, 50, 26], [0, 92, 130, 54, 26], [0, 150, 140, 52, 22], [0, 200, 138, 46, 18], [0, 226, 134, 36, 12]], { N: 12, ex: .8 }), { col: PB }));      // leg shield
body.push(...P(loft([[0, 190, 150, 42, 5], [0, 212, 148, 38, 7]], { N: 10, ex: .6 }), { col: PB2 }));                                                                       // visor
body.push(...P(loft([[0, 120, -190, 18, 6], [0, 98, -200, 18, 2]], { N: 8, ex: .4 }), { col: '#f1f1f1' }));                                                                 // plat nomor
body.push(...P(loft([[-34, 130, -148, 4.5], [-34, 148, -176], [34, 148, -176], [34, 130, -148]].map(p => p.length < 4 ? [...p, 4.5] : p), { N: 6, rod: 1 }), { col: BK }));          // pegangan belakang
body.push(...P(loft([[40, 50, -26, 9], [42, 56, -100, 11], [46, 70, -184, 14]], { N: 8, rod: 1 }), { col: SV, mt: 1 }));                                                      // knalpot
body.push(...P(loft([[40, 56, -44, 10.5], [42, 60, -96, 12.5]], { N: 8, rod: 1 }), { col: GY }));                                                                         // heat shield
for (const s of [-1, 1]) { body.push(...P(loft([[s*34, 64, -40, 12], [s*32, 58, -128, 10]], { N: 8, rod: 1 }), { col: BK }));                                                   // swingarm
  body.push(...P(loft([[s*44, 76, -118, 5], [s*40, 132, -150, 5]], { N: 6, rod: 1 }), { col: '#d9a62e', mt: 1 })); }                                                         // shock
body.push(...P(loft([[-30, 48, 10, 3.5], [-27, 2, -30, 3.5]], { N: 6, rod: 1 }), { col: GY }));                                                                           // standar samping
body.push(...P(blob([-36, 62, -66], 14, 22, 40, 10, 5), { col: GY }));                                                                                                      // cover CVT
/* ---------- bagian setir (ikut berputar) ---------- */
for (const s of [-1, 1]) { const q = t => V.add(B, V.mul(AX, t));
  const a = q(0), b = q(168), c = q(100); steer.push(...P(loft([[s*22 + a[0], a[1], a[2], 5.5], [s*22 + c[0], c[1], c[2], 6], [s*22 + b[0], b[1], b[2], 8.5]], { N: 8, rod: 1 }), { col: SV, mt: 1 }));
  steer.push(...P(loft([[s*60, 239, 119, 6], [s*80, 234, 99, 6]], { N: 8, rod: 1 }), { col: '#111111', grip: 1, fb: 1 }));                                                       // grip
  steer.push(...P(loft([[s*60, 236, 120, 2.2], [s*64, 233, 150, 1.8]], { N: 6, rod: 1 }), { col: SV, mt: 1 }));                                                              // tuas rem
  steer.push(...P(loft([[s*36, 244, 124, 2.6], [s*42, 266, 116, 2.4], [s*46, 280, 112, 2.4]], { N: 6, rod: 1 }), { col: GY }));                                               // tangkai spion
  steer.push(...P(blob([s*50, 290, 110], 15, 10, 3.5, 10, 5), { col: GY })); steer.push(...P(blob([s*50, 290, 106.5], 12, 7.5, 2, 10, 4), { col: '#86a6cc', mt: 1 })); }       // spion
steer.push(...P(loft([[-72, 236, 106], [-58, 240, 120], [-30, 242, 128], [0, 243, 130], [30, 242, 128], [58, 240, 120], [72, 236, 106]].map(p => [p[0], p[1], p[2], 4]), { N: 8, rod: 1 }), { col: GY }));
steer.push(...P(loft([[0, 230, 140, 32, 10], [0, 241, 129, 30, 9], [0, 250, 112, 22, 8]], { N: 12 }), { col: BK }));                                                         // kap speedometer
steer.push(...P(loft(arcPts(ZF, AY, WR + 8, -60, 66, 10, 25, 3), { N: 8, ex: .5 }), { col: PB }));                                                                           // spakbor depan
steer.push(...P(blob([-8, 80, 193], 5, 11, 9, 8, 4), { col: '#c9a227' }));                                                                                                  // kaliper
/* ---------- lampu ---------- */
const lamps = [];
const L = (k, faces, pos, n, r) => { lamps.push({ k, faces: P(faces, { em: k }), pos, n, r }); };
for (const s of [-1, 1]) { L('head', blob([s*25, 186, 158], 19, 7, 3.5, 10, 4), [s*25, 186, 162], [0, 0, 1], 38); P(blob([s*25, 199, 153], 22, 2.6, 2.5, 8, 3), { col: '#f4f6ff', em: 'drl' });
  L(s < 0 ? 'sigR' : 'sigL', blob([s*49, 168, 140], 6, 5, 7, 8, 4), [s*52, 168, 144], V.nrm([s*.7, 0, .7]), 20);
  L(s < 0 ? 'sigR' : 'sigL', blob([s*44, 142, -192], 8, 5, 6, 8, 4), [s*46, 142, -197], V.nrm([s*.5, 0, -.85]), 20); }
L('tail', [...blob([-23, 150, -198], 14, 5, 4, 8, 4), ...blob([0, 150, -199], 10, 5, 4, 8, 4), ...blob([23, 150, -198], 14, 5, 4, 8, 4)], [0, 150, -202], [0, 0, -1], 40);
const DRL = []; for (const s of [-1, 1]) DRL.push(...blob([s*25, 199, 153], 22, 2.6, 2.5, 8, 3));
lamps.push({ k: 'drl', faces: P(DRL, { em: 'drl' }), pos: null });
const COL = { head: ['#cfd6e4', '#fffbd8'], drl: ['#dfe3ee', '#ffffff'], tail: ['#7b1620', '#ff2a2a'], sigL: ['#a8742a', '#ffb000'], sigR: ['#a8742a', '#ffb000'] };
/* ---------- roda ---------- */
const wheel = (C, th, front, out) => { const S = 24, Pq = (x, r, k) => { const a = th*D + k/S*TAU; return [C[0] + x, C[1] + r*Math.cos(a), C[2] + r*Math.sin(a)]; };
  const prof = [[-12, 42], [-13, 50], [-9, 56], [9, 56], [13, 50], [12, 42]];
  for (let k = 0; k < S; k++) { for (let i = 0; i < 5; i++) out.push({ v: [Pq(prof[i][0], prof[i][1], k), Pq(prof[i+1][0], prof[i+1][1], k), Pq(prof[i+1][0], prof[i+1][1], k+1), Pq(prof[i][0], prof[i][1], k+1)], c: Pq(0, 49, k+.5), col: i === 2 ? (k % 2 ? '#101013' : '#1c1c21') : (k % 2 ? '#25252b' : '#2b2b32') });
    for (const x of [-13, 13]) out.push({ v: [Pq(x, 38, k), Pq(x, 43, k), Pq(x, 43, k+1), Pq(x, 38, k+1)], c: Pq(0, 40, k+.5), col: SV, mt: 1, ds: 1, bias: 1 }); }
  for (const x of [-9, 9]) { out.push({ v: [...Array(S)].map((_, k) => Pq(x, 40, k)), c: C, col: '#25252c', ds: 1, bias: -1 });
    const xs = x*1.35; for (let i = 0; i < 5; i++) { const ang = i*72, pp = (r, d) => { const a = (th + ang + d)*D; return [C[0] + xs, C[1] + r*Math.cos(a), C[2] + r*Math.sin(a)]; };
      out.push({ v: [pp(8, -9), pp(30, -6), pp(41, -27), pp(41, -17), pp(34, 0), pp(41, 17), pp(41, 27), pp(30, 6), pp(8, 9)], c: C, col: '#d3d6df', mt: 1, ds: 1, bias: 2 }); }
    out.push({ v: [...Array(10)].map((_, k) => { const a = k/10*TAU; return [C[0] + x*1.55, C[1] + 9*Math.cos(a), C[2] + 9*Math.sin(a)]; }), c: C, col: CH, mt: 1, ds: 1, bias: 3 }); }
  if (front) for (let k = 0; k < S; k += 1) out.push({ v: [Pq(-5, 19, k), Pq(-5, 36, k), Pq(-5, 36, k+1), Pq(-5, 19, k+1)], c: C, col: k % 3 ? '#8d919b' : '#5d606a', mt: 1, ds: 1, bias: .5 }); };
/* ---------- render ---------- */
const hexCache = {}, rgb = h => hexCache[h] || (hexCache[h] = hx(h)), LV = V.nrm([-.35, .8, .5]);
function render(m, t, rider) { m = Object.assign({ bx: BX, by: 90, steer: 0, wf: 0, wr: 0, head: 0, brake: 0, sigL: 0, sigR: 0, haz: 0, dist: 0 }, m);
  const bx = m.bx, cb = Math.cos(m.by*D), sb = Math.sin(m.by*D), blink = ((t*1.6) % 1) < .55, ps = -m.steer*D*.9, cs = Math.cos(ps), sn = Math.sin(ps);
  const Tid = p => G(p), Tst = p => G((p => { const v = V.sub(p, B), d = V.dot(AX, v), cr = V.cross(AX, v); return V.add(B, [v[0]*cs + cr[0]*sn + AX[0]*d*(1-cs), v[1]*cs + cr[1]*sn + AX[1]*d*(1-cs), v[2]*cs + cr[2]*sn + AX[2]*d*(1-cs)]); })(p));
  const rotP = p => [p[0]*cb + p[2]*sb, p[1], -p[0]*sb + p[2]*cb], scr = r => [f1(bx + r[0]), f1(BASE - r[1])];
  const on = { head: m.head, drl: m.head || m.drl, tail: m.head || m.brake, sigL: (m.sigL || m.haz) && blink, sigR: (m.sigR || m.haz) && blink }; const out = [];
  const emit = (F, T) => { for (const f of F) { const w = f.v.map(T), c = T(f.c), r = w.map(rotP), rc = rotP(c); let n = [0, 0, 0];
      for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i+1) % r.length]; n[0] += (a[1]-b[1])*(a[2]+b[2]); n[1] += (a[2]-b[2])*(a[0]+b[0]); n[2] += (a[0]-b[0])*(a[1]+b[1]); }
      let cz = 0, mx = 0, my = 0, mz = 0; for (const q of r) { mx += q[0]; my += q[1]; mz += q[2]; } mx /= r.length; my /= r.length; mz /= r.length;
      if (V.dot(n, [mx - rc[0], my - rc[1], mz - rc[2]]) < 0) n = V.mul(n, -1); n = V.nrm(n);
      if (f.ds) { if (n[2] < 0) n = V.mul(n, -1); } else if (n[2] <= .03) continue;
      let fill; if (f.em) { fill = COL[f.em][on[f.em] ? 1 : 0]; } else { const dd = Math.max(0, V.dot(n, LV)), k = f.mt ? .45 + .95*Math.pow(dd, 1.3) : .58 + .6*dd, c = rgb(f.col);
        const ch = c.map(v => { let x = v*Math.min(k, 1); if (k > 1) x += (255 - x)*(k - 1)*.55; return Math.max(0, Math.min(255, Math.round(x))); }); fill = 'rgb(' + ch + ')'; }
      out.push({ z: mz + (f.bias || 0), back: f.fb || 0, d: 'M' + r.map(q => scr(q).join(' ')).join('L') + 'Z', fill }); } };
  emit(body, Tid); emit(steer, Tst);
  const wf = [], wr = []; wheel([0, AY, ZF], m.wf, 1, wf); wheel([0, AY, ZR], m.wr, 0, wr); emit(wf, Tst); emit(wr, Tid);
  for (const l of lamps) emit(l.faces, l.pos && l.pos[2] > 100 && l.k.startsWith('sig') ? Tid : Tid);
  const back = out.filter(o => o.z < 0 || o.back).sort((a, b) => a.z - b.z), front = out.filter(o => !(o.z < 0 || o.back)).sort((a, b) => a.z - b.z);
  const pth = L_ => L_.map(o => `<path d="${o.d}" fill="${o.fill}"/>`).join('');
  const gp = (pts, fill, op) => `<path d="M${pts.map(q => scr(rotP(G(q))).join(' ')).join('L')}Z" fill="${fill}" opacity="${op}"/>`;
  let pre = `<ellipse cx="${f1(bx + 99*sb)}" cy="${BASE + 3}" rx="${f1(Math.abs(sb)*320 + Math.abs(cb)*86 + 20)}" ry="${f1(16 + Math.abs(sb)*8)}" fill="#000" opacity=".2"/>`;
  { let o = ''; const off = m.dist % 150; for (const x of [0, 190, -190]) for (let k = -5; k < 7; k++) { const z0 = k*150 - off; o += gp([[x - 4, 0, z0], [x + 4, 0, z0], [x + 4, 0, z0 + 70], [x - 4, 0, z0 + 70]], '#888', .35); } pre += o; }
  if (m.head) { const S = [0, 190, 160]; pre += gp([S, [-130, 0, 470], [-60, 0, 640], [60, 0, 640], [130, 0, 470]], '#fff4b8', .2) + gp([S, [-60, 0, 400], [60, 0, 400]], '#fff4b8', .22); }
  let halos = ''; const hid = { head: 'hw', drl: 'hw', tail: 'hr', sigL: 'ha', sigR: 'ha' };
  for (const l of lamps) { if (!l.pos || !on[l.k]) continue; const nR = rotP(l.n); if (nR[2] < -.15) continue; const [x, y] = scr(rotP(G(l.pos))), r = l.r*K*(l.k === 'tail' && m.brake ? 1.7 : 1)*(.55 + .45*Math.max(0, nR[2]));
    halos += `<circle cx="${x}" cy="${y}" r="${f1(r)}" fill="url(#${hid[l.k]})" opacity="${l.k === 'tail' && !m.brake ? .55 : .95}"/>`; }
  const defs = '<defs><radialGradient id="hw"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset=".4" stop-color="#fff3a8" stop-opacity=".45"/><stop offset="1" stop-color="#fff3a8" stop-opacity="0"/></radialGradient><radialGradient id="hr"><stop offset="0" stop-color="#ff6a6a" stop-opacity=".95"/><stop offset=".45" stop-color="#ff2a2a" stop-opacity=".4"/><stop offset="1" stop-color="#ff2a2a" stop-opacity="0"/></radialGradient><radialGradient id="ha"><stop offset="0" stop-color="#ffd35a" stop-opacity=".95"/><stop offset=".45" stop-color="#ffb000" stop-opacity=".4"/><stop offset="1" stop-color="#ffb000" stop-opacity="0"/></radialGradient></defs>';
  return defs + `<g id="motor-matic" stroke="#14141a" stroke-width=".7" stroke-linejoin="round">${pre}<g id="motor-belakang">${pth(back)}</g></g>` + (rider || '') + `<g id="motor-depan" stroke="#14141a" stroke-width=".7" stroke-linejoin="round">${pth(front)}</g><g id="motor-cahaya">${halos}</g>`; }
/* posisi grip (layar) agar tangan pengendara memegang setir yang ikut berbelok */
function grips(m) { m = Object.assign({ by: 90, steer: 0 }, m); const bx = m.bx === undefined ? BX : m.bx, cb = Math.cos(m.by*D), sb = Math.sin(m.by*D), ps = -m.steer*D*.9, cs = Math.cos(ps), sn = Math.sin(ps), o = {};
  for (const [id, s] of [['L', -1], ['R', 1]]) { const p = [s*GR[0], GR[1], GR[2]], v = V.sub(p, B), d = V.dot(AX, v), cr = V.cross(AX, v), q = V.add(B, [v[0]*cs + cr[0]*sn + AX[0]*d*(1-cs), v[1]*cs + cr[1]*sn + AX[1]*d*(1-cs), v[2]*cs + cr[2]*sn + AX[2]*d*(1-cs)]);
    const qq = G(q); o[id] = [bx + qq[0]*cb + qq[2]*sb, BASE - qq[1]]; } return o; }
function attach(S, m) { const g_ = grips(Object.assign({ bx: BX + (S.x || 0) }, m)); S.mt = 1; S.gOn = 1; S.gLx = g_.L[0]; S.gLy = g_.L[1]; S.gRx = g_.R[0]; S.gRy = g_.R[1]; S.by = m.by; S.hy = m.by; return S; }
g.Motor = { render, grips, attach, consts: { K, ZT, WR, ZR, ZF, SEAT: 130*K, FOOT: 31*K, GR } }; if (typeof module !== 'undefined') module.exports = g.Motor; })(typeof window !== 'undefined' ? window : globalThis);
