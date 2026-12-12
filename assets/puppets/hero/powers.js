/* powers.js - 4 kekuatan super Karakter Rambut Orange (butuh puppet.js + poses.js).
   Semua fungsi MURNI terhadap waktu (tanpa Math.random): t yang sama = gambar yang sama.
   Pakai:  const F = Powers.frame('aura', t, {dir:1});  stage.innerHTML = F.svg;  label.textContent = F.phase;
   id: 'portal' | 'aura' | 'api' | 'flash'.  viewBox panggung: Powers.VB.  dir:-1 = cermin (menghadap kiri). */
(function (g) {
'use strict';
const req = (n, k) => (typeof module !== 'undefined' && typeof require === 'function' && !g[k]) ? require(n) : g[k];
const P = req('./puppet.js', 'Puppet'), Po = req('./poses.js', 'Poses');
const { R, HS, BASE, BL, LEG, HD } = P.consts, BX = 179, D = Math.PI / 180, sn = Math.sin, cs = Math.cos, PI = Math.PI;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), io = u => { u = cl(u); return u * u * (3 - 2 * u); }, eo = u => 1 - Math.pow(1 - cl(u), 3);
const ob = u => { u = cl(u) - 1; return 1 + 2.70158 * u ** 3 + 1.70158 * u ** 2; };
const f = n => Math.round(n * 10) / 10, fr = a => a - Math.floor(a);
const hs = (a, b = 0) => fr(sn(a * 127.1 + b * 311.7) * 43758.5453);
const nz = (i, t) => .5 + .27 * sn(i * 2.3 + t * 5.1) + .15 * sn(i * 5.7 - t * 7.9 + 1.3) + .08 * sn(i * 11.1 + t * 13.7 + 2.1);
const pts = p => 'M' + p.map(q => f(q[0]) + ' ' + f(q[1])).join('L');
const VB = '-380 -330 1260 920', SCX = 250;

/* ---------- pose & urutan ---------- */
const FACE = { lidL: .5, lidR: .5, lt: .35, sm: .1, op: 0, mw: 1 };
const mk = o => Object.assign(P.defaults(), FACE, o);
function seq(K, t) {
  if (t <= K[0][0]) return Object.assign({}, K[0][1]);
  for (let i = 0; i < K.length - 1; i++) { const [a, A] = K[i], [b, B] = K[i + 1]; if (t < b) return Po.mix(A, B, io((t - a) / (b - a))); }
  return Object.assign({}, K[K.length - 1][1]);
}
function geo(S) { const N = 24, s = 1 + S.sq, L = BL * s, legH = LEG * (1 + .5 * S.sq), bx = BX + S.x, hipY = BASE - S.jh - legH; let x = bx, y = hipY;
  for (let i = 1; i <= N; i++) { const t = i / N, am = (S.lean * (t - .5 / N) + S.bend * (t - .5 / N) ** 2) * D; x += L / N * sn(am); y -= L / N * cs(am); }
  const a = (S.lean + S.bend) * D, h = 1 + S.sq * .5; return { bx, hipY, x, y, a, h, hcx: x + HD * h * sn(a), hcy: y - HD * h * cs(a) }; }
function mouth(S) { const G = geo(S), yw = S.hy * D, pt = S.hp * D, X = 1, Y = 70, Z = Math.sqrt(R * R - X * X - Y * Y);
  const x = X * cs(yw) + Z * sn(yw), z = -X * sn(yw) + Z * cs(yw), y = Y * cs(pt) + z * sn(pt), an = (G.a / D + S.hr) * D, u = x * HS + 8 * Math.sign(S.hy) * (S.op > 1), v = y * HS - HD * G.h;
  return [G.x + u * cs(an) - v * sn(an), G.y + u * sn(an) + v * cs(an)]; }

/* ---------- bahan efek ---------- */
const DEFS = `<defs><filter id="pw-b1" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="16"/></filter><filter id="pw-b2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4.5"/></filter>
<filter id="pw-ylw"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 .88  0 0 0 0 .15  0 0 0 1 0"/></filter>
<radialGradient id="pw-pi"><stop offset="0" stop-color="#06000f"/><stop offset=".6" stop-color="#2b0a60"/><stop offset="1" stop-color="#7d30e6"/></radialGradient>
<radialGradient id="pw-ag" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#fffbd0" stop-opacity=".95"/><stop offset=".55" stop-color="#ffd83a" stop-opacity=".85"/><stop offset="1" stop-color="#ff9a00" stop-opacity=".75"/></radialGradient>
<clipPath id="pw-fl"><rect x="-2000" y="-2000" width="5000" height="2537"/></clipPath></defs>`;
function bolt(x0, y0, x1, y1, seed, t, n = 7, j = 16) { const q = Math.floor(t * 22), p = [[x0, y0]], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  for (let i = 1; i < n; i++) { const u = i / n, o = (hs(seed + i, q) - .5) * 2 * j; p.push([x0 + dx * u + nx * o, y0 + dy * u + ny * o]); } p.push([x1, y1]); return pts(p); }
const bolts = (ds, c1, c2, w = 7) => `<g filter="url(#pw-b2)" fill="none" stroke="${c1}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity=".9">${ds.map(d => `<path d="${d}"/>`).join('')}</g><g fill="none" stroke="${c2}" stroke-width="${f(w * .36)}" stroke-linecap="round" stroke-linejoin="round">${ds.map(d => `<path d="${d}"/>`).join('')}</g>`;
function bodyBolts(cx, cy, I, t, seed, c1, c2, rx = 75, ry = 235) { if (I <= .02) return ''; const ds = [], q = Math.floor(t * 11), n = Math.round(3 + 7 * cl(I, 0, 1.2));
  for (let i = 0; i < n; i++) { const a = hs(i + seed, q) * 2 * PI, o = 35 + hs(i, q + 9) * 85 * (.6 + .4 * I), x0 = cx + rx * cs(a), y0 = cy + ry * sn(a), x1 = cx + (rx + o) * cs(a), y1 = cy + (ry * .8 + o) * sn(a);
    ds.push(bolt(x0, y0, x1, y1, seed + i, t, 5, 13)); if (hs(i, q + 4) > .5) ds.push(bolt((x0 + x1) / 2, (y0 + y1) / 2, x1 + (hs(i, q + 5) - .5) * 90, y1 + (hs(i, q + 6) - .5) * 90, seed + i + 50, t, 4, 10)); }
  return bolts(ds, c1, c2, 9); }
function flame(cx, cy, rx, ry, t, amp, seed, N = 44) { const p = []; for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, tip = i % 2 === 0, n = nz(i * .7 + seed, t), up = .5 + .5 * Math.max(0, -sn(a)), r = tip ? 1 + amp * (.3 + n) * (.4 + .6 * up) : .96;
    p.push([cx + rx * r * cs(a), cy + ry * r * sn(a) - (tip ? amp * ry * .55 * n * up : 0)]); } return pts(p) + 'Z'; }
const mixHex = (a, b, w) => { const h = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * w).toString(16).padStart(2, '0')).join(''); };

/* ============================ 1. PORTAL UNGU ============================ */
const PX = 420, PCY = 245, PRX = 150, PRY = 335;
const portalK = [[0, mk({})], [.8, mk({})], [1.2, mk({ hRx: 150, hRy: -70, hRz: 75, lt: .7, hy: 18, px: .6 })], [1.7, mk({ hRx: 205, hRy: -150, hRz: 95, lt: .8, hy: 22, px: 1, lean: -3, sm: .3 })],
  [2.4, mk({ hRx: 160, hRy: -10, hRz: 90, hy: 30, px: 1, lidL: .75, lidR: .75, lt: .2, op: .3, sm: .2 })], [3.0, mk({ by: 90, hy: 90, lean: 4, lt: .5, sm: .2 })], [5.4, mk({ by: 90, hy: 90, lean: 4, lt: .5, sm: .2 })]];
function portalFx(t) { const o = ob((t - 1.2) / 1.1), c = io((t - 5.5) / .8), sx = Math.max(0, o) * (1 - c), sy = Math.max(0, o) * (1 - c * .55), A = sx > .01; if (!A) return { back: '', front: '' };
  const E = (s, k = 1) => `cx="${PX}" cy="${PCY}" rx="${f(PRX * sx * s)}" ry="${f(PRY * sy * s)}"`;
  const rim = j => { const p = []; for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * PI, jg = sn(a * 7 + t * 9) * .5 + sn(a * 13 - t * 14) * .3 + sn(a * 23 + t * 21) * .2, r = 1 + j * jg; p.push([PX + PRX * sx * r * cs(a), PCY + PRY * sy * r * sn(a)]); } return pts(p) + 'Z'; };
  let fl = '', fl2 = ''; for (let i = 0; i < 44; i++) { const a0 = i / 44 * 2 * PI, a1 = (i + 1) / 44 * 2 * PI, am = (a0 + a1) / 2, L = 24 + 70 * nz(i, t * 1.1) * (.7 + .3 * sn(t * 3 + i)), b = a => [PX + PRX * sx * cs(a), PCY + PRY * sy * sn(a)], tp = [PX + (PRX * sx + L) * cs(am), PCY + (PRY * sy + L) * sn(am)];
    fl += pts([b(a0), tp, b(a1)]) + 'Z'; fl2 += pts([b(a0 + .02), [PX + (PRX * sx + L * .55) * cs(am), PCY + (PRY * sy + L * .55) * sn(am)], b(a1 - .02)]) + 'Z'; }
  let sp = '', st = ''; for (let k = 0; k < 5; k++) { const p = []; for (let i = 0; i <= 30; i++) { const r = .04 + .96 * i / 30, an = k * 2 * PI / 5 + r * 3.6 - t * 3; p.push([PX + PRX * sx * r * cs(an), PCY + PRY * sy * r * sn(an)]); } sp += `<path d="${pts(p)}" fill="none" stroke="#c98cff" stroke-width="${6 - k % 2 * 3}" stroke-linecap="round" opacity=".55"/>`; }
  for (let i = 0; i < 34; i++) { const a = hs(i) * 2 * PI, r = Math.sqrt(hs(i, 1)), tw = .5 + .5 * sn(t * 6 + i * 3); st += `<circle cx="${f(PX + PRX * sx * r * cs(a))}" cy="${f(PCY + PRY * sy * r * sn(a))}" r="${f(1.2 + 2.4 * hs(i, 2))}" fill="#f4d9ff" opacity="${f(tw)}"/>`; }
  let sparks = ''; for (let i = 0; i < 34; i++) { const u = fr(t * .9 + i / 34), a = hs(i, 5) * 2 * PI + t * .4, s = 1.02 + .5 * u * (.4 + hs(i, 6)); sparks += `<circle cx="${f(PX + PRX * sx * s * cs(a))}" cy="${f(PCY + PRY * sy * s * sn(a) - u * 40)}" r="${f(4.5 * (1 - u))}" fill="${i % 3 ? '#e9b8ff' : '#fff'}" opacity="${f((1 - u) * .95)}"/>`; }
  const back = `<ellipse cx="${PX}" cy="${BASE + 8}" rx="${f(PRX * sx * 1.5)}" ry="26" fill="#9b4dff" opacity=".55" filter="url(#pw-b1)"/>
<ellipse ${E(1.35)} fill="#8a35ff" opacity=".5" filter="url(#pw-b1)"/><path d="${fl}" fill="#7a2cf0" opacity=".7" filter="url(#pw-b2)"/><path d="${fl}" fill="#a85bff" opacity=".8"/><path d="${fl2}" fill="#e2b5ff" opacity=".9"/>
<clipPath id="pw-pc"><ellipse ${E(1)}/></clipPath><ellipse ${E(1)} fill="url(#pw-pi)"/><g clip-path="url(#pw-pc)">${sp}${st}<ellipse ${E(.55)} fill="#000" opacity=".5" filter="url(#pw-b2)"/></g>
<path d="${rim(.05)}" fill="none" stroke="#6b1fd6" stroke-width="16" opacity=".8" filter="url(#pw-b2)"/><path d="${rim(.06)}" fill="none" stroke="#d9a6ff" stroke-width="8"/><path d="${rim(.04)}" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/>`;
  return { back, front: sparks + (t > 5.4 && t < 6.4 ? `<ellipse cx="${PX}" cy="${PCY}" rx="${f(40 * (1 - io((t - 5.4) / .5)) + 4)}" ry="${f(PRY * .8 * (1 - io((t - 5.5) / .7)))}" fill="#fff" opacity=".85" filter="url(#pw-b2)"/>` : '') }; }
function portal(t) { const S = seq(portalK, t), w = (t - 3) * 9; let hide = false;
  if (t > 1.0 && t < 2.2) { S.hRx += 32 * sn((t - 1) * 11); S.hRy += 42 * cs((t - 1) * 11); }
  if (t >= 3) { const u = cl((t - 3) / 2.4); S.x = -139 + 505 * io(Math.min(1, u * 1.15)) * 1 + 0 * u; S.feet = 1; S.fp = w; S.jh += 7 * Math.abs(sn(w)); S.hLz = 100 + 55 * sn(w); S.hRz = 100 - 55 * sn(w); S.hLy = 12 - 25 * sn(w); S.hRy = 12 + 25 * sn(w); }
  else S.x = -139;
  if (t > 5.6) hide = true; const F = portalFx(t);
  return { S, back: F.back, front: F.front, clipX: t > 1.0 ? PX : null, hide }; }

