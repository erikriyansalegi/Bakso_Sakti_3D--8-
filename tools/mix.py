# -*- coding: utf-8 -*-
import sys, json, wave, subprocess, os
import numpy as np
from scipy import signal
sys.path.insert(0, os.path.dirname(__file__))
from synth import *
from music import *
INTRO, OUTRO = 4.0, 4.0
NAR = '/mnt/user-data/attachments/da8c7526-188b-547a-8e18-4f8ffd280081/e75ddafc-Narasi.wav'
OUT = '/home/claude/work/proj'
w = wave.open(NAR); nar24 = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768; w.close()
nar = signal.resample_poly(nar24, 147, 80)   # 24000 -> 44100
NAR_DUR = len(nar) / SR
TOTAL = INTRO + NAR_DUR + OUTRO
print('narasi', NAR_DUR, 'total', TOTAL)
def T(s):
    p = s.split(':'); v = 0.0
    for x in p: v = v * 60 + float(x)
    return v
S = lambda t: t + INTRO
# ---------------------------------------------------------------- envelope narasi (ducking + lip-sync)
hop = int(.02 * SR)   # 50 Hz
nn = len(nar) // hop; rms = np.sqrt(np.array([np.mean(nar[i * hop:(i + 1) * hop + hop // 2] ** 2) for i in range(nn)]))
env50 = np.concatenate([np.zeros(int(INTRO * 50)), rms, np.zeros(int(OUTRO * 50) + 2)])
def smooth_env(e, att, rel, fs=50):
    o = np.zeros_like(e); a = np.exp(-1 / (att * fs)); r = np.exp(-1 / (rel * fs)); y = 0
    for i, v in enumerate(e):
        y = a * y + (1 - a) * v if v > y else r * y + (1 - r) * v
        o[i] = y
    return o
speak = np.clip((smooth_env(env50, .04, .45) - .012) / .03, 0, 1)
speak_sfx = np.clip((smooth_env(env50, .05, .3) - .02) / .05, 0, 1)
def duck_curve(depth, sp):
    g = 1 - depth * sp; t50 = np.arange(len(g)) / 50; tt_ = np.arange(int(TOTAL * SR)) / SR
    return np.interp(tt_, t50, g).astype(np.float32)
