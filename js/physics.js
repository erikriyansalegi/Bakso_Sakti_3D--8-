/* physics.js - modul tabrakan kustom (tanpa mesin fisika eksternal): lingkaran (kapsul tegak) di bidang XZ vs kotak AABB.
   Tanpa state -> dorongan keluar murni (aman untuk seek/loncat waktu). */
import { clamp } from './util.js';
export function resolveCircle(x, z, r, cols, iter = 3) {
  for (let it = 0; it < iter; it++) { let moved = false;
    for (const c of cols) {
      if (x < c.minx - r || x > c.maxx + r || z < c.minz - r || z > c.maxz + r) continue;
      const nx = clamp(x, c.minx, c.maxx), nz = clamp(z, c.minz, c.maxz); const dx = x - nx, dz = z - nz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue; moved = true;
      if (d2 > 1e-10) { const d = Math.sqrt(d2); x = nx + dx / d * r; z = nz + dz / d * r; }
      else { const l = x - c.minx, rr = c.maxx - x, t = z - c.minz, b = c.maxz - z, m = Math.min(l, rr, t, b);
        if (m === l) x = c.minx - r; else if (m === rr) x = c.maxx + r; else if (m === t) z = c.minz - r; else z = c.maxz + r; }
    }
    if (!moved) break; }
  return [x, z];
}
export function insideAny(x, z, cols) { for (const c of cols) if (x > c.minx && x < c.maxx && z > c.minz && z < c.maxz) return c; return null; }