/* ============================ 2. AURA SUPER SAIYAN ============================ */
const aA = mk({ lt: .5, lidL: .5, lidR: .5, sm: 0, mw: .9 });
const aB = mk({ sq: -.13, lean: 6, hp: 10, lt: 1, lidL: .55, lidR: .55, sm: -.4, hLx: -128, hRx: 128, hLy: 42, hRy: 42, hLz: 70, hRz: 70, bLa: 14, bRa: 14 });
const aC = mk({ sq: -.22, lean: 11, bend: -4, hp: 15, lt: 1.1, lidL: .62, lidR: .62, sm: -.9, teeth: 1, op: .2, vein: .6, sweat: 1, hLx: -84, hRx: 84, hLy: 78, hRy: 78, hLz: 22, hRz: 22, bLa: 22, bRa: 22 });
const aD = mk({ sq: .07, lean: -11, hp: -20, lt: 1.3, lidL: 1, lidR: 1, es: .14, ps: .4, vein: 1, sm: 0, op: 2.4, mw: 1.8, teeth: 1, tongue: .3, mark: 'marah', shock: 1, hLx: -195, hRx: 195, hLy: 46, hRy: 46, hLz: 38, hRz: 38, bLa: 28, bRa: 28 });
const aE = mk({ sq: .03, lean: -4, hp: -8, lt: 1.1, lidL: .9, lidR: .9, es: .08, ps: .35, vein: 1, sm: -.6, op: .9, mw: 1.5, teeth: 1, hLx: -150, hRx: 150, hLy: 52, hRy: 52, hLz: 50, hRz: 50, bLa: 22, bRa: 22 });
const auraK = [[0, aA], [1, aA], [1.6, aB], [2.5, aB], [3.1, aC], [4.2, aC], [4.75, aD], [5.2, aD], [5.7, aE], [9.8, aE], [10.9, aA], [11, aA]];
function aura(t) { const S = seq(auraK, t), G0 = 5.0, k = eo((t - G0) / .55) * (1 - io((t - 10) / .8)), shk = t < 5 ? (t > 3.1 ? 3.5 * cl((t - 3.1) / 1.5) * 1 : t > 1.6 ? 1.2 : 0) : (t < 5.8 ? 4 * (1 - (t - 5) / .8) : 0);
  S.x += shk * sn(t * 61) ; S.hLy += shk * 2 * sn(t * 47); S.hRy += shk * 2 * sn(t * 53 + 1);
  if (t > 1.6 && t < 5.2) S.dust = cl((t - 1.6) / .8) * (t < 4.9 ? 1 : (5.2 - t) / .3) * (t > 3 ? 1 : .5); if (t > 5.5 && t < 10.3) S.dust = .6 * k;
  if (t < 4.75) S.mark = ''; if (t < 4.7 || t > 5.4) S.shock = 0; else S.shock = 1 - (t - 4.7) / .7;
  if (k > 0) { S.jh += k * (14 + 6 * sn(t * 2.3)); S.sq += .015 * sn(t * 3.1) * k; }
  const G = geo(S), cx = G.bx, cy = 235 - S.jh * .5; let back = '', front = '', bg = '';
  if (t > 1.6 && t < 5.4) { let peb = ''; const pk = cl((t - 2.2) / 2.5) * (t < 5 ? 1 : cl(1 - (t - 5) / .4)); for (let i = 0; i < 12; i++) { const u = fr(t * .5 + hs(i)), x = cx + (hs(i, 1) - .5) * 360, y = BASE - 8 - u * 150 * pk - 10, r = 4 + 7 * hs(i, 2);
    peb += `<path d="${pts([[x - r, y], [x - r * .3, y - r], [x + r, y - r * .4], [x + r * .5, y + r * .6]])}Z" fill="#555" stroke="#000" stroke-width="2" opacity="${f(pk * (1 - u * .5))}"/>`; } back += peb; }
  if (k > .01) { const rs = (m, a, sd, fill, ex) => `<path d="${flame(cx, cy, 124 * m * k, 258 * m * k, t, a, sd)}" ${fill} ${ex || ''}/>`;
    let w = '', st = ''; for (let i = 0; i < 4; i++) { const u = fr(t * .75 + i / 4 + .1), rx = 70 + u * 480 * k, ry = rx * .16; w += `<ellipse cx="${cx}" cy="${BASE + 6}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="#ffd83a" stroke-width="${f(7 * (1 - u))}" opacity="${f(.8 * (1 - u) * k)}"/>`; }
    for (let i = 0; i < 3; i++) { const u = fr(t * .6 + i / 3), p = []; for (let j = 0; j < 60; j++) { const a = j / 60 * 2 * PI, r = 1 + .06 * sn(a * 6 + t * 9 + i * 2) + .04 * sn(a * 11 - t * 13); p.push([cx + (135 + u * 190) * r * cs(a), cy + (290 + u * 150) * r * sn(a)]); }
      w += `<path d="${pts(p)}Z" fill="none" stroke="#ffe477" stroke-width="${f(6 * (1 - u))}" opacity="${f(.65 * (1 - u) * k)}"/>`; }
    for (let i = 0; i < 20; i++) { const sp = .5 + hs(i, 3), u = fr(t * sp * .9 + hs(i, 2)), x = cx + (hs(i) - .5) * 300, y = BASE - u * 620, L = 40 + 60 * hs(i, 4); st += `<path d="M${f(x)} ${f(y)}L${f(x)} ${f(y - L)}" stroke="#fff0a0" stroke-width="${f(2 + 2 * hs(i, 5))}" stroke-linecap="round" opacity="${f((1 - u) * .85 * k)}"/>`; }
    back += `<g clip-path="url(#pw-fl)"><ellipse cx="${cx}" cy="${BASE}" rx="${f(210 * k)}" ry="34" fill="#ffc400" opacity=".6" filter="url(#pw-b1)"/>${rs(1.28, .55, 1, 'fill="#ff9a00" opacity=".55"', 'filter="url(#pw-b2)"')}${rs(1.12, .42, 7, 'fill="#ffb800" opacity=".85"')}${rs(.96, .32, 13, 'fill="url(#pw-ag)"')}${rs(.74, .22, 21, 'fill="#fff6b8" opacity=".85"')}${w}${st}</g>`;
    front += bodyBolts(cx, cy, .9 * k, t, 7, '#ffe14d', '#fffbe0', 90, 250); bg = `<ellipse cx="${cx}" cy="${cy}" rx="${f(380 * k)}" ry="${f(330 * k)}" fill="#ffcc33" opacity="${f(.13 * k)}" filter="url(#pw-b1)"/>`; }
  if (t > 4.95 && t < 5.45) front += `<circle cx="${cx}" cy="${cy}" r="${f(900 * eo((t - 4.95) / .5))}" fill="#fff" opacity="${f(.9 * (1 - io((t - 4.95) / .5)))}"/>`;
  return { S, back, front, bg, hair: k, shake: shk * .6 }; }

/* ============================ 3. SEMBURAN API RAKSASA (Katon) ============================ */
const fS = mk({ lt: .4, sm: 0 }), fSeal = mk({ lt: .7, lidL: .38, lidR: .38, sm: -.1, mw: .9, hLx: -24, hRx: 24, hLy: -105, hRy: -105, hLz: 132, hRz: 132 });
const fIn = mk({ by: 90, hy: 90, lean: -6, hp: -10, lt: .8, lidL: .4, lidR: .4, sm: -.3, op: .6, mw: .5, sq: .04, hLx: -24, hRx: 24, hLy: -105, hRy: -105, hLz: 140, hRz: 140 });
const fHold = mk({ by: 90, hy: 90, lean: -14, hp: -17, lt: 1, lidL: .55, lidR: .55, sm: -.5, op: 0, mw: .6, vein: .6, sweat: .5, sq: .06, hLx: -40, hRx: 40, hLy: -50, hRy: -50, hLz: 80, hRz: 80 });
const fBlow = mk({ by: 90, hy: 90, lean: 20, hp: 5, lt: 1.1, lidL: 1, lidR: 1, es: .1, ps: .5, vein: 1, op: 2.4, mw: 1.5, teeth: .5, sq: .05, hLx: -100, hRx: 100, hLy: 20, hRy: 20, hLz: -70, hRz: -70 });
const fPant = mk({ by: 90, hy: 90, lean: -5, hp: 9, lt: .7, lidL: .45, lidR: .45, sm: -.2, op: .8, mw: 1.1, sweat: 1.5, sq: -.05 });
const fireK = [[0, fS], [.9, fS], [1.7, fSeal], [2.0, fSeal], [2.9, fIn], [3.4, fIn], [3.75, fHold], [3.95, fHold], [4.25, fBlow], [6.0, fBlow], [6.6, fPant], [7.9, fPant], [8.8, mk({ by: 0, hy: 0 })], [9, mk({})]];
const TB0 = 4.0, TB1 = 6.0;
function api(t) { const S = seq(fireK, t); if (t > 3 && t < 4) { S.x += .8 * sn(t * 40); S.hLy += 2 * sn(t * 33); } if (t >= 4 && t < 6.2) { S.x += -26 * eo((t - 4) / .3) * (1 - io((t - 6) / .6)) + 1.5 * sn(t * 50); S.hp += 1.5 * sn(t * 21); } if (t >= 6.6 && t < 8) S.sq += .02 * sn(t * 9);
  if (t > 1.6 && t < 3.9) S.mark = ''; const M = mouth(S); let back = '', front = '', bg = '', tint = '';
  const gi = t < 3.6 ? 0 : t < TB0 + .3 ? io((t - 3.6) / .7) : t < 7.2 ? 1 : cl(1 - (t - 7.2) / 1.3);
  if (gi > 0) tint = `<rect x="-380" y="-330" width="1260" height="920" fill="#ff6a00" opacity="${f(.13 * gi)}"/>`;
  if (t > 2.0 && t < 4.0) { let e = ''; for (let i = 0; i < 18; i++) { const u = fr(t * 1.6 + hs(i)), a = hs(i, 1) * 2 * PI, d = (1 - u) * (140 + 80 * hs(i, 2)); e += `<circle cx="${f(M[0] + 20 + cs(a) * d)}" cy="${f(M[1] + sn(a) * d * .8)}" r="${f(3 + 3 * u)}" fill="${i % 2 ? '#ffb000' : '#ff5a00'}" opacity="${f(u * cl((t - 2) / .5))}"/>`; } back += e; }
  if (t > 3.3 && t < 4.5) back += `<circle cx="${f(M[0] + 8)}" cy="${f(M[1])}" r="${f(28 * io((t - 3.3) / .7) * (t < 4.1 ? 1 : 1 + (t - 4.1) * 2))}" fill="#ff9a00" opacity=".85" filter="url(#pw-b2)"/>`;
  if (t > TB0) { const N = 80, rate = 40, LAY = [['#a81800', 1.18, 1], ['#ff4d00', 1, 1], ['#ff9d00', .76, 1], ['#ffd42a', .52, 1], ['#fff5c4', .27, 1]], bl = []; 
    for (let i = 0; i < N; i++) { const s = TB0 + i / rate, a = (t - s) / 1.55; if (a <= 0 || a >= 1 || s > TB1) continue; const wf = .55 + .45 * io((s - TB0) / .9), r = (36 + 300 * Math.pow(a, .66)) * wf;
      bl.push({ x: M[0] + 1000 * eo(a) * .92, y: M[1] - 48 * a * a + (hs(i) - .5) * r * .45 + sn(t * 9 + i) * r * .1, r, o: a < .78 ? 1 : (1 - a) / .22 }); }
    let fire = ''; for (const [c, m] of LAY) for (const b of bl) fire += `<ellipse cx="${f(b.x)}" cy="${f(b.y)}" rx="${f(b.r * m * 1.3)}" ry="${f(b.r * m)}" fill="${c}" opacity="${f(b.o)}"/>`;
    let em = ''; if (t < TB1 + 1.2) for (let i = 0; i < 50; i++) { const u = fr(t * 1.1 + hs(i)), x = M[0] + 40 + u * 1050, y = M[1] + (hs(i, 1) - .5) * 460 * u - u * 70; em += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + 4 * hs(i, 2))}" fill="#ffd040" opacity="${f((1 - u) * (t < TB1 ? 1 : cl(1 - (t - TB1) / 1.2)))}"/>`; }
    let sm = ''; for (let i = 0; i < 14; i++) { const u = cl((t - 4.6 - i * .12) / 3), x = M[0] + 160 + i * 55, y = M[1] - 20 - u * 150 - i * 4, r = 30 + u * 70; if (u > 0 && u < 1) sm += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#3a2f33" opacity="${f(.5 * Math.min(1, u * 5) * (1 - u))}"/>`; }
    back += sm; front += `<g filter="url(#pw-b2)" opacity=".5">${fire}</g>` + fire + em; }
  return { S, back, front, bg, tint, shake: t > TB0 + .2 && t < TB1 + .3 ? 3 * sn(t * 70) : 0 }; }

/* ============================ 4. GERAK CEPAT ala The Flash ============================ */
const XA = -230, XB = 380, XC = -60, SK = 28;
const xAt = t => t < 1.65 ? XA : t < 1.95 ? XA + (XB + SK - XA) * io((t - 1.65) / .3) : t < 2.6 ? XB + SK * (1 - eo((t - 1.95) / .65)) : t < 4.85 ? XB : t < 5.15 ? XB + (XC - SK - XB) * io((t - 4.85) / .3) : XC - SK * (1 - eo((t - 5.15) / .65));
const fl = d => ({
  stand: mk({ lt: .7, sm: .8, sk: 1, op: .2, mw: 1.2, lidL: .45, lidR: .45 }),
  crouch: mk({ by: 90 * d, hy: 90 * d, lean: 20 * d, sq: -.2, hp: 6, lt: 1, lidL: .55, lidR: .55, sm: .7, sk: 1, teeth: 1, hLx: -100, hRx: 100, hLy: 40, hRy: 40, hLz: -60, hRz: -60 }),
  run: mk({ by: 90 * d, hy: 90 * d, lean: 34 * d, sq: -.02, hp: 4, lt: 1, lidL: .6, lidR: .6, sm: .5, sk: .5, op: .3, teeth: 1, hLx: -100, hRx: 100, hLy: 20, hRy: 20, hLz: -140, hRz: -140, feet: 1 }),
  brake: mk({ by: 90 * d, hy: 90 * d, lean: -18 * d, sq: -.08, lt: .8, lidL: .55, lidR: .55, sm: .6, sk: 1, teeth: 1, hLx: -100, hRx: 100, hLy: -20, hRy: -20, hLz: 120, hRz: 120, dust: 1 }) });
const R1 = fl(1), L1 = fl(-1), flashK = [[0, R1.stand], [.8, R1.stand], [1.2, R1.crouch], [1.62, R1.crouch], [1.7, R1.run], [1.95, R1.run], [2.15, R1.brake], [2.7, R1.brake], [3.3, R1.stand], [4.1, R1.stand], [4.5, L1.crouch], [4.82, L1.crouch], [4.9, L1.run], [5.15, L1.run], [5.35, L1.brake], [5.9, L1.brake], [6.4, R1.stand], [7, R1.stand]];
const flashI = t => Math.max(t > .9 && t < 1.65 ? .35 + .65 * (t - .9) / .75 : 0, t >= 1.65 && t < 2.2 ? 1.25 : 0, t >= 2.2 && t < 3.6 ? 1.25 * (1 - (t - 2.2) / 1.4) : 0, t > 4.3 && t < 4.85 ? .35 + .65 * (t - 4.3) / .55 : 0, t >= 4.85 && t < 5.4 ? 1.25 : 0, t >= 5.4 && t < 6.8 ? 1.25 * (1 - (t - 5.4) / 1.4) : 0);
function flashS(t) { const S = seq(flashK, t); S.x = xAt(t); const dash = (t >= 1.62 && t < 2.2) || (t >= 4.82 && t < 5.4);
  if (dash) { const w = t * 32; S.fp = w; S.jh += 8 * Math.abs(cs(w)) * (t < 1.95 || (t >= 4.82 && t < 5.15) ? 1 : 0); S.hLy += 10 * sn(w); S.hRy -= 10 * sn(w); } else if ((t > 1.2 && t < 1.65) || (t > 4.5 && t < 4.85)) { S.x += 1.6 * sn(t * 55); S.sq += .01 * sn(t * 40); } return S; }
function flash(t) { const S = flashS(t), I = flashI(t), G = geo(S), cx = G.bx, cy = 245; let back = '', front = '', ghosts = '';
  const sp = Math.abs(xAt(t) - xAt(t - .06)) / .06, d = Math.sign(xAt(t) - xAt(t - .06)) || 1;
  if (sp > 250) { for (let k = 1; k <= 3; k++) { const Sk = flashS(t - .04 * k); ghosts += `<g opacity="${f(.5 - .13 * k)}" filter="url(#pw-ylw)">${P.svg(Sk, { uid: 'g' + k, noFloor: true })}</g>`; }
    const x0 = xAt(t - .16), h = 120; back += `<path d="M${f(x0)} ${PCY0(t)}L${f(cx)} ${PCY0(t) - h}L${f(cx)} ${PCY0(t) + h}Z" fill="#ffe14d" opacity=".55" filter="url(#pw-b2)"/><path d="M${f(x0)} ${PCY0(t)}L${f(cx)} ${PCY0(t) - h * .5}L${f(cx)} ${PCY0(t) + h * .5}Z" fill="#fffbe0" opacity=".9"/>`;
    let sl = ''; for (let i = 0; i < 9; i++) { const y = 70 + i * 52 + hs(i) * 20, L = 160 + hs(i, 1) * 260; sl += `<path d="M${f(cx - d * 60)} ${f(y)}L${f(cx - d * (60 + L))} ${f(y)}" stroke="#ffe14d" stroke-width="${f(3 + hs(i, 2) * 3)}" stroke-linecap="round" opacity=".7"/>`; } back += sl;
    let bolts2 = []; for (let i = 0; i < 6; i++) { const q = Math.floor(t * 22), y = 120 + hs(i, q) * 380, xa = cx - d * (hs(i, q + 1) * 380), ya = y; bolts2.push(bolt(xa, ya, xa - d * 140, ya + (hs(i, q + 2) - .5) * 160, i + 30, t, 6, 14)); } back += bolts(bolts2, '#ffd400', '#fff', 7); }
  if (I > .02) { back += `<ellipse cx="${cx}" cy="${cy}" rx="${f(120 + 40 * I)}" ry="${f(285)}" fill="#ffe600" opacity="${f(.34 * Math.min(1, I))}" filter="url(#pw-b1)"/>`; front += bodyBolts(cx, cy, I, t, 3, '#ffd400', '#fffde0', 80, 245);
    if (t > 1.9 && t < 2.5 || t > 5.1 && t < 5.7) { const q = Math.floor(t * 22); front += bolts([0, 1, 2, 3].map(i => bolt(cx + (hs(i, q) - .5) * 160, BASE, cx + (hs(i, q) - .5) * 400, BASE - 4, i + 70, t, 5, 10)), '#ffd400', '#fff', 6); } }
  return { S, back: ghosts ? back + ghosts : back, front, bg: '' }; }