# lip-sync: bukaan mulut 0..1
vol = env50 / (np.percentile(env50[env50 > .01], 92) + 1e-6); lip = np.clip(smooth_env(vol, .02, .06) , 0, 1.2)
json.dump({'fps': 50, 'intro': INTRO, 'outro': OUTRO, 'narDur': NAR_DUR, 'total': TOTAL, 'lip': [int(round(min(1.2, v) * 100)) for v in lip]}, open(OUT + '/data/envelope.json', 'w'))
# ---------------------------------------------------------------- MUSIK
mus = Bus(TOTAL + 3)
sec_cheer(mus, 0, S(T('0:29.9')), 60, 104, 1)
sec_sad(mus, S(T('0:29.9')), S(T('0:36.4')))
sec_cheer(mus, S(T('0:36.4')), S(T('0:56.0')), 62, 112, 2)
sec_tension(mus, S(T('0:56.0')), S(T('1:17.6')), 45, 116, 3, .8)
sec_tension(mus, S(T('1:17.6')), S(T('1:35.4')), 45, 132, 4, 1.3)
sec_drone(mus, S(T('1:35.4')), S(T('1:50.0')), 40, 5, True, 1.4)
for i, m in enumerate((64, 62, 60, 57)): mus.add(n_piano(m + 12, 3.0, .6), S(T('1:40.0')) + i * 2.4, .5)   # lonceng/piano lambat saat slow-mo
sec_heroic(mus, S(T('1:49.9')), S(T('1:58.5')), 57, 132, 5)
sec_action(mus, S(T('1:58.3')), S(T('2:02.4')), 45, 150, 6)
mus.add(n_pad(57, 8, .5, .5, 2, vel=.55), S(T('2:02.4')), .5)
sec_piano(mus, S(T('2:02.6')), S(T('2:12.9')), 64, 60, [(0, 'M'), (5, 'M'), (3, 'M'), (4, 'M')], 8, False, .7, True, False)
sec_drone(mus, S(T('2:12.9')), S(T('2:47.0')), 38, 9, True, 1.0)
sec_cheer(mus, S(T('2:55.4')), S(T('3:37.0')), 57, 98, 11, sad=True)   # nyeleneh-seram: gosip pelanggan
sec_heroic(mus, S(T('3:37.2')), S(T('4:04.6')), 55, 112, 12)
sec_drone(mus, S(T('4:04.9')), S(T('4:24.3')), 36, 13, True, .6)
sec_drone(mus, S(T('4:24.4')), S(T('5:01.7')), 34, 14, False, .5)
swell(mus, S(T('4:44.0')), 17, 42, 'dark')
sec_action(mus, S(T('5:01.8')), S(T('6:06.3')), 40, 148, 15)
mus.add(sfx_hit(55, 3.0), S(T('5:01.8')), .0)
sec_piano(mus, S(T('6:12.0')), S(T('6:29.8')), 62, 56, None, 16, True, .8, True, True)
sec_musicbox(mus, S(T('6:30.0')), S(T('6:46.5')), 72, 17)
sec_piano(mus, S(T('6:46.8')), S(T('7:29.0')), 57, 52, None, 18, True, .85, False, True)
sec_tension(mus, S(T('7:29.4')), S(T('7:55.0')), 41, 90, 19, .6); swell(mus, S(T('7:34.0')), 20, 41, 'dark')
sec_piano(mus, S(T('7:55.3')), S(T('8:25.8')), 60, 54, None, 20, True, .8, True, True)
sec_warm(mus, S(T('8:25.9')), S(T('8:46.0')), 60, 66, 21, False, True)
sec_warm(mus, S(T('8:46.0')), S(T('9:16.0')), 62, 72, 22, True, True)
mus.add(n_pad(74, 10, .8, 2.5, 3, vel=.4), S(T('9:08.0')), .4); mus.add(n_choir(86, 9, .35, 2.0), S(T('9:08.0')), .35)
mus.add(n_pad(60, 6, .3, 1.5, 2.0, vel=.4), S(T('9:16.0')), .4)
# retak ranting: hening, lalu komedi
for i, m in enumerate((67, 64, 60, 55)): mus.add(n_brass(m - 12, .55, .7), S(T('9:41.6')) + i * .45, .0)  # (tak dipakai; diganti sad-pluck sfx)
sec_playful(mus, S(T('9:47.5')), S(T('10:00.3')), 60, 92, 23)
sec_ending(mus, S(T('10:00.3')), TOTAL + 1.5, 60)
IR = reverb_ir(2.4, 7); mus.b = reverb(mus.b, IR, .26).astype(np.float32)
# normalisasi musik: RMS saat narasi bicara -> target
mb = mus.b[:int(TOTAL * SR)]
mb = mb * duck_curve(.66, speak)[:, None]
sp_mask = np.interp(np.arange(len(mb)) / SR, np.arange(len(speak)) / 50, speak) > .5
nar_pad = np.concatenate([np.zeros(int(INTRO * SR)), nar, np.zeros(len(mb) - len(nar) - int(INTRO * SR))])[:len(mb)]
nar_rms = np.sqrt(np.mean(nar_pad[sp_mask] ** 2))
mus_rms = np.sqrt(np.mean(mb[sp_mask] ** 2))
MUS_GAIN = nar_rms * 10 ** (-15.5 / 20) / mus_rms
mb = (mb * MUS_GAIN).astype(np.float32)
print('narasi rms', 20 * np.log10(nar_rms), 'musik rms (saat bicara)', 20 * np.log10(np.sqrt(np.mean(mb[sp_mask] ** 2))))
# ---------------------------------------------------------------- SFX
fx = Bus(TOTAL + 3); log = []
def ev(t, sig, gain=1.0, pan=0.0, name=''):
    fx.add(sig, S(T(t)) if isinstance(t, str) else S(t), gain, pan); log.append((S(T(t)) if isinstance(t, str) else S(t), len(sig) / SR, gain, name))
