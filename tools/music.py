# -*- coding: utf-8 -*-
"""Instrumen + bagian musik latar. Semua deterministik."""
import numpy as np
from synth import *
mf = lambda m: 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)
MAJ = [0, 2, 4, 5, 7, 9, 11]; MIN = [0, 2, 3, 5, 7, 8, 10]; PENT = [0, 2, 4, 7, 9]; MPENT = [0, 3, 5, 7, 10]
def sc(root, scale, deg): o, i = divmod(deg, len(scale)); return root + 12 * o + scale[i]

def n_pluck(m, d, br=.5, vel=.8):
    f = float(mf(m)); n = N(d); x = lp(osc(f, d, 'saw'), 700 + 4200 * br, 2) * env_exp(n, .22 + .1 * br) + .35 * np.sin(2 * np.pi * f * tt(d)) * env_exp(n, .3)
    k = np.sin(2 * np.pi * f * 2 * tt(d)) * env_exp(n, .05) * .3; return (x + k) * vel * fade(np.ones(n), .003, .02)
def n_marimba(m, d, vel=.8):
    f = float(mf(m)); n = N(max(d, .6)); tn = tt(max(d, .6)); x = np.sin(2 * np.pi * f * tn) * env_exp(n, .35) + .45 * np.sin(2 * np.pi * f * 4 * tn) * env_exp(n, .07) + .2 * np.sin(2 * np.pi * f * 9.2 * tn) * env_exp(n, .02)
    return x * vel * .8
def n_piano(m, d, vel=.8, seed=1):
    f = float(mf(m)); dd = max(d, .8) + .6; n = N(dd); tn = tt(dd); tau = 2.2 / (f / 180) ** .45; x = 0
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + .0004 * k * k); x = x + (1.0 / k ** 1.1) * np.sin(2 * np.pi * fk * tn + k) * env_exp(n, tau / (k ** .55))
    x = x + .25 * lp(noise(dd, seed + int(m)), 2500) * env_exp(n, .012); return x * vel * .55 * fade(np.ones(n), .001, .08)
def n_pad(m, d, br=.5, att=.8, rel=1.2, det=.004, vel=.6):
    f = float(mf(m)); n = N(d); x = 0
    for dt in (-det, 0, det): x = x + osc(f * (1 + dt), d, 'saw') * .33
    x = lp(x, 500 + 3000 * br, 2); return x * env_adsr(n, att, .3, .85, rel) * vel
def n_str(m, d, att=.35, vel=.6, trem=0.0, br=.55):
    f = float(mf(m)); n = N(d); tn = tt(d); vib = 1 + .004 * np.sin(2 * np.pi * 5.4 * tn) * np.minimum(1, tn / .6); ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = (2 * ((ph / (2 * np.pi)) % 1) - 1) * .55 + (2 * (((ph * 1.004) / (2 * np.pi)) % 1) - 1) * .45; x = lp(x, 900 + 3500 * br, 2)
    if trem: x *= 1 - trem * (.5 + .5 * np.sin(2 * np.pi * 11 * tn))
    return x * env_adsr(n, att, .2, .9, .5) * vel
def n_brass(m, d, vel=.7):
    f = float(mf(m)); n = N(d); tn = tt(d); ph = 2 * np.pi * np.cumsum(f * (1 + .002 * np.sin(2 * np.pi * 5 * tn))) / SR; x = (2 * ((ph / (2 * np.pi)) % 1) - 1)
    cut = np.minimum(1, tn / .15) * 2800 + 500; out = lp(x, 2400, 2) * env_adsr(n, .08, .15, .8, .25)
    return out * vel * .8
def n_bass(m, d, vel=.9):
    f = float(mf(m)); n = N(d); x = osc(f, d, 'tri') * .7 + np.sin(2 * np.pi * f * tt(d)) * .6; return x * env_adsr(n, .01, .1, .75, .12) * vel
def n_harp(m, d, vel=.7):
    f = float(mf(m)); dd = max(d, 1.2); n = N(dd); tn = tt(dd); x = (np.sin(2 * np.pi * f * tn) + .4 * np.sin(2 * np.pi * f * 2 * tn) * env_exp(n, .4) + .15 * np.sin(2 * np.pi * f * 3 * tn) * env_exp(n, .2)) * env_exp(n, 1.3)
    return x * vel * .7 * fade(np.ones(n), .002, .05)
def n_choir(m, d, vel=.5, att=1.0):
    f = float(mf(m)); n = N(d); tn = tt(d); x = 0
    for dt in (-.003, 0, .003): x = x + osc(f * (1 + dt) * (1 + .003 * np.sin(2 * np.pi * 5.2 * tn)), d, 'saw') * .33
    y = bp(x, 600, 900, 2) * 1.0 + bp(x, 1100, 1500, 2) * .7 + bp(x, 2300, 2900, 2) * .3 + lp(x, 400, 2) * .5
    return y * env_adsr(n, att, .3, .9, 1.4) * vel