const PCY0 = t => 240;

/* ============================ KEKUATAN BARU (v3): utilitas bersama ============================ */
const SH = 67, LAL = 196, D2 = Math.PI / 180;
const DEFS2 = `<filter id="pw-blu"><feColorMatrix type="matrix" values="0 0 0 0 .38  0 0 0 0 .6  0 0 0 0 1  0 0 0 1 0"/></filter>
<filter id="pw-opp"><feColorMatrix type="matrix" values=".33 .55 .11 0 .16  .25 .45 .09 0 .1  .42 .66 .14 0 .3  0 0 0 1 0"/></filter>
<filter id="pw-wht"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
<radialGradient id="pw-kb"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#d6f6ff"/><stop offset=".7" stop-color="#4cc8ff"/><stop offset="1" stop-color="#1c6dff" stop-opacity="0"/></radialGradient>
<linearGradient id="pw-bm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c7bff" stop-opacity="0"/><stop offset=".22" stop-color="#2aa4ff"/><stop offset=".5" stop-color="#e8fbff"/><stop offset=".78" stop-color="#2aa4ff"/><stop offset="1" stop-color="#1c7bff" stop-opacity="0"/></linearGradient>
<radialGradient id="pw-sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8fe3ff" stop-opacity=".05"/><stop offset=".72" stop-color="#6cc8ff" stop-opacity=".13"/><stop offset=".92" stop-color="#7fdcff" stop-opacity=".42"/><stop offset="1" stop-color="#e6fbff" stop-opacity=".85"/></radialGradient>
<linearGradient id="pw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f86e8"/><stop offset=".55" stop-color="#7cc4fb"/><stop offset="1" stop-color="#d6eeff"/></linearGradient>
<linearGradient id="pw-rk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9a49a"/><stop offset=".55" stop-color="#6f6b66"/><stop offset="1" stop-color="#3f3c3a"/></linearGradient>`;
const D_ = Math.PI / 180, rotC = (S, p) => { if (!S.fr) return p; const bx = BX + S.x, hipY = BASE - S.jh - LEG * (1 + .5 * S.sq), cx = bx, cy = hipY - BL * .42, a = S.fr * D_, c = cs(a), s_ = sn(a), x = p[0] - cx, y = p[1] - cy; return [cx + x * c - y * s_, cy + x * s_ + y * c]; };
/* posisi dada (titik bahu) sesuai mesin */
function chest(S) { const N = 24, s = 1 + S.sq, L = BL * s, legH = LEG * (1 + .5 * S.sq), bx = BX + S.x, hipY = BASE - S.jh - legH; let x = bx, y = hipY, a = 0;
  for (let i = 1; i <= 22; i++) { const t = i / N, am = (S.lean * (t - .5 / N) + S.bend * (t - .5 / N) ** 2) * D_; x += L / N * sn(am); y -= L / N * cs(am); a = (S.lean * t + S.bend * t * t) * D_; } return { x, y, a, bx, hipY }; }
/* posisi telapak tangan di layar. id: 'L' | 'R' */
function hpos(S, id) { const sg = id === 'L' ? -1 : 1, by = S.by * D_, cb = cs(by), sb = sn(by), wk = 1 / Math.sqrt(1 + S.sq), C = chest(S), u = sg * SH * .97 * cb * wk, Sx = C.x + cs(C.a) * u, Sy = C.y + sn(C.a) * u;
  const [X, Y, Z] = id === 'L' ? [S.hLx, S.hLy, S.hLz] : [S.hRx, S.hRy, S.hRz], Ze = (Z - 100) * 1.2 + 24, sx = X * cb + Ze * sb; let H = [C.x + sx, C.y + (Y < 12 ? (Y - 12) * 1.4 : (Y - 12)) + 185];
  const vx = H[0] - Sx, vy = H[1] - Sy, dd = Math.hypot(vx, vy); if (dd > LAL) H = [Sx + vx / dd * LAL, Sy + vy / dd * LAL]; return rotC(S, H); }
/* posisi pergelangan kaki di layar */
function fpos(S, id) { const sg = id === 'L' ? -1 : 1, by = S.by * D_, cb = cs(by), sb = sn(by), wk = 1 / Math.sqrt(1 + S.sq), bx = BX + S.x, hipY = BASE - S.jh - LEG * (1 + .5 * S.sq), ox = sg < 0 ? S.fLx : S.fRx, oy = sg < 0 ? S.fLy : S.fRy,
    A = [bx + sg * 26 * cb * wk + sg * 2 * sb, hipY - 6]; let FX = bx + sg * 28 * cb + sg * 2 * sb + ox, FY = BASE - S.jh * .8 + oy; const Ln = (LEG - 6) * 1.012, vx = FX - A[0], vy = FY - 12 - A[1], dd = Math.hypot(vx, vy) || 1;
  if ((ox || oy) && dd > Ln) { FX = A[0] + vx / dd * Ln; FY = A[1] + vy / dd * Ln + 12; } return rotC(S, [FX, FY]); }
/* kebalikan: ingin telapak tangan di (dx,dy) dari dada pada sudut badan 'by' -> [X,Y,Z] */
function hnd(by, dx, dy, sg, lat = 40) { const b = by * D_, cb = cs(b), sb = sn(b); let X, Ze; if (Math.abs(sb) < .25) { Ze = 0; X = dx / (cb || 1); } else { X = sg * lat; Ze = (dx - X * cb) / sb; }
  return [X, dy - 185 < 0 ? 12 + (dy - 185) / 1.4 : 12 + (dy - 185), (Ze - 24) / 1.2 + 100]; }
const armsP = (by, L, R, lL = 40, lR = 40) => { const l = hnd(by, L[0], L[1], -1, lL), r = hnd(by, R[0], R[1], 1, lR); return { hLx: l[0], hLy: l[1], hLz: l[2], hRx: r[0], hRy: r[1], hRz: r[2] }; };
/* rangkai keyframe (ms) dari beberapa gerakan: tiap gerakan {d, k:[[t,state]...], x? } */
const gid = (a) => a;
const pebble = (x, y, r, rot, seed, op = 1, glow = 0) => { const n = 7, p = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + hs(seed, i) * .5 + rot * D_, rr = r * (.72 + .5 * hs(seed, i + 9)); p.push([x + cs(a) * rr, y + sn(a) * rr * .85]); }
  return `<path d="${pts(p)}Z" fill="${glow > 0 ? mixHex('#706c70', '#c8f0ff', cl(glow)) : '#6e6a6e'}" stroke="#000" stroke-width="2.2" stroke-linejoin="round" opacity="${f(op)}"/>`; };
const burst = (x, y, u, Rr, c1 = '#fff', c2 = '#ffd54a') => { if (u <= 0 || u >= 1) return ''; const k = eo(u) * Rr, o = 1 - u * u, p1 = [], p2 = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI + .2, rr = (i % 2 ? .42 : 1) * k * (.82 + .3 * hs(i, 3)); p1.push([x + cs(a) * rr, y + sn(a) * rr]); p2.push([x + cs(a) * rr * .55, y + sn(a) * rr * .55]); }
  return `<g opacity="${f(o)}"><path d="${pts(p1)}Z" fill="${c2}"/><path d="${pts(p2)}Z" fill="${c1}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(k * 1.05)}" fill="none" stroke="${c1}" stroke-width="${f(5 * (1 - u))}" opacity=".7"/></g>`; };
const puffs = (x, y, u, spread, n = 8, col = '#d7c8ae', sz = 34) => { if (u <= 0 || u >= 1) return ''; let o = ''; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2, px = x + a * spread * eo(u) + (hs(i, 4) - .5) * 20, py = y - 10 - 34 * u * (.5 + hs(i, 5)) - Math.abs(a) * 6, r = sz * (.5 + .7 * hs(i, 6)) * (.5 + .8 * u);
  o += `<circle cx="${f(px)}" cy="${f(py)}" r="${f(r)}" fill="${col}" opacity="${f(.75 * (1 - u) * (1 - u * .3))}"/>`; } return o; };
