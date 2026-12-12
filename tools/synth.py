# -*- coding: utf-8 -*-
"""Primitif sintesis + pustaka SFX (numpy/scipy). Semua deterministik (seed tetap)."""
import numpy as np
from scipy import signal
SR = 44100
_rng_cache = {}
def rng(seed=1): return np.random.default_rng(seed)
def N(d): return int(round(d * SR))
def tt(d): return np.arange(N(d)) / SR

def env_adsr(n, a=.01, d=.1, s=.7, r=.1):
    a, d, r = N(a), N(d), N(r)
    e = np.ones(n) * s
    a = min(a, n); e[:a] = np.linspace(0, 1, a, endpoint=False) if a else 1
    d2 = min(d, max(0, n - a)); 
    if d2: e[a:a + d2] = np.linspace(1, s, d2)
    r = min(r, n)
    if r: e[n - r:] *= np.linspace(1, 0, r)
    return e
def env_exp(n, tau):  # peluruhan eksponensial
    return np.exp(-np.arange(n) / SR / tau)
def lp(x, fc, order=2): return signal.sosfilt(signal.butter(order, min(fc, SR / 2 - 100), 'low', fs=SR, output='sos'), x)
def hp(x, fc, order=2): return signal.sosfilt(signal.butter(order, fc, 'high', fs=SR, output='sos'), x)
def bp(x, f1, f2, order=2): return signal.sosfilt(signal.butter(order, [f1, min(f2, SR / 2 - 100)], 'band', fs=SR, output='sos'), x)
def noise(d, seed=1): return rng(seed).standard_normal(int(round(d * SR)))
def pink(d, seed=1):
    x = noise(d, seed); b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]; a = [1, -2.494956002, 2.017265875, -0.522189400]
    return signal.lfilter(b, a, x) * 3
def osc(freq, d, kind='sine', ph0=0.0):
    n = int(round(d * SR)); f = np.broadcast_to(np.asarray(freq, dtype=float), (n,)) if np.ndim(freq) == 0 else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(freq)), freq)
    ph = ph0 + 2 * np.pi * np.cumsum(f) / SR
    if kind == 'sine': return np.sin(ph)
    if kind == 'saw': return 2 * ((ph / (2 * np.pi)) % 1) - 1
    if kind == 'square': return np.sign(np.sin(ph))
    if kind == 'tri': return 2 * np.abs(2 * ((ph / (2 * np.pi)) % 1) - 1) - 1
    raise ValueError(kind)
def sweep_bp(x, f0, f1, q=2.0, curve='lin', chunk=1024):
    """band-pass dengan frekuensi tengah menyapu f0->f1 (blok demi blok, state dipertahankan)."""
    n = len(x); out = np.zeros(n); zi = None
    nb = (n + chunk - 1) // chunk
    for i in range(nb):
        u = i / max(1, nb - 1); f = f0 + (f1 - f0) * u if curve == 'lin' else f0 * (f1 / f0) ** u
        w = max(40, min(f, SR / 2 - 200)); bw = w / q
        sos = signal.butter(2, [max(20, w - bw / 2), min(SR / 2 - 100, w + bw / 2)], 'band', fs=SR, output='sos')
        if zi is None or zi.shape != (sos.shape[0], 2): zi = np.zeros((sos.shape[0], 2))
        seg, zi = signal.sosfilt(sos, x[i * chunk:(i + 1) * chunk], zi=zi); out[i * chunk:(i + 1) * chunk] = seg
    return out
def norm(x, peak=1.0): m = np.abs(x).max(); return x / m * peak if m > 0 else x
def fade(x, a=.005, r=.02):
    x = x.copy(); n = len(x); a = min(N(a), n // 2); r = min(N(r), n // 2)
    if a: x[:a] *= np.linspace(0, 1, a)
    if r: x[n - r:] *= np.linspace(1, 0, r)
    return x
def pad_to(x, d): n = int(round(d * SR)); return np.pad(x, (0, max(0, n - len(x))))[:n]
def st(x, pan=0.0):  # mono -> stereo (pan -1..1) daya konstan
    a = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1)