# --- Hari: ambient
fx.add(sfx_birds(S(T('4:04.0')), 31, .9), 0, .55, .0); fx.add(lp(sfx_birds(S(T('4:04.0')), 32, .6), 6000), 0, .4, -.5)
fx.add(lp(pink(S(T('4:04.0')) + 1, 5), 450) * .5, 0, .5)                      # dengung lalu lintas jauh
for k in range(5): ev(f'{k*47+8}', sfx_motor(5.0, 90, 150, True, 40 + k) * .35, 1.1, 0, 'motor lewat jauh')
ev('0:03.0', sfx_tok(3, .2, 900), 1.6, .3, 'tok-tok mangkok bakso jauh')
fx.add(sfx_cart(15.5, 5), S(10.0), .75, 0)                                 # roda gerobak (bagian 1)
fx.add(sfx_cart(14, 6), S(T('0:17.9')), .6, 0)
ev('0:08.5', sfx_chime((784, 988, 1175), .12, 2.0, .7), .35, 0, 'sparkle surga')
ev('0:35.9', sfx_sad_pluck(1.4), .9, 0, 'trombon sedih "Five!"')
ev('0:41.6', sfx_slurp(.5), .0, 0, '')
ev('0:47.3', sfx_tok(5, .16, 960), 2.8, .2, 'tok-tok dagang bakso')
ev('0:51.0', sfx_laugh_ha(.8), .0, 0, '')
# --- kecelakaan
ev('0:55.8', sfx_motor(4.6, 70, 230, True, 6), 1.0, 0, 'motor meraung mendekat')
fx.add(sfx_bell_crossing(T('2:02.4') - T('0:58.4'), 2.4), S(T('0:58.4')), .7, 0)   # bel perlintasan
ev('1:05.0', sfx_whoosh(.5, 800, 3500, 3), .7, 0, 'palang terhantam')
ev('1:04.9', sfx_thud(90, .35), .8, 0, 'palang kayu')
ev('1:07.6', sfx_gravel(.9), .9, .2, 'kerikil')
ev('1:08.4', sfx_skid(1.3), 1.0, .2, 'rem selip')
ev('1:10.2', sfx_clang(430, 1.2, 4, .8), .8, .3, 'rel logam')
ev('1:11.4', sfx_impact(1.6, 3), 1.0, .2, 'skuter terbalik')
ev('1:12.2', sfx_clang(250, 1.4, 6, .8), .7, .1, 'skuter terseret')
ev('1:13.6', sfx_thud(70, .6), 1.0, 0, 'kepala menghantam rel')
ev('1:13.6', sfx_clang(700, 1.4, 8, .7), .7, 0, 'denting rel')
fx.add(sfx_rumble(T('1:23.0') - T('1:17.6'), 4), S(T('1:17.6')), .9, 0)               # tanah bergetar
ev('1:22.0', sfx_train_horn(3.2), 1.0, .5, 'klakson kereta')
ev('1:24.8', sfx_train_horn(2.0, (311.1, 392.0, 466.2), 3), 1.0, .4, 'klakson kereta 2')
fx.add(sfx_rumble(T('1:35.4') - T('1:23.0'), 7, 44) * 1.2, S(T('1:23.0')), .85, 0)
ev('1:23.4', sfx_riser(11.0, 3, 200, 2400), .45, 0, 'riser tegang')
ev('1:27.4', sfx_heartbeat(14, 96), .95, 0, 'detak jantung')
ev('1:35.4', sfx_whoosh(.55, 400, 5000, 5), .8, 0, 'whoosh kekuatan')
ev('1:37.7', sfx_chime((1318, 1568, 1975, 2637), .08, 2.4, .9), .8, 0, 'chime emas')
ev('1:39.6', sfx_slowmo(5.5), 1.0, 0, 'waktu melambat')
ev('1:42.6', sfx_chime((2093, 2637, 3136, 3951), .15, 3.0, 1.3), .5, 0, 'tetes hujan membeku')
ev('1:45.0', sfx_clang(180, 6.0, 7, .55), .6, .3, 'roda baja menggiling lambat')
fx.add(lp(sfx_train_pass(11.0, 3), 1100) * 1.0 + 0, S(T('1:44.0')), .0, 0)
ev('1:49.7', sfx_whoosh(.45, 600, 7000, 9, .9), 1.0, 0, 'kilatan emas')
ev('1:49.8', sfx_chime((1046, 1318, 1568, 2093), .05, 1.8, .6), .7, 0, 'chime kilat')
ev('1:51.7', sfx_thud(110, .25), .6, 0, 'cengkeram kerah')
ev('1:54.4', sfx_whoosh(.6, 300, 3000, 11), .9, 0, 'menarik')
ev('1:55.4', sfx_gravel(.6, 44), .7, .1, 'terguling di rumput')
ev('1:56.6', sfx_train_pass(8.0, 12), 1.0, 0, 'kereta barang menderu lewat')
ev('1:57.0', sfx_train_horn(2.6, (311.1, 392.0, 466.2), 5, .02), 1.0, .2, 'klakson dekat')
ev('2:00.0', sfx_gust(3.0, 5), .8, 0, 'angin & debu')
ev('2:02.6', sfx_heartbeat(5, 78), .5, 0, 'napas lega')
ev('2:06.3', sfx_tink(2200, .5), .0, 0, '')
ev('2:13.0', sfx_whisper(2.4, 4), .9, -.4, 'bisikan')
ev('2:18.6', sfx_rev_swell(3.0, 5), 1.3, 0, 'swell')
ev('2:30.0', sfx_hit(70, 2.6, 4), .85, 0, 'stinger hantu muncul')
ev('2:30.0', sfx_screech(1.4, 3), .25, .5, 'jeritan jauh')
ev('2:39.3', sfx_whisper(3.0, 7), .9, .3, 'bisikan roh')
# --- pelanggan
fx.add(sfx_murmur(T('3:37.0') - T('3:03.8'), 3, 5), S(T('3:03.8')), .75, 0)
for i, tm in enumerate(('3:04.4', '3:07.0', '3:10.2', '3:12.0', '3:30.6', '3:35.0')): ev(tm, sfx_slurp(.9, i), 1.7, -.3 + .12 * i, 'seruput kuah')
ev('3:03.6', sfx_tok(2, .3, 900), 2.2, .3, 'tok-tok')
ev('3:15.0', sfx_clang(1400, .5, 3, .6), 1.6, .3, 'sendok menunjuk')
ev('3:27.0', sfx_whoosh(.5, 400, 2000, 2), .3, 0, '')
ev('3:41.3', sfx_sad_pluck(.7), .0, 0, '')
ev('3:49.8', sfx_hit(62, 2.4, 6), .8, 0, 'tekad pahlawan')
ev('3:57.0', sfx_chime((659, 784, 988), .1, 2.0, .8), .5, 0, 'aura kecil')
ev('4:00.9', sfx_riser(3.0, 6, 300, 2200), 1.2, 0, 'riser keputusan')
# --- malam
NIGHT0 = S(T('4:04.8')); fx.add(sfx_crickets(TOTAL - NIGHT0 + 1, 3), NIGHT0, .75, 0); fx.add(lp(pink(TOTAL - NIGHT0 + 1, 8), 300) * .18, NIGHT0, 1.0)
ev('4:04.9', sfx_chime((523, 659, 784), .3, 3.0, 1.0), .25, 0, 'transisi malam')
fx.add(sfx_hum(T('4:24.3') - T('4:09.5'), 100, 4, .25), S(T('4:09.5')), .6, 0)
fx.add(sfx_steps(14, .62, 4), S(T('4:08.4')), .8, 0)
ev('4:24.4', sfx_power_down(1.4), 1.0, 0, 'lampu mati')
ev('4:28.6', sfx_rumble(5.5, 9, 30), .9, 0, 'kegelapan')
ev('4:33.0', sfx_whisper(3.0, 11), .6, -.6, 'bisikan gelap')
ev('4:44.9', sfx_cloth(5.5, 6), .95, 0, 'gaun mengembang membentuk kubah')
ev('4:55.0', sfx_hit(46, 3.0, 8), .7, 0, 'kubah menutup')
ev('5:01.9', sfx_hit(50, 2.5, 3), 1.0, 0, 'serangan')
for i, tm in enumerate(('5:02.4', '5:04.3', '5:05.6', '5:06.4', '5:08.2')): ev(tm, sfx_whip(3 + i), 1.0, (-.7, .6, -.3, .7, 0)[i], 'cambuk kain')
ev('5:13.2', sfx_fizzle(1.8, 6), 1.0, 0, 'perisai gagal')
ev('5:19.5', sfx_rev_swell(2.5, 9), .5, 0, 'tekanan')
ev('5:26.9', sfx_impact(1.5, 5), 1.0, .3, 'bahu terhantam')
ev('5:28.5', sfx_thud(80, .6), .9, -.3, 'menabrak kulit kayu')
ev('5:29.4', sfx_hit(60, 2.2, 12), .9, 0, 'hantu muncul dekat')
ev('5:29.5', sfx_screech(.9, 4), .5, .2, 'desis')
for i, tm in enumerate(('5:39.2', '5:40.1', '5:40.9', '5:41.6')): ev(tm, sfx_whip(10 + i), 1.0, (-.5, .5, -.2, .4)[i], 'cambuk beruntun')
ev('5:43.9', sfx_whoosh(.5, 500, 6000, 4), .9, .4, 'gelombang energi gelap')
ev('5:47.0', sfx_whoosh(.5, 400, 4000, 8), .7, -.4, 'menghindar')
ev('5:51.4', sfx_screech(3.0, 9), 1.0, 0, 'jeritan hantu')
ev('5:58.0', sfx_riser(8.0, 10, 150, 3800), .55, 0, 'energi terkumpul')
# --- hening, emosional
ev('6:06.4', sfx_heartbeat(6, 62), 1.0, 0, 'detak jantung')
ev('6:20.8', sfx_chime((880, 1175, 1568, 1760), .22, 4.0, 1.8), .9, 0, 'sentuhan tangan')
ev('6:29.9', sfx_tape(2.4, 5), .8, 0, 'kaset diputar mundur')
fx.add(sfx_murmur(5.0, 21, 3) * .5, S(T('6:30.5')), .0, 0)
ev('6:35.0', sfx_train_horn(3.0, (261.6, 329.6, 392.0), 4), .7, .5, 'klakson kereta lama (kilas balik)')
ev('6:40.0', sfx_rumble(6.0, 5, 40), .55, 0, 'kereta menikung')
ev('6:46.9', sfx_whoosh(.4, 500, 2500, 5), .9, 0, 'dorongan ibu')
ev('6:47.6', sfx_train_pass(6.0, 21), .9, 0, 'kereta menghantam (kilas balik)')
ev('6:52.5', sfx_hit(55, 3.2, 14), .55, 0, 'duka')
ev('7:18.8', sfx_screech(1.6, 11), .22, .4, 'jeritan peringatan samar')
ev('7:29.3', sfx_hit(65, 2.4, 3), .8, 0, 'sting: putranya')
ev('7:34.4', sfx_chime((880, 1108, 1318), .18, 3.5, 1.3), .55, 0, 'energi mengikat')
ev('7:43.9', sfx_fizzle(3.0, 8), .55, 0, 'jiwa terkoyak')
ev('7:45.0', sfx_rev_swell(4.0, 12), .55, 0, '')
ev('8:13.2', sfx_tink(3300, 1.3), 1.0, .2, 'cangkir porselen')
ev('8:17.0', sfx_chime((784, 988, 1175, 1568, 1975), .2, 5.0, 2.0), .9, 0, 'cahaya emas lembut')
ev('8:38.9', sfx_whoosh(1.4, 300, 3500, 3, 1.0), .7, 0, 'energi ruang')
ev('8:42.5', sfx_chime((1046, 1318, 1568, 1975, 2349), .12, 3.2, 1.2), .6, 0, '')
# --- mimpi (padang)
fx.add(sfx_birds(T('9:00.0') - T('8:46.0'), 51, 1.4), S(T('8:46.0')), .6, 0); fx.add(lp(pink(T('9:00.0') - T('8:46.0'), 3), 700) * .12, S(T('8:46.0')), 1.0)
ev('8:55.6', sfx_chime((1568, 1975, 2349, 3136), .08, 3.0, 1.2), .5, 0, 'pelukan')
ev('9:00.0', sfx_cheer_sparkle(3.5), .8, 0, 'kubah memudar jadi debu emas')
ev('9:07.4', sfx_chime((1046, 1318, 1568, 2093, 2637), .15, 5.0, 1.8), .7, 0, 'senyum hangat')
ev('9:12.2', sfx_riser(4.4, 13, 800, 7000), .35, 0, 'naik ke bintang')
ev('9:16.0', sfx_chime((2093, 2637, 3136, 3951, 4186), .1, 4.0, 1.5), .5, 0, 'bintang')
ev('9:18.1', sfx_power_up(1.6), 1.0, 0, 'lampu jalan menyala')
ev('9:18.1', sfx_hum(5.0, 100, 4, .0) * .4, .5, 0, 'dengung lampu')
ev('9:22.2', sfx_gust(2.0, 8), .25, 0, '')
ev('9:24.5', sfx_wood_crack(1.2, 4), 1.0, 0, 'ranting retak')
ev('9:27.6', sfx_wood_crack(1.5, 6), 1.0, .2, 'ranting patah')
ev('9:30.6', sfx_thud(60, .6), 1.0, .3, 'cabang jatuh')
ev('9:31.6', sfx_debris(2.4, 5), 1.0, .2, 'gerobak hancur')
ev('9:32.8', sfx_impact(1.8, 9), .9, .2, '')
ev('9:36.6', sfx_debris(1.5, 8), .5, -.2, 'serpihan')
ev('9:44.7', sfx_pot_roll(3.4, 3), 1.0, .5, 'panci menggelinding')
ev('9:41.8', sfx_sad_pluck(1.4), .0, 0, '')
RAIN0 = S(T('9:47.6')); fx.add(sfx_rain(TOTAL - RAIN0 + 1, 3), RAIN0, .9, 0)
ev('9:47.6', sfx_laugh_ha(.8, 5), .25, 0, 'tawa kecil')
ev('10:00.4', sfx_chime((1046, 1318, 1568, 2093), .2, 5.0, 2.0), .5, 0, 'penutup')
fxb = fx.b[:int(TOTAL * SR)]
IR2 = reverb_ir(1.2, 3, 7000); fxb = reverb(fxb, IR2, .12).astype(np.float32)
fxb = fxb * duck_curve(.22, speak_sfx)[:, None]
FX_GAIN = nar_rms * 10 ** (-3.0 / 20)    # puncak rata-rata SFX relatif narasi
sfx_rms_global = np.sqrt(np.mean(fxb[sp_mask] ** 2)); fxb *= 0.0 + 0.0 + (FX_GAIN / max(np.sqrt(np.mean(np.max(np.abs(fxb), axis=1) ** 2)), 1e-6)) * 0 + 1.0
# skala SFX sehingga puncak lokal (tiap event) kira-kira setara ~ -9 dB dari puncak narasi
fxb = fxb * 0.62
# ---------------------------------------------------------------- mix akhir
nar_full = np.stack([nar_pad, nar_pad], 1).astype(np.float32)
mix = nar_full * 0.9 + mb + fxb
pk = np.abs(mix).max(); print('puncak mix sebelum limiter', pk)
def limiter(x, thr=.92):
    return np.where(np.abs(x) > thr, np.sign(x) * (thr + (1 - thr) * np.tanh((np.abs(x) - thr) / (1 - thr))), x)