const crack = (cx, cy, rx, ry, k, seed, n = 11, w = 3.2, col = '#1c1612') => { if (k <= 0) return ''; let o = ''; for (let i = 0; i < n; i++) { const a0 = i / n * 2 * PI + hs(seed, i) * .5, L = (.45 + .55 * hs(seed + 1, i)) * k, p = [[cx, cy]]; let a = a0;
    for (let j = 1; j <= 6; j++) { a += (hs(seed + 2, i * 7 + j) - .5) * .7; const r = L * j / 6; p.push([cx + cs(a) * rx * r, cy + sn(a) * ry * r]); }
    o += `<path d="${pts(p)}" fill="none" stroke="${col}" stroke-width="${f(w * (1 - .5 * L))}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (hs(seed + 3, i) > .45 && L > .5) { const q = p[3], b = [q, [q[0] + cs(a0 + 1) * rx * .22 * k, q[1] + sn(a0 + 1) * ry * .22 * k], [q[0] + cs(a0 + .6) * rx * .34 * k, q[1] + sn(a0 + .6) * ry * .34 * k]]; o += `<path d="${pts(b)}" fill="none" stroke="${col}" stroke-width="${f(w * .55)}" stroke-linecap="round"/>`; } } return o; };
const speedL = (cx, cy, d, n, len, t, col = '#fff', w = 3, spread = 260) => { let o = ''; for (let i = 0; i < n; i++) { const y = cy + (hs(i, 7) - .5) * spread, L = len * (.4 + hs(i, 8)), x0 = cx - d * (hs(i, 9) * len * .6); o += `<path d="M${f(x0)} ${f(y)}L${f(x0 - d * L)} ${f(y)}" stroke="${col}" stroke-width="${f(w * (.5 + hs(i, 10)))}" stroke-linecap="round" opacity="${f(.35 + .5 * hs(i, 11))}"/>`; } return o; };

/* ============================ 5. BERTARUNG TANGAN KOSONG (gaya Sasuke) ============================
   Pustaka gerakan (MOVES) yang bisa dirangkai: Powers.rangkai(['siaga','dash','jab',...]) -> id kekuatan baru.
   Tiap gerakan = keyframe pose (detik relatif) + titik pukulan ('hit'). Semua murni terhadap waktu. */
const CF = { lt: 1, lidL: .55, lidR: .55, sm: -.35, mw: .9, op: 0 };
const cmb = o => mk(Object.assign({}, CF, { by: 90, hy: 90 }, o));
const G1 = cmb({ sq: -.14, lean: 7, hp: 3, fLx: 50, fRx: -48, ...armsP(90, [100, -34], [58, -6]) });
const G2 = cmb({ sq: -.17, lean: 9, hp: 4, fLx: 54, fRx: -52, ...armsP(90, [92, -26], [50, 0]) });
const HIT = { kind: 'ringan' };
const MOVES = {
  siaga: { d: .9, k: [[0, G1], [.45, G2], [.9, G1]] },
  dash: { d: .42, dx: 215, run: 1, k: [[0, G1], [.07, cmb({ sq: -.2, lean: 22, x: 0, ...armsP(90, [-70, 40], [-80, 20]) })], [.3, cmb({ sq: -.06, lean: 34, x: 170, feet: 1, ...armsP(80, [-150, -20], [-160, -40]) })], [.42, cmb({ sq: -.16, lean: 6, x: 215, dust: 1, fLx: 60, fRx: -50, ...armsP(90, [90, -30], [50, 0]) })]] },
  jab: { d: .34, k: [[0, G1], [.07, cmb({ sq: -.14, lean: 3, by: 100, ...armsP(100, [62, -22], [46, -4]), fLx: 50, fRx: -48 })], [.14, cmb({ sq: -.13, lean: 15, by: 80, x: 18, hp: 4, ...armsP(80, [200, -12], [30, 6]), fLx: 62, fRx: -48 })], [.22, cmb({ sq: -.13, lean: 15, by: 80, x: 18, ...armsP(80, [200, -12], [30, 6]), fLx: 62, fRx: -48 })], [.34, G1]], hits: [{ u: .14, hand: 'L', kind: 'ringan' }] },
  cross: { d: .4, k: [[0, G1], [.09, cmb({ sq: -.16, lean: 3, by: 108, ...armsP(108, [75, -26], [24, 4]), fLx: 50, fRx: -52 })], [.18, cmb({ sq: -.13, lean: 20, by: 66, x: 34, hp: 5, ...armsP(66, [38, 12], [205, -10]), fLx: 70, fRx: -56 })], [.29, cmb({ sq: -.13, lean: 20, by: 66, x: 34, ...armsP(66, [38, 12], [205, -10]), fLx: 70, fRx: -56 })], [.4, G1]], hits: [{ u: .18, hand: 'R', kind: 'keras' }] },
  tendang_tinggi: { d: .85, k: [[0, G1], [.16, cmb({ sq: -.1, lean: 3, by: 100, x: 14, ...armsP(100, [70, -40], [30, -10]), fLx: 52, fLy: -165, fRx: -30 })], [.32, cmb({ sq: -.05, lean: -20, by: 112, hp: -6, x: 56, ...armsP(110, [-70, -105], [-100, -20]), fLx: 190, fLy: -300, fRx: -30 })], [.46, cmb({ sq: -.05, lean: -20, by: 112, hp: -6, x: 56, ...armsP(110, [-70, -105], [-100, -20]), fLx: 190, fLy: -300, fRx: -30 })], [.64, cmb({ sq: -.1, lean: 2, by: 100, x: 30, ...armsP(100, [70, -40], [30, -10]), fLx: 52, fLy: -165, fRx: -30 })], [.85, cmb({ sq: -.14, lean: 7, hp: 3, x: 30, fLx: 50, fRx: -48, ...armsP(90, [100, -34], [58, -6]) })]], dx: 30, hits: [{ u: .34, foot: 'L', kind: 'tendang' }] },
  uppercut: { d: .78, k: [[0, G1], [.13, cmb({ sq: -.3, lean: 12, by: 96, x: 6, ...armsP(96, [66, 126], [30, 60]), fLx: 56, fRx: -52 })], [.28, cmb({ sq: .05, lean: -10, jh: 34, by: 84, x: 42, hp: -8, ...armsP(84, [135, -150], [-20, 40]), fLx: 60, fLy: -30, fRx: -30 })], [.44, cmb({ sq: .03, lean: -9, jh: 22, by: 84, x: 42, hp: -8, ...armsP(84, [135, -150], [-20, 40]), fLx: 60, fLy: -30, fRx: -30 })], [.78, cmb({ sq: -.14, lean: 7, hp: 3, x: 42, fLx: 50, fRx: -48, ...armsP(90, [100, -34], [58, -6]) })]], dx: 42, hits: [{ u: .28, hand: 'L', kind: 'angkat' }] },
  salto_tendang: { d: 1.3, dx: 235, k: [[0, G1], [.13, cmb({ sq: -.32, lean: 20, by: 92, ...armsP(92, [-60, 80], [-70, 70]), fLx: 40, fRx: -40 })], [.27, cmb({ sq: .12, lean: 4, jh: 70, x: 40, by: 90, hp: -6, ...armsP(90, [70, -175], [60, -170]), fLx: 14, fLy: -40, fRx: -14, fRy: -40 })],
      [.46, cmb({ sq: -.26, lean: 0, jh: 215, x: 100, fr: 150, by: 90, ...armsP(90, [30, 70], [30, 60]), fLx: 40, fLy: -110, fRx: 20, fRy: -110 })], [.66, cmb({ sq: -.26, lean: 0, jh: 220, x: 165, fr: 290, by: 90, ...armsP(90, [30, 70], [30, 60]), fLx: 40, fLy: -110, fRx: 20, fRy: -110 })],
      [.82, cmb({ sq: .06, lean: -6, jh: 150, x: 205, fr: 345, by: 90, ...armsP(90, [80, -120], [-30, -150]), fLx: 30, fLy: -330, fRx: -20, fRy: -20 })], [.92, cmb({ sq: .02, lean: 6, jh: 70, x: 235, fr: 360, by: 90, hp: 6, ...armsP(90, [95, -95], [-60, 20]), fLx: 135, fLy: -60, fRx: -20, fRy: -10 })],
      [1.06, cmb({ sq: -.3, lean: 16, jh: 0, x: 235, by: 90, dust: 1, ...armsP(90, [100, 70], [60, 80]), fLx: 70, fRx: -44 })], [1.3, G1]], hits: [{ u: .92, foot: 'L', kind: 'banting' }] },
  salto_mundur: { d: 1.0, dx: -250, k: [[0, G1], [.12, cmb({ sq: -.32, lean: -6, by: 92, ...armsP(92, [-60, 90], [-50, 80]), fLx: 40, fRx: -40 })], [.26, cmb({ sq: .12, lean: -8, jh: 80, x: -35, hp: 6, ...armsP(90, [-40, -170], [-50, -165]), fLx: 10, fLy: -30, fRx: -10, fRy: -30 })],
      [.44, cmb({ sq: -.26, jh: 210, x: -110, fr: -140, ...armsP(90, [30, 70], [30, 60]), fLx: 30, fLy: -110, fRx: 10, fRy: -110 })], [.62, cmb({ sq: -.26, jh: 210, x: -185, fr: -290, ...armsP(90, [30, 70], [30, 60]), fLx: 30, fLy: -110, fRx: 10, fRy: -110 })],
      [.78, cmb({ sq: .05, jh: 110, x: -235, fr: -352, ...armsP(90, [90, -60], [60, -80]), fLx: 40, fLy: -30, fRx: -30, fRy: -20 })], [.88, cmb({ sq: -.3, lean: 14, jh: 0, x: -250, fr: -360, dust: 1, ...armsP(90, [100, 70], [60, 80]), fLx: 60, fRx: -44 })], [1.0, G1]] },
  tendang_sapu: { d: .75, k: [[0, G1], [.14, cmb({ sq: -.4, lean: 14, by: 96, ...armsP(96, [70, 175], [-30, 150]), fLx: 30, fRx: -60 })], [.3, cmb({ sq: -.4, lean: 10, by: 100, ...armsP(100, [20, 190], [-40, 150]), fLx: 175, fLy: -14, fRx: -70 })], [.46, cmb({ sq: -.4, lean: 10, by: 100, ...armsP(100, [20, 190], [-40, 150]), fLx: 175, fLy: -14, fRx: -70 })], [.75, G1]], hits: [{ u: .3, foot: 'L', kind: 'keras' }] }
};
/* rangkai gerakan -> keyframe global + daftar pukulan */
function rangkai(names, x0 = -270) { const K = [], hits = []; let T = 0, X = x0;
  names.forEach((nm, i) => { const m = MOVES[nm]; if (!m) throw new Error('gerakan tidak dikenal: ' + nm);
    m.k.forEach(([u, S], j) => { if (i > 0 && j === 0) return; const s2 = Object.assign({}, S); s2.x = X + (S.x || 0); K.push([T + u, s2]); if (Math.abs(S.fr || 0) >= 359) { const s3 = Object.assign({}, s2, { fr: 0 }); K.push([T + u, s3]); } });
    (m.hits || []).forEach(h => hits.push(Object.assign({ t: T + h.u, m: nm }, h))); X += (m.dx || 0); T += m.d; });
  return { K, hits, T, tags: names.map((n, i) => n) }; }
const DEFCOMBO = ['siaga', 'dash', 'jab', 'cross', 'tendang_tinggi', 'uppercut', 'salto_tendang', 'salto_mundur', 'siaga'];
function makeTarung(names, opt = {}) { const R_ = rangkai(names, opt.x0 == null ? -270 : opt.x0), K = R_.K, OX = opt.oppX == null ? 200 : opt.oppX, T = R_.T + .5;
  const hero = t => { const S = seq(K, t); const mv = names.length ? 1 : 0; let acc = 0, run = 0;
    // gerak dash: kaki berlari
    let tt = 0; names.forEach(n => { const m = MOVES[n]; if (m.run && t > tt && t < tt + m.d) run = 1; tt += m.d; }); if (run) { S.feet = 1; S.fp = t * 40; S.jh += 6 * Math.abs(sn(t * 40)); }
    if (S.fr === 0 && S.jh === 0 && !S.feet) { S.hLy += 2.5 * sn(t * 4); S.hRy += 2.5 * sn(t * 4 + 1); S.sq += .008 * sn(t * 5); } S.ft = t; return S; };
  // ---- reaksi lawan ----
  const opp = t => { let x = OX, jh = 0, fr = 0, lean = 0, flinch = 0, ty = 0, down = 0, hp = 0, air = 0, ko = 0;
    R_.hits.forEach(h => { const u = t - h.t; if (u < 0) return; const kb = { ringan: 6, keras: 14, tendang: 22, angkat: 22, banting: 10 }[h.kind] || 10; x += kb * eo(u / .16);
      if (h.kind === 'angkat') { const k = cl(u / 1.0); if (k < 1) { jh += 250 * sn(PI * k); fr += 360 * io(k); air = 1; x += 36 * io(k); } else x += 36; }
      else if (h.kind === 'banting') { const k = cl(u / .22); down = 1; fr += 92 * eo(k); ty += 232 * io(cl(u / .28)); x += 26 * eo(k); jh += 60 * sn(PI * cl(u / .22)) * (u < .22 ? 1 : 0); ko = 1; }
      else flinch += Math.exp(-u * 8) * (h.kind === 'ringan' ? .6 : 1); });
    const S = mk(Object.assign({}, CF, { by: -90, hy: -90, sq: -.1, lean: -4, lidL: .5, lidR: .5, lt: .6, sm: -.2, fLx: -34, fRx: 30, ...armsP(-90, [-70, -20], [-44, 2]) }));
    S.x = x; S.jh = jh; S.fr = fr; S.ft = t;
    if (flinch > .02) { S.lean += flinch * 12; S.hp += flinch * -10; S.hy += flinch * 14; S.lidL = S.lidR = .3; S.op = .8; S.mw = 1; S.sq += flinch * .05; Object.assign(S, armsP(-90, [-40 + flinch * 25, -30], [-20, -4])); }
    if (air) { S.op = 1.4; S.lidL = S.lidR = 1; S.es = .1; Object.assign(S, armsP(-90, [60, -80], [40, -90])); }
    if (down) { S.lidL = S.lidR = 0; S.etype = 1; S.op = .3; S.sm = -.5; S.sweat = 0; Object.assign(S, armsP(-90, [20, 60], [30, 40])); }
    if (!down && !air && flinch < .02 && t > R_.T - 1.4 && ko) { }
    S.fLx = down || air ? 0 : S.fLx; S.fRx = down || air ? 0 : S.fRx; return { S, ty, down, x }; };
  const fn = (t) => { const S = hero(t), O = opt.lawan === false ? null : opp(t); let back = '', front = '', ghosts = '';
    const dashing = names.some((n, i) => { let tt = 0; for (let j = 0; j < i; j++) tt += MOVES[names[j]].d; return (MOVES[n].run || /salto|mundur/.test(n)) && t > tt && t < tt + MOVES[n].d + .1; });
    if (dashing) for (let k = 1; k <= 4; k++) { const Sk = hero(Math.max(0, t - .045 * k)); ghosts += `<g opacity="${f(.42 - .08 * k)}" filter="url(#pw-blu)">${P.svg(Sk, { uid: 'g' + k, noFloor: true })}</g>`; }
    if (O) back += `<g transform="translate(0 ${f(O.ty)})" filter="url(#pw-opp)">${P.svg(O.S, { uid: 'o' })}</g>`;
    back += ghosts;
    // efek pukulan
    let shake = 0; R_.hits.forEach((h, i) => { const u = (t - h.t) / .32; if (t - h.t > -.02 && t - h.t < .6) { const Sh = hero(h.t), p = h.hand ? hpos(Sh, h.hand) : fpos(Sh, h.foot), big = h.kind === 'banting' ? 1.5 : h.kind === 'ringan' ? .75 : 1;
        front += burst(p[0] + 8, p[1], u, 68 * big, '#fff', h.kind === 'ringan' ? '#ffe27a' : '#ff9d3a'); if (h.kind !== 'ringan') front += burst(p[0] + 10, p[1], (t - h.t) / .5 - .1, 100 * big, '#fff5c4', '#ff6a2a');
        if (t - h.t > 0 && t - h.t < .16) { shake = Math.max(shake, (5 + 5 * big) * (1 - (t - h.t) / .16)); front += `<g opacity="${f(1 - (t - h.t) / .16)}"><path d="M${f(p[0] - 40)} ${f(p[1] - 30)}L${f(p[0] + 90)} ${f(p[1] + 5)}M${f(p[0] - 20)} ${f(p[1] + 40)}L${f(p[0] + 100)} ${f(p[1] - 30)}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></g>`; }
        if (h.kind === 'banting') { const gx = O.x, k_ = cl((t - h.t) / .5); back += crack(gx, BASE + 20, 190, 26, eo(k_), 41, 10, 3.4) + puffs(gx - 20, BASE + 10, (t - h.t) / 1.2, 210, 9, '#d7c8ae', 38); } } });
    // debu pendaratan & dash
    let tt = 0; names.forEach(n => { const m = MOVES[n]; if (/salto|mundur|dash/.test(n)) { const te = tt + m.d * (n === 'dash' ? 1 : .88) , Sx = hero(te); const u = (t - te) / .6; if (u > 0 && u < 1) back += puffs(Sx.x + 179 + (n === 'dash' ? 20 : 0), BASE + 6, u, 120, 7, '#d7c8ae', 28); } tt += m.d; });
    return { S, back, front, shake }; };
  return { fn, T: Math.round(T * 10) / 10, hits: R_.hits, K }; }
function tarungPhase(names) { let t = 0; const L = { siaga: 'Siaga', dash: 'Menerjang cepat', jab: 'Jab', cross: 'Pukulan lurus', tendang_tinggi: 'Tendangan putar', uppercut: 'Uppercut', salto_tendang: 'Salto + tendangan kapak', salto_mundur: 'Salto mundur', tendang_sapu: 'Sapu kaki' }; const o = []; names.forEach((n, i) => { o.push([Math.round(t * 100) / 100, (i + 1) + '. ' + (L[n] || n)]); t += MOVES[n].d; }); return o; }
const TARUNG = makeTarung(DEFCOMBO);
const tarung = (t) => TARUNG.fn(t);

/* ============================ 6. KAMEHAMEHA ============================
   ancang-ancang (ka-me) -> kumpul tenaga (ha-me) -> hentak (HAAA!) -> semburan. Kerikil di tanah melayang saat tenaga terkumpul,
   lalu terhempas gelombang kejut beam. */
const KFACE = { lt: 1, lidL: .62, lidR: .62, sm: -.4, mw: 1, op: 0 };
const km = o => mk(Object.assign({}, KFACE, { by: 72, hy: 72 }, o));
const kStand = km({ by: 85, hy: 85, lt: .4, lidL: .5, lidR: .5, sm: .1 });
const kKa = km({ sq: -.16, lean: 2, hp: 2, fLx: 62, fRx: -62, vein: .2, ...armsP(72, [-92, 52], [-76, 64], 30, 50) });
const kMe = km({ sq: -.2, lean: -5, hp: 1, fLx: 68, fRx: -68, lt: 1.15, lidL: .7, lidR: .7, op: .25, mw: 1.1, teeth: .6, vein: .6, sweat: .5, ...armsP(72, [-112, 46], [-96, 60], 30, 50) });
const kPre = km({ sq: -.22, lean: -11, hp: -3, fLx: 70, fRx: -70, lt: 1.2, lidL: .78, lidR: .78, op: .5, mw: 1.2, teeth: 1, vein: 1, sweat: 1, ...armsP(72, [-128, 42], [-112, 56], 30, 50) });
const kThrust = km({ sq: -.1, lean: 22, by: 94, hy: 90, hp: 4, x: 22, fLx: 72, fRx: -72, lt: 1.3, lidL: 1, lidR: 1, es: .1, ps: .5, op: 2.3, mw: 1.7, teeth: 1, vein: 1, ...armsP(94, [185, -6], [178, 2], 30, 36) });
const kHold = km({ sq: -.08, lean: 16, by: 94, hy: 90, hp: 3, x: 36, fLx: 78, fRx: -78, lt: 1.3, lidL: 1, lidR: 1, es: .1, ps: .45, op: 2.1, mw: 1.7, teeth: 1, vein: 1, sweat: .6, ...armsP(94, [185, -6], [178, 2], 30, 36) });
const kEnd = km({ by: 88, hy: 88, sq: -.05, lean: -6, hp: 12, lt: .5, lidL: .4, lidR: .4, sm: -.2, op: .9, mw: 1.1, sweat: 1.4, hLy: 40, hRy: 40 });
const kameK = [[0, kStand], [.9, kStand], [1.4, kKa], [2.5, kKa], [3.2, kMe], [3.55, kPre], [3.8, kPre], [4.0, kThrust], [4.25, kHold], [6.7, kHold], [7.5, Object.assign({}, kHold, { lean: 8, op: 1.2, sq: -.07 })], [8.2, kEnd], [9.3, kEnd], [10, kStand]];
const KT = 10, BT0 = 4.0, BT1 = 7.0, MUZ_X = 1500;
function kameS(t) { const S = seq(kameK, t); S.ft = t; const charge = cl((t - 1.1) / 2.3) * (t < 3.95 ? 1 : 0), fire = t >= BT0 && t < BT1 + .5;
  if (t > 1.2 && t < 3.95) { const a = .6 + 2.2 * charge; S.x += a * sn(t * 47); S.hLy += a * sn(t * 39); S.hRy += a * sn(t * 43 + 1); S.sq += .006 * charge * sn(t * 31); S.dust = cl((t - 1.6) / .8) * .5 + .4 * charge; S.wy = -26 * charge; S.wf = 1; }
  if (t >= 3.95 && t < 7.4) { const k = ob((t - 3.95) / .35) * (1 - io((t - 6.9) / .6)); S.x += -64 * k * (t < 6.9 ? 1 : 1 - io((t - 6.9) / .6)); S.x += 2.6 * sn(t * 61) * k; S.hRy += 2 * sn(t * 53) * k; S.wx = -90 * k; S.wy = 8 * k; S.wf = 1; S.dust = k; S.shock = 0; }
  if (t >= 7.4 && t < 8.2) S.dust = 1 - (t - 7.4) / .8;
  return S; }
// kerikil di tanah (posisi relatif ke bx = 179 + x)
const NP = 20, PEB = [...Array(NP)].map((_, i) => { const rel = -330 + i * 56 + (hs(i, 20) - .5) * 34; return { rel, y0: BASE + 14 + hs(i, 21) * 46, r: 9 + hs(i, 22) * 13, seed: i * 3 + 5 }; });
function pebState(i, t, bx0, ox) { const p = PEB[i], x0 = bx0 + p.rel, hh = hs(i, 23); let x = x0, y = p.y0, rot = hs(i, 24) * 360, glow = 0, fly = false, op = 1;
  const lev = cl((t - (1.3 + hh * .7)) / 1.4) * (t < 4 ? 1 : 0) * (28 + 100 * hs(i, 25)) * (Math.abs(p.rel) < 420 ? 1 : .35);
  const tl = p.rel > 40 ? BT0 + .02 + Math.max(0, (x0 - ox)) / MUZ_X * .5 + hs(i, 26) * .08 : BT0 + .06 + hs(i, 26) * .1;
  if (t < tl) { y = p.y0 - lev - (lev > 4 ? 6 * sn(t * 3 + i) : 0); x = x0 + (lev > 4 ? 5 * sn(t * 2.3 + i * 2) : 0); rot += lev * 2 + (lev > 4 ? 20 * sn(t * 2 + i) : 0); glow = lev > 4 ? Math.min(.45, lev / 200) : 0; }
  else { const u = t - tl, front = p.rel > 40, vx = front ? 380 + 560 * hs(i, 27) : -(90 + 220 * hs(i, 27)), vy = -(front ? 240 + 420 * hs(i, 28) : 120 + 220 * hs(i, 28)), y0l = p.y0 - lev;
    x = x0 + vx * u; y = y0l + vy * u + 520 * u * u; rot += (front ? 900 : 300) * u * (hs(i, 29) > .5 ? 1 : -1); glow = Math.max(0, 1 - u * 1.2) * (front ? 1 : .4); fly = true;
    if (y > p.y0) { y = p.y0; if (!front || u > 1.6) { op = 1; rot = rot; x = x0 + vx * Math.min(u, (-vy + Math.sqrt(vy * vy + 4 * 520 * (y0l - p.y0 + .001))) / 1040 || u); } } }
  return { x, y, rot, glow, op, r: p.r * (1 + (t < tl ? .0 : 0)), seed: p.seed }; }