def panenv(x, p0, p1):
    n = len(x); p = np.linspace(p0, p1, n); a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1)

class Bus:
    def __init__(self, dur): self.n = N(dur); self.b = np.zeros((self.n, 2), dtype=np.float32)
    def add(self, sig, t0, gain=1.0, pan=0.0):
        if t0 < 0: sig = sig[int(-t0 * SR):] if sig.ndim == 1 else sig[int(-t0 * SR):]; t0 = 0
        if sig.size == 0: return
        if sig.ndim == 1: sig = st(sig, pan)
        i = int(round(t0 * SR)); j = min(self.n, i + len(sig))
        if i >= self.n or j <= i: return
        self.b[i:j] += (sig[:j - i] * gain).astype(np.float32)
def reverb_ir(d=2.2, seed=7, damp=5500, pre=.012):
    r = rng(seed); n = N(d); L = []
    for k in range(2):
        x = r.standard_normal(n) * np.exp(-np.arange(n) / SR / (d / 5.5)); x = lp(x, damp); x[:N(pre)] = 0; L.append(x)
    ir = np.stack(L, 1); return ir / np.sqrt((ir ** 2).sum(0).max())
def reverb(buf, ir, wet=.25, block=20):
    n = len(buf); out = np.zeros_like(buf); B = N(block)
    for i in range(0, n, B):
        seg = buf[i:i + B].astype(np.float64)
        for c in range(2):
            y = signal.fftconvolve(seg[:, c], ir[:, c]).astype(np.float32)
            j = min(n, i + len(y)); out[i:j, c] += y[:j - i]
    return buf * (1 - wet * .5) + out * wet * .55

# ---------------------------------------------------------------- SFX (mono atau stereo, level ~puncak 1)
def sfx_tok(n=3, gap=.17, f=880, seed=3):
    d = n * gap + .2; x = np.zeros(N(d))
    for i in range(n):
        ff = f * (1 + .06 * (i % 2)); m = int(.11 * SR); tn = tt(.11)
        h = np.sin(2 * np.pi * ff * tn) * env_exp(m, .018) + .5 * np.sin(2 * np.pi * ff * 2.4 * tn) * env_exp(m, .01) + .6 * hp(noise(.11, seed + i), 1500) * env_exp(m, .004)
        k = int(i * gap * SR); x[k:k + m] += h
    return norm(x, .9)
def sfx_cart(d, seed=5):
    n = noise(d, seed); rum = lp(n, 160) * 1.5 * (1 + .6 * np.sin(2 * np.pi * 2.6 * tt(d)))
    rat = np.zeros(N(d)); r = rng(seed + 1); t = 0.0
    while t < d - .1:
        m = int(.05 * SR); rat[N(t):N(t) + m] += bp(noise(.05, int(t * 100)), 400, 2500) * env_exp(m, .012) * (.4 + .6 * r.random()); t += .22 + .15 * r.random()
    sq = np.sin(2 * np.pi * np.cumsum(1100 + 120 * np.sin(2 * np.pi * .7 * tt(d))) / SR) * (np.sin(2 * np.pi * .35 * tt(d)) > .8) * .05
    return norm(rum * .5 + rat[:len(rum)] * .9 + sq[:len(rum)], .8)
def sfx_bell_crossing(d, rate=2.3, seed=9):
    n = N(d); x = np.zeros((n, 2)); k = 0; t = 0.0
    while t < d - .05:
        for p, f in ((0, 2150), (1, 2480))[k % 2:k % 2 + 1] if False else [((k % 2), 2150 + 330 * (k % 2))]:
            m = int(.5 * SR); tn = tt(.5)
            b = sum(a * np.sin(2 * np.pi * f * r_ * tn) * env_exp(m, tau) for r_, a, tau in ((1, 1, .22), (2.76, .5, .12), (5.4, .3, .06), (1.5, .35, .15))) + .5 * hp(noise(.5, seed + k), 3000) * env_exp(m, .004)
            s = st(b * .6, -.35 if p == 0 else .35); i = N(t); j = min(n, i + m); x[i:j] += s[:j - i]
        t += 1.0 / rate; k += 1
    return x
