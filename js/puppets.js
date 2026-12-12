/* puppets.js - memuat mesin puppet (puppet.js + poses.js) tiap karakter dalam scope terpisah
   (nama global "Puppet" tidak bentrok), lalu mengubah state pose -> SVG -> bitmap (SpriteBank). */
const runModule = (src, req) => { const m = { exports: {} }; new Function('module', 'require', 'g', src.replace(/\}\)\(this\);\s*$/, '})(g);'))(m, req, {}); return m.exports; };
export async function loadPuppet(id, base = 'assets/puppets/') {
  const get = f => fetch(base + id + '/' + f).then(r => { if (!r.ok) throw new Error('gagal memuat ' + id + '/' + f); return r.text(); });
  const [ps, pos] = await Promise.all([get('puppet.js'), get('poses.js')]);
  const P = runModule(ps, () => ({})); const Po = runModule(pos, () => P);
  let Motor = null;
  if (id === 'pria') { const ms = await get('motor.js'); const g = {}; const mod = { exports: {} };
    new Function('module', 'window', 'globalThis', ms.replace(/\(typeof window !== 'undefined' \? window : globalThis\)\);?\s*$/, '(window));'))(mod, g, g); Motor = g.Motor || mod.exports; }
  let Powers = null;
  if (id === 'hero') { try { const ps2 = await get('powers.js'); const g = { Puppet: P, Poses: Po }; const mod = { exports: {} }; new Function('module', 'window', 'globalThis', ps2.replace(/\(typeof window !== 'undefined' \? window : globalThis\);?\s*$/, '(window);'))(mod, g, g); Powers = mod.exports && mod.exports.frame ? mod.exports : g.Powers; } catch (e) { console.warn('powers.js gagal dimuat', e); } }
  const c = P.consts, topY = c.HC[1] - c.R * c.HS - 40, BX = c.HC[0];
  // kotak potong (satuan SVG): lebar ±300 dari sumbu kepala, tinggi dari atas rambut sampai di bawah kaki
  const extra = id === 'hero' ? 240 : 0; const crop = { x: BX - 300, y: topY - 70 - extra, w: 600, h: c.BASE + 28 - (topY - 70) + extra };
  return { id, P, Po, Motor, Powers, crop, heightUnits: c.BASE - topY, unitsAbove: 70 };
}
/* state -> string SVG lengkap (siap jadi <img>) */
export function rigSVG(rig, spec) {
  const o = {}; if (spec.dir) o.dir = spec.dir; if (spec.lt != null) o.lt = spec.lt; if (spec.op != null) o.speak = { op: spec.op, mw: spec.mw == null ? .5 : spec.mw };
  let S;
  if (spec.pw && rig.Powers) { S = rig.Powers.frame(spec.pw.id, spec.pw.t, { bg: 'transparan' }).S; S.x = 0; }
  else S = rig.Po.state(spec.pose, spec.t || 0, o);
  if (spec.ang != null && !spec.pw) { S.by = spec.ang; S.hy = spec.ang; }
  if (spec.moving) { S.feet = 1; S.fp = spec.fp || 0; }
  if (spec.rz != null) S.rz = spec.rz; if (spec.x != null) S.x = spec.x;
  const uid = 'u' + ((Math.random() * 1e9) | 0).toString(36);
  const c = rig.crop; let inner;
  if (spec.motor && rig.Motor) { rig.Motor.attach(S, spec.motor); inner = rig.Motor.render(spec.motor, spec.t || 0, rig.P.svg(S, { noFloor: true, uid })); }
  else inner = rig.P.svg(S, { noFloor: true, uid });
  if (spec.pw) { if (spec.gold) inner = inner.split('#ff8a1c').join('#ffd83a'); if (spec.dir < 0) inner = `<g transform="translate(${2 * rig.P.consts.HC[0]} 0) scale(-1 1)">${inner}</g>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${c.x} ${c.y} ${c.w} ${c.h}" width="${spec.w}" height="${spec.h}">${inner}</svg>`;
}
/* SpriteBank: bake SVG -> ImageBitmap berurutan (maks. konkuren kecil), cache LRU */
export class SpriteBank {
  constructor(max = 900, conc = 2) { this.map = new Map(); this.q = []; this.inq = new Set(); this.busy = 0; this.max = max; this.conc = conc; this.tick = 0; this.fail = 0; }
  get(key) { const e = this.map.get(key); if (e) { e.u = ++this.tick; return e.b; } return null; }
  has(key) { return this.map.has(key); }
  request(key, svgFn, w, h, pri = 0) { if (this.map.has(key) || this.inq.has(key)) return; this.inq.add(key); this.q.push({ key, svgFn, w, h, pri }); this.q.sort((a, b) => b.pri - a.pri); this.pump(); }
  pump() { while (this.busy < this.conc && this.q.length) { const j = this.q.shift(); this.busy++; this.bake(j).finally(() => { this.busy--; this.inq.delete(j.key); this.pump(); }); } }
  async bake(j) { try { const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(j.svgFn()); await img.decode(); const b = document.createElement('canvas'); b.width = j.w; b.height = j.h; b.getContext('2d').drawImage(img, 0, 0, j.w, j.h); this.map.set(j.key, { b, u: ++this.tick }); this.evict(); } catch (e) { this.fail++; if (this.fail < 4) console.warn('bake gagal', j.key, e); } }
  evict() { if (this.map.size <= this.max) return; const arr = [...this.map.entries()].sort((a, b) => a[1].u - b[1].u); for (let i = 0; i < arr.length - this.max * .85; i++) { try { arr[i][1].b.close(); } catch (e) {} this.map.delete(arr[i][0]); } }
  get pending() { return this.q.length + this.busy; }
}