function kame(t) { const S = kameS(t); const G = geo(S), cx = G.bx, hL = hpos(S, 'L'), hR = hpos(S, 'R'), hm = [(hL[0] + hR[0]) / 2, (hL[1] + hR[1]) / 2], bx0 = 179; let back = '', front = '', over = '', bg = '';
  const ox = hm[0] + 6, oy = hm[1];
  // --- kerikil ---
  let pb = ''; for (let i = 0; i < NP; i++) { const q = pebState(i, t, bx0 + 0, ox); if (q.x > 960 || q.x < -460) continue; if (q.glow > .05 && t >= BT0) pb += `<ellipse cx="${f(q.x)}" cy="${f(q.y)}" rx="${f(q.r * 2.4)}" ry="${f(q.r * 1.8)}" fill="#6fd0ff" opacity="${f(.45 * q.glow)}" filter="url(#pw-b2)"/>`;
    pb += pebble(q.x, q.y, q.r, q.rot, q.seed, q.op, q.glow); }
  back += pb;
  // --- tanah retak di bawah kaki saat tenaga terkumpul ---
  { const ck = eo((t - 1.5) / 1.8) * (t < 8 ? 1 : 1 - io((t - 8) / 1.5)); if (ck > .02) back += crack(cx, BASE + 24, 230, 30, ck, 77, 12, 3.6) + `<ellipse cx="${f(cx)}" cy="${BASE + 24}" rx="${f(110 * ck)}" ry="${f(13 * ck)}" fill="#0d0a08" opacity="${f(.28 * ck)}"/>`; }
  // --- aura biru + petir saat mengumpulkan tenaga ---
  const ch = cl((t - 1.2) / 1.6) * (t < 4.1 ? 1 : cl(1 - (t - 4.1) / .7)) + (t >= 4.1 && t < 7 ? .55 * (1 - io((t - 6.4) / .6)) : 0);
  if (ch > .02) { const cy = 235; back = `<ellipse cx="${f(cx)}" cy="${f(BASE)}" rx="${f(150 * ch)}" ry="24" fill="#28a0ff" opacity="${f(.45 * ch)}" filter="url(#pw-b1)"/><g clip-path="url(#pw-fl)"><path d="${flame(cx, cy, 112 * ch, 232 * ch, t, .4, 3)}" fill="#1f7bff" opacity="${f(.34 * ch)}" filter="url(#pw-b2)"/><path d="${flame(cx, cy, 92 * ch, 215 * ch, t, .3, 9)}" fill="#52c3ff" opacity="${f(.4 * ch)}"/></g>` + back;
    let st = ''; for (let i = 0; i < 12; i++) { const u = fr(t * .8 + hs(i, 31)), x = cx + (hs(i, 32) - .5) * 260, y = BASE - u * 520, L = 36 + 50 * hs(i, 33); st += `<path d="M${f(x)} ${f(y)}L${f(x)} ${f(y - L)}" stroke="#c6f0ff" stroke-width="${f(2 + 2 * hs(i, 34))}" stroke-linecap="round" opacity="${f((1 - u) * .8 * ch)}"/>`; } back += st; front += bodyBolts(cx, cy, .55 * ch, t, 11, '#38b6ff', '#ffffff', 85, 240); }
  // --- bola energi di tangan ---
  const rb = t < 1.4 ? 0 : t < 3.95 ? (8 + 62 * io((t - 1.4) / 2.2) + 7 * sn(t * 22) * io((t - 2) / 1.5)) : t < 4.35 ? 78 + 40 * eo((t - 3.95) / .3) : 0;
  if (rb > 2) { const bxp = t < 3.95 ? hm[0] - 4 : ox, byp = hm[1]; let sw = '', cv = ''; for (let i = 0; i < 4; i++) { const a0 = t * 7 + i * PI / 2; sw += `<path d="${pts([...Array(12)].map((_, j) => { const r = rb * (.25 + .7 * j / 11), a = a0 + j * .28; return [bxp + r * cs(a), byp + r * sn(a) * .95]; }))}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`; }
    if (t < 3.95) for (let i = 0; i < 16; i++) { const u = fr(t * 1.1 + hs(i, 41)), a = hs(i, 42) * 2 * PI, d0 = (1 - u) * (240 + 110 * hs(i, 43)) + rb * .9, L = 38; cv += `<path d="M${f(bxp + d0 * cs(a))} ${f(byp + d0 * sn(a))}L${f(bxp + (d0 - L) * cs(a))} ${f(byp + (d0 - L) * sn(a))}" stroke="#bfeaff" stroke-width="3" stroke-linecap="round" opacity="${f(u * .9)}"/>`; }
    front += `<circle cx="${f(bxp)}" cy="${f(byp)}" r="${f(rb * 1.9)}" fill="#2a8cff" opacity=".38" filter="url(#pw-b1)"/><circle cx="${f(bxp)}" cy="${f(byp)}" r="${f(rb * 1.25)}" fill="url(#pw-kb)"/><circle cx="${f(bxp)}" cy="${f(byp)}" r="${f(rb * .72)}" fill="#fff" opacity=".95"/>${sw}${cv}`; }
  // --- beam ---
  if (t >= BT0 - .02 && t < BT1 + 1) { const k = ob((t - BT0) / .38) * (1 - io((t - 6.7) / .75)); if (k > .06) { const N = 70, xe = 1000, W = x => k * (62 + 64 * (1 - Math.exp(-(x - ox) / 260))) * (1 + .055 * sn((x - ox) * .03 - t * 38) + .035 * sn((x - ox) * .071 - t * 57 + 1)), xs = []; for (let i = 0; i <= N; i++) xs.push(ox + (xe - ox) * i / N);
      const poly = m => pts(xs.map(x => [x, oy - W(x) * m])) + 'L' + xs.slice().reverse().map(x => f(x) + ' ' + f(oy + W(x) * m)).join('L') + 'Z';
      let bands = ''; for (let i = 0; i < 7; i++) { const yy = (i - 3) * .27; bands += `<path d="${pts(xs.map(x => [x, oy + W(x) * yy * (1 + .1 * sn(x * .02 + i))]))}" fill="none" stroke="#fff" stroke-width="${f(5 * k)}" stroke-linecap="round" stroke-dasharray="${f(110 + i * 14)} ${f(210 - i * 8)}" stroke-dashoffset="${f(-((t * (900 + i * 90)) % 4000))}" opacity=".55"/>`; }
      let sparks = ''; for (let i = 0; i < 34; i++) { const u = fr(t * 1.3 + hs(i, 51)), x = ox + 30 + u * (xe - ox), y = oy + (hs(i, 52) - .5) * W(x) * 2.9 * (.5 + u * .6) - u * 20, r = 2.5 + 4 * hs(i, 53); sparks += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${i % 3 ? '#bfeaff' : '#fff'}" opacity="${f((1 - u) * .9 * k)}"/>`; }
      front += `<g clip-path="url(#pw-bmc)"><path d="${poly(1.55)}" fill="#1c6dff" opacity="${f(.42 * k)}" filter="url(#pw-b1)"/><path d="${poly(1.18)}" fill="#1f8bff" opacity=".78"/><path d="${poly(.9)}" fill="#47c0ff"/><path d="${poly(.62)}" fill="#c4f0ff"/><path d="${poly(.34)}" fill="#fff"/>${bands}${sparks}</g>`
        + `<circle cx="${f(ox)}" cy="${f(oy)}" r="${f(118 * k * (1 + .06 * sn(t * 50)))}" fill="url(#pw-kb)"/><circle cx="${f(ox)}" cy="${f(oy)}" r="${f(62 * k)}" fill="#fff"/>`;
      front = `<clipPath id="pw-bmc"><rect x="-600" y="-400" width="2000" height="1200"/></clipPath>` + front;
      // gelombang kejut & debu di tanah di bawah beam
      const sx = ox + (xe - ox) * Math.min(1, (t - BT0) / .5); if (t < BT1 + .6) back += `<ellipse cx="${f((ox + sx) / 2)}" cy="${BASE + 26}" rx="${f(Math.max(1, (sx - ox) / 2))}" ry="${f(22 * k)}" fill="#bfe9ff" opacity="${f(.38 * k)}" filter="url(#pw-b2)"/><path d="M${f(ox)} ${BASE + 20}L${f(sx)} ${BASE + 20}" stroke="#e8fbff" stroke-width="${f(5 * k)}" opacity="${f(.7 * k)}" stroke-linecap="round" stroke-dasharray="40 24"/>`;
      for (let i = 0; i < 14; i++) { const xx = ox + 60 + i * 62, ti = BT0 + (xx - ox) / MUZ_X * .6; back += puffs(xx, BASE + 30, (t - ti) / 1.3, 60, 4, '#cdbfa7', 30); }
      // goresan hangus di tanah
      if (t > BT0 + .3) back += `<path d="M${f(ox - 30)} ${BASE + 24}L${f(sx)} ${BASE + 24}" stroke="#14100e" stroke-width="${f(16 * cl(1 - (t - 7.2) / 2))}" stroke-linecap="round" opacity=".35"/>`;
      if (t > BT0 && t < BT0 + .22) over = `<rect x="-380" y="-330" width="1260" height="920" fill="#dff6ff" opacity="${f(.55 * (1 - (t - BT0) / .22))}"/>`; } }
  // asap/uap di akhir
  if (t > 7.1 && t < 9) { let sm = ''; for (let i = 0; i < 8; i++) { const u = fr((t - 7.1) * .35 + i / 8), x = hm[0] + 30 + i * 6 + 14 * sn(i + t * 2), y = hm[1] - u * 130; sm += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(10 + 24 * u)}" fill="#e6f4ff" opacity="${f((1 - u) * .35 * cl((9 - t) / .8))}"/>`; } front += sm; }
  return { S, back, front, over, bg, shake: t > BT0 && t < BT1 ? 2.4 * (1 - io((t - 6.6) / .5)) + 1.2 * sn(t * 70) : (t > 2.8 && t < BT0 ? 1.4 * cl((t - 2.8) / 1) : 0), hair: 0 }; }

/* ============================ 7. ANGKAT & LEMPAR BATU RAKSASA ============================
   menunduk (ambil sesuatu di tanah) -> batu raksasa muncul dari tanah, diangkat -> ancang-ancang -> dilempar -> menghantam & hancur */
const RK = 176, TREL = 4.62, TF = .55, TSWB = 5.3;   // TSWB = detik pergantian adegan ke batu yang melesat
const bm = o => mk(Object.assign({}, { lt: .9, lidL: .55, lidR: .55, sm: -.2, mw: 1, op: 0, by: 85, hy: 85 }, o));
const bStand = bm({ lt: .4, lidL: .5, lidR: .5, sm: .1 });
const bCrouch = bm({ sq: -.34, lean: 50, bend: 10, hp: 12, fLx: 70, fRx: -70, ...armsP(85, [95, 200], [75, 200], 30, 50) });
const bGrip = bm({ sq: -.36, lean: 54, bend: 10, hp: 14, fLx: 74, fRx: -74, lt: 1.1, lidL: .62, lidR: .62, sm: -.4, teeth: .5, vein: .5, sweat: .4, ...armsP(85, [98, 205], [78, 205], 30, 50) });
const bLift = bm({ sq: -.28, lean: 26, bend: 4, hp: 6, fLx: 74, fRx: -74, lt: 1.2, lidL: .7, lidR: .7, sm: -.5, teeth: 1, vein: .9, sweat: 1, op: .2, ...armsP(85, [75, 105], [55, 105], 30, 50) });
const bUp = bm({ sq: -.04, lean: -2, hp: -10, fLx: 66, fRx: -66, lt: 1.25, lidL: .8, lidR: .8, sm: -.5, op: .3, teeth: 1, vein: 1, sweat: 1.4, ...armsP(85, [28, -190], [8, -190], 30, 50) });
const bWind = bm({ sq: -.14, lean: -26, bend: -4, hp: -6, by: 62, hy: 66, x: -14, fLx: 96, fRx: -80, lt: 1.3, lidL: .9, lidR: .9, sm: -.5, op: .3, teeth: 1, vein: 1, sweat: 1.4, ...armsP(62, [-92, -135], [-110, -122], 30, 50) });
const bWindMax = bm({ sq: -.18, lean: -34, bend: -6, hp: -8, by: 52, hy: 60, x: -26, fLx: 104, fRx: -86, lt: 1.35, lidL: .95, lidR: .95, sm: -.5, op: .5, teeth: 1, vein: 1, sweat: 1.4, ...armsP(52, [-118, -128], [-136, -116], 30, 50) });
const bThrow = bm({ sq: -.06, lean: 34, hp: 6, by: 104, hy: 96, x: 46, fLx: 96, fRx: -66, lt: 1.4, lidL: 1, lidR: 1, es: .1, ps: .5, op: 2.2, mw: 1.6, teeth: 1, vein: 1, ...armsP(104, [190, -112], [176, -96], 30, 50) });
const bFollow = bm({ sq: -.1, lean: 30, hp: 8, by: 100, hy: 94, x: 52, fLx: 104, fRx: -66, lt: 1.2, lidL: .8, lidR: .8, es: .05, op: 1.3, mw: 1.3, teeth: .6, vein: .8, sweat: .8, ...armsP(100, [196, -50], [178, -40], 30, 50) });
const bEnd = bm({ sq: -.06, lean: 8, hp: 10, x: 40, lt: .6, lidL: .45, lidR: .45, sm: -.2, op: .9, mw: 1.1, sweat: 1.4, hLy: 30, hRy: 30 });
const batuK = [[0, bStand], [.7, bStand], [1.25, bCrouch], [1.7, bGrip], [2.45, bLift], [3.2, bUp], [3.75, Object.assign({}, bUp, { sq: -.07 })], [4.2, bWind], [4.46, bWindMax], [TREL, bThrow], [4.85, bFollow], [5.8, bFollow], [6.8, bEnd], [7.8, Object.assign({}, bEnd, { x: 0, sq: 0, lean: 0, hp: 0, sweat: 0 })], [8.4, bStand]];
const BT = 9.6;
function batuS(t) { const S = seq(batuK, t); S.ft = t;
  if (t > 1.2 && t < 3.9) { const a = t < 1.7 ? .5 : 1.6; S.x += a * sn(t * 53) * (t > 1.7 ? 1 : .5); S.hLy += a * 1.5 * sn(t * 41); S.hRy += a * 1.5 * sn(t * 47 + 1); }
  if (t > 3.2 && t < 4.1) { S.x += 2.4 * sn(t * 61); S.sq += .01 * sn(t * 37); }
  if (t > 1.7 && t < 3.3) S.dust = .7; if (t > TREL && t < TREL + 1.0) S.dust = 1 - (t - TREL); if (t > TREL - .3 && t < TREL + .3) { S.wx = -40 * io((t - TREL + .3) / .3); S.wf = 1; }
  return S; }
/* batu: poligon tak beraturan + faset + retakan */
const rockPoly = (r, seed, n = 14) => [...Array(n)].map((_, i) => { const a = i / n * 2 * PI + (hs(seed, i) - .5) * .25, rr = r * (.78 + .34 * hs(seed + 1, i)); return [cs(a) * rr * 1.06, sn(a) * rr * .96]; });
function rock(cx, cy, r, rot, seed, extra = '') { const P0 = rockPoly(r, seed), c = cs(rot * D_), s_ = sn(rot * D_), T = p => [cx + p[0] * c - p[1] * s_, cy + p[0] * s_ + p[1] * c], P = P0.map(T), n = P0.length;
  let fa = ''; for (let i = 0; i < n; i += 2) { const a = P0[i], b = P0[(i + 1) % n], d = P0[(i + 2) % n], m = [(a[0] + d[0]) * .18, (a[1] + d[1]) * .18], tone = i % 4 === 0 ? 'rgba(255,255,255,.17)' : i % 4 === 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.07)'; fa += `<path d="${pts([T(a), T(b), T(d), T(m)])}Z" fill="${tone}"/>`; }
  const hl = pts([T([-r * .62, -r * .42]), T([-r * .3, -r * .74]), T([r * .22, -r * .66]), T([-r * .1, -r * .3])]), sh = pts([T([r * .2, r * .3]), T([r * .74, r * .1]), T([r * .62, r * .62]), T([-r * .05, r * .8])]);
  let ck = ''; for (let k = 0; k < 4; k++) { let q = [hs(seed + 7, k) * r * .9 - r * .45, hs(seed + 8, k) * r * .7 - r * .35]; const pp = [T(q)]; for (let j = 0; j < 4; j++) { q = [q[0] + (hs(seed + 9, k * 5 + j) - .4) * r * .3, q[1] + (hs(seed + 10, k * 5 + j) - .3) * r * .28]; pp.push(T(q)); } ck += `<path d="${pts(pp)}" fill="none" stroke="#1f1d1c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>`; }
  return `<g><path d="${pts(P)}Z" fill="url(#pw-rk)" stroke="#000" stroke-width="5" stroke-linejoin="round"/>${fa}<path d="${hl}Z" fill="#fff" opacity=".13"/><path d="${sh}Z" fill="#000" opacity=".2"/>${ck}${extra}<path d="${pts(P)}Z" fill="none" stroke="#000" stroke-width="5" stroke-linejoin="round"/></g>`; }
const chunk = (x, y, r, rot, seed, op = 1) => { const n = 6, p = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + hs(seed, i) * .6 + rot * D_, rr = r * (.6 + .6 * hs(seed + 2, i)); p.push([x + cs(a) * rr, y + sn(a) * rr * .85]); } return `<path d="${pts(p)}Z" fill="#76726c" stroke="#000" stroke-width="2.6" stroke-linejoin="round" opacity="${f(op)}"/>`; };
/* adegan 2: kamera pindah ke batu yang melesat; awan & garis kecepatan melesat ke kiri ("wuz wuz") */
function batuRock(t) { const S = batuS(Math.min(t, TSWB)), t2 = t - TSWB, acc = t > 8.3 ? io((t - 8.3) / .9) : 0, sp = 1.1 + 1.3 * acc; let bg, back = '', front = '', over = '';
  const sky = `<rect x="-380" y="-330" width="1260" height="920" fill="url(#pw-sky)"/><circle cx="-60" cy="-190" r="150" fill="#fff6c8" opacity=".5" filter="url(#pw-b1)"/><circle cx="-60" cy="-190" r="46" fill="#fffbe6"/>`; bg = '';
  for (let i = 0; i < 9; i++) bg += cloudG(wrapX(i * 260 + hs(i, 241) * 120, 420 * sp, t), -40 + hs(i, 242) * 520, .55 + .2 * hs(i, 243), 1.6, i + 600, .8);
  for (let i = 0; i < 8; i++) bg += cloudG(wrapX(i * 290 + hs(i, 251) * 150, 1150 * sp, t), -120 + hs(i, 252) * 640, .9 + .35 * hs(i, 253), 3.6, i + 700, .85);
  for (let i = 0; i < 5; i++) back += `<g filter="url(#pw-b2)" opacity=".7">${cloudG(wrapX(i * 520 + hs(i, 261) * 200, 3100 * sp, t, 2800, -900), -150 + hs(i, 262) * 700, 1.5 + .5 * hs(i, 263), 8.5, i + 800, .7)}</g>`;
  const x = 300 + 760 * acc * acc + (-640 * (1 - ob(t2 / .4))) + 10 * sn(t * 2.3), y = 190 + 16 * sn(t * 3.1) - 40 * acc, rot = 640 * t2 + 120;
  // serpihan batu yang terlepas & terseret di belakang
  for (let i = 0; i < 18; i++) { const u = fr(t * 1.6 + hs(i, 271)), cxp = x - 130 - u * 950, cyp = y + (hs(i, 272) - .5) * 330 * (.35 + u), r = 6 + 12 * hs(i, 273); back += chunk(cxp, cyp, r, u * 500 * (hs(i, 274) - .5), i + 90, cl(1 - u * 1.05)); }
  // garis kecepatan di sekitar batu
  for (let i = 0; i < 14; i++) { const yy = y + (i - 6.5) * 34 + (hs(i, 281) - .5) * 18, L = 260 + 520 * hs(i, 282), x0 = x - RK * (.9 + .3 * hs(i, 283)); back += `<path d="M${f(x0)} ${f(yy)}L${f(x0 - L)} ${f(yy)}" stroke="#fff" stroke-width="${f(3 + 4 * hs(i, 284))}" stroke-linecap="round" opacity="${f(.45 + .4 * hs(i, 285))}"/>`; }
  for (let i = 0; i < 26; i++) { const L = 340 + 760 * hs(i, 291), v = 3600 * sp * (.8 + .4 * hs(i, 292)), xx = wrapX(i * 130 + hs(i, 293) * 100, v, t, 2400, -700), yy = -300 + hs(i, 294) * 880; front += `<path d="M${f(xx)} ${f(yy)}L${f(xx + L)} ${f(yy)}" stroke="#fff" stroke-width="${f(2 + 3 * hs(i, 295))}" stroke-linecap="round" opacity="${f(.22 + .25 * hs(i, 296))}"/>`; }
  // kerucut kejut & riak udara di depan batu
  const tipx = x + RK * 1.05, cone = (k, op) => `<path d="M${f(tipx + 50 * k)} ${f(y)}Q${f(tipx - 70 * k)} ${f(y - 90 * k)} ${f(tipx - 300 * k)} ${f(y - 200 * k)}L${f(tipx - 300 * k)} ${f(y + 200 * k)}Q${f(tipx - 70 * k)} ${f(y + 90 * k)} ${f(tipx + 50 * k)} ${f(y)}Z" fill="#fff" opacity="${f(op)}"/>`;
  back += `<ellipse cx="${f(x + RK * .5)}" cy="${f(y)}" rx="${f(RK * 1.5)}" ry="${f(RK * 1.1)}" fill="#fff" opacity=".28" filter="url(#pw-b1)"/>${cone(1.1, .16)}${cone(.75, .2)}`;
  back += rock(x, y, RK, rot, 7);
  front += `<ellipse cx="${f(tipx + 8)}" cy="${f(y)}" rx="${f(22 + 10 * sn(t * 40))}" ry="${f(96 + 16 * sn(t * 31))}" fill="none" stroke="#fff" stroke-width="6" opacity=".75"/><ellipse cx="${f(tipx - 40)}" cy="${f(y)}" rx="${f(30 + 8 * sn(t * 33))}" ry="${f(130 + 14 * sn(t * 27))}" fill="none" stroke="#fff" stroke-width="3" opacity=".45"/>`;
  { const per = .5 / sp, u = fr(t / per); if (u < .33) front += `<g opacity="${f(.32 * sn(PI * u / .33))}" filter="url(#pw-b2)">${cloudG(1000 - u / .33 * 2300, 90 + 420 * hs(Math.floor(t / per), 301), 2.2, 10, 900, 1)}</g>`; }
  if (t2 < .45) over = `<rect x="-380" y="-330" width="1260" height="920" fill="#fff" opacity="${f(.9 * (1 - t2 / .45))}"/>`;
  return { S, hide: true, bg, sky, back, front, over, shake: 3 + 3 * acc, hair: 0 }; }

function batu(t) { if (t >= TSWB) return batuRock(t); const S = batuS(t), G = geo(S), cx = G.bx, hL = hpos(S, 'L'), hR = hpos(S, 'R'), hm = [(hL[0] + hR[0]) / 2, (hL[1] + hR[1]) / 2], EX = 179 + 98; let back = '', front = '', over = '';
  // posisi batu: muncul dari tanah -> mengikuti tangan -> dilempar
  const eP = [EX, BASE + 175], hold = [hm[0] + (t > 3.9 ? -26 * io((t - 3.9) / .5) : 0), hm[1] - RK * (t < 3.9 ? .58 : .5)], w = io((t - 1.78) / 1.35); let rc = [eP[0] + (hold[0] - eP[0]) * w, eP[1] + (hold[1] - eP[1]) * w], rot = 0, rVis = t >= 1.7 && t < TSWB, flying = false;
  if (t >= TREL) { const Sr = batuS(TREL), hl = hpos(Sr, 'L'), hr = hpos(Sr, 'R'), r0 = [(hl[0] + hr[0]) / 2 + 40, (hl[1] + hr[1]) / 2 - RK * .5], u = (t - TREL) / TF; flying = true; rc = [r0[0] + (1560 - r0[0]) * Math.pow(u, 1.45), r0[1] - 150 * u - 40 * sn(PI * u)]; rot = 760 * (t - TREL); }
  else rot = t > 1.7 ? 6 * sn(t * 1.7) + (t > 3.3 ? 3 * sn(t * 37) : 0) : 0;
  const ex = EX;
  // lubang bekas batu + retakan
  const ck = eo((t - 1.4) / .9) * (t < 8 ? 1 : 1 - io((t - 8) / .4));
  if (ck > .02) back += `<ellipse cx="${ex}" cy="${BASE + 30}" rx="${f(150 * ck)}" ry="${f(22 * ck)}" fill="#0b0807" opacity="${f(t >= 1.7 ? .8 : .4 * ck)}"/>` + crack(ex, BASE + 30, 260, 34, ck, 55, 13, 3.6) + (t > 1.5 && t < 3.1 ? `<ellipse cx="${ex}" cy="${BASE + 30}" rx="${f(150 * ck)}" ry="${f(20 * ck)}" fill="none" stroke="#ffd37a" stroke-width="3" opacity="${f(.6 * (1 - io((t - 1.5) / 1.6)))}"/>` : '');
  // batu
  if (rVis) { const clip = t < 3.0 ? `clip-path="url(#pw-grk)"` : '';
    let dirt = ''; if (t < 3.4) for (let i = 0; i < 12; i++) { const a = PI * (.1 + .8 * hs(i, 61)), dx = cs(a) * RK * .9, dy = sn(a) * RK * .85; dirt += `<ellipse cx="${f(rc[0] + dx * .9)}" cy="${f(rc[1] + dy * .85)}" rx="${f(14 + 12 * hs(i, 62))}" ry="${f(9 + 7 * hs(i, 63))}" fill="#4d3b27" stroke="#2a1f14" stroke-width="2" opacity="${f(1 - io((t - 2.2) / 1.1))}"/>`; }
    const body = flying ? (() => { let tr = ''; for (let k = 4; k >= 1; k--) { const tu = Math.max(0, t - .028 * k - TREL) / TF, r0 = rc; const pp = [rc[0] - (rc[0] - (rc[0] - 70 * k)) , rc[1]]; tr += `<g opacity="${f(.2 - .04 * k)}" filter="url(#pw-wht)">${rock(rc[0] - 62 * k, rc[1] + 8 * k * (1 - tu), RK, rot - 40 * k, 7)}</g>`; } return tr + rock(rc[0], rc[1], RK, rot, 7); })() : rock(rc[0], rc[1], RK, rot, 7, dirt);
    back += `<defs><clipPath id="pw-grk"><rect x="-2000" y="-2000" width="5000" height="${2000 + BASE + 28}"/></clipPath></defs><g ${clip}>${body}</g>`;
    if (flying) { let sl = ''; for (let i = 0; i < 8; i++) { const y = rc[1] + (i - 3.5) * 36 + (hs(i, 71) - .5) * 20, L = 160 + 220 * hs(i, 72); sl += `<path d="M${f(rc[0] - RK * 1.1)} ${f(y)}L${f(rc[0] - RK * 1.1 - L)} ${f(y)}" stroke="#fff" stroke-width="${f(3 + 3 * hs(i, 73))}" stroke-linecap="round" opacity=".6"/>`; } back += sl; } }
  // serpihan tanah saat batu muncul
  if (t > 1.7 && t < 3.6) { let ch = ''; for (let i = 0; i < 16; i++) { const u = t - 1.72 - hs(i, 81) * .3; if (u < 0) continue; const vx = (hs(i, 82) - .5) * 520, vy = 380 + 420 * hs(i, 83), x = ex + vx * u, y = BASE + 24 - vy * u + 1100 * u * u; if (y > BASE + 60) continue; ch += chunk(x, y, 7 + 9 * hs(i, 84), u * 500 * (hs(i, 85) - .5), i + 30, 1); } front += ch + puffs(ex - 40, BASE + 30, (t - 1.7) / 1.5, 220, 9, '#cdbfa7', 38) + puffs(ex + 60, BASE + 30, (t - 1.9) / 1.4, 190, 7, '#b9a98e', 32); }
  // ancang-ancang: garis tenaga & tanah retak di kaki
  if (t > 3.9 && t < TREL) front += `<path d="M${f(cx - 150)} ${BASE + 6}L${f(cx - 60)} ${BASE + 6}M${f(cx - 170)} ${BASE - 40}L${f(cx - 80)} ${BASE - 40}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>`;
  // lemparan: gelombang & debu pijakan
  if (t >= TREL - .05 && t < TREL + .7) { const u = (t - TREL) / .7; front += `<ellipse cx="${f(cx + 20)}" cy="${BASE + 8}" rx="${f(40 + 230 * eo(u))}" ry="${f(8 + 28 * eo(u))}" fill="none" stroke="#fff" stroke-width="${f(5 * (1 - u))}" opacity="${f(.6 * (1 - u))}"/>` + puffs(cx - 40, BASE + 16, u, 190, 8, '#cdbfa7', 34) + crack(cx + 10, BASE + 26, 190, 26, eo(u * 2.5), 91, 9, 3.4); }
  // transisi ke adegan batu: garis radial + kilatan putih
  { const k1 = io((t - 4.98) / .2), k2 = 1 - io((t - 5.3) / .22); if (t > 4.98) { let rl = ''; for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI + hs(i, 231) * .1, r0 = 130 + 90 * hs(i, 232); rl += `<path d="M${f(250 + r0 * cs(a))} ${f(200 + r0 * sn(a))}L${f(250 + 900 * cs(a))} ${f(200 + 900 * sn(a))}" stroke="#fff" stroke-width="${f(5 + 8 * hs(i, 233))}" opacity="${f(.9 * k1)}"/>`; }
      over = `<g opacity="${f(Math.min(k1, k2))}">${rl}</g><rect x="-380" y="-330" width="1260" height="920" fill="#fff" opacity="${f(Math.min(1, k1 * 1.1) * k2 * (t > 5.15 ? 1 : .25))}"/>`; } }
  return { S, back, front, over, shake: (t > 1.7 && t < 2.6 ? 2.2 * (1 - (t - 1.7) / .9) : 0) + (t > TREL && t < TREL + .3 ? 3 : 0) , hair: 0 }; }