def sfx_train_horn(d=3.0, f=(311.1, 392.0, 466.2), seed=2, sw=.0):
    n = N(d); x = np.zeros(n); tn = tt(d)
    for i, ff in enumerate(f):
        vib = 1 + .003 * np.sin(2 * np.pi * (5 + i) * tn); ph = 2 * np.pi * np.cumsum(ff * vib * (1 - sw * tn / d)) / SR
        x += (2 * ((ph / (2 * np.pi)) % 1) - 1) * .5 + np.sin(ph) * .6 + np.sign(np.sin(ph)) * .15
    x = lp(x, 2200, 3); x *= env_adsr(n, .12, .1, .85, min(.7, d * .4)); return norm(x, .85)
def sfx_train_pass(d=7.0, seed=11):
    n = N(d); tn = tt(d); u = np.clip(tn / d, 0, 1)
    amp = np.exp(-((u - .46) ** 2) / (2 * .16 ** 2))   # mendekat -> lewat -> menjauh
    rum = lp(noise(d, seed), 220, 3) * 2.2 + lp(noise(d, seed + 1), 900) * .5
    rate = 7.0
    cl = np.zeros(n); t = 0.0; r = rng(seed)
    while t < d:
        m = int(.06 * SR); k = N(t); 
        if k + m < n: cl[k:k + m] += (bp(noise(.06, int(t * 1000) % 99999), 300, 3500) * env_exp(m, .01) + np.sin(2 * np.pi * 180 * tt(.06)) * env_exp(m, .02)) * (.5 + .5 * r.random())
        t += 1 / (rate * (1 + .06 * np.sin(t * 3)))
    y = (rum * .9 + cl * 1.1) * amp
    wind = lp(noise(d, seed + 3), 1500) * amp ** 2 * .35
    y = y + wind
    return panenv(norm(y, .95), .7, -.7)
def sfx_rumble(d, seed=4, f=38):
    tn = tt(d); u = tn / d; x = lp(noise(d, seed), 90, 3) * 2 + np.sin(2 * np.pi * (f + 14 * u) * tn) * .6
    x *= (.25 + .75 * u ** 1.5) * (1 + .3 * np.sin(2 * np.pi * 9 * tn)); return norm(x, .9)
def sfx_motor(d, f0=85, f1=210, doppler=True, seed=6):
    tn = tt(d); u = tn / d; f = f0 + (f1 - f0) * u ** 1.3
    ph = 2 * np.pi * np.cumsum(f) / SR; x = (2 * ((ph / (2 * np.pi)) % 1) - 1) * .5 + np.sign(np.sin(ph * 2 + .6 * np.sin(ph * .5))) * .25 + .15 * noise(d, seed)
    x = lp(x, 2600) * (1 + .3 * np.sin(2 * np.pi * (f / 2) * tn)); amp = np.exp(-((u - .55) ** 2) / (2 * .3 ** 2)) if doppler else np.ones_like(u)
    return panenv(norm(x * amp, .85), -.6, .6)
def sfx_skid(d=1.0, seed=8):
    n = noise(d, seed); x = hp(n, 600) * np.abs(lp(noise(d, seed + 1), 30) * 6) + .4 * bp(noise(d, seed + 2), 3000, 7000) * env_exp(N(d), d * .6)
    return norm(fade(x, .01, .15), .85)
def sfx_gravel(d=.7, seed=21):
    x = np.zeros(N(d)); r = rng(seed); 
    for _ in range(int(d * 90)):
        k = int(r.random() * (len(x) - 900)); m = int(.006 * SR) + int(r.random() * 300); x[k:k + m] += r.standard_normal(m) * np.exp(-np.arange(m) / m * 6) * (.2 + r.random()) 
    return norm(hp(x, 500), .8) * env_adsr(len(x), .01, .1, .8, .3)
def sfx_thud(f=62, d=.55, seed=1):
    n = N(d); tn = tt(d); fr = f * (1 + 1.4 * np.exp(-tn / .03)); x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * env_exp(n, .13) + .5 * lp(noise(d, seed), 400) * env_exp(n, .03)
    return norm(x, .95)