def n_bell(m, d=2.5, vel=.6):
    f = float(mf(m)); n = N(d); tn = tt(d); x = sum(a * np.sin(2 * np.pi * f * r_ * tn) * env_exp(n, tau) for r_, a, tau in ((1, 1, 1.2), (2.76, .4, .6), (5.4, .2, .3), (8.9, .1, .15))); return x * vel * .6
def n_drone(m, d, vel=.6):
    f = float(mf(m)); n = N(d); tn = tt(d); x = lp(osc(f, d, 'saw'), 220, 3) * .7 + np.sin(2 * np.pi * f * .5 * tn) * .8 + .12 * lp(noise(d, int(m)), 300); return x * env_adsr(n, 2.0, .5, .9, 2.0) * vel * (1 + .15 * np.sin(2 * np.pi * .13 * tn))
def d_kick(vel=.9): return sfx_thud(52, .35, 1) * vel * .9
def d_snare(vel=.7, seed=2): n = N(.25); return (hp(noise(.25, seed), 900) * env_exp(n, .07) * .7 + np.sin(2 * np.pi * 190 * tt(.25)) * env_exp(n, .05) * .5) * vel
def d_hat(vel=.4, seed=3, o=False): d = .22 if o else .06; return hp(noise(d, seed), 6500) * env_exp(N(d), .08 if o else .015) * vel
def d_shaker(vel=.4, seed=4): n = N(.12); return bp(noise(.12, seed), 4500, 9500) * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5 * vel
def d_taiko(vel=.9, f=70): n = N(.7); tn = tt(.7); return (np.sin(2 * np.pi * (f + 40 * np.exp(-tn / .04)) * tn) * env_exp(n, .22) + .35 * lp(noise(.7, int(f)), 500) * env_exp(n, .05)) * vel
def d_tom(vel=.8, f=110): return d_taiko(vel, f)

def put(bus, fn, t, *a, gain=1.0, pan=0.0, **k):
    x = fn(*a, **k); bus.add(x, t, gain, pan)

# ------------------------------------------------------------------ bagian-bagian
def sec_cheer(b, t0, t1, root=60, bpm=104, seed=1, sad=False):
    r = rng(seed); beat = 60 / bpm; prog = [(0, 'M'), (5, 'm'), (3, 'M'), (4, 'M')] if not sad else [(5, 'm'), (3, 'M'), (1, 'm'), (4, 'M')]
    bar = 0; t = t0; deg_prev = 4
    while t < t1 - .1:
        cd, ct = prog[bar % 4]; cr = root - 12 + MAJ[cd % 7]; third = 4 if ct == 'M' else 3
        ch = [cr, cr + third, cr + 7]
        for i in range(8):   # arpeggio 8th (gitar petik)
            tt_ = t + i * beat / 2
            if tt_ >= t1: break
            m = ch[[0, 1, 2, 1, 0, 2, 1, 2][i]] + 12; b.add(n_pluck(m, .5, .45, .55 + .15 * (i % 2 == 0)), tt_, .5, -.25)
        for i in (0, 2): 
            if t + i * beat < t1: b.add(n_bass(cr - 12, beat * 1.6, .8), t + i * beat, .55, 0)
        for i in range(8):
            if t + i * beat / 2 < t1: b.add(d_shaker(.35 + .15 * (i % 2 == 0), seed + i), t + i * beat / 2, .35, .3)
        b.add(d_kick(.6), t, .5); b.add(d_kick(.45), t + 2 * beat, .4)
        for i in (1, 3): b.add(d_snare(.35, i), t + i * beat, .35, .1)
        # melodi marimba
        for i in range(4):
            if r.random() < .75 and t + i * beat < t1:
                deg_prev = int(np.clip(deg_prev + r.choice([-2, -1, 0, 1, 2]), 0, 9)); b.add(n_marimba(sc(root + 12, PENT, deg_prev), beat * .8, .55), t + i * beat + (beat / 2 if r.random() < .3 else 0), .38, .35)
        t += 4 * beat; bar += 1
def sec_sad(b, t0, t1, root=57, seed=2):
    # turun lesu, komedi sedih
    notes = [76, 74, 72, 70, 69, 67]; beat = .55
    for i, m in enumerate(notes):
        t = t0 + i * beat
        if t < t1: b.add(n_pluck(m - 12, .7, .25, .7), t, .6, -.2); b.add(n_pad(m - 24, .9, .2, .1, .5, vel=.5), t, .35, 0)
    for k in range(3):
        b.add(n_str(48 - k * 2, 2.4, .6, .45), t0 + 3.3 + k * .1, .35, 0)
