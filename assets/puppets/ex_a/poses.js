/* poses.js - pustaka pose & ekspresi karakter (butuh puppet.js). Hanya berisi pose yang dipakai cerita.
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
add('santai', 'Santai (asli)', 'Dasar', 'netral, menunggu', { lidL: .4, lidR: .4, lt: .55, sm: .3, op: .7, mw: 1.1 });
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

add('melayang', 'Melayang di udara', 'Emosi & aksi', 'melayang, mengambang, levitasi, tenang tanpa pijakan',
  { lidL: .5, lidR: .5, lt: .15, sm: .2, op: 0, mw: 1, toe: 1, cw: 1, wf: .8, hLx: -122, hRx: 122, hLy: 26, hRy: 26, hLz: 96, hRz: 96, sq: .02, lean: -1.5 },
  // naik-turun pelan, kaki menggantung (ujung kaki turun, lutut sedikit menekuk), tangan ikut mengambang, baju & rambut bergoyang tertiup angin sepoi
  (S, t) => { S.jh = 116 + 9 * sn(t * 1.25) + 3.5 * sn(t * 2.9 + 1); S.sq += .008 * sn(t * 1.7); S.lean += 2.2 * sn(t * .8) + sn(t * 1.9); S.hr += 1.5 * sn(t * .7 + 1);
    const lift = -(.2 * S.jh + 16); S.fLy = lift + 6 * sn(t * 1.25 + .4); S.fRy = lift + 14 + 6 * sn(t * 1.25 + 2.4); S.fLx = -8 + 5 * sn(t * .9); S.fRx = 12 + 5 * sn(t * .9 + 2); S.toe = .88 + .12 * sn(t * 1.1);
    S.hLy += 8 * sn(t * 1.25 + .8); S.hRy += 8 * sn(t * 1.25 + 1.9); S.hLx += 5 * sn(t * .9); S.hRx -= 5 * sn(t * .9 + 1);
    S.wx = -8 + 14 * sn(t * .85) + 6 * sn(t * 2.1 + .7); S.wy = -3 + 4 * sn(t * 1.4 + 2); S.wf = .8; S.cw = .9 + .25 * sn(t * .6); },
  { lookR: [55, 20] });

add("makan", "Menyantap kuah", "Khusus adegan", "pelanggan menyeruput kuah", {"lidL":0.45,"lidR":0.45,"sm":0.2,"op":0.2,"hp":8,"hRx":38,"hRy":-46,"hRz":138,"hLx":-26,"hLy":-30,"hLz":132}, (S, t, lt, o) => { S.op += 0.18*sn(t*7 + 0); S.hRy += 6*sn(t*3.5 + 0);  }, { nolook: 1 });


/* ============================ mesin state ============================ */
// tag SRT / alias
const ALIAS = {
  melayang: 'melayang', mengambang: 'melayang', levitasi: 'melayang', hover: 'melayang', 'melayang di udara': 'melayang',
  jerit: 'jerit', menjerit: 'jerit', teriak: 'jerit', histeris: 'jerit', 'jerit lebay': 'jerit_lebay', lebay: 'jerit_lebay', heboh: 'jerit_lebay',
  takut: 'takut', ngeri: 'takut', cemas: 'takut', gemetar: 'gemetar', menggigil: 'gemetar', keringat: 'keringat_dingin', gugup: 'keringat_dingin', tegang: 'keringat_dingin',
  lari: 'lari_takut', kabur: 'lari_takut', dikejar: 'lari_takut', loncat: 'kaget_loncat', jumpscare: 'kaget_loncat', 'jump-scare': 'kaget_loncat',
  tutupmata: 'tutup_mata', tutup_mata: 'tutup_mata', tutupmulut: 'tutup_mulut', terkesiap: 'tutup_mulut', beku: 'membeku', membeku: 'membeku', mundur: 'mundur_takut',
  menoleh: 'menoleh_ngeri', nangis: 'menangis', menangis: 'menangis', meraung: 'menangis_keras', pingsan: 'pingsan', semaput: 'pingsan', lega: 'lega', lemas: 'lega',
  merinding: 'merinding', ngumpet: 'ngumpet', sembunyi: 'ngumpet', intip: 'mengintip', mengintip: 'mengintip', seram: 'seringai_seram', serem: 'seringai_seram', jahat: 'seringai_seram',
  tunjuk: 'menunjuk', menunjuk: 'menunjuk', itu: 'menunjuk_ngeri', jijik: 'jijik', sedih: 'sedih', malu: 'malu', cinta: 'jatuh_cinta', suka: 'jatuh_cinta', bangga: 'bangga',
  bingung: 'bingung', ide: 'ide', capek: 'capek', lelah: 'capek', tidur: 'tidur', tepuk: 'tepuk_tangan', menyerah: 'angkat_tangan', bahu: 'angkat_bahu', terharu: 'terharu', datar: 'datar',
};
const RULES = [ // kata kunci di teks -> pose (cek berurutan, yang pertama cocok dipakai)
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
function detect(text) { for (const [id, re] of RULES) if (CAT[id] && re.test(text)) return id; return null; }
function alias(tag) { tag = String(tag).toLowerCase().trim(); return CAT[tag] ? tag : (CAT[ALIAS[tag]] ? ALIAS[tag] : null); }
ALIAS["makan"] = "makan";
ALIAS["seruput"] = "makan";

for (const k of Object.keys(ALIAS)) if (!CAT[ALIAS[k]]) delete ALIAS[k];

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
  for (const k of ['lean', 'bend', 'hy', 'hr', 'by', 'x', 'px', 'cx', 'sk', 'rz', 'spd', 'fr', 'wx']) S[k] = -S[k];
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

const api = { list: ORDER.map(id => { const c = CAT[id]; return { id, label: c.label, group: c.group, use: c.use, oneShot: c.oneShot || 0 }; }), CAT, ids: ORDER.slice(), groups: ['Dasar', 'Horor & takut', 'Emosi & aksi', 'Khusus adegan'].filter(g => ORDER.some(id => CAT[id].group === g)),
  state, mix, svg, detect, alias, ALIAS, mirror, version: 1 };
if (typeof module !== 'undefined') module.exports = api; else g.Poses = api;
})(this);