def sfx_clang(f=520, d=1.4, seed=2, mix=.8):
    n = N(d); tn = tt(d); x = 0
    for r_, a, tau in ((1, 1, .5), (2.32, .7, .35), (3.9, .5, .25), (5.07, .35, .18), (7.2, .22, .1), (1.47, .6, .4)):
        x = x + a * np.sin(2 * np.pi * f * r_ * tn + r_) * env_exp(n, tau)
    x += hp(noise(d, seed), 2500) * env_exp(n, .01) * 1.2; return norm(x, mix)
def sfx_impact(d=1.5, seed=3):
    return norm(sfx_thud(48, d, seed)[:N(d)] * 1.0 + pad_to(sfx_clang(300, d, seed, .6), d) * .5 + pad_to(hp(noise(d, seed), 150) * env_exp(N(d), .12), d) * .5, .98)
def sfx_heartbeat(n=6, bpm=70, seed=1):
    per = 60 / bpm; d = n * per + .3; x = np.zeros(N(d))
    for i in range(n):
        for off, a in ((0, 1), (.28 * per * 1.0, .7)):
            m = int(.18 * SR); tn = tt(.18); h = np.sin(2 * np.pi * (52 + 30 * np.exp(-tn / .02)) * tn) * env_exp(m, .05) * a; k = int((i * per + off) * SR); x[k:k + m] += h
    return norm(x, .95)
def sfx_whoosh(d=1.0, f0=300, f1=4000, seed=3, q=1.2, curve='exp', swell=True):
    x = sweep_bp(noise(d, seed), f0, f1, q, curve); n = len(x); e = np.sin(np.pi * np.linspace(0, 1, n)) ** (1.5 if swell else 1)
    return norm(x * e, .9)
def sfx_slowmo(d=3.0, seed=4):
    n = N(d); tn = tt(d); f = 900 * np.exp(-tn / d * 3.2) + 40; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .6
    x += sweep_bp(noise(d, seed), 3000, 120, 1.0, 'exp') * 1.4; x += sfx_thud(38, d, seed)[:n] * 0 + np.sin(2 * np.pi * 36 * tn) * env_exp(n, d * .7) * .9
    return norm(x * env_adsr(n, .03, .2, .8, 1.0), .95)
def sfx_rev_swell(d=2.0, seed=5):
    x = hp(noise(d, seed), 800) * np.linspace(0, 1, N(d)) ** 2.5; x += np.sin(2 * np.pi * np.cumsum(np.linspace(200, 1800, N(d))) / SR) * .25 * np.linspace(0, 1, N(d)) ** 2
    return norm(x, .85)
def sfx_chime(freqs=(1046.5, 1318.5, 1568.0, 2093.0), gap=.09, d=3.0, tau=1.2):
    n = N(d); x = np.zeros(n)
    for i, f in enumerate(freqs):
        k = int(i * gap * SR); m = n - k; tn = tt(m / SR)[:m]
        x[k:] += (np.sin(2 * np.pi * f * tn) + .3 * np.sin(2 * np.pi * f * 2.01 * tn) + .12 * np.sin(2 * np.pi * f * 3.9 * tn)) * env_exp(m, tau) * (1 - .08 * i)
    return norm(x, .8)
def sfx_whip(seed=3):
    d = .55; n = N(d); sw = sweep_bp(noise(d, seed), 1200, 6500, 1.3, 'exp') * np.sin(np.pi * np.linspace(0, .5, n)) ** 2
    ck = hp(noise(d, seed + 1), 2000) * env_exp(n, .006); ck = np.roll(ck, int(.2 * SR)); ck[:int(.2 * SR)] = 0
    return norm(sw * .7 + ck * 1.3 + lp(noise(d, seed + 2), 300) * env_exp(n, .05) * np.roll(np.ones(n), 0) * .0, .95)
