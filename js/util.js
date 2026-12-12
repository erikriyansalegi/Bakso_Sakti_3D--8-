/* util.js - fungsi bantu: RNG ber-seed, easing, parser SRT. */
export const rnd = seed => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/* smoothstep AMAN: edge0 selalu < edge1 (lihat aturan 3.4) */
export const smooth = (a, b, x) => { if (b < a) { const t = a; a = b; b = t; } if (b - a < 1e-9) return x >= b ? 1 : 0; const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const inv = (a, b, x) => 1 - smooth(a, b, x);
export const easeInOut = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export const easeIn = t => t * t * t;
export const wrapAngle = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
/* waktu "m:ss.s" | "h:mm:ss,ms" | angka -> detik */
export const tsec = s => { if (typeof s === 'number') return s; s = String(s).replace(',', '.'); const p = s.split(':').map(Number); let v = 0; for (const x of p) v = v * 60 + x; return v; };
export function parseSRT(text) {
  const out = []; const blocks = text.replace(/\r/g, '').trim().split(/\n\s*\n/);
  for (const b of blocks) {
    const ln = b.split('\n'); const ti = ln.findIndex(l => l.includes('-->')); if (ti < 0) continue;
    const m = ln[ti].match(/(\d+:\d+:\d+[,.]\d+)\s*-->\s*(\d+:\d+:\d+[,.]\d+)/); if (!m) continue;
    out.push({ i: out.length + 1, t0: tsec(m[1]), t1: tsec(m[2]), text: ln.slice(ti + 1).join(' ').trim() });
  }
  return out;
}
export const fmt = t => { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };
/* interpolasi keyframe sederhana: keys = [[t, v], ...] (v angka) */
export function keyed(keys, t) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i]; return lerp(a[1], b[1], (t - a[0]) / Math.max(1e-9, b[0] - a[0])); } return keys[keys.length - 1][1]; }