def sec_tension(b, t0, t1, root=45, bpm=116, seed=3, inten=1.0):
    r = rng(seed); beat = 60 / bpm; t = t0; bar = 0; steps = [0, 0, 7, 0, 3, 0, 7, 8]
    while t < t1 - .05:
        up = min(7, int((t - t0) / (t1 - t0) * 7 * inten))
        for i in range(8):
            tt_ = t + i * beat / 2
            if tt_ < t1: b.add(n_str(root + steps[i] + up, beat * .45, .02, .38, br=.45), tt_, .5, -.3 + .06 * i * 0)
        if t + 0 < t1: b.add(n_bass(root - 12 + (up // 2), beat * 3.5, .9), t, .55)
        for i in range(4):
            if t + i * beat < t1 and inten > .6: b.add(d_kick(.35 + .5 * (t - t0) / (t1 - t0)), t + i * beat, .45)
        if inten > .8:
            for i in range(8): 
                if t + i * beat / 2 < t1: b.add(d_hat(.15 + .2 * (t - t0) / (t1 - t0), seed + i), t + i * beat / 2, .3, .25)
        if bar % 2 == 0: b.add(n_pad(root + 12, beat * 8, .3, 1.2, 1.0, vel=.35), t, .5, 0)
        t += 4 * beat; bar += 1
def sec_drone(b, t0, t1, root=38, seed=4, glass=True, dens=1.0):
    d = t1 - t0; b.add(n_drone(root, d, .6), t0, .75); b.add(n_drone(root + 1, d, .35), t0 + .5, .4, .2); b.add(n_pad(root + 18, d, .2, 2.5, 2.5, .01, .3), t0, .35, -.3)
    r = rng(seed); t = t0 + 1.5
    while glass and t < t1 - 2:
        m = int(root + 36 + r.choice([0, 1, 6, 7, 11, 13])); b.add(n_bell(m, 3.0, .35), t, .45, r.uniform(-.7, .7)); t += (3 + 5 * r.random()) / dens
def sec_heroic(b, t0, t1, root=57, bpm=120, seed=5):
    beat = 60 / bpm; t = t0; r = rng(seed); mel = [0, 2, 4, 7, 4, 2, 0, 4]
    bar = 0
    while t < t1 - .1:
        cr = root - 12 + [0, 5, 7, 3][bar % 4]
        for i, dg in enumerate(mel):
            tt_ = t + i * beat / 2
            if tt_ < t1 - .05: b.add(n_brass(root + 12 + MAJ[dg % 7] + (12 if dg > 6 else 0) + [0, 5, 7, 3][bar % 4] * 0, beat * .55, .6), tt_, .4, .1)
        for i in range(4):
            if t + i * beat < t1: b.add(d_taiko(.8 if i % 2 == 0 else .55, 62 if i % 2 == 0 else 80), t + i * beat, .55)
        b.add(n_bass(cr, beat * 3.6, .9), t, .55); b.add(n_pad(cr + 12, beat * 4, .6, .3, .4, vel=.45), t, .4)
        for i in (1, 3): b.add(d_snare(.55, i + bar), t + i * beat, .4)
        t += 4 * beat; bar += 1
def sec_action(b, t0, t1, root=40, bpm=146, seed=6, peak=1.0):
    beat = 60 / bpm; t = t0; r = rng(seed); bar = 0
    while t < t1 - .05:
        for i in range(8):
            tt_ = t + i * beat / 2; f = [0, 0, 12, 0, 1, 0, 12, 7][i]
            if tt_ < t1: b.add(n_str(root + f + 12, beat * .4, .01, .45, br=.7), tt_, .45, -.2); b.add(d_taiko(.75 if i % 2 == 0 else .5, 58 + 20 * (i % 3)), tt_, .5)
        if t < t1: b.add(n_bass(root - 12, beat * 3.8, .95), t, .6); b.add(n_brass(root + 12 + (bar % 2) * 1, beat * 1.4, .7), t, .38, .15)
        for i in (1, 3):
            if t + i * beat < t1: b.add(d_snare(.7, bar + i), t + i * beat, .5)
        for i in range(16):
            if t + i * beat / 4 < t1: b.add(d_hat(.2, i + bar), t + i * beat / 4, .25, .3)
        if bar % 2 == 1 and t + 3.5 * beat < t1: b.add(sfx_hit(root, 1.5), t + 3.5 * beat, .0)  # (disimpan; tak dipakai)
        t += 4 * beat; bar += 1
def sec_piano(b, t0, t1, root=62, bpm=64, prog=None, seed=7, strings=True, vel=.8, arp=True, minor=True):
    beat = 60 / bpm; prog = prog or [(0, 'm'), (5, 'M'), (3, 'M'), (4, 'm')]; t = t0; bar = 0; r = rng(seed)
    while t < t1 - .1:
        cd, ct = prog[bar % len(prog)]; sc_ = MIN if minor else MAJ; cr = root - 12 + sc_[cd % 7]; third = 3 if ct == 'm' else 4; ch = [cr, cr + third, cr + 7, cr + 12]
        if arp:
            for i in range(8):
                tt_ = t + i * beat / 2
                if tt_ < t1: b.add(n_piano(ch[[0, 1, 2, 3, 2, 1, 2, 1][i]] + 12, beat, vel * (.75 + .25 * (i == 0))), tt_, .6, -.1 + .02 * i)
        else:
            for i, m in enumerate(ch):
                if t + i * beat * .25 < t1: b.add(n_piano(m + 12, beat * 3, vel * .8), t + i * beat * .25, .55)
        b.add(n_piano(cr - 12, beat * 4, vel), t, .6)
        if strings and bar % 2 == 0: 
            for m in (cr, cr + third, cr + 7): b.add(n_str(m + 12, beat * 8, 1.6, .38, br=.4), t, .4, r.uniform(-.4, .4))
        t += 4 * beat; bar += 1
def sec_musicbox(b, t0, t1, root=72, seed=8):
    r = rng(seed); beat = .5; t = t0; bar = 0; ch = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]]
    while t < t1 - .05:
        c = ch[bar % 4]; 
        for i, k in enumerate([0, 1, 2, 1, 2, 1]):
            if t + i * beat < t1: b.add(n_bell(root + c[k], 1.6, .45) , t + i * beat, .38, .3 if i % 2 else -.3)
        b.add(n_pad(root - 24 + c[0], 3.0, .2, .5, 1, vel=.4), t, .35)
        t += 6 * beat * .5 * 2 / 2 * 1.0; bar += 1
def sec_warm(b, t0, t1, root=60, bpm=70, seed=9, choir=True, harp=True):
    beat = 60 / bpm; prog = [0, 5, 3, 4]; t = t0; bar = 0; r = rng(seed)
    while t < t1 - .1:
        cr = root - 12 + MAJ[prog[bar % 4] % 7]
        for m in (cr, cr + 4, cr + 7, cr + 12): b.add(n_str(m, beat * 4, .8, .4, br=.5), t, .45, r.uniform(-.5, .5))
        b.add(n_bass(cr - 12, beat * 4, .8), t, .5)
        if choir: b.add(n_choir(cr + 12, beat * 4, .35), t, .4, 0)
        if harp:
            for i in range(8):
                if t + i * beat / 2 < t1: b.add(n_harp(cr + [0, 4, 7, 12, 16, 12, 7, 4][i] + 12, beat, .6), t + i * beat / 2, .45, -.3 + .08 * i)
        t += 4 * beat; bar += 1
def sec_playful(b, t0, t1, root=60, bpm=96, seed=10):
    beat = 60 / bpm; t = t0; bar = 0; r = rng(seed)
    while t < t1 - .05:
        cr = root - 12 + [0, 5, 7, 0][bar % 4]
        for i in range(4):
            if t + i * beat < t1: b.add(n_pluck(cr + [0, 7, 4, 7][i] + 12, beat * .6, .5, .6), t + i * beat, .5, -.25); b.add(n_marimba(cr + 24 + [0, 4, 7, 4][i], beat * .5, .5), t + i * beat + beat / 2, .35, .3)
        b.add(n_bass(cr - 12, beat * 1.8, .8), t, .5); b.add(n_bass(cr - 5, beat * 1.8, .7), t + 2 * beat, .45)
        b.add(d_shaker(.4, bar), t, .3); b.add(d_shaker(.4, bar + 1), t + beat * 2, .3)
        t += 4 * beat; bar += 1
def sec_ending(b, t0, t1, root=60):
    d = t1 - t0
    for m in (root - 12, root, root + 4, root + 7, root + 12): b.add(n_pad(m, d, .35, 1.5, 3.0, vel=.5), t0, .45, (m % 5 - 2) * .2)
    b.add(n_piano(root + 16, 4.0, .6), t0 + .5, .5); b.add(n_piano(root + 12, 4.0, .6), t0 + 1.5, .5); b.add(n_bell(root + 24, 3.5, .5), t0 + 2.2, .4, .3)
def swell(b, t0, d, root=60, kind='dark'):
    for m in ([root, root + 3, root + 6] if kind == 'dark' else [root, root + 4, root + 7]): b.add(n_str(m, d, d * .8, .5, br=.5), t0, .5)