def sfx_fizzle(d=1.6, seed=5):
    n = N(d); x = np.zeros(n); r = rng(seed); u = np.linspace(0, 1, n)
    for _ in range(int(d * 70)):
        k = int(r.random() ** .8 * (n - 400)); m = int(.002 * SR + r.random() * .012 * SR); x[k:k + m] += r.standard_normal(m) * np.exp(-np.arange(m) / m * 4) * (1 - u[k]) ** .7
    tone = np.sin(2 * np.pi * np.cumsum(900 * np.exp(-u * 2.6) + 60) / SR) * (1 - u) ** 1.4 * .5
    return norm(hp(x, 1500) * 1.6 + tone, .9)
def sfx_screech(d=2.6, seed=7):
    n = N(d); tn = tt(d); u = tn / d
    f = 700 + 500 * np.sin(np.pi * np.minimum(1, u * 1.4)) + 40 * np.sin(2 * np.pi * 7 * tn); x = 0
    for r_, a in ((1, 1), (1.01, .8), (1.5, .4), (2.02, .35), (3.03, .2)):
        ph = 2 * np.pi * np.cumsum(f * r_) / SR; x = x + a * (2 * ((ph / (2 * np.pi)) % 1) - 1)
    x = bp(x, 500, 5200) * (1 + .5 * np.sin(2 * np.pi * 31 * tn)) + 0.5 * hp(noise(d, seed), 2500) * (.3 + .7 * np.sin(np.pi * u))
    return norm(x * env_adsr(n, .05, .2, .9, .8), .95)
def sfx_whisper(d=2.0, seed=9):
    n = N(d); r = rng(seed); syl = np.zeros(n); k = 0
    while k < n:
        m = int((.12 + .15 * r.random()) * SR); syl[k:k + m] = np.sin(np.pi * np.linspace(0, 1, min(m, n - k))) * (.4 + .6 * r.random()); k += m + int(.05 * SR)
    x = bp(noise(d, seed), 1800, 6500) * syl; return norm(x, .6)
def sfx_slurp(d=.8, seed=2):
    n = N(d); x = sweep_bp(noise(d, seed), 900, 3200, 2.2, 'lin') * np.sin(np.pi * np.linspace(0, 1, n)) ** .7; x += .15 * np.sin(2 * np.pi * 150 * tt(d)) * np.sin(np.pi * np.linspace(0, 1, n))
    return norm(x, .6)
def sfx_birds(d, seed=12, density=.7):
    n = N(d); x = np.zeros(n); r = rng(seed); t = r.random() * 1.0
    while t < d - .3:
        base = 2400 + r.random() * 2200; k = int(r.integers(2, 6)); 
        for j in range(k):
            m = int((.05 + r.random() * .06) * SR); tn = tt(m / SR)[:m]; f = base * (1 + .3 * np.sin(np.pi * np.linspace(0, 1, m)) * (1 if r.random() < .5 else -1))
            c = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * np.linspace(0, 1, m)); i0 = int((t + j * .09) * SR)
            if i0 + m < n: x[i0:i0 + m] += c * .5
        t += (1.2 + r.random() * 3.5) / density
    return x
def sfx_crickets(d, seed=13):
    n = N(d); tn = tt(d); x = 0
    for k, (f, rate) in enumerate(((4300, 17.5), (4650, 15.0), (3900, 19.0), (5100, 13.0))):
        am = (np.sin(2 * np.pi * rate * tn + k) > .2).astype(float); gate = (np.sin(2 * np.pi * (.17 + .03 * k) * tn + 2 * k) > -.25).astype(float); gate = lp(gate, 8, 1)
        x = x + np.sin(2 * np.pi * f * tn + 3 * np.sin(2 * np.pi * rate * tn)) * lp(am, 120, 1) * np.clip(gate, 0, 1) * .25
    return x
def sfx_rain(d, seed=15):
    n = N(d); x = hp(pink(d, seed), 700) * .5 + bp(noise(d, seed + 1), 3000, 9000) * .18; r = rng(seed)
    for _ in range(int(d * 40)):
        k = int(r.random() * (n - 800)); m = 500; x[k:k + m] += np.sin(2 * np.pi * (1800 + 1500 * r.random()) * tt(m / SR)[:m]) * env_exp(m, .004) * .25
    return x * .8