/* ============================ 8. SHIELD BOLA TRANSPARAN ============================
   Bola energi menutupi seluruh badan: pola heksagon, riak di titik tumbukan, menahan bola api & laser, lalu memudar. */
const SC = [179, 218], SR = 338;
const sm_ = o => mk(Object.assign({}, { lt: .5, lidL: .55, lidR: .55, sm: -.1, mw: 1, op: 0, by: 80, hy: 80 }, o));
const sStand = sm_({ by: 85, hy: 85, lt: .4, sm: .1 });
const sAlert = sm_({ sq: -.06, lean: -4, hp: -4, lidL: 1, lidR: 1, es: .06, ps: .45, op: .8, mw: 1.1, lt: .1, mark: '!', shock: 1, hLx: -140, hRx: 140, hLy: 40, hRy: 40, hLz: 60, hRz: 60 });
const sRaise = sm_({ sq: -.1, lean: 8, hp: 2, fLx: 54, fRx: -50, lt: 1, lidL: .7, lidR: .7, sm: -.4, op: .2, teeth: .6, ...armsP(80, [175, -62], [155, -34]) });
const sHold = sm_({ sq: -.12, lean: 10, hp: 2, fLx: 60, fRx: -54, lt: 1.1, lidL: .7, lidR: .7, sm: -.45, op: .25, teeth: .8, vein: .5, ...armsP(80, [180, -52], [160, -26]) });
const sBrace = sm_({ sq: -.17, lean: 14, hp: 3, fLx: 70, fRx: -60, lt: 1.3, lidL: .85, lidR: .85, sm: -.5, op: .5, teeth: 1, vein: 1, sweat: 1.2, ...armsP(80, [190, -46], [170, -20]) });
const sRelax = sm_({ sq: -.04, lean: 3, hp: 9, lt: .5, lidL: .45, lidR: .45, sm: -.2, op: .9, mw: 1.1, sweat: 1.4, hLy: 36, hRy: 36 });
const periK = [[0, sStand], [1.0, sStand], [1.3, sAlert], [1.6, sAlert], [1.85, sRaise], [2.0, sHold], [4.15, sHold], [4.45, sBrace], [5.75, sBrace], [6.3, sHold], [6.9, sRelax], [7.6, sRelax], [8.2, sStand]];
const ST = 8.2, SP0 = 1.78;
// serangan: bola api {tl,th,y}, laser terus-menerus {t0,t1,y}
const ATT = [{ tl: 1.95, th: 2.55, y: 410, r: 30 }, { tl: 2.45, th: 3.05, y: 250, r: 36 }, { tl: 3.0, th: 3.55, y: 130, r: 26 }, { tl: 3.1, th: 3.7, y: 340, r: 28 }, { tl: 3.55, th: 4.1, y: 200, r: 42 }];
const LAS = { t0: 4.3, t1: 5.7, y: 245 };
const hitX = y => SC[0] + Math.sqrt(Math.max(0, SR * SR - (y - SC[1]) ** 2));
function hexes(R, k, hits, t, dk) { // heksagon dipetakan ke bola
  const a = 52, h = a * Math.sqrt(3) / 2, o = []; for (let row = -9; row <= 9; row++) for (let col = -9; col <= 9; col++) { const cx0 = col * a * 1.5, cy0 = row * h * 2 + (col & 1 ? h : 0), d = Math.hypot(cx0, cy0); if (d > R * 1.15) continue; const id = (row + 20) * 50 + col + 20; if (hs(id, 5) < dk) continue;
    const vs = [...Array(6)].map((_, i) => { const an = i * PI / 3, vx = cx0 + a * .94 * cs(an), vy = cy0 + a * .94 * sn(an), rr = Math.hypot(vx, vy), u = Math.min(1, rr / R), r2 = R * Math.sin(u * PI / 2) * .999; return [SC[0] + (rr ? vx / rr * r2 : 0), SC[1] + (rr ? vy / rr * r2 : 0)]; });
    const cxs = SC[0] + (d ? cx0 / d : 0) * R * Math.sin(Math.min(1, d / R) * PI / 2), cys = SC[1] + (d ? cy0 / d : 0) * R * Math.sin(Math.min(1, d / R) * PI / 2); let glow = 0; for (const H of hits) { const dd = Math.hypot(cxs - H.x, cys - H.y), life = H.u; glow = Math.max(glow, Math.max(0, 1 - dd / (190 + 140 * life)) * (1 - life) * H.pw); }
    const rim = Math.pow(Math.min(1, d / R), 2.2), base = .07 + .5 * rim, tw = .5 + .5 * sn(t * 2.2 + id * .7), op = Math.min(1, (base + glow * .9) * (.85 + .15 * tw) * k);
    o.push(`<path d="${pts(vs)}Z" fill="${glow > .05 ? `rgba(220,248,255,${f(glow * .5)})` : 'none'}" stroke="${glow > .15 ? '#fff' : '#a8ecff'}" stroke-width="${f(1.6 + 2 * glow + 1.4 * rim)}" stroke-linejoin="round" opacity="${f(op)}"/>`); } return o.join(''); }
