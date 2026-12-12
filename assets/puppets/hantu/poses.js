/* poses.js - pustaka pose & ekspresi Karakter Kaos Putih (butuh puppet.js v3).
   Semua fungsi MURNI terhadap waktu: state(id, t) selalu menghasilkan pose yang sama untuk t yang sama
   (tanpa Math.random), jadi aman dipakai untuk render video frame demi frame.

   Pakai:
     const S = Poses.state('jerit_lebay', t, { lt: t - tMulai, dir: 1 });   // objek pose
     el.innerHTML = Puppet.svg(S);                                            // atau Poses.svg('jerit', t)
     Poses.mix(Poses.state('takut', t), Poses.state('jerit', t), 0.5)         // transisi antar pose
   opt: lt  = waktu sejak pose dimulai (untuk pose sekali-jalan: kaget_loncat, pingsan). default = t
        dir = 1 menghadap kanan layar, -1 cermin (kiri)
        look = [dx, dy] arah pandang (piksel) untuk pose yang tidak mengunci pandangan
        speak = { op, mw } bukaan mulut dari suara/teks (mulut = max(pose, bicara))
        blink = false untuk mematikan kedip
*/
(function (g) {
'use strict';
const P = (typeof module !== 'undefined' && typeof require === 'function' && !g.Puppet) ? require('./puppet.js') : g.Puppet;
const sn = Math.sin, cs = Math.cos, ab = Math.abs, mx = Math.max, mn = Math.min, PI = Math.PI;
const cl = (v, a = 0, b = 1) => mx(a, mn(b, v));
const sm = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const fr = (a) => a - Math.floor(a);

const CAT = {}, ORDER = [];
const add = (id, label, group, use, s, dyn, extra) => { CAT[id] = Object.assign({ id, label, group, use, s, dyn: dyn || null, tags: [id] }, extra); ORDER.push(id); };

// getaran halus (jumlah sinus dengan frekuensi tak sebanding => terlihat acak tapi deterministik)
const trem = (S, t, a, f) => { S.x += a * sn(t * f); S.hLx += a * 1.2 * sn(t * (f + 5)); S.hRx += a * 1.2 * sn(t * (f + 3) + 1); S.hLy += a * sn(t * (f - 4) + 2); S.hRy += a * sn(t * (f - 2) + 4); };
const eased = (u) => 1 - Math.pow(1 - cl(u), 3);

/* ============================ DASAR (12, sama dengan penguji) ============================ */
add('santai', 'Idle hantu (seringai)', 'Dasar', 'netral, menunggu', { lidL: .9, lidR: .9, lt: .5, bLa: 14, bRa: 14, bLy: -2, bRy: -2, sm: 1, op: .6, mw: 2.6, ps: .8, glow: .75 });
add('tawa', 'Tertawa lebar', 'Dasar', 'lucu, senang',
  { lidL: .32, lidR: .32, lt: -.5, bLy: -8, bRy: -8, bLa: -6, bRa: -6, sm: 1, op: .7, mw: 1.25, hLy: 40, hRy: 40, hLx: -85, hRx: 85, hp: -6 },
  (S, t, lt, o) => { S.sq += .04 * sn(t * 16); S.hp += 5 * sn(t * 8); S.hLy += 5 * sn(t * 16); S.hRy += 5 * sn(t * 16); if (!o.speak) S.op = .5 + .4 * ab(sn(t * 13)); });
add('kaget', 'Kaget / melotot', 'Dasar', 'terkejut ringan',
  { lidL: 1, lidR: 1, bLy: -20, bRy: -20, bLa: -10, bRa: -10, op: .9, mw: .5, ps: .5, hLy: -70, hRy: -70, hLx: -130, hRx: 130, sq: .1, hp: -8 },
  (S, t) => { S.hLx += 2 * sn(t * 40); S.hRx += 2 * sn(t * 40 + 1); }, { nolook: 1 });
add('bicara', 'Bicara / menjelaskan', 'Dasar', 'narasi, penjelasan',
  { lidL: .62, lidR: .62, bLy: -4, bRy: -4, sm: .25, op: .2 },
  (S, t, lt, o) => { S.hLy += 22 * sn(t * 3); S.hRy += 22 * sn(t * 3 + 2.4); S.hLx += 8 * sn(t * 3); S.hRx -= 8 * sn(t * 3 + 2.4); S.hp += 3 * sn(t * 5); if (!o.speak) S.op = ab(sn(t * 9)) * .5 * ab(sn(t * 2)); });
add('marah', 'Marah / kesal', 'Dasar', 'marah, kesal',
  { lidL: .6, lidR: .6, lt: 1, bLy: 8, bRy: 8, bLa: 22, bRa: 22, sm: -.8, mw: 1.1, lean: 5, hp: 8, hLy: 30, hRy: 30, hLx: -85, hRx: 85, sq: -.05 },
  (S, t) => { S.hLx += 3 * sn(t * 35); S.hRx += 3 * sn(t * 35 + 1); S.hr += 1.5 * sn(t * 30); });
add('curiga', 'Melirik curiga', 'Dasar', 'curiga, waspada',
  { lidL: .34, lidR: .34, lt: .5, bLy: -8, bRy: 5, bLa: 4, bRa: 14, sm: -.2, sk: -.4, hr: -6, lean: -4 },
  (S, t) => { S.px = .9 * Math.sign(sn(t * 1.3)); S.py = .1; S.hy += 14 * sn(t * 1.3); }, { nolook: 1 });
add('ngantuk', 'Mengantuk / bosan', 'Dasar', 'bosan, lelah',
  { lidL: .2, lidR: .2, lt: .3, bLy: 4, bRy: 4, sm: -.2, hp: 18, lean: 5, bend: 8, sq: -.05, hLy: 40, hRy: 40 },
  (S, t, lt, o) => { S.hp += 6 * sn(t * .7); if (sn(t * .8) > .92 && !o.speak) { S.op = .9; S.lidL = S.lidR = .08; } }, { nolook: 1 });
add('halo', 'Melambai halo', 'Dasar', 'sapaan, perpisahan',
  { lidL: .72, lidR: .72, lt: -.2, bLy: -7, bRy: -7, sm: 1, op: .35, hr: -6, hRy: -165, hRx: 155, hRz: 60 },
  (S, t) => { S.hRx += 34 * sn(t * 12); S.hRy += 6 * sn(t * 12); });
add('jail', 'Menyeringai jail', 'Dasar', 'usil, rencana licik',
  { lidL: .4, lidR: .4, lt: .8, bLy: -10, bLa: 2, bRy: 4, bRa: 16, sm: .7, sk: 1, lean: -5, hr: 6, hLx: -62, hRx: 62, hLy: -15, hRy: -15, hLz: 105, hRz: 105 },
  (S, t) => { S.hLx += 9 * sn(t * 10); S.hRx -= 9 * sn(t * 10); S.lean += 2 * sn(t * 3); }, { nolook: 1 });
add('pikir', 'Berpikir (hmm)', 'Dasar', 'berpikir, mengingat',
  { lidL: .5, lidR: .5, lt: -.3, bLy: -10, bRy: 3, bLa: -16, bRa: 14, sm: -.1, sk: -.5, hr: 9, hp: -4, px: .6, py: -.7, hRx: 42, hRy: -118, hRz: 100 },
  (S, t) => { S.hr += 2 * sn(t * 1.5); S.py = -.7 + .1 * sn(t); }, { nolook: 1 });
add('sorak', 'Bersorak hore', 'Dasar', 'menang, berhasil',
  { lidL: .85, lidR: .85, lt: -.3, bLy: -12, bRy: -12, sm: 1, op: .85, mw: 1.3, hLy: -250, hRy: -250, hLx: -170, hRx: 170, hp: -8 },
  (S, t) => { const j = ab(sn(t * 6)); S.jh += 48 * j; S.sq += .12 * (.5 - j); S.hLy += 22 * sn(t * 14); S.hRy += 22 * sn(t * 14 + 2); }, { nolook: 1 });
add('pusing', 'Pusing', 'Dasar', 'bingung berat, pusing',
  { lidL: .6, lidR: .6, lt: .3, bLy: 2, bRy: 2, sm: -.3, sk: .5, op: .15, cx: .9, hLy: 30, hRy: 30 },
  (S, t) => { S.hr += 12 * sn(t * 5); S.hp += 9 * cs(t * 5); S.lean += 9 * sn(t * 3); S.bend += 12 * cs(t * 3); S.px = .5 * cs(t * 8); S.py = .5 * sn(t * 8); S.hy += 22 * sn(t * 3.3); S.hLy += 15 * sn(t * 3); S.hRy += 15 * cs(t * 3); }, { nolook: 1 });

/* ============================ HOROR & TAKUT (22) ============================ */
add('takut', 'Takut', 'Horor & takut', 'takut, cemas, mendengar suara aneh',
  { lidL: .95, lidR: .95, ps: .5, es: .06, bLy: -18, bRy: -18, bLa: -14, bRa: -14, lt: -.5, sm: -.55, op: .12, mw: .8, mz: 1, hLx: -58, hRx: 58, hLy: -60, hRy: -60, hLz: 118, hRz: 118, lean: -5, sq: -.03, hp: 4, sweat: .8, pale: .25 },
  (S, t) => { trem(S, t, 1.6, 38); S.px += .12 * sn(t * 9); S.py += .08 * sn(t * 7); }, { nolook: 1 });
add('gemetar', 'Gemetar (gigi bergemeletuk)', 'Horor & takut', 'ketakutan hebat, kedinginan',
  { lidL: .85, lidR: .85, ps: .55, lt: -.3, bLy: -12, bRy: -12, bLa: -10, bRa: -10, sm: -.2, op: .18, mw: 1, teeth: 1, hLx: -70, hRx: 70, hLy: -20, hRy: -20, hLz: 112, hRz: 112, sq: -.04, sweat: .5, pale: .35, mark: 'gloom' },
  (S, t) => { S.x += 3.2 * sn(t * 52); S.sq += .018 * sn(t * 47); S.hr += 2 * sn(t * 50); S.op = .26 + .2 * (.5 + .5 * sn(t * 46)); S.hLx += 2 * sn(t * 49); S.hRx += 2 * sn(t * 44); }, { nolook: 1 });
add('jerit', 'Menjerit', 'Horor & takut', 'melihat hantu / monster, kaget keras',
  { lidL: 1, lidR: 1, es: .14, ps: .4, vein: .6, bLy: -24, bRy: -24, bLa: -16, bRa: -16, lt: -.4, op: 1.9, mw: 1.75, my: -6, teeth: 1, tongue: 1, hp: -12, sq: .1, hLx: -108, hRx: 108, hLy: -178, hRy: -178, hLz: 125, hRz: 125, shock: .85, pale: .2, sweat: .8 },
  (S, t) => { S.x += 2.4 * sn(t * 44); S.op += .15 * sn(t * 30); S.hr += 1.5 * sn(t * 37); S.sq += .02 * sn(t * 50); }, { nolook: 1 });
add('jerit_lebay', 'Menjerit lebay', 'Horor & takut', 'jerit berlebihan (komedi horor)',
  { lidL: 1, lidR: 1, es: .22, ps: .3, vein: 1, bLy: -30, bRy: -30, bLa: -20, bRa: -20, lt: -.6, op: 2.5, mw: 2.2, my: -10, teeth: 1, tongue: 1, hp: -16, sq: .16, shock: 1, tear: 2, sweat: 2, pale: .3, hLx: -150, hRx: 150, hLy: -250, hRy: -250, hLz: 100, hRz: 100 },
  (S, t) => { const j = ab(sn(t * 9)); S.jh += 34 * j; S.sq += .1 * (.5 - j); S.hy += 7 * sn(t * 21); S.hLy += 70 * sn(t * 13); S.hRy += 70 * sn(t * 13 + 2); S.hLx += 25 * sn(t * 9); S.hRx -= 25 * sn(t * 9 + 1); S.op += .2 * sn(t * 26); S.x += 3 * sn(t * 40); S.hr += 3 * sn(t * 17); }, { nolook: 1 });
add('keringat_dingin', 'Keringat dingin', 'Horor & takut', 'gugup, tegang, ketahuan',
  { lidL: .8, lidR: .8, ps: .7, lt: -.4, px: .9, py: .1, bLy: -12, bRy: -6, bLa: -14, bRa: -8, sm: .3, mw: .9, mz: 1, hLx: -34, hRx: 34, hLy: -26, hRy: -26, hLz: 120, hRz: 120, hp: 6, lean: 3, sweat: 1, pale: .2, sq: -.02 },
  (S, t) => { S.x += .8 * sn(t * 28); S.px = sn(t * 1.1) > 0 ? .9 : -.8; S.hy += 9 * sn(t * 1.1); S.hLx += 1.5 * sn(t * 31); }, { nolook: 1 });
add('lari_takut', 'Lari ketakutan', 'Horor & takut', 'dikejar monster / hantu (menghadap kanan; dir:-1 = kiri)',
  { lidL: 1, lidR: 1, es: .1, ps: .45, vein: .4, bLy: -20, bRy: -20, bLa: -14, bRa: -14, lt: -.4, sm: -.3, op: 1.3, mw: 1.8, my: -2, teeth: 1, tongue: .4, hy: -26, hp: -4, lean: 22, x: -70, sq: .06, hLz: 100, hRz: 100, feet: 1, spd: 1, dust: 1, sweat: 2, tear: .6, pale: .2, px: -1 },
  (S, t) => { const w = t * 14; S.fp = w; S.jh += 16 * ab(cs(w)); S.hLy = -150 + 75 * sn(w); S.hRy = -150 - 75 * sn(w); S.hLx = -135 + 10 * sn(w); S.hRx = 135 - 10 * sn(w); S.lean += 2 * sn(w * 2); S.op += .15 * sn(t * 9); S.sq += .03 * cs(w * 2); }, { nolook: 1 });
add('kaget_loncat', 'Kaget loncat (jump scare)', 'Horor & takut', 'adegan jump scare: membeku, meloncat, menjerit, gemetar (sekali jalan, ~2.4 dtk)',
  { lidL: 1, lidR: 1, es: .08, ps: .3, bLy: -20, bRy: -20, bLa: -12, bRa: -12, sm: -.2, op: .3, mw: .7, hLx: -70, hRx: 70, hLy: -50, hRy: -50, hLz: 112, hRz: 112, sq: .03, pale: .2 },
  (S, t, lt, o) => { const sc = raw('jerit', t, lt, o), u = lt;
    if (u < .3) return;                                              // membeku sepersekian detik
    const w = u < .45 ? 0 : sm(.45, .6, u) * (1 - sm(1.55, 2.0, u));  // lalu jeritan penuh
    mixInto(S, sc, w);
    if (u >= .3 && u < .45) { S.sq = -.24 * sn((u - .3) / .15 * PI / 2); }                 // jongkok sebelum lompat
    else if (u >= .45 && u < 1.1) { const q = (u - .45) / .65, a = 4 * q * (1 - q); S.jh += 150 * a; S.sq = .22 * (1 - a * .5); }  // lompat tinggi
    else if (u >= 1.1 && u < 1.4) { const e = (u - 1.1) / .3; S.sq = -.2 * Math.exp(-4 * e) * cs(e * 6); }              // mendarat
    if (u >= 1.55) { S.sweat = 1.2; S.shock = 0; trem(S, t, 1.8, 40); }                    // lalu gemetar
  }, { nolook: 1, oneShot: 2.4 });
add('tutup_mata', 'Menutup mata (tak berani lihat)', 'Horor & takut', 'tidak berani melihat adegan seram',
  { lidL: .2, lidR: .2, bLy: -8, bRy: -8, bLa: -12, bRa: -12, lt: -.6, sm: -.7, op: .1, mz: 1, mw: .8, hLx: -50, hRx: 50, hLy: -226, hRy: -226, hLz: 140, hRz: 140, hp: 12, lean: -4, sq: -.04, pale: .2, sweat: .5 },
  (S, t) => trem(S, t, 1.4, 36), { nolook: 1 });
add('tutup_mulut', 'Menutup mulut (terkesiap)', 'Horor & takut', 'terkesiap melihat sesuatu mengerikan',
  { lidL: 1, lidR: 1, es: .08, ps: .55, bLy: -20, bRy: -20, bLa: -10, bRa: -10, hLx: -16, hRx: 16, hLy: -146, hRy: -146, hLz: 140, hRz: 140, hp: -3, lean: -4, sq: .04, pale: .15, mark: '!' },
  (S, t) => { S.x += .8 * sn(t * 30); S.px = .7 * sn(t * 2.2); S.py = .2 * sn(t * 1.7); }, { nolook: 1 });
add('membeku', 'Membeku ketakutan', 'Horor & takut', 'kaku karena ngeri, menatap sesuatu',
  { lidL: 1, lidR: 1, es: .1, ps: .3, vein: .3, bLy: -14, bRy: -14, bLa: -8, bRa: -8, op: .35, mw: .7, sq: .05, hLx: -92, hRx: 92, hLy: 20, hRy: 20, hLz: 60, hRz: 60, pale: .5, sweat: .6, mark: 'gloom' },
  (S, t) => { S.x += .5 * sn(t * 55); }, { nolook: 1, idle: false });
add('mundur_takut', 'Mundur ketakutan', 'Horor & takut', 'melangkah mundur menjauhi sesuatu',
  { lidL: 1, lidR: 1, es: .07, ps: .5, bLy: -18, bRy: -18, bLa: -14, bRa: -14, lt: -.4, sm: -.4, op: .6, mw: 1, mz: 1, hLx: -85, hRx: 85, hLy: -95, hRy: -95, hLz: 135, hRz: 135, lean: -14, hp: -4, sq: .02, feet: .6, sweat: 1, pale: .2 },
  (S, t) => { S.fp = -t * 6; S.jh += 5 * ab(sn(S.fp)); trem(S, t, 1.2, 33); }, { nolook: 1 });
add('menoleh_ngeri', 'Menoleh pelan dengan ngeri', 'Horor & takut', 'menoleh ke belakang / ke samping perlahan',
  { lidL: .95, lidR: .95, ps: .5, bLy: -14, bRy: -14, bLa: -12, bRa: -12, lt: -.3, sm: -.4, op: .15, mw: .85, hLx: -50, hRx: 50, hLy: -40, hRy: -40, hLz: 112, hRz: 112, lean: -2, sweat: 1, pale: .15, mark: 'gloom' },
  (S, t, lt) => { const c = lt % 5, k = c < 3 ? eased(c / 3) : c < 4 ? 1 : 1 - eased(c - 4); S.hy = 58 * k; S.by = 22 * k; S.px = k; S.px = cl(S.px, -1, 1); trem(S, t, .6, 30); }, { nolook: 1 });
add('menangis', 'Menangis', 'Horor & takut', 'sedih, menangis tersedu',
  { lidL: .42, lidR: .42, lt: -.9, bLy: -4, bRy: -4, bLa: -18, bRa: -18, sm: -1, op: .28, mw: .9, mz: 1, hp: 12, lean: 3, sq: -.04, tear: 1, hLx: -48, hLy: -210, hLz: 125, hRx: 100, hRy: 10, blush: .3 },
  (S, t) => { S.sq += .03 * sn(t * 8); S.hLx += 6 * sn(t * 10); S.hLy += 4 * sn(t * 10 + 1); S.op += .1 * sn(t * 8); }, { nolook: 1 });
add('menangis_keras', 'Menangis keras (meraung)', 'Horor & takut', 'menangis meraung, air mata menyembur',
  { etype: 5, lidL: .1, lidR: .1, lt: -1, bLy: -6, bRy: -6, bLa: -22, bRa: -22, sm: -.3, op: 1.45, mw: 1.4, my: -2, tongue: .6, hp: -6, sq: .04, tear: 2, hLx: -90, hRx: 90, hLy: -170, hRy: -170, hLz: 120, hRz: 120, blush: .5 },
  (S, t) => { S.sq += .05 * sn(t * 9); S.op += .2 * sn(t * 9); S.x += 1.5 * sn(t * 18); S.hr += 2 * sn(t * 9); }, { nolook: 1 });
add('pingsan', 'Pingsan', 'Horor & takut', 'jatuh pingsan (sekali jalan; badan rebah ke kanan)',
  { etype: 1, sm: -.2, op: .45, mw: .9, tongue: 1, pale: .3, hLx: -110, hRx: 110, hLy: 70, hRy: 70, hLz: 60, hRz: 60, bLy: -6, bRy: -6, mark: 'bintang' },
  (S, t, lt) => { const u = cl(lt / .7), e = 1 - Math.pow(1 - u, 3), bounce = u >= 1 ? 3 * Math.exp(-5 * (lt - .7)) * sn((lt - .7) * 22) : 0; S.rz = 84 * e + bounce; S.x = -190 * e; S.jh = 68 * sn(S.rz * PI / 180); if (lt < .7) { S.hLy = 70 - 150 * sn(u * PI); S.hRy = S.hLy; } }, { nolook: 1, idle: false, blink: false, oneShot: 1.4 });
add('lega', 'Lega / lemas', 'Horor & takut', 'selamat dari bahaya, menghela napas',
  { etype: 6, lidL: .35, lidR: .35, lt: -.3, bLy: -6, bRy: -6, bLa: -10, bRa: -10, sm: .2, op: .3, mw: 1.1, hp: 14, bend: 6, sq: -.08, hLx: -92, hRx: 92, hLy: 60, hRy: 60, hLz: 70, hRz: 70, sweat: 1, pale: .1 },
  (S, t) => { const b = sn(t * 1.4); S.sq += .04 * b; S.op = .25 + .2 * mx(0, sn(t * 1.4 - .5)); S.hp += 3 * b; }, { nolook: 1 });
add('merinding', 'Merinding', 'Horor & takut', 'bulu kuduk berdiri, geli, ngeri',
  { lidL: .6, lidR: .6, lt: -.4, px: .8, bLy: -8, bRy: -8, bLa: -14, bRa: -14, sm: -.3, mw: 1.1, mz: 1, hLx: -42, hRx: 42, hLy: -5, hRy: -5, hLz: 130, hRz: 130, sq: -.05, hp: 6, pale: .25, mark: 'gloom' },
  (S, t) => { S.x += 2 * sn(t * 40); S.sq += .012 * sn(t * 55); S.px = .8 * sn(t * 1.4); S.hr += 1.5 * sn(t * 34); }, { nolook: 1 });
add('ngumpet', 'Ngumpet (meringkuk, tangan di kepala)', 'Horor & takut', 'bersembunyi, melindungi kepala',
  { lidL: .3, lidR: .3, lt: -.7, bLy: -10, bRy: -10, bLa: -16, bRa: -16, sm: -.5, mz: 1, op: .1, hp: 20, sq: -.18, bend: 6, hLx: -62, hRx: 62, hLy: -330, hRy: -330, hLz: 100, hRz: 100, pale: .2, sweat: .5, mark: 'gloom' },
  (S, t) => trem(S, t, 1.5, 37), { nolook: 1 });
add('mengintip', 'Mengintip dari balik tangan', 'Horor & takut', 'mengintip dengan takut-takut',
  { lidL: 1, lidR: 1, es: .05, ps: .55, px: .6, py: -.2, bLy: -16, bRy: -16, bLa: -10, bRa: -10, sm: -.2, op: .05, hLx: -52, hRx: 52, hLy: -190, hRy: -190, hLz: 140, hRz: 140, hp: -4, lean: -3, pale: .15, sweat: .5 },
  (S, t) => { S.px = .8 * Math.sign(sn(t * 1.7)); S.hLy += 6 * sn(t * 2.2); S.hRy += 6 * sn(t * 2.2); S.x += .6 * sn(t * 30); }, { nolook: 1 });
add('seringai_seram', 'Seringai seram (jadi yang menakutkan)', 'Horor & takut', 'tokoh jahat, tatapan menyeramkan',
  { lidL: .9, lidR: .9, ps: .4, vein: .5, lt: .9, bLy: 2, bRy: 2, bLa: 22, bRa: 22, sm: 1, sk: .3, mw: 1.55, op: .55, my: 2, teeth: 1, hp: 8, hr: 6, lean: -2, hLx: -100, hRx: 100, hLy: -20, hRy: -20, hLz: 100, hRz: 100 },
  (S, t) => { S.hr += 3 * sn(t * .6); S.lean += 2 * sn(t * .5); S.px = .2 * sn(t * .9); }, { nolook: 1 });
add('menunjuk_ngeri', 'Menunjuk dengan ngeri', 'Horor & takut', '"Itu dia!" menunjuk sesuatu yang seram (tangan kanan layar)',
  { lidL: 1, lidR: 1, es: .06, ps: .5, px: 1, bLy: -18, bRy: -18, bLa: -12, bRa: -12, sm: -.3, op: .45, mw: .9, mz: 1, hy: 30, hRx: 200, hRy: -150, hRz: 100, hLx: -60, hLy: -40, hLz: 118, lean: -3, sweat: 1, pale: .2 },
  (S, t) => { S.hRx += 3 * sn(t * 30); S.hRy += 3 * sn(t * 33); S.x += .8 * sn(t * 29); }, { nolook: 1 });
add('jijik', 'Jijik / ngeri geli', 'Horor & takut', 'melihat yang menjijikkan, menolak',
  { lidL: .4, lidR: .4, lt: .9, bLy: -4, bRy: -4, bLa: 10, bRa: 10, sm: -1, sk: .5, mz: 1, op: .2, mw: 1, hp: -6, lean: -7, hLx: -95, hRx: 95, hLy: -60, hRy: -60, hLz: 135, hRz: 135, sq: -.04 },
  (S, t) => { S.hLx += 4 * sn(t * 12); S.hRx -= 4 * sn(t * 12); S.hr += 2 * sn(t * 6); }, { nolook: 1 });

/* ============================ EMOSI & AKSI (14) ============================ */
add('sedih', 'Sedih', 'Emosi & aksi', 'sedih, kecewa',
  { lidL: .38, lidR: .38, lt: -.9, bLy: -4, bRy: -4, bLa: -18, bRa: -18, sm: -.9, mw: .9, hp: 12, lean: 2, sq: -.05, hLx: -88, hRx: 88, hLy: 50, hRy: 50, hLz: 70, hRz: 70, tear: .5, mark: 'gloom' },
  (S, t) => { S.sq += .01 * sn(t * 1.5); }, { nolook: 1 });
add('malu', 'Malu-malu', 'Emosi & aksi', 'tersipu, canggung',
  { lidL: .55, lidR: .55, px: -.5, py: .6, bLy: -4, bRy: -4, bLa: -8, bRa: -8, sm: .55, mw: .8, hy: -18, hp: 8, hLx: -20, hRx: 20, hLy: 20, hRy: 20, hLz: 128, hRz: 128, blush: 1, sq: -.02 },
  (S, t) => { S.lean += 3 * sn(t * 1.6); S.hLx += 3 * sn(t * 3); S.hRx -= 3 * sn(t * 3); }, { nolook: 1 });
add('jatuh_cinta', 'Jatuh cinta (mata hati)', 'Emosi & aksi', 'terpesona, suka',
  { etype: 3, lidL: .9, lidR: .9, bLy: -10, bRy: -10, sm: 1, op: .25, mw: 1.1, blush: .8, mark: 'hati', hLx: -34, hRx: 34, hLy: -130, hRy: -130, hLz: 125, hRz: 125, hr: -6, hp: -2 },
  (S, t) => { S.jh += 8 * (.5 + .5 * sn(t * 3)); S.hr += 4 * sn(t * 1.8); }, { nolook: 1 });
add('bangga', 'Bangga (tangan di pinggang)', 'Emosi & aksi', 'bangga, percaya diri',
  { lidL: .5, lidR: .5, lt: .3, bLy: -6, bRy: -6, sm: .9, sk: .5, mw: 1.1, hp: -8, lean: -4, sq: .05, hLx: -118, hRx: 118, hLy: 30, hRy: 30, hLz: 40, hRz: 40 },
  (S, t) => { S.sq += .015 * sn(t * 1.8); }, { nolook: 1 });
add('bingung', 'Bingung (garuk kepala)', 'Emosi & aksi', 'tidak mengerti, bertanya-tanya',
  { lidL: .8, lidR: .8, bLy: -16, bRy: 2, bLa: -6, bRa: 12, sk: -.6, sm: -.2, mw: .9, hr: -8, hp: 2, hRx: 70, hRy: -345, hRz: 108, mark: '?' },
  (S, t) => { S.hRx += 8 * sn(t * 9); S.px = .8 * sn(t * 1.2); S.hr += 2 * sn(t * 1.1); }, { nolook: 1 });
add('ide', 'Dapat ide (lampu menyala)', 'Emosi & aksi', 'ide muncul, "aha!"',
  { lidL: .95, lidR: .95, bLy: -16, bRy: -16, sm: .8, op: .35, mw: 1.1, hRx: 64, hRy: -415, hRz: 100, hp: -6, mark: 'bulb', lean: -2 },
  (S, t) => { S.jh += 12 * mx(0, sn(t * 3.2)); }, { nolook: 1 });
add('capek', 'Kelelahan (terengah-engah)', 'Emosi & aksi', 'capek setelah lari / bekerja keras',
  { lidL: .3, lidR: .3, lt: -.3, bLy: 2, bRy: 2, sm: -.2, op: .6, mw: 1.2, tongue: .5, hp: 12, bend: 4, lean: 4, sq: -.07, hLx: -72, hRx: 72, hLy: 100, hRy: 100, hLz: 90, hRz: 90, sweat: 1 },
  (S, t) => { S.op = .45 + .3 * ab(sn(t * 3.2)); S.sq += .025 * sn(t * 6.4); S.bend += 1.5 * sn(t * 3.2); }, { nolook: 1 });
add('tidur', 'Tidur nyenyak', 'Emosi & aksi', 'tidur, mimpi',
  { etype: 6, lidL: 0, lidR: 0, sm: .3, mw: 1, hp: 20, bend: 10, sq: -.05, hLx: -90, hRx: 90, hLy: 50, hRy: 50, hLz: 70, hRz: 70, mark: 'zzz', blush: .2 },
  (S, t) => { const b = sn(t * 1.2); S.sq += .025 * b; S.op = .12 + .12 * mx(0, b); S.hp += 3 * b; }, { nolook: 1, blink: false });
add('tepuk_tangan', 'Bertepuk tangan', 'Emosi & aksi', 'memuji, apresiasi',
  { lidL: .7, lidR: .7, lt: -.3, bLy: -8, bRy: -8, sm: 1, op: .5, mw: 1.2, hLy: -20, hRy: -20, hLz: 132, hRz: 132 },
  (S, t) => { const k = .5 + .5 * sn(t * 14); S.hLx = -27 - 48 * k; S.hRx = 27 + 48 * k; S.sq += .03 * sn(t * 14); S.jh += 6 * ab(sn(t * 7)); }, { nolook: 1 });
add('angkat_tangan', 'Angkat tangan (menyerah)', 'Emosi & aksi', 'menyerah, "jangan sakiti aku"',
  { lidL: 1, lidR: 1, ps: .6, bLy: -14, bRy: -14, bLa: -8, bRa: -8, sm: -.3, op: .3, mw: .9, mz: 1, hLx: -100, hRx: 100, hLy: -215, hRy: -215, hLz: 90, hRz: 90, sweat: .5, lean: -2 },
  (S, t) => trem(S, t, 1, 30), { nolook: 1 });
add('angkat_bahu', 'Angkat bahu (entah)', 'Emosi & aksi', 'tidak tahu, pasrah',
  { lidL: .6, lidR: .6, bLy: -8, bRy: -8, bLa: 6, bRa: 6, sk: .6, sm: -.2, hr: -6, hLx: -150, hRx: 150, hLy: -5, hRy: -5, hLz: 80, hRz: 80 },
  (S, t) => { const k = Math.pow(mx(0, sn(t * 2.4)), .5); S.hLy -= 45 * k; S.hRy -= 45 * k; S.sq -= .04 * k; S.hp += 4 * k; }, { nolook: 1 });
add('terharu', 'Terharu (mata berbinar)', 'Emosi & aksi', 'terharu, kagum',
  { etype: 4, lidL: .85, lidR: .85, lt: -.5, bLy: -12, bRy: -12, bLa: -12, bRa: -12, sm: .7, mw: 1, tear: .6, blush: .4, hLx: -28, hRx: 28, hLy: -60, hRy: -60, hLz: 126, hRz: 126, hp: -2 },
  (S, t) => { S.sq += .012 * sn(t * 2); }, { nolook: 1 });
add('menunjuk', 'Menunjuk ke samping', 'Emosi & aksi', 'menunjuk ke objek (kanan layar; dir:-1 = kiri)',
  { lidL: .7, lidR: .7, bLy: -4, bRy: -4, sm: .3, op: .2, hy: 25, px: 1, hRx: 195, hRy: -60, hRz: 70 },
  (S, t) => { S.hRy += 4 * sn(t * 3); }, { nolook: 1 });
add('ngakak', 'Ngakak (tertawa terbahak)', 'Emosi & aksi', 'tertawa sampai berair mata',
  { etype: 5, lt: -.5, bLy: -10, bRy: -10, bLa: -8, bRa: -8, sm: 1, op: 1.2, mw: 1.7, my: -2, tongue: .4, teeth: 1, hp: -10, sq: .02, tear: .6, hLx: -60, hRx: 60, hLy: 10, hRy: 10, hLz: 125, hRz: 125 },
  (S, t) => { S.sq += .05 * sn(t * 16); S.jh += 10 * ab(sn(t * 8)); S.hp += 5 * sn(t * 8); S.hLy += 8 * sn(t * 16); S.hRy += 8 * sn(t * 16); S.op += .15 * sn(t * 13); }, { nolook: 1 });
add('kesakitan', 'Kesakitan (aduh!)', 'Emosi & aksi', 'terbentur, terjepit, "aduh!"',
  { etype: 5, bLy: -10, bRy: -10, bLa: -22, bRa: -22, lt: -.6, sm: -.5, op: .9, mw: 1.3, teeth: 1, hp: 6, sq: -.06, hLx: -70, hRx: 70, hLy: -330, hRy: -330, hLz: 100, hRz: 100, sweat: .5, mark: 'bintang' },
  (S, t) => { S.hr += 3 * sn(t * 14); S.x += 1.5 * sn(t * 24); }, { nolook: 1 });
add('datar', 'Datar / tanpa ekspresi', 'Emosi & aksi', 'deadpan, tidak peduli',
  { lidL: .35, lidR: .35, bLy: 3, bRy: 3, sm: 0, hLx: -85, hRx: 85 },
  null, { nolook: 1 });

/*EP01_BEGIN*/
/* ============================ NASKAH EP01 (v6): pose tambahan hasil bedah naskah "Kembali dari Surga" ============================
   Butuh puppet.js v6 (preset kaki dg/k1/k2/sit/sqt/xl, kibar baju cw, ks).
   Pose bersudut pandang (samping/serong) memutar badan lewat vw() selama 0,35 dtk pertama (lt), jadi pose langsung terbaca dari samping.
   Pose melayang: kaki TIDAK menapak. Telapak kaki dibuat lemas (ujung kaki menunjuk ke bawah, sol tidak datar), lutut sedikit menekuk,
   kaki kiri-kanan berayun berbeda fase; rambut & hoodie tertiup angin sepoi (wx/wy/wf, cw). */
const G_HRM = 'Hormat & berlutut', G_MLY = 'Melayang & angkasa', G_AKS = 'Gerak & aksi', G_RKS = 'Reaksi naskah EP01';
const vw = (S, lt, by, hy, d = .35) => { const r = eased(lt / d); S.by = by * r; S.hy = (hy == null ? by : hy) * r; return r; };
const flo = (S, t, h, a) => { S.jh += h + (a == null ? 6 : a) * sn(t * 1.5); };                         // tinggi melayang + naik-turun pelan
const breeze = (S, t, k) => { k = k == null ? 1 : k; S.wx = (-13 + 4 * sn(t * 1.1) + 2 * sn(t * 2.3)) * k; S.wy = (-3 + 2 * sn(t * 1.7)) * k; S.wf = .45 * k; S.cw = 1 * k; };   // angin sepoi dari kanan layar
const ramp = (lt, a, b) => sm(a, b, lt);

/* ---------- HORMAT & BERLUTUT ---------- */
add('hormat_bungkuk', 'Membungkuk hormat (berdiri)', G_HRM, 'memberi hormat, membungkuk dalam (menghadap kanan; dir:-1 = kiri)',
  { lidL: .22, lidR: .22, lt: -.3, sm: .35, op: .1, mw: 1.0, hLx: -92, hRx: 92, hLy: 20, hRy: 20, hLz: 118, hRz: 118 },
  (S, t, lt) => { const r = vw(S, lt, 82, 78); S.lean = 66 * r + 1.5 * sn(t * 1.1); S.bend = 12 * r; S.hr = 22 * r; S.sq -= .02 * r; S.x -= 55 * r; }, { nolook: 1 });
add('berlutut_hormat', 'Berlutut satu kaki (hormat ke raja)', G_HRM, 'berlutut satu lutut di lantai, kepala tertunduk, kepalan di lantai (menghadap kanan)',
  { k1: 1, lidL: .2, lidR: .2, lt: -.2, sm: .1, op: .05, hLx: -88, hLy: 150, hLz: 146, hRx: 84, hRy: 40, hRz: 112 },
  (S, t, lt) => { const r = vw(S, lt, 74, 70); S.lean = 62 * r + 1.2 * sn(t * 1.1); S.bend = 10 * r; S.hr = 22 * r; S.sq -= .02 * r; S.x -= 55 * r; }, { nolook: 1 });
add('memohon', 'Memohon (berlutut, tangan terangkat)', G_HRM, 'memohon, meminta dengan sungguh-sungguh ("izinkan aku kembali")',
  { k2: 1, lidL: .95, lidR: .95, lt: -.7, bLy: -14, bRy: -14, bLa: -18, bRa: -18, sm: -.15, op: .3, mw: .8, mz: 1, hLx: -34, hRx: 34, hLy: -92, hRy: -92, hLz: 150, hRz: 150, hp: -8, hr: -6, tear: .3 },
  (S, t, lt) => { const r = vw(S, lt, 55, 48); S.lean = -4 * r; trem(S, t, .6, 30); S.hLy += 4 * sn(t * 2); S.hRy += 4 * sn(t * 2); }, { nolook: 1 });
add('sujud', 'Bersujud (dahi mendekati lantai)', G_HRM, 'bersujud, hormat paling dalam',
  { k2: 1, lidL: .1, lidR: .1, lt: -.3, sm: .1, op: .05, hLx: -80, hRx: 80, hLy: 90, hRy: 90, hLz: 160, hRz: 160 },
  (S, t, lt) => { const r = vw(S, lt, 76, 70); S.lean = 70 * r; S.bend = 58 * r; S.hr = 18 * r; S.sq -= .06 * r; S.lean += .8 * sn(t * 1.2); S.x -= 70 * r; }, { nolook: 1 });
add('berdoa', 'Berdoa (tangan menyatu)', G_HRM, 'berdoa, bersyukur, khusyuk',
  { etype: 6, sm: .35, op: .05, hLx: -15, hRx: 15, hLy: -70, hRy: -70, hLz: 140, hRz: 140, hp: 14, blush: .15 },
  (S, t) => { S.hp += 2 * sn(t * .8); S.sq += .008 * sn(t * 1.3); }, { nolook: 1 });
add('berlutut_lemas', 'Berlutut lemas (menyerah)', G_HRM, 'ambruk berlutut karena lelah / pasrah (lutut menyentuh tanah basah)',
  { k2: 1, lidL: .22, lidR: .22, lt: -.5, sm: -.5, op: .35, mw: .9, pale: .2, sweat: .6, hLx: -88, hRx: 88, hLy: 70, hRy: 70, hLz: 100, hRz: 100 },
  (S, t, lt) => { const r = vw(S, lt, 66, 58); S.lean = 20 * r; S.bend = 22 * r; S.hr = 26 * r; S.sq += .03 * sn(t * 2.2); S.op = .3 + .25 * ab(sn(t * 2.2)); S.sq -= .05 * r; S.x -= 30 * r; }, { nolook: 1 });

/* ---------- MELAYANG & ANGKASA ---------- */
/* 'melayang' = pose ke-51 dari v4 (dipakai kekuatan 'melayang' di powers.js; kaki memakai toe + fLx/fLy) */
add('melayang', 'Melayang di udara', G_MLY, 'melayang, mengambang, levitasi, tenang tanpa pijakan',
  { lidL: .5, lidR: .5, lt: .15, sm: .2, op: 0, mw: 1, toe: 1, cw: 1, wf: .8, hLx: -122, hRx: 122, hLy: 26, hRy: 26, hLz: 96, hRz: 96, sq: .02, lean: -1.5 },
  // naik-turun pelan, kaki menggantung (ujung kaki turun, lutut sedikit menekuk), tangan ikut mengambang, baju & rambut bergoyang tertiup angin sepoi
  (S, t) => { S.jh = 116 + 9 * sn(t * 1.25) + 3.5 * sn(t * 2.9 + 1); S.sq += .008 * sn(t * 1.7); S.lean += 2.2 * sn(t * .8) + sn(t * 1.9); S.hr += 1.5 * sn(t * .7 + 1);
    const lift = -(.2 * S.jh + 16); S.fLy = lift + 6 * sn(t * 1.25 + .4); S.fRy = lift + 14 + 6 * sn(t * 1.25 + 2.4); S.fLx = -8 + 5 * sn(t * .9); S.fRx = 12 + 5 * sn(t * .9 + 2); S.toe = .88 + .12 * sn(t * 1.1);
    S.hLy += 8 * sn(t * 1.25 + .8); S.hRy += 8 * sn(t * 1.25 + 1.9); S.hLx += 5 * sn(t * .9); S.hRx -= 5 * sn(t * .9 + 1);
    S.wx = -8 + 14 * sn(t * .85) + 6 * sn(t * 2.1 + .7); S.wy = -3 + 4 * sn(t * 1.4 + 2); S.wf = .8; S.cw = .9 + .25 * sn(t * .6); },
  { lookR: [55, 20] });

add('melayang_santai', 'Melayang santai (kaki menggantung, IK)', G_MLY, 'melayang santai: kaki tanpa pijakan, rambut & hoodie tertiup angin sepoi, kepala mengikuti mouse',
  { dg: 1, lidL: .52, lidR: .52, lt: .12, bLy: -4, bRy: -4, sm: .45, op: .15, mw: 1.05, hLx: -124, hRx: 124, hLy: 28, hRy: 28, hLz: 112, hRz: 112 },
  (S, t) => { flo(S, t, 105, 6); breeze(S, t); S.x += 3 * sn(t * .6); S.lean += 2.2 * sn(t * .9); S.bend += 3 * sn(t * .7 + 1); S.hLy += 9 * sn(t * 1.3); S.hRy += 9 * sn(t * 1.3 + 1.6); S.hLx -= 6 * sn(t * 1.1); S.hRx += 6 * sn(t * 1.1 + .8); S.hr += 1.5 * sn(t * .8); });
add('melayang_lelah', 'Melayang lemas (kelelahan)', G_MLY, 'mengambang lemas setelah terlempar dari lubang hitam, napas terengah',
  { dg: 1, lidL: .26, lidR: .26, lt: -.3, bLy: 2, bRy: 2, sm: -.2, op: .45, mw: 1.1, hp: 20, lean: 6, bend: 12, sq: -.03, hLx: -94, hRx: 94, hLy: 72, hRy: 72, hLz: 90, hRz: 90, pale: .15, sweat: .8 },
  (S, t) => { flo(S, t, 82, 4); breeze(S, t, .55); S.sq += .03 * sn(t * 2.4); S.op = .4 + .3 * ab(sn(t * 2.4)); S.lean += 3 * sn(t * .6); S.hLy += 6 * sn(t * 1.1); S.hRy += 6 * sn(t * 1.1 + 1); }, { nolook: 1 });
add('melayang_pasrah', 'Melayang pasrah (mata terpejam)', G_MLY, 'melepas perlawanan, menyerah pada arus, tenang (kaki menggantung, tangan terbuka)',
  { dg: 1, etype: 6, sm: .28, op: .1, hp: -8, bend: -5, hLx: -152, hRx: 152, hLy: 22, hRy: 22, hLz: 114, hRz: 114 },
  (S, t) => { flo(S, t, 112, 7); breeze(S, t, .9); S.lean += 3 * sn(t * .7); S.hLy += 10 * sn(t * 1.0); S.hRy += 10 * sn(t * 1.0 + 1.4); S.hr += 2 * sn(t * .6); }, { nolook: 1, blink: false });
add('melayang_meditasi', 'Melayang bersila (merenung)', G_MLY, 'mengenang dengan mata terpejam sambil melayang bersila (bayangan hujan, mata si gadis kecil)',
  { xl: 1, etype: 6, sm: .3, op: .08, hp: -3, hLx: -104, hRx: 104, hLy: 62, hRy: 62, hLz: 96, hRz: 96, bend: 3 },
  (S, t) => { flo(S, t, 122, 6); breeze(S, t, .8); S.lean += 1.8 * sn(t * .6); S.hLy += 4 * sn(t * 1.2); S.hRy += 4 * sn(t * 1.2 + 1); }, { nolook: 1, blink: false });
add('menukik', 'Menukik kepala duluan', G_MLY, 'terjun menukik kepala duluan ke lubang hitam (menghadap kanan-bawah)',
  { dg: 1, dgb: 0, lidL: .9, lidR: .9, lt: .5, bLa: 12, bRa: 12, op: 1.1, mw: 1.3, teeth: 1, sm: .2, hLx: -22, hRx: 22, hLy: -250, hRy: -250, hLz: 120, hRz: 120, spd: .7 },
  (S, t) => { S.fr = 122; S.hr = -70; S.jh += 150 + 8 * sn(t * 2); S.wx = -24; S.wy = -30; S.wf = .6; S.cw = .9; S.x += 2 * sn(t * 12); S.hLx += 2 * sn(t * 14); S.hRx += 2 * sn(t * 14 + 1); }, { nolook: 1 });
add('jungkir_balik', 'Berguling di angkasa (salto terus)', G_MLY, 'terpelanting berputar-putar di ruang hampa setelah keluar dari lubang hitam',
  { dg: 1, dgb: 1, lidL: .8, lidR: .8, lt: -.3, op: 1.2, mw: 1.4, teeth: 1, tongue: .3, hLx: -128, hRx: 128, hLy: -60, hRy: -60, hLz: 100, hRz: 100, spd: .4, sweat: 1 },
  (S, t) => { S.fr = (t * 300) % 360; S.jh += 150; S.hLy += 60 * sn(t * 9); S.hRy += 60 * sn(t * 9 + 2); S.hLx += 20 * sn(t * 7); S.hRx -= 20 * sn(t * 7 + 1); S.wx = -8; S.wy = -10; S.wf = .5; S.cw = .8; }, { nolook: 1 });
add('berputar', 'Berputar pasrah (mengikuti pusaran)', G_MLY, 'melayang memutar badan mengikuti pusaran gravitasi, tangan terbuka',
  { dg: 1, etype: 6, sm: .45, op: .2, hLx: -190, hRx: 190, hLy: -18, hRy: -18, hLz: 100, hRz: 100 },
  (S, t) => { const a = (t * 210) % 360; S.by = a; S.hy = a; flo(S, t, 104, 6); S.wx = -9; S.wf = .4; S.cw = .6; S.hLy += 9 * sn(t * 1.6); S.hRy += 9 * sn(t * 1.6 + 1.2); }, { nolook: 1, blink: false });
add('tertarik_melar', 'Tertarik melar (spaghettifikasi)', G_MLY, 'tubuh tertarik memanjang oleh gravitasi lubang hitam',
  { dg: 1, dgb: 0, sq: .3, lidL: 1, lidR: 1, es: .2, ps: .35, vein: 1, lt: -.6, op: 2.2, mw: 1.7, teeth: 1, tongue: 1, hLx: -70, hRx: 70, hLy: -250, hRy: -250, hLz: 80, hRz: 80, bend: -12, lean: 10, pale: .3, spd: .5, sweat: 1 },
  (S, t) => { flo(S, t, 50, 3); S.x += 2.5 * sn(t * 33); S.hy += 8 * sn(t * 19); S.sq += .025 * sn(t * 11); S.wx = -14; S.wy = -18; S.wf = .5; S.cw = .7; }, { nolook: 1 });

/* ---------- GERAK & AKSI ---------- */
add('mendorong', 'Mendorong sekuat tenaga', G_AKS, 'refleks mendorong anak kecil ke trotoar (sekali jalan, ~1,6 dtk; menghadap kanan)',
  { lidL: .65, lidR: .65, lt: .9, bLa: 16, bRa: 16, sm: -.3, op: 1, mw: 1.2, teeth: 1, hLx: -70, hRx: 70, hLy: -50, hRy: -50, hLz: 190, hRz: 190, vein: .3 },
  (S, t, lt) => { const r = vw(S, lt, 74, 70, .15), thr = ramp(lt, .22, .42) * (1 - ramp(lt, 1.15, 1.6));
    S.lean = -6 * r * (1 - thr) + 40 * thr; S.bend = 6 * thr; S.hLz = 100 + 90 * thr; S.hRz = 100 + 90 * thr; S.hLy = 12 - 62 * thr; S.hRy = 12 - 62 * thr;
    S.hLx = -100 + 40 * thr; S.hRx = 100 - 40 * thr; S.fLx = 52 * thr; S.fRx = -60 * thr; S.sq -= .03 * thr; S.shock = .6 * ramp(lt, .3, .45) * (1 - ramp(lt, .7, 1)); S.dust = .8 * thr * (1 - ramp(lt, 1, 1.4)); }, { nolook: 1, oneShot: 1.6 });
add('jalan', 'Berjalan santai', G_AKS, 'berjalan mendekat (menghadap kanan; dir:-1 = kiri; kepala mengikuti mouse)',
  { lidL: .55, lidR: .55, lt: .1, sm: .3, op: .15, feet: 1, lean: 3 },
  (S, t, lt) => { vw(S, lt, 82, 80); const w = t * 5.6; S.fp = w; S.jh += 5 * ab(cs(w)); S.hLz = 100 - 70 * sn(w); S.hRz = 100 + 70 * sn(w); S.hLy = 12 - 8 * cs(w); S.hRy = 12 + 8 * cs(w); S.sq += .008 * cs(w * 2); });
add('mendarat', 'Mendarat berat (pose pahlawan)', G_AKS, 'teleport lalu mendarat keras di gang: berjongkok, tangan menumpu (sekali jalan, ~1,9 dtk)',
  { lidL: .7, lidR: .7, lt: .6, sm: -.1, op: .2, hLx: -100, hRx: 100 },
  (S, t, lt) => { const r = vw(S, lt, 70, 66, .15); let fall = 1 - ramp(lt, .05, .35), cr = ramp(lt, .33, .45) * (1 - ramp(lt, .95, 1.7));
    S.jh += 150 * fall * fall; S.sq += .12 * fall; S.sqt = cr; S.sq -= .12 * cr; S.lean = 28 * cr; S.hLy = 12 + 70 * cr; S.hLz = 100 + 28 * cr; S.hRx = 100 + 22 * cr; S.hRy = 12 + 30 * cr; S.hRz = 100 - 20 * cr;
    S.hr = -8 * cr; S.dust = (lt > .33 && lt < 1.2) ? 1 : 0; S.shock = .7 * ramp(lt, .33, .4) * (1 - ramp(lt, .55, .85)); }, { nolook: 1, oneShot: 1.9 });
add('jongkok_ancang', 'Jongkok ancang-ancang', G_AKS, 'jongkok menumpu tangan, bersiap melesat / melompat',
  { sqt: 1, lidL: .6, lidR: .6, lt: .8, bLa: 14, bRa: 14, sm: -.1, op: .1, hLy: 80, hLz: 130, hRx: 106, hRy: 56, hRz: 82 },
  (S, t, lt) => { const r = vw(S, lt, 74, 70); S.lean = 32 * r; S.hr = -14 * r; S.sq -= .1 * r; S.lean += sn(t * 1.4); }, { nolook: 1 });
add('terduduk_lemas', 'Terduduk lemas (bersandar)', G_AKS, 'merosot duduk di lantai basah, lutut ditekuk, kepala bersandar ke dinding',
  { sit: 1, lidL: .24, lidR: .24, lt: -.3, sm: -.2, op: .5, mw: 1.1, pale: .12, sweat: 1, hLx: -88, hRx: 88, hLy: -8, hRy: -8, hLz: 136, hRz: 136 },
  (S, t, lt) => { const r = vw(S, lt, 68, 62); S.lean = -9 * r; S.hr = -12 * r; S.sq += .03 * sn(t * 2.6); S.op = .4 + .3 * ab(sn(t * 2.6)); }, { nolook: 1 });
add('jentik_jari', 'Menjentikkan jari', G_AKS, 'konsentrasi lalu menjentikkan jari untuk teleportasi (tangan kanan layar)',
  { lidL: .45, lidR: .45, lt: .7, bLy: 4, bRy: 4, bLa: 10, bRa: 10, sm: .1, op: .05, hRx: 62, hRy: -160, hRz: 158, hy: -6 },
  (S, t, lt) => { vw(S, lt, 32, 26); const c = t % 2; if (c > 1.3 && c < 1.45) { const u = (c - 1.3) / .15; S.hRy -= 12 * sn(u * PI); S.hRx -= 8 * sn(u * PI); } if (c > 1.45 && c < 1.9) { S.sm = -.2; S.lidL = S.lidR = .75; S.px = .6 * sn(t * 3); } }, { nolook: 1 });
add('memikul_beban', 'Memikul beban (tekanan gravitasi)', G_AKS, 'seperti menahan gunung runtuh di pundak, lutut gemetar',
  { sqt: .45, sq: -.12, lidL: .45, lidR: .45, lt: 1, bLa: 20, bRa: 20, teeth: 1, op: .5, mw: 1.3, sm: -.6, hLx: -78, hRx: 78, hLy: -330, hRy: -330, hLz: 90, hRz: 90, sweat: 1.5, vein: .6, pale: .15, hp: 8 },
  (S, t) => { S.x += 2.2 * sn(t * 38); S.sq += .02 * sn(t * 30); S.hLy += 5 * sn(t * 33); S.hRy += 5 * sn(t * 29 + 1); }, { nolook: 1 });
add('mengerahkan_tenaga', 'Mengerahkan tenaga (kuda-kuda)', G_AKS, 'menggertak gigi, mengerahkan aura keemasan melawan tekanan',
  { lidL: .62, lidR: .62, lt: 1, bLa: 22, bRa: 22, vein: .7, teeth: 1, sm: -.5, op: .5, mw: 1.5, hLx: -134, hRx: 134, hLy: 55, hRy: 55, hLz: 70, hRz: 70, fLx: -32, fRx: 32, sq: -.06, shock: .5, hp: 6, sweat: 1, dust: .4 },
  (S, t) => { S.x += 2 * sn(t * 40); S.hLx += 3 * sn(t * 37); S.hRx += 3 * sn(t * 41); S.sq += .015 * sn(t * 28); }, { nolook: 1 });

/* ---------- REAKSI NASKAH EP01 ---------- */
add('takjub', 'Takjub (menatap cahaya)', G_RKS, 'kagum menatap cahaya Hadirat Ilahi / sesuatu yang agung',
  { etype: 4, lidL: 1, lidR: 1, lt: -.4, bLy: -16, bRy: -16, bLa: -8, bRa: -8, op: .5, mw: .8, sm: .4, hp: -16, hLx: -130, hRx: 130, hLy: 10, hRy: 10, hLz: 104, hRz: 104, lean: -2 },
  (S, t) => { S.sq += .012 * sn(t * 1.6); S.hp += 2 * sn(t * .9); }, { nolook: 1 });
add('silau', 'Silau (menghalangi cahaya)', G_RKS, 'mata silau oleh cahaya terang, lengan menghalangi (tangan kanan layar)',
  { lidL: .16, lidR: .16, lt: .5, sm: -.3, op: .15, hy: -20, hRx: 52, hRy: -232, hRz: 140, hLx: -100, hLy: 30, lean: -5, hp: 4, pale: .1 },
  (S, t) => { S.lean += sn(t * 1.5); S.hRy += 2 * sn(t * 3); }, { nolook: 1 });
add('menerima_berkah', 'Menerima berkah (hangat)', G_RKS, 'merasakan kehangatan menyelimuti jiwa, mata terpejam, tangan terbuka',
  { etype: 6, sm: .85, op: .2, mw: 1.1, blush: .3, hp: -10, hLx: -150, hRx: 150, hLy: 42, hRy: 42, hLz: 116, hRz: 116, bend: -4 },
  (S, t) => { S.jh += 16 + 6 * sn(t * 1.4); S.hLy += 7 * sn(t * 1.2); S.hRy += 7 * sn(t * 1.2 + 1); S.hp += 2 * sn(t * .8); }, { nolook: 1, blink: false });
add('kekuatan_membanjir', 'Kekuatan membanjir', G_RKS, 'energi membanjiri tubuh seperti jutaan bintang meledak',
  { etype: 5, op: 1.8, mw: 1.6, teeth: 1, hp: -18, bend: -14, hLx: -188, hRx: 188, hLy: -112, hRy: -112, hLz: 110, hRz: 110, shock: 1, sq: .08, vein: .3 },
  (S, t) => { S.jh += 18 + 6 * sn(t * 3); S.x += 3 * sn(t * 40); S.hLy += 20 * sn(t * 13); S.hRy += 20 * sn(t * 13 + 2); S.op += .2 * sn(t * 21); }, { nolook: 1 });
add('mendengar', 'Menajamkan pendengaran', G_RKS, 'mendengar suara jauh (burung, dengung, kota); tangan di belakang telinga (kanan layar)',
  { lidL: .4, lidR: .4, lt: -.2, bLy: -6, bRy: -6, sm: .05, op: .06, hr: 8, hRx: 114, hRy: -190, hRz: 104, px: .5 },
  (S, t) => { S.hr += 2 * sn(t * .9); S.px = .5 * sn(t * .7); S.hRx += 2 * sn(t * 1.3); }, { nolook: 1 });
add('tutup_telinga', 'Menutup telinga (bising)', G_RKS, 'suara melengking merobek ruang-waktu, kedua tangan menutup telinga',
  { etype: 5, sm: -.8, op: .4, mw: 1.2, teeth: 1, hLx: -114, hRx: 114, hLy: -190, hRy: -190, hLz: 104, hRz: 104, hp: 8, sq: -.05, pale: .2, sweat: .6 },
  (S, t) => trem(S, t, 1.3, 36), { nolook: 1 });
add('sesak_napas', 'Sesak napas (tercekik)', G_RKS, 'tekanan menekan paru-paru, sulit bernapas',
  { lidL: .5, lidR: .5, lt: -.5, bLa: -14, bRa: -14, bLy: -10, bRy: -10, sm: -.4, op: 1.1, mw: 1.1, hRx: 30, hRy: -118, hRz: 136, hLx: -34, hLy: -84, hLz: 130, bend: 12, lean: 6, pale: .4, sweat: 1.5, hp: 6 },
  (S, t) => { S.sq += .03 * sn(t * 5); S.op = .9 + .3 * ab(sn(t * 4.5)); trem(S, t, 1.2, 33); }, { nolook: 1 });
add('bertekad', 'Bertekad (kepalan di dada)', G_RKS, 'tekad bulat, "aku harus keluar SEKARANG"; kepala mengikuti mouse',
  { lidL: .6, lidR: .6, lt: .8, bLa: 18, bRa: 18, bLy: 2, bRy: 2, sm: -.1, mw: .9, op: .05, hLx: -58, hRx: 58, hLy: -46, hRy: -46, hLz: 132, hRz: 132, fLx: -20, fRx: 20, hp: -3 },
  (S, t) => { S.sq += .012 * sn(t * 1.8); S.hLx += 1.2 * sn(t * 30); S.hRx += 1.2 * sn(t * 32); });
add('lihat_tangan', 'Memandangi tangan sendiri (gemetar)', G_RKS, 'menatap tangan yang gemetar setelah selamat; juga saat sadar "aku sudah mati"',
  { lidL: .85, lidR: .85, lt: -.3, bLy: -8, bRy: -8, sm: -.3, op: .12, mw: .9, py: .9, hLx: -38, hRx: 38, hLy: -66, hRy: -66, hLz: 146, hRz: 146, hp: 22, pale: .2, sweat: .3 },
  (S, t) => { trem(S, t, 2.0, 34); S.hLy += 2 * sn(t * 1.5); S.px = 0; S.py = .9; }, { nolook: 1 });
add('tangan_di_dada', 'Tangan di dada (merasakan / mengenang)', G_RKS, 'menyentuh dada, mengenang, lega bisa merasa manusia lagi (tangan kanan layar)',
  { etype: 6, sm: .5, op: .06, hp: 8, hr: 4, blush: .2, hRx: 16, hRy: -78, hRz: 134, hLx: -96, hLy: 20 },
  (S, t) => { S.sq += .018 * sn(t * 1.2); S.hp += 2 * sn(t * .8); }, { nolook: 1, blink: false });
add('tarik_napas', 'Menarik napas dalam', G_RKS, 'menarik napas panjang sebelum nekat, dada membusung',
  { etype: 6, hp: -6, lean: -3, bend: -6, hLx: -132, hRx: 132, hLy: -20, hRy: -20, hLz: 108, hRz: 108, op: .3, mw: .6 },
  (S, t) => { const b = .5 + .5 * sn(t * 1.2 - 1.5); S.sq += .07 * b; S.hLy -= 28 * b; S.hRy -= 28 * b; S.hp -= 5 * b; S.op = .2 + .35 * b; }, { nolook: 1, blink: false });
add('menatap_langit', 'Menatap langit', G_RKS, 'mendongak ke langit malam / talang yang meneteskan hujan',
  { lidL: .75, lidR: .75, lt: -.2, bLy: -8, bRy: -8, sm: .1, op: .25, hp: -22, hLx: -104, hRx: 104, hLy: 22, hRy: 22 },
  (S, t) => { S.hp += 2 * sn(t * .6); S.px = 0; S.py = -.8; S.sq += .008 * sn(t * 1.4); }, { nolook: 1 });
add('seka_dahi', 'Menyeka dahi (tawa lemah)', G_RKS, 'tertawa lemas sambil mengusap air hujan dari dahi (tangan kanan layar)',
  { etype: 6, sm: .8, op: .6, mw: 1.2, hp: 8, lean: 3, pale: .1, hRx: 34, hRy: -222, hRz: 118, hLx: -96, hLy: 20 },
  (S, t) => { S.hRx += 20 * sn(t * 4); S.sq += .03 * sn(t * 4); S.hp += 3 * sn(t * 2); S.op = .45 + .25 * ab(sn(t * 3)); }, { nolook: 1, blink: false });
add('perkasa', 'Perkasa (siap beraksi)', G_RKS, 'percaya diri penuh kekuatan, dada membusung, kuda-kuda lebar; kepala mengikuti mouse',
  { lidL: .5, lidR: .5, lt: .3, bLy: -4, bRy: -4, sm: .6, sk: .5, mw: 1.1, hLx: -138, hRx: 138, hLy: -62, hRy: -62, hLz: 90, hRz: 90, fLx: -24, fRx: 24, lean: -2, bend: -4, hp: -5, sq: .03 },
  (S, t) => { S.sq += .012 * sn(t * 1.6); S.hLy += 3 * sn(t * 1.3); S.hRy += 3 * sn(t * 1.3 + 1); });


/*EP01_END*/
/* ============================ DUDUK DI KURSI (kaos putih) ============================ */
const G_KRS = 'Duduk di kursi';
const kursi = (S, lt, by, hy) => { S.kr = 1; S.chair = 1; return vw(S, lt, by, hy); };
add('duduk_kursi', 'Duduk di kursi (serong, datar)', G_KRS, 'duduk santai/bosan di kursi, tangan di paha, wajah datar (tampak serong 3/4)',
  { lidL: .4, lidR: .4, lt: .2, hLx: -20, hRx: 20, hLy: 40, hRy: 40, hLz: 150, hRz: 150, lean: 3 },
  (S, t, lt) => { kursi(S, lt, 65, 40); S.sq += .01 * sn(t * 2); }, { nolook: 1 });
add('duduk_samping', 'Duduk di kursi (tampak samping)', G_KRS, 'profil penuh, untuk adegan ngobrol / menonton / menunggu',
  { lidL: .4, lidR: .4, lt: .15, hLx: 0, hRx: 0, hLy: 30, hRy: 30, hLz: 150, hRz: 150 },
  (S, t, lt) => { kursi(S, lt, 90, 90); }, { nolook: 1 });
add('duduk_depan', 'Duduk di kursi (tampak depan)', G_KRS, 'menghadap kamera, tangan di paha',
  { lidL: .4, lidR: .4, lt: .2, hLx: -62, hRx: 62, hLy: 34, hRy: 34, hLz: 140, hRz: 140, kr: 1, chair: 1 },
  null, { nolook: 1 });
add('duduk_bersandar', 'Duduk bersandar (rileks)', G_KRS, 'rileks, punggung bersandar ke sandaran, mendongak sedikit, tangan di pangkuan',
  { lidL: .32, lidR: .32, lt: -.1, sm: .15, hLx: -28, hRx: 28, hLy: 14, hRy: 14, hLz: 140, hRz: 140, lean: -8, hp: -9 },
  (S, t, lt) => { kursi(S, lt, 62, 40); S.lean -= 1.5 * sn(t * .9); }, { nolook: 1 });
add('duduk_nunduk', 'Duduk menunduk (lesu)', G_KRS, 'lesu, kecewa, atau mikir berat; badan condong, kepala tertunduk',
  { lidL: .24, lidR: .24, lt: -.35, sm: -.35, hLx: -10, hRx: 10, hLy: 44, hRy: 44, hLz: 150, hRz: 150, lean: 22, hp: 16 },
  (S, t, lt) => { kursi(S, lt, 68, 40); S.hp += 1.5 * sn(t * 1.3); }, { nolook: 1 });
add('duduk_ngobrol', 'Duduk sambil bicara', G_KRS, 'duduk di kursi sambil menjelaskan / ngobrol; tangan sesekali bergerak',
  { lidL: .5, lidR: .5, lt: .1, sm: .1, op: .2, hLx: -30, hRx: 30, hLy: 40, hRy: 40, hLz: 150, hRz: 150 },
  (S, t, lt, o) => { kursi(S, lt, 62, 40); S.hRy -= 40 + 40 * sn(t * 3); S.hRx += 10 * sn(t * 3); S.hp += 2 * sn(t * 5); if (!o.speak) S.op = ab(sn(t * 9)) * .5 * ab(sn(t * 2)); }, { nolook: 1 });

/* ============================ HANTU (gerakan & ekspresi khas hantu) ============================ */
const G_HTU = 'Hantu';
const GF = o => Object.assign({ lidL: .9, lidR: .9, lt: .5, bLa: 14, bRa: 14, bLy: -2, bRy: -2, sm: 1, op: .6, mw: 2.6, ps: .8, glow: .75 }, o);
const bumpU = (u, a, b) => ramp(u, a, a + .08) * (1 - ramp(u, b, b + .08));      // jendela 0..1 di antara a dan b
add('hantu_diam', 'Hantu berdiri diam (senyum menyeramkan)', G_HTU, 'idle hantu: berdiri kaku, kepala sedikit miring, menyeringai, tubuh bergoyang pelan',
  GF({ hp: -3, hr: 5, hLy: 6, hRy: 6 }),
  (S, t) => { S.hr += 3 * sn(t * .6); S.jh = 5 + 4 * sn(t * 1.1); S.hLx += 3 * sn(t * .9); S.hRx -= 3 * sn(t * .8 + 1); S.glow = .6 + .25 * sn(t * 2.3); }, { nolook: 1 });
add('hantu_menatap', 'Hantu menatap tajam (tanpa kedip)', G_HTU, 'menatap kamera tanpa berkedip, mulut terkatup, pelan-pelan mendekat',
  GF({ op: 0, sm: .3, es: .12, hp: 6, lean: 4, lt: .35, glow: 1.1 }),
  (S, t) => { S.lean += 3 * sn(t * .5); S.sq += .015 * sn(t * 1.4); S.jh = 3 + 3 * sn(t * .9); }, { nolook: 1 });
add('hantu_nyengir', 'Hantu menyeringai lebar', G_HTU, 'seringai gigi bergerigi, kepala miring tersentak-sentak (twitch)',
  GF({ op: .45, mw: 3, hr: 9, hp: 4 }),
  (S, t) => { const tw = ab(sn(t * 1.7)) > .93 ? 1 : 0; S.hr += 6 * tw * sn(t * 53); S.hy += 8 * tw * sn(t * 47); S.op += .15 * ab(sn(t * 2.6)); S.hLx += 2 * sn(t * 40) * tw; }, { nolook: 1 });
add('hantu_kepala_miring', 'Kepala miring tak wajar', G_HTU, 'kepala terkulai hampir 90°, seperti leher patah, tetap tersenyum',
  GF({ hr: 62, hp: -2, op: .5, hLy: 10, hRy: 10 }),
  (S, t) => { S.hr += 5 * sn(t * .7); S.hdr = 0; S.hy = 12 * sn(t * .5); S.jh = 4 + 3 * sn(t * 1.3); }, { nolook: 1 });
add('hantu_mulut_menganga', 'Mulut menganga lebar tak normal', G_HTU, 'rahang turun sampai dada, gigi runcing, kepala mendongak, tangan terangkat pelan',
  GF({ gape: .7, mw: 1.4, hp: -14, hLx: -125, hRx: 125, hLy: -30, hRy: -30, hLz: 130, hRz: 130, vein: .6, lt: .4 }),
  (S, t) => { S.gape = .55 + .5 * (.5 + .5 * sn(t * 1.5)); S.hp += 4 * sn(t * 3.1); S.hLy += 14 * sn(t * 1.5); S.hRy += 14 * sn(t * 1.5 + 1); S.jh = 8 + 5 * sn(t * 1.5); S.wx = 25 * sn(t * .9); }, { nolook: 1 });
add('hantu_jerit', 'Hantu menjerit (rahang copot)', G_HTU, 'jeritan melengking: mulut maksimal, tubuh bergetar, rambut tertiup, air mata darah',
  GF({ gape: 1.1, mw: 1.5, hp: -18, hLx: -150, hRx: 150, hLy: -190, hRy: -190, hLz: 140, hRz: 140, vein: 1, tear: 2, lt: .3, bLa: 18, bRa: 18, glow: 1 }),
  (S, t) => { S.x += 3 * sn(t * 37); S.sq += .03 * ab(sn(t * 9)); S.hr += 3 * sn(t * 29); S.hLy += 10 * sn(t * 31); S.hRy += 10 * sn(t * 33); S.jh = 14 + 10 * ab(sn(t * 4)); S.wx = 60 * sn(t * 7); S.gape = 1 + .12 * sn(t * 21); S.glow = .8 + .4 * ab(sn(t * 13)); }, { nolook: 1 });
add('hantu_tertawa', 'Hantu terkekeh-kekeh', G_HTU, 'tawa cekikikan khas kuntilanak: kepala terdongak, mulut buka-tutup cepat, bahu terguncang',
  GF({ hp: -16, hLx: -80, hRx: 80, hLy: 35, hRy: 35, hLz: 120, hRz: 120, mw: 2, lt: .2 }),
  (S, t) => { const m = ab(sn(t * 7)); S.gape = .15 + .55 * m * (.5 + .5 * sn(t * .8 + 1) ** 2); S.op = .6; S.sq += .035 * sn(t * 14); S.hp += 6 * sn(t * 7); S.hr += 4 * sn(t * 3.1); S.hLy += 6 * sn(t * 14); S.hRy += 6 * sn(t * 14); S.jh = 6 + 4 * ab(sn(t * 7)); S.wx = 30 * sn(t * 1.7); }, { nolook: 1 });
add('hantu_kepala_putar', 'Kepala berputar 180° (badan tetap)', G_HTU, 'kepala memutar ke belakang dengan bunyi krek, badan menghadap depan, lalu berputar balik',
  GF({ hLy: 6, hRy: 6 }),
  (S, t) => { const u = (t % 5) / 5, a = ramp(u, .15, .35), b = ramp(u, .72, .92), e = a * a * (3 - 2 * a) * (1 - b * b * (3 - 2 * b)); S.hy = 180 * e; S.hr += 4 * sn(t * 40) * (a > 0 && a < 1 ? 1 : 0) + 2 * sn(t * .8); S.jh = 4 + 3 * sn(t * 1.1);
    S.hLx += 2 * sn(t * 40) * (a > 0 && a < 1 ? 1 : 0); S.op = .55 - .4 * e; S.x += 2 * sn(t * 50) * (a > 0 && a < 1 ? 1 : 0); }, { nolook: 1 });
add('hantu_leher_panjang', 'Leher memanjang', G_HTU, 'leher memanjang ke atas lalu menjulur ke kamera, kepala bergoyang seperti ular',
  GF({ mw: 2.4, op: .5, hLy: 8, hRy: 8 }),
  (S, t) => { const e = .5 + .5 * sn(t * .9); S.hdy = -60 - 95 * e; S.hdx = 38 * sn(t * .8); S.hr = 8 * sn(t * .8); S.hdr = 10 * sn(t * 1.2); S.hp = 6 * sn(t * 1.3) + 6; S.hLx += 3 * sn(t * 1.7); S.hRx -= 3 * sn(t * 1.5); S.jh = 3 * sn(t * 1.1); }, { nolook: 1 });
add('hantu_kepala_lepas', 'Kepala lepas melayang (loop)', G_HTU, 'kepala putus melayang mengelilingi badan sambil terkekeh, badan berdiri kaku dengan tangan terbuka',
  GF({ cut: 1, op: .7, mw: 2.4, hLx: -140, hRx: 140, hLy: -20, hRy: -20, hLz: 110, hRz: 110 }),
  (S, t) => { S.hdx = 150 * sn(t * 1.0); S.hdy = -95 - 38 * ab(sn(t * 1.0 + 1.3)) + 14 * sn(t * 3.1); S.hdr = 26 * sn(t * 1.0 + .6); S.op = .5 + .35 * ab(sn(t * 6)); S.hLy += 8 * sn(t * 2.2); S.hRy += 8 * sn(t * 2.2 + 1); S.hLx -= 12 * ab(sn(t * 1.0)); S.hRx += 12 * ab(sn(t * 1.0)); }, { nolook: 1 });
add('hantu_kepala_nyambung', 'Kepala terbang kembali & nyambung (sekali)', G_HTU, 'kepala yang terlepas melesat kembali ke leher, menempel dengan hentakan',
  GF({ cut: 1, op: .6, mw: 2.4 }),
  (S, t, lt) => { const u = cl(lt / 1.2), e = u * u * (3 - 2 * u), snapT = 1.2, att = lt >= snapT;
    const ox = -190, oy = -100;  S.hdx = ox * (1 - e) + 14 * sn(u * 9) * (1 - u); S.hdy = oy * (1 - e) - 60 * sn(Math.PI * u) * (1 - u * .5); S.hdr = -48 * (1 - e) + 22 * sn(u * 11) * (1 - u);
    if (att) { const k = lt - snapT; S.cut = 0; S.hdx = 0; S.hdy = 16 * Math.exp(-7 * k) * sn(k * 26); S.hdr = 0; S.sq = -.09 * Math.exp(-9 * k); S.hr += 4 * Math.exp(-6 * k) * sn(k * 30); S.op = .35; S.gape = 0; S.glow = .75 + .6 * Math.exp(-8 * k); }
    else { S.cut = 1; S.op = .75 - .3 * u; } }, { nolook: 1, oneShot: 2.0 });
add('hantu_kepala_putus_nyambung', 'Kepala putus lalu nyambung lagi (siklus penuh)', G_HTU, 'siklus: diam menyeringai → leher menjulur → kepala copot & terkekeh melayang → terbang balik → menempel dengan hentakan',
  GF({ hLy: 6, hRy: 6 }),
  (S, t, lt) => { const T = lt; const a = ramp(T, .8, 1.6), cutAt = 1.7, backAt = 3.9, snapAt = 4.8;
    if (T < cutAt) { S.hdy = -105 * a * a; S.hdx = 10 * sn(T * 26) * a; S.hdr = 6 * sn(T * 31) * a; S.gape = 0; S.op = .6 + .2 * a; S.hLy += 10 * a; S.hRy += 10 * a; S.glow = .75 + .4 * a; }
    else if (T < backAt) { const k = T - cutAt; S.cut = 1; S.hdx = 150 * sn(k * 1.5); S.hdy = -105 - 30 * ab(sn(k * 1.5 + 1.2)) + 12 * sn(k * 3.4); S.hdr = 28 * sn(k * 1.5 + .5); S.gape = .15 + .5 * ab(sn(k * 7)); S.op = .6; S.hLx -= 15; S.hRx += 15; S.hLy -= 40; S.hRy -= 40; }
    else if (T < snapAt) { const k = (T - backAt)/(snapAt - backAt), e = k*k*(3 - 2*k), ox = 150 * sn((backAt - cutAt)*1.5), oy = -105 - 30 * ab(sn((backAt - cutAt)*1.5 + 1.2)); S.cut = 1; S.hdx = ox * (1 - e) + 12 * sn(k * 14) * (1 - k); S.hdy = oy * (1 - e) - 40 * sn(Math.PI * k); S.hdr = 28 * sn((backAt - cutAt)*1.5 + .5) * (1 - e) - 20 * sn(Math.PI * k); S.op = .7; }
    else { const k = T - snapAt; S.cut = 0; S.hdy = 18 * Math.exp(-7 * k) * sn(k * 26); S.sq = -.09 * Math.exp(-9 * k); S.hr += 5 * Math.exp(-6 * k) * sn(k * 30); S.glow = .75 + .7 * Math.exp(-8 * k); S.op = .4; } }, { nolook: 1, oneShot: 5.8 });
add('hantu_melayang', 'Hantu melayang', G_HTU, 'melayang tanpa kaki di atas lantai, gaun & rambut berayun, tangan terkulai ke depan',
  GF({ lean: 6, hp: 6, jh: 70, hLx: -70, hRx: 70, hLy: 40, hRy: 40, hLz: 150, hRz: 150, op: .4 }),
  (S, t) => { S.jh = 64 + 12 * sn(t * 1.1); S.lean += 2 * sn(t * .7); S.hr += 4 * sn(t * .6); S.wx = 40 * sn(t * .8); S.hLy += 8 * sn(t * 1.3); S.hRy += 8 * sn(t * 1.3 + 1); S.hem = 134 + 14 * sn(t * 1.6); }, { nolook: 1 });
add('hantu_menunjuk', 'Hantu menunjuk', G_HTU, 'satu lengan lurus menunjuk ke depan (badan serong), kepala menoleh ke kamera sambil menyeringai: "kamu...."',
  GF({ hr: 12, hRx: 20, hRy: -62, hRz: 270, hLy: 6, lean: 5, op: .35, mw: 2.2, glow: 1 }),
  (S, t, lt) => { vw(S, lt, 58, 8); S.hRy += 4 * sn(t * 22) + 6 * sn(t * 1.3); S.hRx += 3 * sn(t * 19); S.hr += 3 * sn(t * .8); S.lean += 2 * sn(t * .7); S.jh = 4 + 3 * sn(t * 1.2); }, { nolook: 1 });
add('hantu_cakar', 'Hantu mencakar maju ("hiii")', G_HTU, 'kedua lengan mencakar ke depan, badan melonjak maju, gape setengah',
  GF({ lean: 8, hp: 8, hLx: -150, hRx: 150, hLy: -105, hRy: -105, hLz: 170, hRz: 170, gape: .35, mw: 1.8, vein: .7, glow: 1 }),
  (S, t) => { const l = ab(sn(t * 2.2)); S.lean += 8 * l; S.sq += .04 * l; S.hLy += 10 * sn(t * 9); S.hRy += 10 * sn(t * 9 + 1); S.gape = .3 + .45 * l; S.jh = 6 * l; S.hLx -= 16 * l; S.hRx += 16 * l; }, { nolook: 1 });
add('hantu_nangis_darah', 'Hantu menangis darah', G_HTU, 'terisak, kepala tertunduk, tangan menutup sebagian wajah, air mata darah menetes',
  GF({ hp: 22, lean: 6, hLx: -30, hRx: 30, hLy: -150, hRy: -150, hLz: 205, hRz: 205, tear: 2, op: .2, sm: -.6, lt: -.2, bLa: -12, bRa: -12, lidL: .65, lidR: .65 }),
  (S, t) => { S.sq += .025 * sn(t * 8); S.hp += 3 * sn(t * 8); S.lean += 1.5 * sn(t * 4); S.hLy += 4 * sn(t * 8); S.hRy += 4 * sn(t * 8); S.jh = 2; }, { nolook: 1 });
const kursiH = (S, lt, by, hy) => { S.kr = 1; S.chair = 1; return vw(S, lt, by, hy); };
add('hantu_duduk', 'Hantu duduk di kursi', G_HTU, 'duduk kaku di kursi menghadap serong, tangan di pangkuan, menyeringai',
  GF({ lean: 2, hp: -2, hLx: -20, hRx: 20, hLy: 40, hRy: 40, hLz: 150, hRz: 150 }),
  (S, t, lt) => { kursiH(S, lt, 65, 40); S.hr += 3 * sn(t * .7); S.sq += .01 * sn(t * 1.6); S.glow = .7 + .25 * sn(t * 2.1); }, { nolook: 1 });
add('hantu_duduk_putar_kepala', 'Hantu duduk & memutar kepala', G_HTU, 'duduk di kursi menghadap samping, kepala berputar menoleh ke kamera hingga terbalik',
  GF({ lean: 2, hLx: 0, hRx: 0, hLy: 30, hRy: 30, hLz: 150, hRz: 150 }),
  (S, t, lt) => { kursiH(S, lt, 90, 90); const u = (t % 5) / 5, a = ramp(u, .2, .45), b = ramp(u, .7, .9), e = a * a * (3 - 2 * a) * (1 - b * b * (3 - 2 * b)); S.hy = 90 + 100 * e - 0; S.hr += 3 * sn(t * 40) * (a > 0 && a < 1 ? 1 : 0); S.op = .55; }, { nolook: 1 });

/* ============================ mesin state ============================ */
// tag SRT / alias
const ALIAS = {
  jerit: 'jerit', menjerit: 'jerit', teriak: 'jerit', histeris: 'jerit', 'jerit lebay': 'jerit_lebay', lebay: 'jerit_lebay', heboh: 'jerit_lebay',
  takut: 'takut', ngeri: 'takut', cemas: 'takut', gemetar: 'gemetar', menggigil: 'gemetar', keringat: 'keringat_dingin', gugup: 'keringat_dingin', tegang: 'keringat_dingin',
  lari: 'lari_takut', kabur: 'lari_takut', dikejar: 'lari_takut', loncat: 'kaget_loncat', jumpscare: 'kaget_loncat', 'jump-scare': 'kaget_loncat',
  tutupmata: 'tutup_mata', tutup_mata: 'tutup_mata', tutupmulut: 'tutup_mulut', terkesiap: 'tutup_mulut', beku: 'membeku', membeku: 'membeku', mundur: 'mundur_takut',
  menoleh: 'menoleh_ngeri', nangis: 'menangis', menangis: 'menangis', meraung: 'menangis_keras', pingsan: 'pingsan', semaput: 'pingsan', lega: 'lega', lemas: 'lega',
  merinding: 'merinding', ngumpet: 'ngumpet', sembunyi: 'ngumpet', intip: 'mengintip', mengintip: 'mengintip', seram: 'seringai_seram', serem: 'seringai_seram', jahat: 'seringai_seram',
  tunjuk: 'menunjuk', menunjuk: 'menunjuk', itu: 'menunjuk_ngeri', jijik: 'jijik', sedih: 'sedih', malu: 'malu', cinta: 'jatuh_cinta', suka: 'jatuh_cinta', bangga: 'bangga',
  bingung: 'bingung', ide: 'ide', capek: 'capek', lelah: 'capek', tidur: 'tidur', tepuk: 'tepuk_tangan', menyerah: 'angkat_tangan', bahu: 'angkat_bahu', terharu: 'terharu', datar: 'datar',
  // --- v6 (naskah EP01) ---
  hormat: 'hormat_bungkuk', membungkuk: 'hormat_bungkuk', bungkuk: 'hormat_bungkuk', ojigi: 'hormat_bungkuk', berlutut: 'berlutut_hormat', 'berlutut hormat': 'berlutut_hormat', raja: 'berlutut_hormat', menghadap: 'berlutut_hormat',
  memohon: 'memohon', mohon: 'memohon', minta: 'memohon', sujud: 'sujud', bersujud: 'sujud', doa: 'berdoa', berdoa: 'berdoa', 'berlutut lemas': 'berlutut_lemas', ambruk: 'berlutut_lemas',
  levitasi: 'melayang', hover: 'melayang', 'melayang di udara': 'melayang', mengambang: 'melayang', melayang: 'melayang', 'melayang santai': 'melayang_santai', 'melayang lelah': 'melayang_lelah', 'melayang pasrah': 'melayang_pasrah', pasrah: 'melayang_pasrah', 'melayang bersila': 'melayang_meditasi', bersila: 'melayang_meditasi', merenung: 'melayang_meditasi', mengenang: 'melayang_meditasi',
  menukik: 'menukik', terjun: 'menukik', berguling: 'jungkir_balik', salto: 'jungkir_balik', jungkir: 'jungkir_balik', berputar: 'berputar', pusaran: 'berputar', melar: 'tertarik_melar', spaghetti: 'tertarik_melar',
  dorong: 'mendorong', mendorong: 'mendorong', jalan: 'jalan', berjalan: 'jalan', mendarat: 'mendarat', darat: 'mendarat', jongkok: 'jongkok_ancang', ancang: 'jongkok_ancang', terduduk: 'terduduk_lemas', duduk: 'terduduk_lemas', bersandar: 'terduduk_lemas',
  jentik: 'jentik_jari', jentikkan: 'jentik_jari', 'jentik jari': 'jentik_jari', pikul: 'memikul_beban', beban: 'memikul_beban', tekanan: 'memikul_beban', tenaga: 'mengerahkan_tenaga', 'kuda-kuda': 'mengerahkan_tenaga', kudakuda: 'mengerahkan_tenaga',
  takjub: 'takjub', kagum: 'takjub', silau: 'silau', berkah: 'menerima_berkah', hangat: 'menerima_berkah', membanjir: 'kekuatan_membanjir', 'full power': 'kekuatan_membanjir', dengar: 'mendengar', mendengar: 'mendengar', 'tutup telinga': 'tutup_telinga', telinga: 'tutup_telinga',
  sesak: 'sesak_napas', tercekik: 'sesak_napas', tekad: 'bertekad', bertekad: 'bertekad', 'lihat tangan': 'lihat_tangan', 'tangan di dada': 'tangan_di_dada', dada: 'tangan_di_dada', napas: 'tarik_napas', 'tarik napas': 'tarik_napas',
  langit: 'menatap_langit', mendongak: 'menatap_langit', 'seka dahi': 'seka_dahi', seka: 'seka_dahi', perkasa: 'perkasa', gagah: 'perkasa',
};
const RULES = [ // kata kunci di teks -> pose (cek berurutan, yang pertama cocok dipakai)
  ['berlutut_lemas', /\b(lutut(ku)? (menyentuh|menghantam)|berlutut lemas|merosot)\b/i],
  ['berlutut_hormat', /\b(berlutut|menghadap raja|bersimpuh)\b/i],
  ['hormat_bungkuk', /\b(membungkuk|menundukkan kepala|memberi hormat|hormat)\b/i],
  ['sujud', /\b(sujud|bersujud)\b/i],
  ['memohon', /\b(memohon|kumohon|aku (meminta|bertanya)|biarkan aku kembali|izinkan)\b/i],
  ['berdoa', /\b(berdoa|doa)\b/i],
  ['melayang_meditasi', /\b(aku (menutup|memejamkan) mata|kupejamkan mata|ku(teringat|ingat)|aku mengingat)\b/i],
  ['melayang_pasrah', /\b(menyerah pada|berhenti (melawan|memaksa)|pasrah)\b/i],
  ['menukik', /\b(menyelam|terjun|menukik|menembus (cakrawala|event horizon))\b/i],
  ['jungkir_balik', /\b(berguling|terpelanting|jungkir)\b/i],
  ['tertarik_melar', /\b(spaghettifikasi|meregang|ditarik|memanjang)\b/i],
  ['mendorong', /\b(mendorong|dorongan)\b/i],
  ['mendarat', /\b(mendarat|menjejak)\b/i],
  ['terduduk_lemas', /\b(bersandar|merosot|terduduk|duduk)\b/i],
  ['jentik_jari', /\b(jentik(kan)? jari|snap)\b/i],
  ['tutup_telinga', /\b(menutup telinga|telingaku|jeritan|screech)\b/i],
  ['sesak_napas', /\b(sulit bernapas|tak bisa bernapas|tidak bisa bernapas|napas(ku)? sesak|menekan paru)\b/i],
  ['memikul_beban', /\b(gunung|tekanan|beban)\b/i],
  ['kekuatan_membanjir', /\b(energi membanjir|membanjiri|full power|kekuatan penuh)\b/i],
  ['menerima_berkah', /\b(kehangatan|hangat|mengizinkan|izin diberikan|tersenyum)\b/i],
  ['takjub', /\b(cahaya|surga|kudus|suci|menakjubkan)\b/i],
  ['mendengar', /\b(mendengar|suara burung|dengung|desiran|sayup)\b/i],
  ['lihat_tangan', /\b(tanganku|kedua tangan|menunduk(ku)? melihat)\b/i],
  ['seka_dahi', /\b(mengusap|menyeka|air hujan)\b/i],
  ['menatap_langit', /\b(langit|mendongak|menengadah|talang)\b/i],
  ['tarik_napas', /\b(menarik napas|tarik napas|napas dalam)\b/i],
  ['bertekad', /\b(aku harus|sekarang juga|tekad|pekerjaan sebenarnya)\b/i],
  ['jerit_lebay', /\b(aaa+h*|aaaa|tolooo+ng|hiiii+|kyaa+|waaa+)\b/i],
  ['jerit', /\b(menjerit|teriak|jerit|hantu!|setan!|monster!|tolong!)/i],
  ['pingsan', /\b(pingsan|semaput|tak sadarkan|tidak sadarkan)\b/i],
  ['lari_takut', /\b(lari|kabur|dikejar|mengejar|cepat pergi)\b/i],
  ['kaget_loncat', /\b(tiba-tiba|mendadak|muncul|dor)\b/i],
  ['keringat_dingin', /\b(keringat dingin|gugup|tegang|deg-?degan|jantung(ku)? berdebar)\b/i],
  ['gemetar', /\b(gemetar|menggigil|bergetar|lutut(ku)? lemas)\b/i],
  ['merinding', /\b(merinding|bulu kuduk|dingin sekali)\b/i],
  ['tutup_mata', /\b(tutup mata|menutup mata|tak berani lihat|tidak berani lihat)\b/i],
  ['menunjuk_ngeri', /\b(itu dia|lihat itu|di sana ada|di belakang(mu| kamu)?)\b/i],
  ['membeku', /\b(diam|membeku|kaku|tidak bisa bergerak)\b/i],
  ['ngumpet', /\b(sembunyi|ngumpet|bersembunyi)\b/i],
  ['seringai_seram', /\b(mati kau|kena kau|hihihi|hehehe seram|gelap|kegelapan|bayangan)\b/i],
  ['takut', /\b(takut|ngeri|seram|serem|horor|hantu|setan|monster|darah|kuburan|gelap|mengerikan|suara aneh)\b/i],
  ['lega', /\b(huft|syukurlah|selamat|aman|lega)\b/i],
  ['menangis', /\b(menangis|nangis|air mata|huhuhu|hiks)\b/i],
  ['jijik', /\b(jijik|menjijikkan|bau|ewh)\b/i],
  ['jatuh_cinta', /\b(cinta|sayang|manis|terpesona)\b/i],
  ['ide', /\b(ide|aha|eureka|kepikiran|tahu!)\b/i],
  ['bingung', /\b(bingung|tidak mengerti|apa maksud)\b/i],
  ['malu', /\b(malu|tersipu|canggung)\b/i],
  ['capek', /\b(capek|lelah|ngos-?ngosan|terengah)\b/i],
  ['tidur', /\b(tidur|mimpi|ngorok|zzz)\b/i],
  ['sedih', /\b(sedih|kecewa|kasihan|menyesal)\b/i],
  ['bangga', /\b(bangga|hebat sekali|aku memang)\b/i],
  ['tepuk_tangan', /\b(bagus sekali|tepuk tangan|selamat ya)\b/i],
];
Object.assign(ALIAS, { kursi: 'duduk_kursi', 'duduk kursi': 'duduk_kursi', duduk: 'duduk_kursi', 'duduk samping': 'duduk_samping', 'duduk depan': 'duduk_depan', sandar: 'duduk_bersandar', bersandar: 'duduk_bersandar', 'duduk nunduk': 'duduk_nunduk', lesu: 'duduk_nunduk', 'duduk ngobrol': 'duduk_ngobrol' });
Object.assign(ALIAS, { hantu: 'hantu_diam', seram: 'hantu_diam', tatap: 'hantu_menatap', seringai: 'hantu_nyengir', miring: 'hantu_kepala_miring', menganga: 'hantu_mulut_menganga', jerit: 'hantu_jerit', kekeh: 'hantu_tertawa', 'putar kepala': 'hantu_kepala_putar', 'leher panjang': 'hantu_leher_panjang', 'kepala lepas': 'hantu_kepala_lepas', 'kepala nyambung': 'hantu_kepala_nyambung', 'putus nyambung': 'hantu_kepala_putus_nyambung', melayang: 'hantu_melayang', tunjuk: 'hantu_menunjuk', cakar: 'hantu_cakar', 'nangis darah': 'hantu_nangis_darah', 'hantu duduk': 'hantu_duduk' });
function detect(text) { for (const [id, re] of RULES) if (re.test(text)) return id; return null; }
function alias(tag) { tag = String(tag).toLowerCase().trim(); return CAT[tag] ? tag : (ALIAS[tag] || null); }

const D_ = () => P.defaults();
function raw(id, t, lt, o) {              // pose sebelum cermin/kedip (dipakai juga oleh pose gabungan)
  const c = CAT[id]; if (!c) throw new Error('pose tidak dikenal: ' + id);
  const S = Object.assign(D_(), c.s); S.ft = lt;
  if (c.idle !== false) { S.sq += .012 * sn(t * 2.2); S.lean += 1.2 * sn(t * .8); S.hLy += 4 * sn(t * 1.7); S.hRy += 4 * sn(t * 1.7 + 1.2); S.hr += 1.5 * sn(t * .9); }
  if (c.dyn) c.dyn(S, t, lt, o);
  return S;
}
function mixInto(A, B, w) { if (w <= 0) return A; for (const k in B) { if (typeof B[k] === 'number' && typeof A[k] === 'number') A[k] += (B[k] - A[k]) * w; else if (w >= .5) A[k] = B[k]; } return A; }
function mix(A, B, w) { return mixInto(Object.assign({}, A), B, cl(w)); }
function blinkAmt(lt) { const per = 3.3, k = Math.floor((lt + .9) / per), h = ((Math.imul(k + 7, 2654435761) >>> 0) / 4294967296), s0 = k * per - .9 + h * 1.4, u = (lt - s0) / .18; return u >= 0 && u <= 1 ? sn(u * PI) : 0; }
function mirror(S) {
  const sw = (a, b) => { const t = S[a]; S[a] = S[b]; S[b] = t; };
  for (const k of ['lean', 'bend', 'hy', 'hr', 'by', 'x', 'px', 'cx', 'sk', 'rz', 'spd', 'fr', 'wx', 'ks']) S[k] = -S[k];
  sw('fLy', 'fRy'); { const fa = S.fLx; S.fLx = -S.fRx; S.fRx = fa === undefined ? 0 : -fa; }
  sw('lidL', 'lidR'); sw('bLy', 'bRy'); sw('hLy', 'hRy'); sw('hLz', 'hRz'); const a = S.hLx; S.hLx = -S.hRx; S.hRx = -a;
  const bl = S.bLa; S.bLa = -S.bRa; S.bRa = -bl; return S;
}
function state(id, t, opt) {
  const o = opt || {}, lt = o.lt == null ? t : o.lt, c = CAT[id], S = raw(id, t, lt, o);
  if (o.look && !c.nolook) { const dx = o.look[0], dy = o.look[1]; S.px = cl(dx / 200, -1, 1); S.py = cl(dy / 200, -1, 1); const Lr = c.lookR || [35, 14]; S.hy += cl(dx / 10, -Lr[0], Lr[0]); S.hp += cl(dy / 18, -Lr[1], Lr[1]); }
  if (o.speak) { S.op = mx(S.op, o.speak.op); S.mw *= o.speak.mw || 1; }
  if (o.blink !== false && c.blink !== false) { const bl = blinkAmt(lt); S.lidL *= 1 - bl; S.lidR *= 1 - bl; }
  if (o.dir === -1) mirror(S);
  return S;
}
const svg = (id, t, opt, sopt) => P.svg(state(id, t, opt), sopt);

const api = { list: ORDER.map(id => { const c = CAT[id]; return { id, label: c.label, group: c.group, use: c.use, oneShot: c.oneShot || 0 }; }), CAT, ids: ORDER.slice(), groups: ['Dasar', 'Horor & takut', 'Emosi & aksi', G_HRM, G_MLY, G_AKS, G_RKS, G_KRS, G_HTU],
  state, mix, svg, detect, alias, ALIAS, mirror, version: 2 };
if (typeof module !== 'undefined') module.exports = api; else g.Poses = api;
})(this);