def sfx_hum(d, f=100, seed=3, flick=0.0):
    tn = tt(d); x = sum(np.sin(2 * np.pi * f * k * tn) / k for k in (1, 2, 3, 5, 7)) * .3 + lp(noise(d, seed), 400) * .05
    if flick: x *= 1 - flick * (np.sin(2 * np.pi * 9 * tn) > .6)
    return x
def sfx_power_down(d=1.0, seed=2):
    n = N(d); tn = tt(d); x = sfx_hum(d, 100) * env_exp(n, d * .4) * 2 + np.sin(2 * np.pi * np.cumsum(520 * np.exp(-tn * 4) + 40) / SR) * .4 * env_exp(n, d * .5)
    x += sfx_thud(55, d, seed)[:n] * .9; k = int(.0 * SR); return norm(x, .95)
def sfx_power_up(d=1.2, seed=3):
    n = N(d); x = sfx_hum(d, 100, seed, .7) * np.linspace(0, 1, n) ** .5 * 2 + sfx_fizzle(d, seed)[:n] * .4; x[:int(.05 * SR)] += sfx_thud(90, .05)[:int(.05 * SR)] if False else 0
    return norm(x, .9)
def sfx_cloth(d=3.0, seed=6):
    n = N(d); u = np.linspace(0, 1, n); x = sweep_bp(noise(d, seed), 200, 1800, .9, 'exp') * (u ** 1.2) * (1 + .5 * np.sin(2 * np.pi * 11 * u * d)) + lp(noise(d, seed + 1), 120) * u * 1.4
    return norm(x * env_adsr(n, .6, .4, .9, .6), .85)
def sfx_wood_crack(d=1.2, seed=3):
    n = N(d); x = hp(noise(d, seed), 800) * env_exp(n, .01) * 2; r = rng(seed)
    for i in range(6): 
        k = int(r.random() * .25 * SR); m = int(.004 * SR); x[k:k + m] += hp(r.standard_normal(m), 600) * 1.5
    tail = bp(noise(d, seed + 2), 150, 900) * env_exp(n, .35) * .5; return norm(x + tail, .95)
def sfx_debris(d=2.0, seed=4):
    n = N(d); x = np.zeros(n); r = rng(seed)
    for i in range(70):
        k = int((r.random() ** 1.6) * (n - 3000)); m = int((.01 + r.random() * .05) * SR); f = 300 + r.random() * 2200
        x[k:k + m] += (np.sin(2 * np.pi * f * tt(m / SR)[:m]) * .4 + r.standard_normal(m) * .5) * np.exp(-np.arange(m) / m * 5) * (.3 + r.random()) * (1 - k / n * .6)
    return norm(hp(x, 200) + sfx_thud(70, d, seed)[:n] * .9, .95)
def sfx_pot_roll(d=2.6, seed=3):
    n = N(d); x = np.zeros(n); t = .0; per = .13; r = rng(seed)
    while t < d - .3:
        m = int(.5 * SR); c = sfx_clang(380 + 60 * r.random(), .5, int(t * 100), .5)[:m]; k = N(t); ln = min(len(c), n - k); x[k:k + ln] += c[:ln] * (1 - t / d) ** .7; t += per; per *= 1.12
    x += lp(noise(d, seed), 700) * np.linspace(.6, 0, n) * .5; tink = sfx_clang(1500, .8, 9, .5); k = int((d - .8) * SR); x[k:k + len(tink)] += tink[:n - k] * .6
    return norm(x, .9)
def sfx_tink(f=3300, d=1.0):
    n = N(d); tn = tt(d); x = sum(a * np.sin(2 * np.pi * f * r_ * tn) * env_exp(n, tau) for r_, a, tau in ((1, 1, .35), (2.4, .6, .2), (4.1, .3, .1), (6.2, .15, .05))); return norm(x, .7)