function perisai(t) { const S = seq(periK, t); S.ft = t; const k = t < SP0 ? 0 : t < SP0 + .5 ? ob((t - SP0) / .5) : 1, dk = io((t - 6.3) / .9), fade = 1 - dk, R = SR * k * (1 + .012 * sn(t * 3) ), cx = SC[0], cy = SC[1]; let back = '', front = '', over = '', hits = [];
  // proyektil bola api
  let proj = '', sparksAll = ''; ATT.forEach((a, i) => { if (t >= a.tl && t < a.th) { const u = (t - a.tl) / (a.th - a.tl), x0 = 1000, x1 = hitX(a.y) + a.r * .6, x = x0 + (x1 - x0) * u, y = a.y + 6 * sn(t * 30 + i), r = a.r * (.9 + .15 * sn(t * 40)), L = 200 + 80 * u;
      proj += `<path d="M${f(x)} ${f(y - r * .9)}L${f(x + L)} ${f(y - r * .35)}L${f(x + L)} ${f(y + r * .35)}L${f(x)} ${f(y + r * .9)}Z" fill="#ff6a1a" opacity=".55" filter="url(#pw-b2)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 1.7)}" fill="#ff8a1c" opacity=".35" filter="url(#pw-b2)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#ff5a14"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .7)}" fill="#ffb400"/><circle cx="${f(x - 3)}" cy="${f(y)}" r="${f(r * .38)}" fill="#fff6c8"/>`; }
    if (t >= a.th - .02 && t < a.th + .7) { const u = (t - a.th) / .7, hx = hitX(a.y); hits.push({ x: hx, y: a.y, u: cl(u * 1.2), pw: a.r > 35 ? 1.1 : .85 }); sparksAll += burst(hx + 4, a.y, u / .55, 40 + a.r * 2.2, '#fff', '#ff9d3a');
      for (let j = 0; j < 10; j++) { const an = (hs(j, i + 3) - .5) * 2.4 + PI, sp = 140 + 240 * hs(j, i + 4), xx = hx + cs(an) * sp * u * .0 + (-1 * Math.abs(cs(an)) * sp * u * .5), yy = a.y + sn(an) * sp * u * .9 + 220 * u * u; sparksAll += `<circle cx="${f(xx)}" cy="${f(yy)}" r="${f(3.5 * (1 - u))}" fill="${j % 2 ? '#ffd24a' : '#fff'}" opacity="${f(1 - u)}"/>`; } } });
  // laser kontinu
  let las = ''; if (t >= LAS.t0 && t < LAS.t1 + .3) { const g = ob((t - LAS.t0) / .25) * (t < LAS.t1 ? 1 : cl(1 - (t - LAS.t1) / .3)), hx = hitX(LAS.y), th = 38 * g * (1 + .08 * sn(t * 61)), y = LAS.y;
    las = `<rect x="${f(hx)}" y="${f(y - th * 1.5)}" width="${f(1000 - hx + 300)}" height="${f(th * 3)}" fill="#ff3a2a" opacity=".35" filter="url(#pw-b2)"/><rect x="${f(hx)}" y="${f(y - th)}" width="${f(1300 - hx)}" height="${f(th * 2)}" fill="#ff5a3c"/><rect x="${f(hx)}" y="${f(y - th * .6)}" width="${f(1300 - hx)}" height="${f(th * 1.2)}" fill="#ffc2a0"/><rect x="${f(hx)}" y="${f(y - th * .25)}" width="${f(1300 - hx)}" height="${f(th * .5)}" fill="#fff"/>`;
    hits.push({ x: hx, y: LAS.y, u: .15 + .1 * sn(t * 9), pw: 1.2 * g }); sparksAll += burst(hx + 6, y, fr(t * 6) * .8 + .1, 70 * g, '#fff', '#ff7a3a');
    for (let j = 0; j < 16; j++) { const u = fr(t * 2 + hs(j, 8)), an = (hs(j, 9) - .5) * 2.6, sp = 80 + 240 * hs(j, 10); sparksAll += `<circle cx="${f(hx - Math.abs(cs(an)) * sp * u * .6)}" cy="${f(y + sn(an) * sp * u + 260 * u * u * .5)}" r="${f(3.4 * (1 - u))}" fill="${j % 2 ? '#ffd24a' : '#fff'}" opacity="${f((1 - u) * g)}"/>`; } }
  // pop awal shield
  if (t >= SP0 - .05 && t < SP0 + .6) { const u = (t - SP0) / .55; hits.push({ x: cx, y: cy, u: cl(u), pw: 1.2 }); over = `<circle cx="${cx}" cy="${cy}" r="${f(SR * 1.05 * eo(u))}" fill="none" stroke="#fff" stroke-width="${f(14 * (1 - u))}" opacity="${f(.8 * (1 - u))}"/>`; }
  if (k > .01) { const clipId = 'pw-shc', pulse = t > 5.7 && t < 6.2 ? 1 + .6 * sn((t - 5.7) / .5 * PI) : 1;
    front += `<defs><clipPath id="${clipId}"><circle cx="${cx}" cy="${cy}" r="${f(R)}"/></clipPath><clipPath id="pw-shg"><rect x="-1000" y="-1000" width="3000" height="${1000 + BASE + 40}"/></clipPath></defs><g clip-path="url(#pw-shg)" opacity="${f(fade)}">
<circle cx="${cx}" cy="${cy}" r="${f(R * 1.04)}" fill="#6fd8ff" opacity="${f(.16 * pulse)}" filter="url(#pw-b1)"/><circle cx="${cx}" cy="${cy}" r="${f(R)}" fill="url(#pw-sh)"/><g clip-path="url(#${clipId})">${hexes(R, k, hits, t, dk)}
<path d="M${f(cx - R * .62)} ${f(cy - R * .58)}Q${f(cx - R * .3)} ${f(cy - R * .84)} ${f(cx + R * .22)} ${f(cy - R * .84)}" fill="none" stroke="#fff" stroke-width="${f(14 * k)}" stroke-linecap="round" opacity=".5" filter="url(#pw-b2)"/><path d="M${f(cx - R * .6)} ${f(cy - R * .56)}Q${f(cx - R * .32)} ${f(cy - R * .8)} ${f(cx + R * .12)} ${f(cy - R * .82)}" fill="none" stroke="#fff" stroke-width="${f(5 * k)}" stroke-linecap="round" opacity=".85"/>
<ellipse cx="${f(cx + R * .5)}" cy="${f(cy + R * .55)}" rx="${f(R * .28)}" ry="${f(R * .09)}" transform="rotate(-38 ${f(cx + R * .5)} ${f(cy + R * .55)})" fill="#fff" opacity=".2"/></g>
<circle cx="${cx}" cy="${cy}" r="${f(R)}" fill="none" stroke="#d9f7ff" stroke-width="${f(5 * pulse)}" opacity=".9"/><circle cx="${cx}" cy="${cy}" r="${f(R - 7)}" fill="none" stroke="#6fd8ff" stroke-width="3" opacity=".5"/>
<ellipse cx="${cx}" cy="${BASE + 12}" rx="${f(R * .8)}" ry="${f(R * .1)}" fill="none" stroke="#bff0ff" stroke-width="3" opacity=".5"/></g>`; }
  front += proj + las + sparksAll;
  let shk = 0; ATT.forEach(a => { const u = t - a.th; if (u > 0 && u < .22) shk = Math.max(shk, 3.5 * (1 - u / .22)); }); if (t >= LAS.t0 && t < LAS.t1) shk = Math.max(shk, 2.2); if (t >= LAS.t0 + .1 && t < LAS.t1) { S.x -= 2 * sn(t * 53); S.sweat = 1.4; }
  return { S, back, front, over, shake: shk, hair: 0 }; }

/* ============================ 9. TERBANG SANGAT CEPAT ============================
   Adegan 1 (di tanah): ancang-ancang, melompat ke atas ala Superman, tanah retak bekas pijakan.
   Adegan 2 (di langit): terbang horizontal sangat cepat; awan melesat ("wuz wuz"), rambut tertiup angin. */
const FT = 8.4, TSW = 2.95;   // detik pergantian adegan
const fm = o => mk(Object.assign({}, { lt: 1, lidL: .62, lidR: .62, sm: -.2, mw: 1, op: 0, by: 90, hy: 90 }, o));
const fStand = fm({ lt: .4, lidL: .5, lidR: .5, sm: .1 });
const fCrouch = fm({ sq: -.36, lean: 26, bend: 6, hp: 4, fLx: 56, fRx: -56, vein: .4, teeth: .5, ...armsP(90, [-112, 58], [-92, 70], 30, 50) });
const fLoad = fm({ sq: -.42, lean: 34, bend: 8, hp: 4, fLx: 64, fRx: -62, vein: .8, teeth: 1, sweat: .5, ...armsP(90, [-135, 46], [-118, 62], 30, 50) });
const fLaunch = fm({ sq: .1, lean: 14, jh: 46, x: 6, hp: -6, fLx: 20, fRx: -22, teeth: 1, lt: 1.25, ...armsP(90, [60, -182], [30, -186], 30, 50) });
const fUp1 = fm({ sq: .08, lean: 6, jh: 330, x: 52, fr: 42, hp: -6, fLx: 14, fRx: -16, teeth: 1, lt: 1.25, ...armsP(90, [40, -188], [22, -190], 30, 50) });
const fUp2 = fm({ sq: .08, lean: 6, jh: 900, x: 190, fr: 68, hp: -6, fLx: 14, fRx: -16, teeth: 1, lt: 1.25, ...armsP(90, [40, -188], [22, -190], 30, 50) });
const fFly = fm({ sq: .05, fr: 88, hr: -80, jh: 36, hp: -4, lt: 1.2, lidL: .75, lidR: .75, sm: .35, sk: 1, op: .3, mw: 1.3, teeth: 1, fLx: -14, fRx: -22, fLy: -6, fRy: -4, ...armsP(90, [26, -190], [6, -186], 30, 50) });
const flyK = [[0, fStand], [.6, fStand], [1.15, fCrouch], [1.4, fLoad], [1.52, fLaunch], [1.95, fUp1], [2.55, fUp2], [2.95, fUp2]];
function terbangS(t) { let S; if (t < TSW + .05) { S = seq(flyK, t); S.ft = t; if (t > 1.15 && t < 1.52) { const a = (t - 1.15) / .37 * 2.6; S.x += a * sn(t * 57); S.hLy += a * 1.5 * sn(t * 43); S.sq += .01 * sn(t * 31) * (a / 2.6); S.dust = .4 + .5 * (a / 2.6); } if (t > 1.52 && t < 2.2) S.dust = Math.max(0, 1 - (t - 1.52) / .6);
    S.wy = t > 1.52 ? -30 : 0; S.wf = 1; }
  else { S = Object.assign({}, fFly); const t2 = t - TSW, acc = t > 6.9 ? io((t - 6.9) / 1.2) : 0; S.ft = t; S.x = -22 + 20 * Math.max(0, 1 - ob(t2 / .35) * 1) * -1 + (-520 * (1 - ob(t2 / .4))) + 760 * acc * acc; S.jh = 36 + 8 * sn(t * 2.1) + 5 * sn(t * 5.3); S.fr = 88 + 1.6 * sn(t * 3.1); S.wx = -300 - 120 * acc; S.wy = 6 * sn(t * 3); S.wf = 1; S.fLy = -6 + 6 * sn(t * 19); S.fRy = -4 + 6 * sn(t * 23 + 1); S.hLy -= 3 * sn(t * 17); S.hRy += 3 * sn(t * 21); S.dust = 0; }
  return S; }
/* awan: kumpulan elips putih, diregangkan sesuai kecepatan (motion blur) */
const cloudG = (x, y, s, st, seed, op = 1) => { let o = ''; for (let k = 0; k < 6; k++) { const ox = (k - 2.5) * s * 30 * st * (.7 + .3 * hs(seed, k)), oy = (hs(seed, k + 7) - .55) * s * 26 - Math.abs(k - 2.5) * s * 4, rx = s * (34 + 22 * hs(seed, k + 3)) * st, ry = s * (24 + 14 * hs(seed, k + 5));
    o += `<ellipse cx="${f(x + ox)}" cy="${f(y + oy)}" rx="${f(rx)}" ry="${f(ry)}" fill="#fff" opacity="${f(op)}"/>`; } return o + `<ellipse cx="${f(x)}" cy="${f(y + s * 20)}" rx="${f(s * 120 * st)}" ry="${f(s * 12)}" fill="#cfe2f6" opacity="${f(op * .55)}"/>`; };
