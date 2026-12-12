/* fightdata.js - koreografi pertarungan 120 dtk (murni data, tanpa THREE) - dipakai bersama oleh animasi 3D dan generator audio.
   v7: arena pertarungan DIPINDAH jauh dari beringin (ORIGIN ~63 m dari pohon); Tokoh Utama lebih banyak menyerang.
   Waktu f = detik sejak awal pertarungan. Koordinat lokal (u,v,y) relatif ORIGIN, y = tinggi (m).
   Format kunci tokoh: [t,u,v,y,pose,opsi]. Pose 'pw:id:t0:rate' = pose tubuh dari kekuatan di powers.js (id, waktu-lokal awal, laju).
   Segmen i->i+1 memakai pose kunci i; posisi diinterpolasi (opsi e: 'out' | 'in' | 'io' | 'lin'). */
export const FIGHT = 120;
export const ORIGIN = [108, 22.5];
const RUN = 'pw:flash:1.95:0', SIAGA = 'pw:tarung:0.1:0';
/* helper: rangkaian dash kilat (lari kilat -> berhenti sebentar) */
const dashes = (t, pts, step = .5, hold = .22, stop = SIAGA) => { const k = []; let tt = t; for (const p of pts) { k.push([tt, null, null, 0, RUN, { e: 'out', dash: 1 }]); tt += step; k.push([tt, p[0], p[1], p[2] || 0, p[3] || stop]); tt += hold; } return k; };
/* ======================================================================= TOKOH UTAMA */
export const HK = [
  // 0-8 aura
  [0, -3, 2, 0, 'pw:aura:3.0:1'], [2.5, -3, 2, 0, 'pw:aura:5.0:1'], [3.6, -3, 2, 0, 'pw:aura:5.9:1'], [7.2, -3, 2, 0, 'pw:aura:8.4:1'], [7.9, -3, 2, 0, SIAGA],
  // 8-10: menghindar selendang (3 dash kilat)
  ...dashes(8.0, [[9, -9], [-6, -15], [12, -4]], .5, .2),
  // 10.1-13: BALAS: dash kilat + kombo fisik (jab, cross, tendangan, uppercut, salto)
  [10.1, null, null, 0, RUN, { e: 'out', dash: 1 }], [10.5, 14.8, -6, 0, 'pw:tarung:0.9:1.4'], [10.8, 14.8, -6, 0, 'pw:tarung:1.32:1.4'], [11.05, 14.8, -6, 0, 'pw:tarung:1.66:1.4'], [11.4, 14.8, -6, 0, 'pw:tarung:2.06:1.4'],
  [11.8, 14.8, -6, 0, 'pw:tarung:2.91:1.4'], [12.4, 14.8, -6, 0, 'pw:tarung:3.69:1.4'],
  // 13-16: tertangkap selendang -> aura pecah
  [13.1, 14.8, -6, 0, 'tertarik_melar'], [14.2, 14.8, -6, 0, 'mundur_takut'], [14.7, 14.8, -6, 0, 'pw:aura:5.0:1.6'], [15.4, 14.8, -6, 0, 'pw:aura:6.5:1'], [15.9, 14.8, -6, 0, SIAGA],
  // 16-23: portal memantulkan duri, adu fisik jarak dekat (2 ronde)
  [16.8, 14.8, -6, 0, 'pw:portal:1.2:1'], [17.5, 14.8, -6, 0, 'pw:portal:1.8:1'], [17.7, 21.5, -4.5, 0, SIAGA, { tp: 1 }],
  [17.9, 21.5, -4.5, 0, 'pw:tarung:1.0:1.4'], [18.2, 22, -4.5, 0, 'pw:tarung:1.32:1.4'], [18.5, 22, -4.5, 0, 'pw:tarung:1.66:1.4'], [18.85, 22, -4.5, 0, 'pw:tarung:2.06:1.4'],
  [19.3, 20.5, -5, 0, 'kesakitan'], [19.9, 20.5, -5, 0, RUN, { e: 'out', dash: 1 }],
  [20.3, 22, -5.2, 0, 'pw:tarung:1.0:1.4'], [20.6, 22, -5.2, 0, 'pw:tarung:1.32:1.4'], [20.9, 22, -5.2, 0, 'pw:tarung:1.66:1.4'], [21.25, 22, -5.2, 0, 'pw:tarung:2.06:1.4'], [21.7, 22, -5.2, 0, 'pw:tarung:2.91:1.4'],
  [22.3, 20, -5, 0, 'pw:tarung:3.69:1.4'], [23.0, 20, -5, 0, SIAGA],
  // 23-25.8: hindari duri tanah (dash)
  ...dashes(23.2, [[10, 2], [14, -6], [10, 2]], .4, .15),
  // 25.8-31: perisai singkat lalu LEDAKAN PERISAI (serangan balik)
  [25.8, 10, 2, 0, 'pw:perisai:1.4:1'], [26.6, 10, 2, 0, 'pw:perisai:2.0:.2'], [30.0, 10, 2, 0, 'pw:perisai:2.0:.2'], [30.4, 10, 2, 0, 'pw:perisai:5.5:1'], [31.2, 10, 2, 0, SIAGA],
  // 31.2-42.6: gagak vs SEMBURAN API RAKSASA
  [31.3, null, null, 0, RUN, { e: 'out', dash: 1 }], [31.8, 4, 12, 0, SIAGA], [33.8, 4, 12, 0, 'pw:api:0.9:1.3'], [35.6, 4, 12, 0, 'pw:api:2.4:1.2'], [36.8, 4, 12, 0, 'pw:api:3.4:1'], [37.5, 4, 12, 0, 'pw:api:4.1:1'], [41.9, 4, 12, 0, 'pw:api:6.1:1'], [42.5, 4, 12, 0, SIAGA],
  // 42.6-54.4: ADU UDARA (terbang) + hantaman
  [42.6, 4, 12, 0, 'pw:terbang:0.6:2'], [43.4, 4, 12, 0, 'pw:terbang:1.5:1.4'], [44.1, 4, 12, 1, 'pw:terbang:2.0:1', { e: 'in' }],
  [44.9, 2, 4, 20, 'pw:terbang:3.1:0', { e: 'out' }], [45.6, 14, -6, 16, 'pw:terbang:3.1:0', { e: 'io' }], [46.3, 6, -16, 11, 'pw:terbang:3.1:0'], [47.0, -8, -10, 18, 'pw:terbang:3.1:0'],
  [47.7, -12, 4, 12, 'pw:terbang:3.1:0'], [48.4, 0, 14, 17, 'pw:terbang:3.1:0'], [49.1, 12, 6, 14, 'pw:terbang:3.1:0'], [49.8, 18, -4, 12, 'pw:terbang:3.1:0'],
  [50.5, 8, -10, 22, 'pw:terbang:3.1:0'], [51.2, 0, -4, 26, 'pw:terbang:3.1:0'], [51.9, 3, 0, 28, 'menukik'], [52.7, 4, 2, 1.0, 'menukik', { e: 'in' }], [53.4, 4, 2, 0, 'mendarat'], [54.4, 4, 2, 0, SIAGA],
  // 55.2-60.8: HUJAN BATU (5 lemparan beruntun, cepat)
  [55.2, 4, 2, 0, 'pw:batu:0.7:2.0'],
  [55.6, 4, 2, 0, 'pw:batu:3.2:1.8'], [55.9, 4, 2, 0, 'pw:batu:4.3:1.4'],
  [56.65, 4, 2, 0, 'pw:batu:3.2:1.8'], [56.95, 4, 2, 0, 'pw:batu:4.3:1.4'],
  [57.7, 4, 2, 0, 'pw:batu:3.2:1.8'], [58.0, 4, 2, 0, 'pw:batu:4.3:1.4'],
  [58.75, 4, 2, 0, 'pw:batu:3.2:1.8'], [59.05, 4, 2, 0, 'pw:batu:4.3:1.4'],
  [59.8, 4, 2, 0, 'pw:batu:3.2:1.8'], [60.1, 4, 2, 0, 'pw:batu:4.6:1.4'], [60.8, 4, 2, 0, SIAGA],
  // 61.3-68.5: SERBUAN FISIK di darat + hantaman dari udara
  [61.3, null, null, 0, RUN, { e: 'out', dash: 1 }], [61.8, 21.5, -8, 0, 'pw:tarung:0.9:1.4'], [62.1, 21.5, -8, 0, 'pw:tarung:1.32:1.4'], [62.4, 21.5, -8, 0, 'pw:tarung:1.66:1.4'], [62.75, 21.5, -8, 0, 'pw:tarung:2.06:1.4'],
  [63.2, 19.5, -8, 0, 'kesakitan'], [63.9, 19.5, -8, 0, RUN, { e: 'out', dash: 1 }],
  [64.3, 24, -5.5, 0, 'pw:tarung:0.9:1.4'], [64.6, 24, -5.5, 0, 'pw:tarung:1.32:1.4'], [64.9, 24, -5.5, 0, 'pw:tarung:1.66:1.4'], [65.25, 24, -5.5, 0, 'pw:tarung:2.91:1.4'],
  [65.9, 25, -7, 0, 'pw:terbang:1.5:1.4'], [66.5, 25.5, -8, 0, 'pw:terbang:1.5:1.4'], [66.9, 26, -8, 7, 'pw:terbang:2.0:1', { e: 'out' }], [67.1, 26.5, -8, 8, 'menukik'], [67.45, 26.5, -8, 0.6, 'menukik', { e: 'in' }], [67.9, 26.5, -8, 0, 'mendarat'], [68.5, 26.5, -8, 0, SIAGA],
  // 68.8-76.8: mundur lewat portal, perisai SINGKAT lalu LEDAKAN PERISAI
  [68.9, 26.5, -8, 0, 'pw:portal:1.2:1'], [69.6, 26.5, -8, 0, 'pw:portal:1.8:1'], [69.8, 10, -2, 0, SIAGA, { tp: 1 }],
  [70.4, 10, -2, 0, 'pw:perisai:1.4:1.2'], [71.4, 10, -2, 0, 'pw:perisai:2.0:.2'], [75.3, 10, -2, 0, 'pw:perisai:2.0:.2'], [75.8, 10, -2, 0, 'pw:perisai:5.5:1'], [76.8, 10, -2, 0, SIAGA],
  // 77-85: KAMEHAMEHA TUNGGAL
  [77.2, 12, -1, 0, 'pw:aura:3.5:1.4'], [78.6, 12, -1, 0, 'pw:kame:0.9:1.8'], [79.5, 12, -1, 0, 'pw:kame:2.2:1.4'], [80.4, 12, -1, 0, 'pw:kame:3.95:1'], [83.8, 12, -1, 0, 'pw:kame:6.7:1'], [84.6, 12, -1, 0, 'pw:kame:7.5:1'], [85.2, 12, -1, 0, SIAGA],
  // 85.4-97: adu kamehameha vs gelombang gelap
  [85.4, 12, -1, 0, 'pw:aura:3.5:1.2'], [86.0, 12, -1, 0, 'pw:kame:0.9:1.5'], [87.6, 12, -1, 0, 'pw:kame:2.2:1.4'], [88.6, 12, -1, 0, 'pw:kame:3.95:1'], [96.2, 12, -1, 0, 'pw:kame:6.7:1'], [97.2, 12, -1, 0, 'pw:kame:7.5:1'],
  // 97.4-103.4: SEMBURAN API RAKSASA kedua
  [97.6, 12, -1, 0, 'pw:api:0.9:1.8'], [98.4, 12, -1, 0, 'pw:api:2.4:1.6'], [99.0, 12, -1, 0, 'pw:api:3.4:1.2'], [99.6, 12, -1, 0, 'pw:api:4.1:1'], [102.6, 12, -1, 0, 'pw:api:6.1:1'], [103.3, 12, -1, 0, SIAGA],
  // 103.4-109: dash kilat + kombo + hantaman udara + banting
  [103.4, null, null, 0, RUN, { e: 'out', dash: 1 }], [103.9, 27.5, -14, 0, 'pw:tarung:0.9:1.4'], [104.2, 27.5, -14, 0, 'pw:tarung:1.32:1.4'], [104.5, 27.5, -14, 0, 'pw:tarung:1.66:1.4'], [104.85, 27.5, -14, 0, 'pw:tarung:2.06:1.4'], [105.3, 27.5, -14, 0, 'pw:tarung:2.91:1.4'],
  [105.9, 28, -14, 0, 'pw:terbang:1.5:1.4'], [106.3, 31, -15, 9, 'pw:terbang:2.0:1', { e: 'out' }], [107.0, 31, -15, 9, 'pw:terbang:3.1:0'], [107.2, 31, -15, 9, 'menukik'], [107.95, 32, -15, 0.6, 'menukik', { e: 'in' }], [108.3, 32, -15, 0, 'mendarat'], [109.2, 32, -15, 0, SIAGA],
  // 111.4-120: kembali ke posisi awal
  [111.4, 32, -15, 0, RUN, { e: 'out', dash: 1 }], [112.4, -3, 2, 0, 'bertekad'], [116.4, -3, 2, 0, 'marah'], [120, -3, 2, 0, 'marah'],
];
/* ======================================================================= HANTU */
export const GK = [
  [0, -2.6, 2.5, 0, 'hantu_cakar'], [2.45, -2.6, 2.5, 0, 'hantu_cakar'], [2.55, -2.6, 2.5, 0.2, 'berputar', { rz: 0 }], [3.8, 26, -12, 3, 'berputar', { e: 'out' }], [4.5, 26, -12, 0, 'mendarat'], [5.4, 26, -12, .5, 'hantu_melayang'], [6.4, 26, -12, .7, 'hantu_jerit'],
  [8.0, 26, -12, 1.2, 'hantu_menunjuk'], [10.0, 17, -6, 1.4, 'hantu_menunjuk'], [10.6, 17, -6, 1.4, 'hantu_cakar'],
  // kena kombo
  [10.85, 17, -6, 1.4, 'kesakitan'], [11.85, 18, -6, 1.4, 'kesakitan'], [11.9, 21, -8, 6, 'kaget_loncat', { e: 'out' }], [12.8, 22, -8, 2, 'hantu_melayang', { e: 'in' }], [13.0, 22, -8, 1.6, 'hantu_menunjuk'],
  [14.6, 22, -8, 1.6, 'hantu_menunjuk'], [14.8, 24, -5, 1.5, 'kesakitan'], [15.6, 24, -5, 1.5, 'hantu_melayang'], [16.0, 24, -5, 1.5, 'hantu_jerit'], [16.8, 24, -5, 1.5, 'hantu_cakar'],
  [17.55, 24, -5, 1.5, 'kesakitan'], [18.4, 24, -5, 1.5, 'kesakitan'], [19.0, 24, -5, 1.5, 'hantu_cakar'], [19.7, 24, -5, 1.5, 'hantu_melayang'], [20.65, 24, -5, 1.5, 'kesakitan'], [21.75, 25, -5, 1.5, 'kesakitan'],
  [21.8, 27, -7, 7, 'kaget_loncat', { e: 'out' }], [22.6, 28, -9, 2, 'hantu_melayang', { e: 'in' }], [23.0, 28, -9, 2, 'hantu_jerit'], [24.4, 28, -9, 2, 'hantu_menunjuk'],
  [25.0, 24, -8, 2.4, 'berputar'], [30.5, 24, -8, 2.4, 'berputar'], [31.0, 32, -14, 3, 'kesakitan'], [31.6, 30, -14, 3.2, 'hantu_jerit'], [32.4, 30, -14, 3.2, 'angkat_tangan'],
  [34.0, 22, -6, 3.0, 'hantu_menunjuk'], [35.8, 16, 4, 2.4, 'hantu_menunjuk'], [37.5, 16, 4, 2.4, 'hantu_melayang'], [38.0, 18, 4, 2.4, 'kesakitan'], [39.9, 18, 4, 2.4, 'hantu_cakar'], [41.5, 20, -6, 3.2, 'hantu_melayang'],
  [42.2, 8, 12, 2.0, 'hantu_menunjuk'],
  // pengejaran udara
  [43.8, 8, 10, 3, 'hantu_melayang'], [44.9, 4, 6, 14, 'menukik', { e: 'out' }], [45.9, 10, -8, 15, 'hantu_cakar', { e: 'out' }], [46.8, 2, -12, 12, 'hantu_cakar'], [47.8, -10, -4, 16, 'hantu_cakar', { e: 'out' }],
  [48.8, -6, 10, 13, 'hantu_cakar'], [49.8, 14, 4, 15, 'hantu_cakar', { e: 'out' }], [50.8, 16, -6, 14, 'hantu_cakar'], [51.6, 2, -2, 24, 'hantu_cakar', { e: 'out' }], [52.3, 3, 0, 26, 'kesakitan'], [52.7, 3, 1, 8, 'kaget_loncat', { e: 'in' }], [53.2, 3, 1, 0, 'terduduk_lemas'],
  [54.4, 3, 1, 0, 'terduduk_lemas'], [54.9, 10, -3, 1.6, 'hantu_melayang', { e: 'out' }],
  // hujan batu: hantu menangkis dengan selendang, lemparan ke-5 telak
  [55.6, 16, -3, 2, 'hantu_cakar'], [60.0, 16, -3, 2, 'hantu_cakar'], [60.8, 16, -3, 2, 'kesakitan'], [60.9, 22, -6, 5, 'kaget_loncat', { e: 'out' }], [61.6, 24, -8, 1.8, 'hantu_melayang', { e: 'in' }],
  // serbuan fisik
  [62.1, 24, -8, 1.5, 'kesakitan'], [62.9, 24, -8, 1.5, 'kesakitan'], [63.0, 24, -8, 1.5, 'hantu_cakar'], [63.5, 24, -8, 1.5, 'hantu_melayang'], [64.6, 24, -8, 1.5, 'kesakitan'], [65.3, 25, -8, 1.5, 'kesakitan'], [65.35, 26, -8, 7, 'kaget_loncat', { e: 'out' }], [66.9, 26.5, -8, 8, 'kaget_loncat'],
  [67.45, 26.5, -8, 0.2, 'terduduk_lemas', { e: 'in' }], [68.4, 26.5, -8, 0.2, 'terduduk_lemas'], [69.4, 26, -8, 3, 'hantu_melayang', { e: 'out' }], [70.2, 0, -4, 3, 'hantu_melayang', { e: 'out' }], [70.9, 0, -4, 12, 'angkat_tangan', { e: 'out' }],
  // tarian kematian (ultimate) lalu terpental
  [75.8, 0, -4, 12, 'angkat_tangan'], [76.0, 0, -4, 12, 'kesakitan'], [76.5, -4, -6, 13, 'kaget_loncat'], [77.6, 26, -12, 5, 'hantu_jerit', { e: 'out' }],
  // kamehameha tunggal
  [79.0, 28, -14, 6, 'hantu_jerit'], [80.8, 28, -14, 6, 'kesakitan'], [82.5, 34, -17, 6, 'kesakitan'], [83.9, 34, -17, 5, 'kaget_loncat'], [84.6, 28, -14, 3, 'hantu_melayang'], [85.4, 28, -14, 6, 'hantu_jerit'],
  // adu sinar
  [88.0, 28, -14, 6, 'hantu_cakar'], [89.0, 28, -14, 6, 'hantu_jerit'], [95.4, 28, -14, 6, 'hantu_jerit'], [96.2, 28, -14, 6, 'kaget_loncat'], [97.4, 34, -16, 4, 'kesakitan'],
  [99.6, 34, -16, 4, 'kesakitan'], [102.6, 33, -15, 3, 'kesakitan'], [103.6, 30, -14, 1.5, 'hantu_melayang', { e: 'in' }],
  [104.0, 30, -14, 1.5, 'kesakitan'], [105.3, 31, -14, 1.5, 'kesakitan'], [105.45, 32, -15, 9, 'kaget_loncat', { e: 'out' }], [107.2, 32, -15, 9, 'kesakitan'], [107.95, 32, -15, 0, 'terduduk_lemas', { e: 'in' }],
  [111.4, 32, -15, 0, 'terduduk_lemas'], [112.4, -2.6, 2.5, 0, 'berlutut_lemas', { e: 'out' }], [120, -2.6, 2.5, 0, 'memohon'],
];
/* ======================================================================= PERISTIWA (efek + SFX) */
// at: 'H' (tokoh utama), 'G' (hantu) atau [u,v,y]. d = durasi.
// boulder: t = mulai terangkat, up = durasi mengangkat (lempar di t+up), cut = durasi melayang ke hantu.
export const EV = [
  // --- 0-8: ledakan aura
  { t: 0.0, k: 'flash', d: .7, a: 1 }, { t: 0.0, k: 'riser', d: 2.5 }, { t: 0.2, k: 'aura', d: 118, a: 0 }, { t: 1.0, k: 'rumble', d: 4 },
  { t: 2.5, k: 'flash', d: .9, a: 1 }, { t: 2.5, k: 'auraBlast', at: 'H' }, { t: 2.5, k: 'shock', at: [-3, 2, .1], R: 70, d: 2.2 }, { t: 2.5, k: 'boom', g: 1.3 }, { t: 2.6, k: 'lines', d: 1.2 },
  { t: 3.9, k: 'thud', g: 1 }, { t: 4.1, k: 'shock', at: [26, -12, .1], R: 8, d: 1 }, { t: 6.4, k: 'shriek', d: 1.6 },
  // --- 8-10: selendang vs dash kilat
  { t: 8.0, k: 'scarf', d: .9, from: 'G', to: [9, -9, 0], i: 0 }, { t: 8.0, k: 'scarf', d: .9, from: 'G', to: [8, -7, 0], i: 1 }, { t: 8.0, k: 'scarf', d: .9, from: 'G', to: [11, -10, 0], i: 2 },
  { t: 8.7, k: 'scarf', d: .9, from: 'G', to: [-6, -15, 0], i: 0 }, { t: 8.7, k: 'scarf', d: .9, from: 'G', to: [-5, -14, 0], i: 1 },
  { t: 9.4, k: 'scarf', d: .8, from: 'G', to: [12, -4, 0], i: 2 }, { t: 9.4, k: 'scarf', d: .8, from: 'G', to: [11, -3, 0], i: 3 },
  // --- 10-13: kombo balasan
  { t: 10.1, k: 'whoosh', g: 1.1 }, { t: 10.85, k: 'hit', at: 'G', s: 1 }, { t: 11.1, k: 'hit', at: 'G', s: 2 }, { t: 11.45, k: 'hit', at: 'G', s: 2 }, { t: 11.85, k: 'hit', at: 'G', s: 3 }, { t: 11.9, k: 'lines', d: .8 }, { t: 12.0, k: 'boom', g: .6 },
  // --- 13-16: tertangkap & aura pecah
  { t: 13.0, k: 'scarf', d: 2.0, from: 'G', to: 'H', i: 0, catch: 1 }, { t: 13.15, k: 'scarf', d: 1.9, from: 'G', to: 'H', i: 1, catch: 1 }, { t: 13.3, k: 'scarf', d: 1.8, from: 'G', to: 'H', i: 2, catch: 1 },
  { t: 14.7, k: 'flash', d: .5, a: .9 }, { t: 14.7, k: 'shock', at: 'H', R: 14, d: .9 }, { t: 14.7, k: 'boom', g: .9 }, { t: 14.7, k: 'auraBlast', at: 'H', small: 1 },
  // --- 16-23: portal pantul, adu fisik 2 ronde, duri tanah
  { t: 16.0, k: 'shriek', d: 1.2 }, { t: 16.8, k: 'spikefan', d: 1.2, from: 'G', to: 'H', n: 20, len: 22 },
  { t: 17.0, k: 'portal', at: [14.8, -6, 1], d: 1.2, id: 0 }, { t: 17.3, k: 'portal', at: [23, -3, 1.5], d: 1.2, id: 1 }, { t: 17.4, k: 'spikefan', d: 1.0, from: [23, -3, 1.5], to: 'G', n: 14, len: 8, refl: 1 },
  { t: 17.65, k: 'portal', at: [21.5, -4.5, 1], d: .8, id: 0 },
  { t: 18.2, k: 'hit', at: 'G', s: 1 }, { t: 18.5, k: 'hit', at: 'G', s: 2 }, { t: 18.85, k: 'hit', at: 'G', s: 2 },
  { t: 19.2, k: 'scarf', d: .3, from: 'G', to: 'H', i: 0 }, { t: 19.3, k: 'hit', at: 'H', s: 2 }, { t: 19.35, k: 'clang', g: 1 },
  { t: 19.9, k: 'whoosh', g: 1 },
  { t: 20.6, k: 'hit', at: 'G', s: 1 }, { t: 20.9, k: 'hit', at: 'G', s: 2 }, { t: 21.25, k: 'hit', at: 'G', s: 2 }, { t: 21.75, k: 'hit', at: 'G', s: 3 }, { t: 21.8, k: 'lines', d: .8 }, { t: 21.8, k: 'boom', g: .8 },
  { t: 22.8, k: 'shriek', d: 1.0 }, { t: 23.0, k: 'spikering', d: 1.6, c: [28, -9], r0: 1, r1: 16, n: 26 },
  { t: 23.2, k: 'whoosh', g: 1 }, { t: 24.0, k: 'whoosh', g: 1 },
  // --- 25-31: badai selendang -> perisai singkat -> ledakan perisai
  { t: 24.8, k: 'scarfspin', d: 5.8 }, { t: 25.8, k: 'shield', d: 4.8 }, { t: 25.9, k: 'shieldup' },
  { t: 26.8, k: 'shieldhit', at: 'H' }, { t: 27.3, k: 'shieldhit', at: 'H' }, { t: 27.8, k: 'shieldhit', at: 'H' }, { t: 28.3, k: 'shieldhit', at: 'H' }, { t: 28.8, k: 'shieldhit', at: 'H' }, { t: 29.3, k: 'shieldhit', at: 'H' }, { t: 29.8, k: 'shieldhit', at: 'H' },
  { t: 30.6, k: 'flash', d: .6, a: 1 }, { t: 30.6, k: 'shock', at: 'H', R: 34, d: 1.2 }, { t: 30.6, k: 'boom', g: 1.3 }, { t: 30.6, k: 'auraBlast', at: 'H' }, { t: 30.7, k: 'lines', d: .9 },
  // --- 31-42: gagak maut vs api raksasa
  { t: 31.0, k: 'shriek', d: 1.2 }, { t: 31.2, k: 'riser', d: 2.0 }, { t: 31.6, k: 'crowsOn', n: 64 },
  { t: 33.8, k: 'crowsDive', d: 1.6 }, { t: 35.2, k: 'whoosh', g: 1 }, { t: 35.8, k: 'riser', d: 1.6 },
  { t: 37.5, k: 'fire', d: 4.4, from: 'H', to: 'G' }, { t: 37.8, k: 'crowsBurn', d: 2.5 }, { t: 40.0, k: 'scarf', d: 1.6, from: 'G', to: 'H', i: 0 }, { t: 40.0, k: 'scarfspin', d: 1.8 },
  { t: 42.0, k: 'crowsOff' }, { t: 42.2, k: 'boom', g: .8 }, { t: 42.2, k: 'shock', at: [14, 2, .1], R: 18, d: 1.0 },
  // --- 42.6-54: duel udara
  { t: 42.6, k: 'rumble', d: 2 }, { t: 43.4, k: 'crack', at: [4, 12, 0] }, { t: 43.4, k: 'shock', at: [4, 12, .1], R: 14, d: .9 }, { t: 44.0, k: 'lines', d: 7.8 }, { t: 44.1, k: 'whoosh', g: 1.4 },
  { t: 45.3, k: 'clash', at: [4, 4, 16], s: 2 }, { t: 45.9, k: 'scarf', d: .6, from: 'G', to: 'H', i: 0 }, { t: 46.5, k: 'clash', at: [7, -14, 13], s: 2 }, { t: 47.2, k: 'scarf', d: .6, from: 'G', to: 'H', i: 1 }, { t: 47.6, k: 'clash', at: [-9, -8, 17], s: 2 },
  { t: 48.4, k: 'scarf', d: .6, from: 'G', to: 'H', i: 2 }, { t: 48.8, k: 'clash', at: [-8, 8, 14], s: 2 }, { t: 49.5, k: 'clash', at: [10, 8, 15], s: 2 }, { t: 50.2, k: 'scarf', d: .6, from: 'G', to: 'H', i: 3 }, { t: 50.6, k: 'clash', at: [16, -4, 13], s: 3 },
  { t: 51.5, k: 'clash', at: [3, -2, 25], s: 3 }, { t: 51.9, k: 'flash', d: .35, a: .9 }, { t: 52.0, k: 'whoosh', g: 1.2 },
  { t: 52.7, k: 'hit', at: [3, 1, 3], s: 3 }, { t: 52.8, k: 'crack', at: [3, 1, 0] }, { t: 52.8, k: 'shock', at: [3, 1, .1], R: 26, d: 1.2 }, { t: 52.8, k: 'boom', g: 1.4 }, { t: 52.8, k: 'flash', d: .45, a: 1 },
  // --- 54.4-61: HUJAN BATU (5 lemparan cepat)
  { t: 54.4, k: 'rumble', d: 1.4 }, { t: 55.2, k: 'crack', at: [4, 2, 0] },
  { t: 55.6, k: 'boulder', up: .5, cut: .5 }, { t: 56.0, k: 'scarf', d: .5, from: 'G', to: 'boulder', i: 0 }, { t: 56.05, k: 'scarf', d: .5, from: 'G', to: 'boulder', i: 1 }, { t: 56.6, k: 'boulderBreak' }, { t: 56.6, k: 'boom', g: .8 },
  { t: 56.65, k: 'boulder', up: .5, cut: .5 }, { t: 57.05, k: 'scarf', d: .5, from: 'G', to: 'boulder', i: 2 }, { t: 57.1, k: 'scarf', d: .5, from: 'G', to: 'boulder', i: 3 }, { t: 57.65, k: 'boulderBreak' }, { t: 57.65, k: 'boom', g: .8 },
  { t: 57.7, k: 'boulder', up: .5, cut: .5 }, { t: 58.1, k: 'scarf', d: .5, from: 'G', to: 'boulder', i: 0 }, { t: 58.15, k: 'scarf', d: .5, from: 'G', to: 'boulder', i: 1 }, { t: 58.7, k: 'boulderBreak' }, { t: 58.7, k: 'boom', g: .8 },
  { t: 58.75, k: 'boulder', up: .5, cut: .5 }, { t: 59.15, k: 'scarf', d: .5, from: 'G', to: 'boulder', i: 2 }, { t: 59.2, k: 'scarf', d: .5, from: 'G', to: 'boulder', i: 3 }, { t: 59.75, k: 'boulderBreak' }, { t: 59.75, k: 'boom', g: .8 },
  { t: 59.8, k: 'boulder', up: .5, cut: .5 }, { t: 60.8, k: 'boulderBreak' }, { t: 60.8, k: 'hit', at: 'G', s: 3 }, { t: 60.8, k: 'shock', at: 'G', R: 20, d: 1.0 }, { t: 60.8, k: 'boom', g: 1.4 }, { t: 60.8, k: 'flash', d: .4, a: .8 },
  // --- 61-69: serbuan fisik darat + banting dari udara
  { t: 61.3, k: 'whoosh', g: 1.1 }, { t: 62.1, k: 'hit', at: 'G', s: 1 }, { t: 62.4, k: 'hit', at: 'G', s: 2 }, { t: 62.75, k: 'hit', at: 'G', s: 2 },
  { t: 63.0, k: 'scarf', d: .3, from: 'G', to: 'H', i: 0 }, { t: 63.2, k: 'hit', at: 'H', s: 2 }, { t: 63.25, k: 'clang', g: 1 }, { t: 63.9, k: 'whoosh', g: 1 },
  { t: 64.6, k: 'hit', at: 'G', s: 1 }, { t: 64.9, k: 'hit', at: 'G', s: 2 }, { t: 65.25, k: 'hit', at: 'G', s: 3 }, { t: 65.3, k: 'lines', d: 1.6 }, { t: 65.3, k: 'boom', g: .9 },
  { t: 66.5, k: 'whoosh', g: 1.2 }, { t: 66.95, k: 'clash', at: 'G', s: 2 },
  { t: 67.45, k: 'hit', at: 'G', s: 3 }, { t: 67.5, k: 'crack', at: [26.5, -8, 0] }, { t: 67.5, k: 'shock', at: [26.5, -8, .1], R: 26, d: 1.2 }, { t: 67.5, k: 'boom', g: 1.5 }, { t: 67.5, k: 'flash', d: .45, a: 1 },
  // --- 68.8-76.8: portal mundur, tarian kematian vs perisai singkat, ledakan perisai
  { t: 69.0, k: 'portal', at: 'H', d: .7, id: 0 }, { t: 69.7, k: 'portal', at: [10, -2, 1], d: .7, id: 1 },
  { t: 70.0, k: 'riser', d: 1.4 }, { t: 70.4, k: 'shield', d: 5.5 }, { t: 70.5, k: 'shieldup' }, { t: 70.9, k: 'scarfspin', d: 5.0 }, { t: 71.0, k: 'spikering', d: 4.8, c: [0, -4], r0: 3, r1: 6, n: 24, orbit: 1 }, { t: 71.2, k: 'crowsOn', n: 90 }, { t: 71.6, k: 'tornado', d: 4.5 },
  { t: 71.8, k: 'shriek', d: 2 }, { t: 72.4, k: 'shieldhit', at: 'H' }, { t: 72.8, k: 'shieldhit', at: 'H' }, { t: 73.2, k: 'shieldhit', at: 'H' }, { t: 73.6, k: 'shieldhit', at: 'H' }, { t: 74.0, k: 'shieldhit', at: 'H' },
  { t: 74.4, k: 'shieldhit', at: 'H' }, { t: 74.8, k: 'shieldhit', at: 'H' }, { t: 75.2, k: 'shieldhit', at: 'H' }, { t: 75.6, k: 'shieldhit', at: 'H' },
  { t: 75.9, k: 'crowsOff' }, { t: 75.9, k: 'flash', d: .6, a: 1 }, { t: 75.9, k: 'shock', at: 'H', R: 40, d: 1.3 }, { t: 75.9, k: 'boom', g: 1.5 }, { t: 75.9, k: 'auraBlast', at: 'H' }, { t: 76.0, k: 'lines', d: 1.0 },
  // --- 77-85: kamehameha tunggal
  { t: 77.0, k: 'riser', d: 2.4 }, { t: 77.2, k: 'aura2', d: 8 }, { t: 78.4, k: 'pebbles', at: 'H', d: 6 }, { t: 78.8, k: 'kameCharge', d: 1.6 },
  { t: 80.4, k: 'beam', d: 3.4, from: 'H', to: 'G', col: 'kame', solo: 1 }, { t: 80.4, k: 'flash', d: .5, a: .9 }, { t: 80.4, k: 'boom', g: 1.4 }, { t: 80.6, k: 'lines', d: 3 },
  { t: 82.5, k: 'shock', at: 'G', R: 30, d: 1.2 }, { t: 82.5, k: 'boom', g: 1.0 }, { t: 83.8, k: 'crack', at: [34, -17, 0] },
  // --- 85-97: adu kamehameha vs gelombang gelap
  { t: 85.0, k: 'riser', d: 3.6 }, { t: 85.4, k: 'aura2', d: 11 }, { t: 86.0, k: 'pebbles', at: 'H', d: 6 }, { t: 86.2, k: 'kameCharge', d: 2.4 }, { t: 85.4, k: 'darkCharge', d: 3.2, at: 'G' },
  { t: 88.6, k: 'beam', d: 7.6, from: 'H', to: 'G', col: 'kame' }, { t: 88.6, k: 'beam', d: 7.6, from: 'G', to: 'H', col: 'dark' }, { t: 88.6, k: 'flash', d: .6, a: .9 }, { t: 88.6, k: 'boom', g: 1.4 },
  { t: 89.6, k: 'lines', d: 5 }, { t: 92.0, k: 'boom', g: 1.0 }, { t: 92.2, k: 'aura2pulse' }, { t: 92.3, k: 'flash', d: .4, a: .8 }, { t: 95.0, k: 'boom', g: 1.2 },
  { t: 96.2, k: 'megaflash' }, { t: 96.2, k: 'shock', at: 'G', R: 60, d: 2.4 }, { t: 96.2, k: 'boom', g: 1.8 }, { t: 96.4, k: 'crack', at: [28, -14, 0] },
  // --- 97.4-103.4: semburan api raksasa kedua
  { t: 97.4, k: 'riser', d: 2.2 }, { t: 98.6, k: 'whoosh', g: 1 },
  { t: 99.6, k: 'fire', d: 3.0, from: 'H', to: 'G' }, { t: 99.8, k: 'boom', g: .9 }, { t: 100.4, k: 'shock', at: 'G', R: 16, d: 1.0 }, { t: 102.8, k: 'boom', g: 1.0 },
  // --- 103.4-109: dash kilat, kombo, udara, banting
  { t: 103.4, k: 'whoosh', g: 1.2 }, { t: 104.2, k: 'hit', at: 'G', s: 1 }, { t: 104.5, k: 'hit', at: 'G', s: 2 }, { t: 104.85, k: 'hit', at: 'G', s: 2 }, { t: 105.3, k: 'hit', at: 'G', s: 3 }, { t: 105.35, k: 'lines', d: 1.6 }, { t: 105.4, k: 'boom', g: 1.0 },
  { t: 105.9, k: 'whoosh', g: 1.2 }, { t: 106.4, k: 'clash', at: 'G', s: 2 }, { t: 106.7, k: 'clash', at: 'G', s: 2 }, { t: 107.0, k: 'clash', at: 'G', s: 3 }, { t: 107.05, k: 'flash', d: .35, a: .9 },
  { t: 107.95, k: 'hit', at: 'G', s: 3 }, { t: 108.0, k: 'crack', at: [32, -15, 0] }, { t: 108.0, k: 'shock', at: [32, -15, .1], R: 30, d: 1.4 }, { t: 108.0, k: 'boom', g: 1.8 }, { t: 108.0, k: 'flash', d: .5, a: 1 },
  // --- 111-120: kembali, akhir
  { t: 111.4, k: 'whoosh', g: 1 }, { t: 112.4, k: 'thud', g: .8 }, { t: 112.6, k: 'fistglow', d: 6.4 }, { t: 113.0, k: 'heartbeat', d: 6 }, { t: 112.5, k: 'sadpad', d: 6.5 },
  { t: 119.0, k: 'flashIn', d: 1.0, a: 1 },
];
/* ======================================================================= KAMERA */
// tipe: 'mid' (tengah hero-hantu, sisi), 'over' (di belakang bahu tokoh X menghadap lawan), 'chase' (mengikuti X), 'wide' (tinggi)
// p: {d: jarak, h: tinggi, a: sudut orbit awal (rad), w: laju orbit, z: [fov awal, fov akhir], sk: guncangan, who: 'H'|'G'}
const C = (t, e, ty, p, who) => ({ t, e, ty, ...(who ? { who } : {}), p });
export const CAM = [
  C(0.0, 2.5, 'over', { d: 4.6, h: 1.5, a: .6, w: .03, z: [36, 30], sk: .15 }, 'H'),
  C(2.5, 3.3, 'mid', { d: 9, h: 2.0, a: 1.4, w: .1, z: [30, 62], sk: 2.2 }),
  C(3.3, 6.4, 'wide', { d: 40, h: 10, a: 1.1, w: .06, z: [48, 48], sk: .3 }),
  C(6.4, 8.0, 'over', { d: 6.0, h: 1.2, a: -.5, w: -.1, z: [38, 30], sk: .5 }, 'G'),
  C(8.0, 9.4, 'chase', { d: 9, h: 2.4, a: .9, w: 0, z: [40, 40], sk: .6 }, 'H'),
  C(9.4, 10.1, 'chase', { d: 8, h: 2.2, a: -.8, w: 0, z: [42, 42], sk: .8 }, 'H'),
  C(10.1, 10.8, 'chase', { d: 7, h: 1.8, a: 1.6, w: 0, z: [44, 40], sk: 1.0 }, 'H'),
  C(10.8, 12.4, 'mid', { d: 8, h: 1.6, a: .6, w: -.15, z: [36, 34], sk: 1.2 }),
  C(12.4, 13.0, 'over', { d: 5, h: 1.6, a: 2.6, w: -.05, z: [34, 30], sk: 1.0 }, 'H'),
  C(13.0, 14.7, 'over', { d: 6, h: 1.6, a: .5, w: .05, z: [36, 30], sk: .7 }, 'G'),
  C(14.7, 15.8, 'mid', { d: 14, h: 3, a: .5, w: .05, z: [46, 46], sk: 2.2 }),
  C(15.8, 17.0, 'over', { d: 8, h: 1.8, a: -.7, w: .06, z: [34, 28], sk: .4 }, 'G'),
  C(17.0, 17.9, 'mid', { d: 10, h: 2.2, a: 1.7, w: .1, z: [40, 40], sk: .6 }),
  C(17.9, 19.3, 'mid', { d: 7, h: 1.5, a: 1.0, w: .2, z: [36, 36], sk: 1.0 }),
  C(19.3, 20.3, 'over', { d: 5, h: 1.5, a: 2.4, w: 0, z: [34, 34], sk: 1.0 }, 'H'),
  C(20.3, 22.3, 'mid', { d: 7, h: 1.5, a: -.6, w: .2, z: [36, 34], sk: 1.0 }),
  C(22.3, 23.5, 'wide', { d: 22, h: 8, a: .2, w: .1, z: [44, 44], sk: .8 }),
  C(23.5, 25.8, 'chase', { d: 9, h: 2.2, a: -1.2, w: 0, z: [42, 42], sk: .8 }, 'H'),
  C(25.8, 30.4, 'over', { d: 8, h: 2.2, a: .6, w: .05, z: [40, 34], sk: .8 }, 'G'),
  C(30.4, 31.6, 'mid', { d: 16, h: 3, a: 2.8, w: 0, z: [44, 58], sk: 2.5 }),
  C(31.6, 33.8, 'mid', { d: 15, h: 3.5, a: 2.0, w: .08, z: [44, 44], sk: .5 }),
  C(33.8, 35.6, 'over', { d: 6.5, h: 1.5, a: 2.4, w: .05, z: [36, 32], sk: .5 }, 'H'),
  C(35.6, 37.5, 'over', { d: 5, h: 1.5, a: 2.3, w: 0, z: [36, 30], sk: .8 }, 'H'),
  C(37.5, 40.0, 'mid', { d: 16, h: 3, a: 1.0, w: .05, z: [42, 42], sk: 1.2 }),
  C(40.0, 42.6, 'mid', { d: 15, h: 3.2, a: -1.4, w: .08, z: [42, 42], sk: 1.2 }),
  C(42.6, 44.0, 'over', { d: 7, h: 1.0, a: .5, w: 0, z: [38, 56], sk: 1.5 }, 'H'),
  C(44.0, 46.0, 'chase', { d: 13, h: 4, a: 1.2, w: .2, z: [44, 44], sk: 1.0 }, 'H'),
  C(46.0, 48.5, 'mid', { d: 22, h: 5, a: .4, w: .3, z: [48, 48], sk: .8 }),
  C(48.5, 51.0, 'chase', { d: 12, h: 3, a: -1.4, w: .1, z: [44, 44], sk: 1.0 }, 'G'),
  C(51.0, 52.7, 'mid', { d: 26, h: 8, a: 2.6, w: .1, z: [46, 46], sk: .8 }),
  C(52.7, 54.4, 'mid', { d: 14, h: 2.0, a: .8, w: .05, z: [44, 40], sk: 3.0 }),
  C(54.4, 57.7, 'over', { d: 6, h: 1.8, a: 1.0, w: .02, z: [38, 36], sk: .8 }, 'H'),
  C(57.7, 59.8, 'mid', { d: 14, h: 2.2, a: -.8, w: .06, z: [42, 40], sk: .8 }),
  C(59.8, 61.2, 'over', { d: 7, h: 1.8, a: -.5, w: .05, z: [40, 34], sk: 1.6 }, 'G'),
  C(61.2, 62.0, 'chase', { d: 8, h: 2.0, a: 1.4, w: 0, z: [44, 40], sk: .8 }, 'H'),
  C(62.0, 63.3, 'mid', { d: 7, h: 1.5, a: 0.4, w: .15, z: [36, 36], sk: 1.2 }),
  C(63.3, 64.3, 'over', { d: 5, h: 1.6, a: 2.4, w: 0, z: [34, 34], sk: 1.0 }, 'H'),
  C(64.3, 66.0, 'mid', { d: 7, h: 1.5, a: 1.6, w: -.2, z: [36, 34], sk: 1.2 }),
  C(66.0, 67.2, 'chase', { d: 8, h: 3, a: .8, w: 0, z: [44, 40], sk: 1.0 }, 'H'),
  C(67.2, 68.8, 'mid', { d: 14, h: 2.0, a: 1.2, w: .05, z: [44, 38], sk: 3.0 }),
  C(68.8, 70.4, 'over', { d: 7, h: 1.6, a: 1.2, w: .05, z: [38, 34], sk: .8 }, 'H'),
  C(70.4, 73.0, 'wide', { d: 26, h: 6, a: .8, w: .1, z: [50, 50], sk: 1.0 }),
  C(73.0, 75.9, 'over', { d: 8, h: 1.8, a: 1.6, w: .08, z: [42, 36], sk: 1.6 }, 'H'),
  C(75.9, 77.6, 'mid', { d: 22, h: 4, a: 2.2, w: 0, z: [50, 50], sk: 3.0 }),
  C(77.6, 80.4, 'over', { d: 6, h: 1.2, a: .9, w: .02, z: [38, 32], sk: .5 }, 'H'),
  C(80.4, 83.8, 'mid', { d: 26, h: 3, a: 1.57, w: 0, z: [44, 44], sk: 2.5 }),
  C(83.8, 85.4, 'over', { d: 7, h: 1.6, a: -.6, w: .04, z: [38, 34], sk: .8 }, 'G'),
  C(85.4, 88.6, 'over', { d: 6.5, h: 1.4, a: 1.2, w: -.02, z: [34, 28], sk: 1.0 }, 'H'),
  C(88.6, 91.6, 'mid', { d: 40, h: 4, a: 1.57, w: 0, z: [44, 44], sk: 2.5 }),
  C(91.6, 94.0, 'mid', { d: 26, h: 3, a: 1.57, w: 0, z: [40, 34], sk: 3.0 }),
  C(94.0, 96.2, 'mid', { d: 44, h: 8, a: 1.9, w: .05, z: [50, 50], sk: 3.0 }),
  C(96.2, 97.6, 'wide', { d: 50, h: 12, a: 1.3, w: 0, z: [52, 52], sk: 3.5 }),
  C(97.6, 99.6, 'over', { d: 6, h: 1.6, a: 1.2, w: .02, z: [38, 34], sk: .8 }, 'H'),
  C(99.6, 103.4, 'mid', { d: 24, h: 3, a: 1.0, w: .05, z: [42, 42], sk: 1.2 }),
  C(103.4, 104.4, 'chase', { d: 8, h: 2.0, a: 1.2, w: 0, z: [44, 40], sk: 1.0 }, 'H'),
  C(104.4, 105.9, 'mid', { d: 8, h: 1.6, a: .4, w: .15, z: [36, 36], sk: 1.5 }),
  C(105.9, 107.9, 'chase', { d: 10, h: 4, a: -.5, w: .1, z: [44, 44], sk: 1.2 }, 'H'),
  C(107.9, 109.2, 'mid', { d: 12, h: 2.0, a: 1.0, w: .05, z: [44, 38], sk: 3.0 }),
  C(109.2, 111.4, 'mid', { d: 18, h: 3, a: 1.0, w: .05, z: [44, 44], sk: .5 }),
  C(111.4, 112.4, 'chase', { d: 9, h: 1.8, a: -2.0, w: 0, z: [40, 40], sk: .5 }, 'H'),
  C(112.4, 120.1, 'mid', { d: 9, h: 1.5, a: 1.9, w: -.01, z: [40, 28], sk: .12 }),
];
/* ======================================================================= evaluasi (murni) */
const ease = { lin: u => u, io: u => u * u * (3 - 2 * u), out: u => 1 - Math.pow(1 - u, 3), in: u => u * u * u };
export function evalKeys(K, f) {
  let i = 0; for (let k = 0; k < K.length; k++) { if (K[k][0] <= f) i = k; else break; }
  const a = K[i], b = K[i + 1]; const o = a[5] || {}; let u = b && !(b[5] && b[5].tp) ?  Math.max(0, Math.min(1, (f - a[0]) / Math.max(1e-6, b[0] - a[0]))) : 0;
  const ax = a[1] == null ? (i > 0 ? prevPos(K, i)[0] : 0) : a[1], az = a[2] == null ? (i > 0 ? prevPos(K, i)[1] : 0) : a[2];
  const bx = b ? (b[1] == null ? ax : b[1]) : ax, bz = b ? (b[2] == null ? az : b[2]) : az;
  const w = ease[o.e || 'io'](u); const ay = a[3] || 0, by = b ? (b[3] || 0) : ay;
  const tpn = !!(b && b[5] && b[5].tp); return { nextTp: tpn, remain: b ? b[0] - f : 99, tpNow: !!o.tp, u: ax + (bx - ax) * w, v: az + (bz - az) * w, y: ay + (by - ay) * w, pose: a[4], opt: o, lt: f - a[0], dash: !!o.dash, seg: u, spd: b ? Math.hypot(bx - ax, bz - az, by - ay) / Math.max(1e-6, b[0] - a[0]) : 0, i };
}
function prevPos(K, i) { for (let k = i - 1; k >= 0; k--) if (K[k][1] != null) return [K[k][1], K[k][2]]; return [0, 0]; }