def sfx_tape(d=2.4, seed=5):
    n = N(d); tn = tt(d); f = 400 + 3200 * np.abs(np.sin(2 * np.pi * 1.4 * tn)) ; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .25 + sweep_bp(noise(d, seed), 500, 6000, 1.0, 'exp') * .9 * (.6 + .4 * np.sin(2 * np.pi * 25 * tn))
    return norm(x * env_adsr(n, .05, .1, .9, .3), .8)
def sfx_riser(d=3.0, seed=2, f0=200, f1=3000):
    n = N(d); u = np.linspace(0, 1, n); x = sweep_bp(noise(d, seed), f0, f1, 1.2, 'exp') * u ** 2.2 + np.sin(2 * np.pi * np.cumsum(f0 / 2 * (f1 / f0) ** u * .6) / SR) * .25 * u ** 2
    return norm(x * (np.minimum(1, (1 - u) * 40) ** 0), .9)
def sfx_hit(f=110, d=2.2, seed=1):
    n = N(d); tn = tt(d); x = 0
    for r_ in (1, 1.5, 2, 3, 4.02): x = x + np.sin(2 * np.pi * f * r_ * tn + r_ * .3) * env_exp(n, .9 / (r_ ** .3))
    x += lp(noise(d, seed), 2500) * env_exp(n, .09) * 1.4; x += sfx_thud(48, d, seed)[:n] * 1.2; return norm(x, .95)
def sfx_gust(d=2.5, seed=4):
    n = N(d); x = sweep_bp(noise(d, seed), 300, 1400, .8, 'lin') * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.3 + lp(noise(d, seed + 1), 200) * .8 * np.sin(np.pi * np.linspace(0, 1, n))
    return norm(x, .85)
def sfx_steps(n=8, gap=.62, seed=2, soft=1.0):
    d = n * gap + .3; x = np.zeros(N(d)); r = rng(seed)
    for i in range(n):
        m = int(.1 * SR); h = (lp(noise(.1, seed + i), 600) * env_exp(m, .025) * 1.4 + hp(noise(.1, seed + 50 + i), 2500) * env_exp(m, .006) * .3) * (.8 + .2 * r.random()) * soft; k = int((i * gap + .02 * r.random()) * SR); x[k:k + m] += h
    return norm(x, .6)
def sfx_murmur(d, seed=3, voices=4):
    n = N(d); x = np.zeros(n); r = rng(seed)
    for v in range(voices):
        base = 110 + 40 * r.random() + v * 18; k = 0
        while k < n:
            m = int((.12 + .22 * r.random()) * SR); m = min(m, n - k); f = base * (1 + .25 * np.sin(np.pi * np.linspace(0, 1, m)) * (r.random() - .3)); ph = 2 * np.pi * np.cumsum(f) / SR
            s = (2 * ((ph / (2 * np.pi)) % 1) - 1); s = bp(s, 400 + 200 * r.random(), 2200 + 500 * r.random()) * np.sin(np.pi * np.linspace(0, 1, m)) * (.3 + .7 * r.random())
            x[k:k + m] += s; k += m + int((.02 + .25 * r.random() ** 2) * SR)
    return norm(x, .5)
def sfx_laugh_ha(d=1.0, seed=2):
    n = N(d); x = np.zeros(n)
    for i in range(4):
        m = int(.13 * SR); k = int(i * .17 * SR); f = 260 - i * 14; s = bp(2 * (((np.cumsum(np.full(m, f)) / SR) % 1)) - 1, 500, 2400) * np.sin(np.pi * np.linspace(0, 1, m)); x[k:k + m] += s
    return norm(x, .6)
def sfx_sad_pluck(d=1.4):
    n = N(d); tn = tt(d); f = 300 * np.exp(-tn / d * 1.2); x = lp(osc(f, d, 'saw'), 1100, 2) * env_adsr(n, .02, .2, .6, .5) 
    return norm(x * (1 + .15 * np.sin(2 * np.pi * 6 * tn)), .7)
def sfx_cheer_sparkle(d=2.0):
    return sfx_chime((1568, 1975, 2349, 2637, 3136, 3951), .07, d, .8)
def sfx_ding(f=1320, d=1.5): return sfx_tink(f, d)