const wrapX = (x0, v, tt, W = 2100, o = -520) => o + (((x0 - v * tt) % W) + W) % W;
function terbang(t) { const S = terbangS(t); let bg = '', back = '', front = '', over = '', pso = {}; const G = geo(S);
  if (t < TSW + .05) {
    // ---- adegan 1: di tanah ----
    const x0 = 179 + 6, tl = 1.5;
    if (t > tl - .15) { const u = (t - tl) / .35, ck = eo(u + .35); if (t >= tl) back += `<ellipse cx="${x0}" cy="${BASE + 26}" rx="${f(150 * ck)}" ry="${f(19 * ck)}" fill="#0b0807" opacity=".8"/>` + crack(x0, BASE + 26, 330, 42, ck, 61, 16, 4.4) + crack(x0, BASE + 26, 210, 28, ck, 83, 9, 3);
      back += `<ellipse cx="${x0}" cy="${BASE + 26}" rx="${f(70 + 330 * eo((t - tl) / .6))}" ry="${f(8 + 44 * eo((t - tl) / .6))}" fill="none" stroke="#fff" stroke-width="${f(7 * cl(1 - (t - tl) / .6))}" opacity="${f(.7 * cl(1 - (t - tl) / .6))}"/>`; }
    if (t > tl) { let ch = ''; for (let i = 0; i < 18; i++) { const u = t - tl - hs(i, 111) * .06; if (u < 0) continue; const vx = (hs(i, 112) - .5) * 700, vy = 520 + 760 * hs(i, 113), x = x0 + vx * u, y = BASE + 22 - vy * u + 1250 * u * u; if (y > BASE + 40) continue; ch += chunk(x, y, 8 + 14 * hs(i, 114), u * 700 * (hs(i, 115) - .5), i + 70, 1); } front += ch + puffs(x0 - 90, BASE + 30, (t - tl) / 1.5, 300, 11, '#cdbfa7', 46) + puffs(x0 + 80, BASE + 30, (t - tl - .08) / 1.4, 260, 9, '#b9a98e', 40); }
    if (t > tl + .05 && t < TSW) { const hy_ = G.hcy + 120, ya = Math.max(-340, hy_ + 380); let sl = ''; for (let i = 0; i < 9; i++) { const x = G.bx + (i - 4) * 26 + (hs(i, 121) - .5) * 14, L = 220 + 520 * hs(i, 122), y0 = G.hcy + 190 + (hs(i, 123) * 90); sl += `<path d="M${f(x)} ${f(y0)}L${f(x)} ${f(y0 + L)}" stroke="#fff" stroke-width="${f(3 + 3 * hs(i, 124))}" stroke-linecap="round" opacity="${f(.55 * cl(1 - (t - tl) / 1.4))}"/>`; } back += sl; }
    const k1 = io((t - 2.62) / .2), k2 = 1 - io((t - 3.0) / .22); if (t > 2.6) { let rl = ''; for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI + hs(i, 131) * .1, r0 = 130 + 90 * hs(i, 132), r1 = 900; rl += `<path d="M${f(250 + r0 * cs(a))} ${f(200 + r0 * sn(a))}L${f(250 + r1 * cs(a))} ${f(200 + r1 * sn(a))}" stroke="#fff" stroke-width="${f(5 + 8 * hs(i, 133))}" opacity="${f(.9 * k1)}"/>`; }
      over = `<g opacity="${f(Math.min(k1, k2))}">${rl}</g><rect x="-380" y="-330" width="1260" height="920" fill="#fff" opacity="${f(Math.min(1, k1 * 1.1) * k2 * (t > 2.85 ? 1 : .25))}"/>`; }
    return { S, back, front, over, shake: t > tl && t < tl + .5 ? 7 * (1 - (t - tl) / .5) : (t > 1.15 && t < tl ? 1.4 : 0), hair: 0 }; }
  // ---- adegan 2: terbang horizontal sangat cepat ----
  const t2 = t - TSW, acc = t > 6.9 ? io((t - 6.9) / 1.2) : 0, sp = 1 + 1.4 * acc, tt = t * sp;
  const sky = `<rect x="-380" y="-330" width="1260" height="920" fill="url(#pw-sky)"/><circle cx="760" cy="-170" r="150" fill="#fff6c8" opacity=".5" filter="url(#pw-b1)"/><circle cx="760" cy="-170" r="46" fill="#fffbe6"/>`; bg = '';
  for (let i = 0; i < 9; i++) bg += cloudG(wrapX(i * 260 + hs(i, 141) * 120, 380 * sp, t), -40 + (hs(i, 142)) * 520, .55 + .2 * hs(i, 143), 1.5, i + 200, .8);
  for (let i = 0; i < 8; i++) bg += cloudG(wrapX(i * 290 + hs(i, 151) * 150, 1050 * sp, t), -120 + hs(i, 152) * 640, .9 + .35 * hs(i, 153), 3.4, i + 300, .85);
  // awan dekat: sangat memanjang, kabur, melintas ("wuz!")
  for (let i = 0; i < 5; i++) back += `<g filter="url(#pw-b2)" opacity=".7">${cloudG(wrapX(i * 520 + hs(i, 161) * 200, 2900 * sp, t, 2800, -900), -150 + hs(i, 162) * 700, 1.5 + .5 * hs(i, 163), 8, i + 400, .7)}</g>`;
  for (let i = 0; i < 26; i++) { const L = 340 + 760 * hs(i, 171), v = 3400 * sp * (.8 + .4 * hs(i, 172)), x = wrapX(i * 130 + hs(i, 173) * 100, v, t, 2400, -700), y = -300 + hs(i, 174) * 880; front += `<path d="M${f(x)} ${f(y)}L${f(x + L)} ${f(y)}" stroke="#fff" stroke-width="${f(2 + 3 * hs(i, 175))}" stroke-linecap="round" opacity="${f(.22 + .25 * hs(i, 176))}"/>`; }
  // "wuz": awan besar melintas di depan tiap ~0.55 dtk
  { const per = .55 / sp, u = fr(t / per); if (u < .35) { const xx = 1000 - u / .35 * 2300; front += `<g opacity="${f(.32 * sn(PI * u / .35))}" filter="url(#pw-b2)">${cloudG(xx, 120 + 380 * hs(Math.floor(t / per), 181), 2.2, 10, 500, 1)}</g>`; } }
  // jejak uap & kerucut kejut
  const hL = hpos(S, 'L'), hR = hpos(S, 'R'), fL = fpos(S, 'L'), fR = fpos(S, 'R'), tip = [Math.max(hL[0], hR[0]) + 20, (hL[1] + hR[1]) / 2], hd = [G.hcx, G.hcy];
  const rot = (p) => rotC(S, p), headW = rot([G.hcx, G.hcy]);
  let tr = ''; [[hL, 7], [hR, 6], [fL, 8], [fR, 7]].forEach(([p, w], i) => { const pp = [[p[0], p[1]]]; for (let j = 1; j <= 14; j++) pp.push([p[0] - j * 70, p[1] + 5 * sn(j * .9 + t * 25 + i * 2) * (j / 6)]); tr += `<path d="${pts(pp)}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity=".6"/>`; }); back += tr;
  const cy2 = tip[1], cone = (k, op) => `<path d="M${f(tip[0] + 40 * k)} ${f(cy2)}Q${f(tip[0] - 70 * k)} ${f(cy2 - 70 * k)} ${f(tip[0] - 260 * k)} ${f(cy2 - 150 * k)}L${f(tip[0] - 260 * k)} ${f(cy2 + 150 * k)}Q${f(tip[0] - 70 * k)} ${f(cy2 + 70 * k)} ${f(tip[0] + 40 * k)} ${f(cy2)}Z" fill="#fff" opacity="${f(op)}"/>`;
  back += `<g opacity=".95">${cone(1.15, .18)}${cone(.8, .22)}</g><path d="M${f(tip[0] - 190)} ${f(cy2 - 110)}Q${f(tip[0] - 30)} ${f(cy2 - 40)} ${f(tip[0] + 36)} ${f(cy2)}Q${f(tip[0] - 30)} ${f(cy2 + 40)} ${f(tip[0] - 190)} ${f(cy2 + 110)}" fill="none" stroke="#fff" stroke-width="4" opacity=".75"/>`;
  front += `<ellipse cx="${f(tip[0] + 10)}" cy="${f(cy2)}" rx="${f(18 + 10 * sn(t * 40))}" ry="${f(70 + 16 * sn(t * 31))}" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/>`;
  if (t2 < .5) over = `<rect x="-380" y="-330" width="1260" height="920" fill="#fff" opacity="${f(.9 * (1 - t2 / .5))}"/>`;
  return { S, back, front, over, bg, sky, pso: { noFloor: true }, shake: 3 + 3 * acc, hair: 0 }; }

/* ============================ 10. MELAYANG DI UDARA (pose, loop) ============================
   Memakai pose 'melayang' dari poses.js. Opsi o.look = [dx, dy] (px layar, relatif ke titik tengah kepala; lihat F.head)
   membuat kepala & mata mengikuti titik itu (mis. posisi mouse). */
function melayang(t, o = {}) { let look = o.look; if (look && o.dir === -1) look = [-look[0], look[1]]; const S = Po.state('melayang', t, { lt: t, look }), G = geo(S);
  let back = '', front = ''; for (let i = 0; i < 9; i++) { const u = fr(t * .12 + hs(i, 311)), x = 179 + (hs(i, 312) - .5) * 520, y = BASE - u * 700, r = 2 + 3 * hs(i, 313); back += `<circle cx="${f(x + 14 * sn(t * .8 + i))}" cy="${f(y)}" r="${f(r)}" fill="#fff" opacity="${f(.5 * sn(PI * u))}"/>`; }
  return { S, back, front, head: [G.hcx, G.hcy] }; }

/* ============================ API publik ============================ */
const DEFS_ALL = DEFS.replace('</defs>', DEFS2 + '</defs>');
const POW = {
  portal: { label: 'Portal ungu', T: 7, fn: portal, ph: [[0, 'Berdiri'], [.8, 'Menggerakkan tangan, membuka portal'], [2.3, 'Portal stabil, menoleh & berbalik'], [3, 'Berjalan masuk portal'], [5.5, 'Portal menutup & menghilang']] },
  aura: { label: 'Aura Super Saiyan', T: 11, fn: aura, ph: [[0, '1. Pose standar'], [1, '2. Ancang-ancang'], [3, '3. Mengumpulkan tenaga'], [4.7, '4. Pose kemarahan'], [5, '5. AURA MELEDAK!'], [10, 'Aura mereda']] },
  api: { label: 'Semburan api raksasa', T: 9, fn: api, ph: [[0, '1. Pose standar'], [.9, '2. Segel tangan'], [2.4, '3. Menarik napas'], [3.4, '4. Menahan napas'], [4, '5. SEMBURAN API!'], [6.1, 'Kehabisan napas']] },
  flash: { label: 'Gerak cepat (Flash)', T: 7, fn: flash, ph: [[0, 'Berdiri santai'], [.8, 'Ancang-ancang, petir mulai muncul'], [1.65, 'LARI KILAT ke kanan'], [2.2, 'Mengerem'], [4.1, 'Ancang-ancang lagi'], [4.85, 'LARI KILAT ke kiri'], [5.4, 'Mengerem, petir reda']] },
  tarung: { label: 'Bertarung (gaya Sasuke)', T: TARUNG.T, fn: tarung, ph: tarungPhase(DEFCOMBO) },
  kame: { label: 'Kamehameha', T: KT, fn: kame, ph: [[0, 'Berdiri, tenang'], [.9, '1. Ancang-ancang "KA-ME"'], [1.4, 'Kerikil mulai melayang'], [3.2, '2. "HA-ME" tenaga terkumpul'], [3.95, '3. "HAAAA!" menyemburkan'], [4.3, 'Beam menyapu, kerikil terhempas'], [6.7, 'Beam mengecil'], [7.5, 'Terengah']] },
  batu: { label: 'Angkat & lempar batu raksasa', T: BT, fn: batu, ph: [[0, 'Berdiri'], [.7, '1. Menunduk, mengambil sesuatu di tanah'], [1.7, '2. Batu raksasa muncul dari tanah'], [3.2, '3. Mengangkat batu ke atas kepala'], [3.9, '4. Ancang-ancang'], [4.6, '5. MELEMPAR! batu keluar dari frame'], [5.3, '6. Fokus ke batu yang melesat (wuz wuz)'], [8.3, 'Batu makin cepat, menghilang']] },
  perisai: { label: 'Shield bola transparan', T: ST, fn: perisai, ph: [[0, 'Berdiri'], [1.3, '1. Menyadari serangan'], [1.6, '2. Mengangkat tangan'], [1.78, '3. SHIELD terbentuk'], [2.0, 'Menahan bola api'], [4.3, 'Menahan laser besar'], [6.3, 'Shield memudar'], [6.9, 'Lega']] },
  terbang: { label: 'Terbang super cepat', T: FT, fn: terbang, ph: [[0, 'Berdiri'], [.6, '1. Ancang-ancang melompat'], [1.5, '2. MELOMPAT! tanah retak'], [2.0, 'Melesat ke atas'], [2.95, '3. Terbang horizontal sangat cepat'], [6.9, 'Menambah kecepatan']] },
  melayang: { label: 'Melayang di udara (kepala ikut mouse)', T: 12, fn: melayang, ph: [[0, 'Melayang, baju & rambut tertiup angin sepoi (gerakkan mouse: kepala mengikuti)']] },

};
function frame(id, t, o = {}) { const d = POW[id]; if (!d) throw new Error('kekuatan tidak dikenal: ' + id); t = cl(t, 0, d.T); const r = d.fn(t, o);
  const key = o.bg === 'hijau' || o.bg === 'transparan', pso = Object.assign({}, r.pso || {}); if (o.bayangan === false) pso.noFloor = true;
  let ch = r.hide ? '' : P.svg(r.S, Object.assign({ uid: 'c' }, pso)); if (r.hair > 0) ch = ch.split('#ff8a1c').join(mixHex('#ff8a1c', '#ffd83a', cl(r.hair)));
  if (r.clipX != null && ch) ch = `<clipPath id="pw-clip"><rect x="-3000" y="-2000" width="${3000 + r.clipX}" height="4000"/></clipPath><g clip-path="url(#pw-clip)">${ch}</g>`;
  const sh = r.shake ? `translate(${f(r.shake * sn(t * 91))} ${f(r.shake * cs(t * 83))})` : '';
  const skyL = key ? (o.bg === 'hijau' ? `<rect x="-380" y="-330" width="1260" height="920" fill="${o.warna || '#00ff00'}"/>` : '') : (r.sky || '') + (r.tint || '');
  let body = `${DEFS_ALL}${skyL}${r.bg || ''}<g transform="${sh}">${r.back || ''}${ch}${r.front || ''}</g>${r.over || ''}`; if (o.dir === -1) body = `<g transform="translate(${2 * SCX} 0) scale(-1 1)">${body}</g>`;
  let phase = ''; for (const [a, s] of d.ph) if (t >= a) phase = s; const head = r.head ? (o.dir === -1 ? [2 * SCX - r.head[0], r.head[1]] : r.head) : null; return { svg: body, S: r.S, phase, T: d.T, head }; }
const api_ = { frame, svg: (id, t, o) => frame(id, t, o).svg, list: Object.keys(POW).map(id => ({ id, label: POW[id].label, T: POW[id].T, fase: POW[id].ph })), VB, floor: BASE, version: 2,
  MOVES, rangkai, DEFCOMBO,
 };
if (typeof module !== 'undefined') module.exports = api_; else g.Powers = api_;
})(typeof window !== 'undefined' ? window : globalThis);
