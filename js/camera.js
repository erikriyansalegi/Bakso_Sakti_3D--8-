/* camera.js - sutradara kamera. Adegan biasa = kamera statis. Adegan dramatis = jalur CatmullRom + damping + guncangan genggam.
   Anti-tembus: raycast dari target ke kamera terhadap proxy dunia + dorongan tabrakan + penjepit lantai. Tombol G = debug. */
import * as THREE from 'three';
import { clamp, lerp, easeInOut } from './util.js';
import { resolveCircle } from './physics.js';
import { heightAt } from './world.js';
import { SHOTS } from './story.js';
const DMIN_H = 4.6, FOVMIN = 40, SEGAZ = [0, 26, -28, 50, -46, 16], OFFS = [0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2, 1.5, -1.5];
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
export class CameraRig {
  constructor(camera, W, resolver, names = []) {
    this.names = names; this.seg = 0; this.pref = 0;
    this.cam = camera; this.W = W; this.res = resolver; this.shots = [...SHOTS].sort((a, b) => a.t0 - b.t0);
    this.ray = new THREE.Raycaster(); this.debug = false; this.lastTl = -1e9; this.idx = -1; this.cur = new THREE.Vector3(); this.look = new THREE.Vector3(); this.focusDist = 8; this.info = {};
    this.tmp = new THREE.Vector3(); this.tmp2 = new THREE.Vector3(); this.dir = new THREE.Vector3(); this.curveCache = new Map();
  }
  shotIndex(s) { let k = 0; for (let i = 0; i < this.shots.length; i++) { if (this.shots[i].t0 <= s) k = i; else break; } return k; }
  point(spec, tl, out) { if (Array.isArray(spec)) return out.set(spec[0], spec[1], spec[2]); const [n, h] = spec.split(':'); const p = this.res(n, tl); return out.set(p.x, p.y + parseFloat(h || 1), p.z); }
  curve(sh) { let c = this.curveCache.get(sh); if (c) return c; const a = V(sh.pa), b = V(sh.pb); const arc = sh.o.arc || [0, 0, 0]; const mid = a.clone().add(b).multiplyScalar(.5);
    // lengkung samping default kecil agar jalur tidak lurus kaku; bila a==b, kurva menjadi titik
    mid.x += arc[0]; mid.y += arc[1]; mid.z += arc[2]; c = (a.distanceTo(b) < 1e-4) ? null : new THREE.CatmullRomCurve3([a, mid, b], false, 'centripetal'); this.curveCache.set(sh, c || false); return c || false; }
  /* subjek = tokoh terdekat dengan titik bidik (atau tokoh yang disebut namanya) */
  subjectOf(sh, look, tl) {
    if (typeof sh.la === 'string') { const n = sh.la.split(':')[0]; const r = this.res(n, tl); if (r.vis !== false) return r; }
    let best = null, bd = 3.0; for (const n of this.names) { const r = this.res(n, tl); if (r.vis === false) continue; const d = Math.hypot(r.x - look.x, r.z - look.z); if (d < bd) { bd = d; best = r; } } return best;
  }
  clear(from, to) { const d = this.tmp2.copy(to).sub(from); const L = d.length(); if (L < 1e-3) return true; d.normalize(); this.ray.set(from, d); this.ray.near = .8; this.ray.far = L; const objs = this.W.parts.cart ? [...this.W.proxies, this.W.parts.cart] : this.W.proxies; return this.ray.intersectObjects(objs, true).length === 0; }
  /* garis pandang terhalang tokoh lain? (silinder tegak r=.62 m, tinggi 1.85 m, subjek sendiri dikecualikan) */
  occl(from, to, tl) { const ex = to.x - from.x, ez = to.z - from.z, L2 = ex * ex + ez * ez; if (L2 < 1e-6) return false; for (const n of this.names) { const r = this.res(n, tl); if (r.vis === false) continue; const dx = r.x - from.x, dz = r.z - from.z; if (Math.hypot(dx, dz) < .75) continue; const u = (dx * ex + dz * ez) / L2; if (u < 0 || u > 1) continue; const px = from.x + ex * u - r.x, pz = from.z + ez * u - r.z; if (px * px + pz * pz > .62 * .62) continue; const y = from.y + (to.y - from.y) * u; if (y > (r.y || 0) - .1 && y < (r.y || 0) + 1.85) return true; } return false; }
  /* pilih sudut kamera: menghadap depan tokoh, jarak minimum (bukan closeup), tidak terhalang gerobak/bangunan */
  govern(pos, look, subj, sh, seg, cut) {
    const dx = pos.x - look.x, dz = pos.z - look.z; const rh = Math.max(Math.hypot(dx, dz), DMIN_H); const a0 = Math.atan2(dz, dx);
    const af = subj.fx != null ? Math.atan2(subj.fz, subj.fx) : a0; const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const diff = wrap(a0 - af); let base = Math.abs(diff) < 1.3 ? a0 : af + (diff >= 0 ? 1 : -1) * .5;
    base += SEGAZ[seg % SEGAZ.length] * Math.PI / 180;
    const d2 = wrap(base - af); if (Math.abs(d2) > 1.4) base = af + Math.sign(d2) * 1.4;
    const y = Math.max(pos.y, 1.3); const eye = this.tmp.set(look.x, Math.max(look.y, 1.2), look.z); const cand = new THREE.Vector3();
    const order = OFFS.map((_, k) => (k + this.pref) % OFFS.length);
    for (const sc of [1, 1.35, 1.7]) for (const k of order) { const rh2 = rh * sc; const a = base + OFFS[k]; if (Math.abs(wrap(a - af)) > 1.75) continue; cand.set(look.x + Math.cos(a) * rh2, y, look.z + Math.sin(a) * rh2);
      const [cx, cz] = resolveCircle(cand.x, cand.z, .4, this.W.colliders); if (Math.hypot(cx - cand.x, cz - cand.z) > .15) continue;
      if (!this.clear(eye, cand) || this.occl(eye, cand, this.tlNow)) continue; this.pref = k; this.info.gov = k; return cand.clone(); }
    return null;
  }
  update(tl, s, dt) {
    const i = this.shotIndex(s), sh = this.shots[i]; const dur = Math.max(1e-6, sh.t1 - sh.t0);
    const nseg = dur > 9 ? Math.ceil(dur / 7) : 1; const seg = Math.min(nseg - 1, Math.floor(clamp((s - sh.t0) / dur, 0, .9999) * nseg));
    const seek = Math.abs(tl - this.lastTl) > .3 || tl < this.lastTl; const cut = i !== this.idx || seg !== this.seg || seek; if (cut) this.pref = 0; this.idx = i; this.seg = seg; this.lastTl = tl; this.tlNow = tl;
    const u = clamp((s - sh.t0) / dur, 0, 1), ue = easeInOut(u), drama = sh.o.mode === 'drama';
    const want = this.tmp; const c = drama ? this.curve(sh) : false;
    if (drama && c) c.getPoint(ue, want); else if (drama) want.set(...sh.pa).lerp(V(sh.pb), ue); else want.set(sh.pa[0], sh.pa[1], sh.pa[2]);
    const la = this.point(sh.la, tl, this.tmp2.clone()), lb = this.point(sh.lb, tl, this.dir.clone()); const wl = la.lerp(lb, drama ? ue : 0);
    const wantP = want.clone();
    const subj = sh.o.free ? null : this.subjectOf(sh, wl, tl); this.info.subject = !!subj;
    if (subj) { const g = this.govern(wantP, wl, subj, sh, seg, cut); if (g) wantP.copy(g); }
    if (cut) { this.cur.copy(wantP); this.look.copy(wl); } else if (drama) { const k = 1 - Math.exp(-Math.max(0, dt) * 5); this.cur.lerp(wantP, k); this.look.lerp(wl, 1 - Math.exp(-Math.max(0, dt) * 7)); } else { this.cur.lerp(wantP, 1 - Math.exp(-Math.max(0, dt) * 9)); this.look.copy(wl); }
    const pos = this.cur.clone();
    const sk = drama ? (sh.o.shake || 0) * .6 : 0; let rx = 0, ry = 0;
    if (sk > 0) { const t = tl; pos.x += sk * .012 * (Math.sin(t * 9.1) + .6 * Math.sin(t * 17.3 + 1)); pos.y += sk * .012 * (Math.sin(t * 7.7 + 2) + .5 * Math.sin(t * 15.1)); pos.z += sk * .012 * Math.sin(t * 8.3 + 4); rx = sk * .004 * Math.sin(t * 6.1 + .5); ry = sk * .004 * Math.sin(t * 5.3 + 2); }
    const tgt = this.look; this.dir.copy(pos).sub(tgt); const dist = this.dir.length();
    if (dist > .5 && this.W.proxies.length) { this.dir.normalize(); this.ray.set(tgt, this.dir); this.ray.far = dist; this.ray.near = .4; const hit = this.ray.intersectObjects(this.W.proxies, false); if (hit.length) { const d = Math.max(1.2, hit[0].distance - .35); pos.copy(tgt).addScaledVector(this.dir, d); this.info.clipped = true; } else this.info.clipped = false; }
    const [px, pz] = resolveCircle(pos.x, pos.z, .3, this.W.colliders); pos.x = px; pos.z = pz;
    const fl = Math.abs(pos.x) < 200 ? heightAt(pos.x, pos.z) : 0; pos.y = Math.max(pos.y, fl + 1.2);
    this.cam.position.copy(pos); this.cam.lookAt(tgt); if (rx || ry) { this.cam.rotateX(rx); this.cam.rotateY(ry); }
    const fov = Math.max(lerp(sh.fa, sh.fb, drama ? ue : 0), subj ? FOVMIN : 30); if (Math.abs(this.cam.fov - fov) > .01) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
    let fd = pos.distanceTo(tgt); if (sh.o.focus) { const f = this.point(sh.o.focus, tl, this.tmp2.clone()); fd = pos.distanceTo(f); } this.focusDist = fd;
    this.info.shot = i; this.info.mode = sh.o.mode; this.info.fov = fov; this.info.dist = fd; this.info.pos = pos; this.info.target = tgt;
    this.dofAmount = (sh.o.focus ? .6 : (drama ? .25 : .08));
  }
}