mix = limiter(mix); mix *= .97 / max(1e-6, np.abs(mix).max())
# ---------------------------------------------------------------- audit audibilitas SFX
rep = []
for (t, d, g, name) in log:
    if g < .2 or not name: continue
    i, j = int(t * SR), min(int((t + min(d, 1.5)) * SR), len(mix))
    if j - i < 100: continue
    r_fx = np.sqrt(np.mean(fxb[i:j] ** 2)); r_nar = np.sqrt(np.mean(nar_pad[i:j] ** 2)) + 1e-6; r_mus = np.sqrt(np.mean(mb[i:j] ** 2)) + 1e-6
    rep.append((t - INTRO, name, 20 * np.log10(r_fx / r_nar), 20 * np.log10(r_fx / r_mus)))
json.dump([{'t': round(a, 2), 'sfx': b, 'vs_narasi_dB': round(float(c), 1), 'vs_musik_dB': round(float(d), 1)} for a, b, c, d in rep], open('/home/claude/work/audio/sfx_audit.json', 'w'), ensure_ascii=False, indent=1)
print('SFX terlemah vs narasi (dB):', sorted(((round(float(c), 1), b) for a, b, c, d in rep))[:6])
# ---------------------------------------------------------------- tulis keluaran
def write_mp3(x, path, br='160k'):
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(x.shape[1] if x.ndim > 1 else 1), '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, path], stdin=subprocess.PIPE)
    p.communicate(pcm.tobytes()); assert p.returncode == 0
os.makedirs(OUT + '/audio', exist_ok=True)
write_mp3(mix, OUT + '/audio/mix_full.mp3', '160k')
write_mp3(nar_full[:, :1] * .9, OUT + '/audio/stem_narasi_offset.mp3', '96k')
write_mp3(mb, OUT + '/audio/stem_musik_ducked.mp3', '128k')
write_mp3(fxb, OUT + '/audio/stem_sfx.mp3', '128k')
print('selesai', TOTAL)
