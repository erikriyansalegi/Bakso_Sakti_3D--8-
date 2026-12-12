/* world.js - dunia 3D prosedural: jalan kampung, rumah, perlintasan kereta, kereta barang, beringin tua, gerobak bakso,
   rumah sakit, padang mimpi. Semua geometri/tekstur dibuat lewat kode (tanpa aset luar). */
import * as THREE from 'three';
import { texMat, labelTex, windowGlowTex, roadMarkTex, skyTex, glowSprite } from './textures.js';
import { rnd, clamp, smooth } from './util.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const XC = 44;                       // sumbu perlintasan (rel sejajar sumbu Z)
export const TREE = { x: 53, z: -7.5 };     // pangkal beringin
export function heightAt(x, z) {            // tanggul rumput di selatan rel
  const ex = smooth(45.5, 48.5, x) * (1 - smooth(66, 72, x)), ez = smooth(4.8, 8.6, z) * (1 - smooth(17, 22, z));
  const hill = ex * ez * 1.15; const ex2 = smooth(30, 36, x) * (1 - smooth(41, 43.5, x)) * ez * .5; return hill + ex2 * 0; }
export function buildWorld(scene, Q = { shadows: true, anisotropy: 8, detail: 1 }) {
  const W = { root: new THREE.Group(), colliders: [], proxies: [], lamps: [], bulbs: [], blink: [], windows: [], parts: {}, flicker: [] };
  W.root.name = 'WORLD'; scene.add(W.root);
  const R = rnd(2024);
  const M = {}; // material umum
  M.asphalt = texMat('asphalt', { repeat: [26, 2], size: 1024, bump: 1.4, rough: 1, seed: 3 });
  M.paving = texMat('paving', { repeat: [30, 1], size: 1024, bump: 1.5, seed: 4 });
  M.dirt = texMat('dirt', { repeat: [14, 6], size: 1024, bump: 1.4, seed: 5 });
  M.gravel = texMat('gravel', { repeat: [40, 2], size: 1024, bump: 2.5, seed: 6 });
  M.grass = texMat('grass', { repeat: [12, 8], size: 1024, bump: 1.5, seed: 7 });
  M.concrete = texMat('concrete', { repeat: [2, 2], size: 512, seed: 8 });
  M.metal = texMat('metal', { repeat: [2, 2], size: 512, seed: 9, metal: .7, rough: .8 });
  M.rustmetal = texMat('metal', { repeat: [1, 1], size: 512, seed: 19, metal: .5, rough: .95, base: [110, 84, 70] });
  M.wood = texMat('wood', { repeat: [1, 1], size: 512, seed: 10 });
  M.woodDark = texMat('wood', { repeat: [1, 1], size: 512, seed: 11, base: [78, 54, 34] });
  M.bark = texMat('bark', { repeat: [2, 3], size: 1024, bump: 2.2, seed: 12 });
  M.roof = [texMat('roofTile', { repeat: [3, 2], size: 1024, seed: 13, base: [158, 70, 44], bump: 1.8 }), texMat('roofTile', { repeat: [3, 2], size: 1024, seed: 14, base: [120, 88, 70], bump: 1.8 }), texMat('roofTile', { repeat: [3, 2], size: 1024, seed: 15, base: [92, 98, 104], bump: 1.8 })];
  const wallBases = [[214, 196, 160], [196, 214, 190], [226, 206, 196], [186, 204, 214], [226, 222, 190], [214, 176, 150], [180, 190, 170]];
  M.wall = wallBases.map((b, i) => texMat('plaster', { repeat: [3, 2], size: 1024, seed: 20 + i, base: b, bump: 1.0 }));
  M.brick = texMat('brick', { repeat: [4, 2], size: 1024, seed: 30, bump: 2 });
  M.glass = new THREE.MeshStandardMaterial({ color: 0x9fb8c8, roughness: .08, metalness: .1, transparent: true, opacity: .55 });
  M.paint = c => new THREE.MeshStandardMaterial({ color: c, roughness: .6, metalness: .05 });
  M.black = new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: .7, metalness: .3 });
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .95 });
  const sh = (m, c = true, r = true) => { m.castShadow = c; m.receiveShadow = r; return m; };
  const G = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), sph: new THREE.SphereGeometry(1, 14, 10), ico: new THREE.IcosahedronGeometry(1, 1), plane: new THREE.PlaneGeometry(1, 1) };
  const add = (parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; sh(m, o.cast !== false, o.recv !== false); parent.add(m); return m; };
  const bx = (p, mat, x, y, z, w, h, d, o) => add(p, G.box, mat, x, y, z, w, h, d, o);
  const cy = (p, mat, x, y, z, r, h, o) => add(p, G.cyl, mat, x, y, z, r, h, r, o);
  const col = (minx, maxx, minz, maxz) => W.colliders.push({ minx, maxx, minz, maxz });
  const proxyBox = (minx, maxx, miny, maxy, minz, maxz) => { const m = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ visible: false })); m.position.set((minx + maxx) / 2, (miny + maxy) / 2, (minz + maxz) / 2); m.scale.set(maxx - minx, maxy - miny, maxz - minz); m.updateMatrixWorld(); W.root.add(m); W.proxies.push(m); return m; };
  const ground = new THREE.Group(); W.root.add(ground);
  // ---------- tanah dasar & jalan
  const base = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 1, 1), M.dirt.clone()); base.material.map = M.dirt.map.clone(); base.material.map.repeat.set(160, 160); base.material.map.needsUpdate = true; base.rotation.x = -Math.PI / 2; base.position.y = -.06; base.receiveShadow = true; ground.add(base);
  const road = bx(ground, M.asphalt, 5, -.02, 0, 150, .08, 7.2); road.castShadow = false;
  for (const z of [-3.9, 3.9]) { const curb = bx(ground, M.concrete, 5, .08, z * 1.0 + (z < 0 ? -.0 : 0), 150, .16, .25); curb.castShadow = false; }
  const walkN = bx(ground, M.paving, 5, .05, -5.3, 150, .1, 3.2), walkS = bx(ground, M.paving, 5, .05, 5.3, 150, .1, 3.2); walkN.castShadow = walkS.castShadow = false;
  const mk = (kind, x, z, w, h, rotY = 0, op = 1) => { const t = roadMarkTex(kind); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.Mesh(G.plane, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: op })); m.rotation.x = -Math.PI / 2; m.rotation.z = rotY; m.position.set(x, .031, z); m.scale.set(w, h, 1); m.renderOrder = 1; ground.add(m); return m; };
  for (let i = -3; i <= 4; i++) { const d = mk('dash', 5 + i * 8, 0, 8, 1.0); d.material.map.repeat.set(1, 1); }
  mk('zebra', XC - 7, 0, 5, 6.6, Math.PI / 2); mk('stop', XC - 4.2, 1.8, 1, 3.4, Math.PI / 2);
  // tambalan aspal, retakan, genangan (selalu di bawah dekal)
  for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(G.plane, new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0, 0, .12 + R() * .06), roughness: .95, transparent: true, opacity: .55, depthWrite: false })); p.rotation.x = -Math.PI / 2; p.position.set(-40 + R() * 100, .034, -3 + R() * 6); p.scale.set(1 + R() * 3, .6 + R() * 1.8, 1); p.renderOrder = 1; p.receiveShadow = true; ground.add(p); }
  W.puddles = []; for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(G.plane, new THREE.MeshStandardMaterial({ color: 0x20262c, roughness: .04, metalness: .2, transparent: true, opacity: .75, depthWrite: false })); p.rotation.x = -Math.PI / 2; p.position.set(-10 + i * 14 + R() * 6, .036, -2.5 + R() * 5); p.scale.set(1.2 + R() * 2.4, .8 + R() * 1.2, 1); p.renderOrder = 1; ground.add(p); W.puddles.push(p); }
  // ---------- rel, bantalan, kerikil
  const rails = new THREE.Group(); W.root.add(rails); const bal = new THREE.Mesh(G.box, M.gravel); bal.scale.set(5.2, .35, 400); bal.position.set(XC, .1, 0); bal.receiveShadow = true; rails.add(bal);
  const sl = new THREE.InstancedMesh(G.box, M.woodDark, 520); const dm = new THREE.Object3D(); for (let i = 0; i < 520; i++) { dm.position.set(XC, .3, -200 + i * .77 + R() * .03); dm.scale.set(2.6, .16, .26); dm.rotation.y = (R() - .5) * .02; dm.updateMatrix(); sl.setMatrixAt(i, dm.matrix); } sl.receiveShadow = true; sl.castShadow = true; rails.add(sl);
  for (const dx of [-.72, .72]) { const r = bx(rails, M.metal, XC + dx, .45, 0, .13, .16, 400); r.castShadow = true; const rh = bx(rails, M.metal, XC + dx, .56, 0, .07, .06, 400); }
  // aspal menutupi bantalan di perlintasan (papan beton)
  bx(rails, M.concrete, XC, .33, 0, 3.6, .08, 7.0).castShadow = false;
  proxyBox(XC - 2.5, XC + 2.5, 0, .5, -200, 200);
  // ---------- tanggul rumput (heightfield)
  { const g = new THREE.PlaneGeometry(34, 26, 68, 52); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 62, z = p.getZ(i) + 11; p.setY(i, heightAt(x, z) + (R() - .5) * .04); p.setX(i, x); p.setZ(i, z); } g.computeVertexNormals(); const m = new THREE.Mesh(g, M.grass); m.receiveShadow = true; W.root.add(m); W.parts.embank = m; }
  // rumput/ilalang berumpun (instancing)
  { const blade = new THREE.ConeGeometry(.04, .55, 4); blade.translate(0, .27, 0); const N = Q.detail >= 1 ? 2600 : 1200; const gi = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: 0x4d7a35, roughness: .9 }), N); for (let i = 0; i < N; i++) { const x = 46 + R() * 34, z = 5 + R() * 18; dm.position.set(x, heightAt(x, z), z); dm.rotation.set((R() - .5) * .4, R() * 6, (R() - .5) * .4); const s = .6 + R() * 1.4; dm.scale.set(s, s * (.7 + R() * .8), s); dm.updateMatrix(); gi.setMatrixAt(i, dm.matrix); } gi.castShadow = false; W.root.add(gi); }
  // ---------- fungsi rumah
  function house(x, z, w, d, h, face, seed) {
    const r = rnd(seed), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face > 0 ? 0 : Math.PI; W.root.add(g);
    const wm = M.wall[Math.floor(r() * M.wall.length)], rm = M.roof[Math.floor(r() * M.roof.length)]; const trim = M.paint(0xe8e2d4);
    bx(g, M.concrete, 0, .15, 0, w + .3, .3, d + .3);                              // plinth
    const walls = bx(g, wm, 0, .3 + h / 2, 0, w, h, d); walls.castShadow = true;
    for (const sx of [-1, 1]) bx(g, trim, sx * (w / 2), .3 + h / 2, -d / 2 - .02, .22, h, .12);     // pilaster depan
    bx(g, trim, 0, .3 + h + .05, -d / 2 - .1, w + .3, .16, .3);                       // lis atap
    // pintu & jendela (muka depan di -z lokal)
    const dc = (r() - .5) * w * .3; const doorM = M.paint([0x6b4a2f, 0x3f5b4a, 0x4a4f63, 0x7a3b32][Math.floor(r() * 4)]);
    bx(g, trim, dc, .3 + 1.15, -d / 2 - .03, 1.15, 2.3, .08); bx(g, doorM, dc, .3 + 1.1, -d / 2 - .08, .95, 2.15, .06); add(g, G.sph, M.metal, dc + .3, 1.4, -d / 2 - .13, .04, .04, .04);
    const winW = 1.1, winH = 1.15, nW = Math.max(1, Math.floor((w - 2.2) / 2.4)); const glowT = windowGlowTex(seed, 1, 1, 1);
    for (let k = 0; k < nW + 1; k++) { const wx = -w / 2 + .9 + k * ((w - 1.8) / Math.max(1, nW)); if (Math.abs(wx - dc) < 1.3) continue;
      bx(g, trim, wx, 1.7, -d / 2 - .03, winW + .25, winH + .25, .08); const gl = bx(g, M.glass.clone(), wx, 1.7, -d / 2 - .075, winW, winH, .03); gl.castShadow = false; gl.material.emissive = new THREE.Color(0xffc477); gl.material.emissiveIntensity = 0; W.windows.push(gl.material); gl.userData.lit = r() < .55;
      bx(g, M.black, wx, 1.7, -d / 2 - .1, .04, winH, .03); bx(g, M.black, wx, 1.7, -d / 2 - .1, winW, .04, .03); bx(g, trim, wx, 1.05, -d / 2 - .12, winW + .35, .08, .22);  // kisi + ambang
      for (let b = 0; b < 5; b++) bx(g, M.black, wx - .45 + b * .225, 1.7, -d / 2 - .16, .03, winH, .03); }
    // atap pelana
    const rh = Math.min(2.4, d * .28), hw = d / 2 + .6, slope = Math.atan2(rh, hw), len = Math.hypot(rh, hw);
    for (const s of [-1, 1]) { const p = bx(g, rm, 0, .3 + h + rh / 2 + .1, s * hw / 2, w + 1.0, .1, len, { rx: s * slope }); p.material = rm; }
    bx(g, M.paint(0x6b3a2a), 0, .3 + h + rh + .14, 0, w + 1.0, .14, .3);               // bubungan
    // dinding pelana (segitiga)
    for (const sx of [-1, 1]) { const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rh); const eg = new THREE.ExtrudeGeometry(tri, { depth: .2, bevelEnabled: false }); const m = new THREE.Mesh(eg, wm); m.rotation.y = Math.PI / 2; m.position.set(sx * (w / 2) + (sx > 0 ? 0 : .2), .3 + h, 0); sh(m); g.add(m); }
    // teras + tiang
    bx(g, M.concrete, 0, .2, -d / 2 - 1.4, w - .6, .2, 2.4); const tr = bx(g, rm, 0, .3 + h * .93, -d / 2 - 1.5, w - .2, .08, 2.7, { rx: -.12 });
    for (const sx of [-1, 1]) cy(g, trim, sx * (w / 2 - .5), 1.5, -d / 2 - 2.5, .09, 2.5);
    // perabot depan: pot, lampu dinding, AC, tandon air
    for (let k = 0; k < 3; k++) { const px = -w / 2 + 1 + r() * (w - 2); cy(g, M.paint(0xb5683a), px, .55, -d / 2 - 2.6 - r() * .3, .2, .35); add(g, G.ico, M.paint(0x3f7a3a), px, .85, -d / 2 - 2.6, .26, .26, .26); }
    const lamp = add(g, G.sph, new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffd9a0, emissiveIntensity: 0 }), dc + .85, 2.4, -d / 2 - .2, .1, .1, .1); W.bulbs.push({ mesh: lamp, base: 3, type: 'house' });
    if (r() < .6) { bx(g, M.paint(0xe6e8ea), w / 2 - 1, 2.6, -d / 2 - .25, .8, .3, .3); }
    if (r() < .5) { cy(g, M.paint(0x2c5aa0), -w / 2 + 1, .3 + h + rh + .8, d / 4, .5, 1.0); }
    if (r() < .7) { cy(g, M.metal, w / 2 - 1.5, .3 + h + rh + 1.6, 0, .02, 3.0); bx(g, M.metal, w / 2 - 1.5, .3 + h + rh + 2.4, 0, 1.0, .03, .03); }
    // pagar + gerbang
    const fz = -d / 2 - 5.2; const fw = w + 1;
    for (let k = 0; k <= Math.floor(fw / .6); k++) bx(g, M.paint(0x2b3a34), -fw / 2 + k * .6, .5, fz, .06, 1.0, .06);
    bx(g, M.black, 0, .95, fz, fw, .06, .06); bx(g, M.black, 0, .2, fz, fw, .06, .06);
    // collider: tubuh rumah (dalam koordinat dunia, sumbu sejajar)
    const wx0 = x - w / 2 - .2, wx1 = x + w / 2 + .2; const fzw = face > 0 ? z - d / 2 - .1 : z - d / 2; 
    if (face > 0) { col(wx0, wx1, z - d / 2 - .1, z + d / 2); proxyBox(wx0, wx1, 0, h + 3, z - d / 2 - .1, z + d / 2); }
    else { col(wx0, wx1, z - d / 2, z + d / 2 + .1); proxyBox(wx0, wx1, 0, h + 3, z - d / 2, z + d / 2 + .1); }
    return g;
  }
  // ---------- deretan rumah (selatan = muka ke -z, utara = muka ke +z), celah di dekat perlintasan
  { let x = -64, i = 0; while (x < 34) { const w = 7 + R() * 4, d = 7 + R() * 3, h = 3.2 + R() * 1.4; house(x + w / 2, 14 + d / 2 - 2, w, d, h, 1, 100 + i); x += w + 1.2 + R() * 2; i++; }
    x = -64; i = 0; while (x < 36) { const w = 7 + R() * 4, d = 7 + R() * 3, h = 3.2 + R() * 1.4; house(x + w / 2, -14 - d / 2 + 2, w, d, h, -1, 200 + i); x += w + 1.2 + R() * 2; i++; }
    x = 62; i = 0; while (x < 110) { const w = 7 + R() * 4, d = 7 + R() * 3, h = 3.2 + R() * 1.4; house(x + w / 2, 14 + d / 2 - 2, w, d, h, 1, 300 + i); x += w + 1.2 + R() * 2; i++; } }
  // gudang/warung dekat perlintasan (utara)
  { const g = new THREE.Group(); g.position.set(34, 0, -13); W.root.add(g); bx(g, M.brick, 0, 1.6, 0, 6, 3.2, 5); bx(g, M.rustmetal, 0, 3.4, 0, 6.6, .12, 5.8, { rx: .1 }); bx(g, M.paint(0xcfa23a), 0, 1.6, 2.55, 3.6, 1.4, .08); bx(g, M.black, 0, 1.2, 2.6, 1.3, 2.3, .06);
    col(31, 37, -15.6, -10.4); proxyBox(31, 37, 0, 4, -15.6, -10.4);
    const sign = labelTex(512, 128, (c, w, h) => { c.fillStyle = '#c7a32d'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1a08'; c.font = 'bold 64px sans-serif'; c.textAlign = 'center'; c.fillText('WARUNG', w / 2, 86); }); const sg = new THREE.Mesh(G.plane, new THREE.MeshStandardMaterial({ map: sign, roughness: .8 })); sg.scale.set(3.4, .85, 1); sg.position.set(0, 2.9, 2.6); g.add(sg); }
  // ---------- tiang listrik + kabel
  const poleMat = M.woodDark; const poleTops = [];
  for (let x = -50; x <= 86; x += 20) { const z = -6.1; cy(W.root, poleMat, x, 4.2, z, .13, 8.4); bx(W.root, poleMat, x, 7.6, z, .12, .12, 2.4); bx(W.root, poleMat, x, 7.0, z, .12, .12, 2.0); for (const dz of [-1, -.4, .4, 1]) add(W.root, G.cyl, M.paint(0xeeeeee), x, 7.7, z + dz, .05, .12, .05); poleTops.push(V3(x, 7.7, z)); col(x - .2, x + .2, z - .2, z + .2); }
  for (const dz of [-1, -.4, .4, 1]) { const pts = poleTops.map((p, i) => V3(p.x, p.y + (dz > 0 ? 0 : -.15), p.z + dz)); const pts2 = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 6; k++) { const u = k / 6; pts2.push(V3(pts[i].x + (pts[i + 1].x - pts[i].x) * u, pts[i].y - Math.sin(u * Math.PI) * .7, pts[i].z)); } pts2.push(pts[pts.length - 1]); const c = new THREE.CatmullRomCurve3(pts2); const tb = new THREE.Mesh(new THREE.TubeGeometry(c, 220, .014, 5, false), M.black); W.root.add(tb); }
  // ---------- lampu jalan
  function lamp(x, z, side) { const g = new THREE.Group(); g.position.set(x, 0, z); W.root.add(g); const m = M.metal; cy(g, m, 0, .12, 0, .22, .24); cy(g, m, 0, 2.7, 0, .07, 5.4); bx(g, m, side * .9, 5.35, 0, 1.8, .07, .09); const head = bx(g, m, side * 1.7, 5.3, 0, .55, .12, .3);
    const bm = new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffe0a0, emissiveIntensity: 0 }); const b = add(g, G.sph, bm, side * 1.7, 5.2, 0, .17, .1, .17); W.bulbs.push({ mesh: b, base: 5.0, type: 'street', x: x + side * 1.7, z, y: 5.1 }); W.lamps.push({ x: x + side * 1.7, y: 5.1, z, bm }); col(x - .25, x + .25, z - .25, z + .25); return g; }
  for (let x = -54; x <= 80; x += 18) { lamp(x, -3.4, 1); if (x % 36 === 0) lamp(x + 9, 3.4, -1); }
  // ---------- perlintasan: palang, lampu merah, rambu
  function barrier(x, side) { const g = new THREE.Group(); g.position.set(x, 0, side * 4.2); W.root.add(g); cy(g, M.paint(0xf0f0f0), 0, .8, 0, .18, 1.6); bx(g, M.paint(0xd23a2a), 0, 1.7, 0, .5, .35, .3); const pivot = new THREE.Group(); pivot.position.set(0, 1.35, -side * .45); g.add(pivot);
    for (let i = 0; i < 8; i++) bx(pivot, M.paint(i % 2 ? 0xf2f2f2 : 0xc82020), 0, 0, -side * (.5 + i * .55), .09, .12, .55); bx(pivot, M.wood, 0, 0, -side * 2.3, .05, .06, 4.7);
    const lm = new THREE.MeshStandardMaterial({ color: 0x551010, emissive: 0xff2010, emissiveIntensity: 0 }); const l1 = add(g, G.sph, lm, .08, 2.15, side * .0, .16, .16, .16); const lm2 = lm.clone(); const l2 = add(g, G.sph, lm2, .08, 2.55, 0, .16, .16, .16); W.blink.push({ a: lm, b: lm2, x, z: side * 4.2 });
    bx(g, M.paint(0x202020), .0, 2.35, 0, .12, .95, .32); return { g, pivot, side }; }
  W.parts.barriers = [barrier(XC - 3.6, 1), barrier(XC + 3.6, -1), barrier(XC - 3.6, -1), barrier(XC + 3.6, 1)];
  { const cr = labelTex(256, 256, (c, w, h) => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#c82020'; c.save(); c.translate(128, 128); for (const a of [Math.PI / 4, -Math.PI / 4]) { c.save(); c.rotate(a); c.fillRect(-110, -24, 220, 48); c.restore(); } c.restore(); }); for (const [x, z] of [[XC - 5.4, -5.2], [XC + 5.4, 5.2]]) { cy(W.root, M.metal, x, 1.6, z, .05, 3.2); const s = new THREE.Mesh(G.plane, new THREE.MeshStandardMaterial({ map: cr, roughness: .5, side: THREE.DoubleSide })); s.scale.set(1.0, 1.0, 1); s.position.set(x, 3.0, z); s.rotation.y = Math.PI / 2; sh(s); W.root.add(s); col(x - .15, x + .15, z - .15, z + .15); } }
  // ---------- beringin tua
  function banyan() { const g = new THREE.Group(); g.position.set(TREE.x, 0, TREE.z); W.root.add(g); W.parts.tree = g;
    const tr = new THREE.Group(); tr.rotation.z = -.16; g.add(tr);    // condong ke arah jalan (+z) sedikit: rotasi di sumbu z, diputar pada g
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.0, 7.5, 20, 6, true), M.bark); trunk.position.y = 3.6; sh(trunk); tr.add(trunk);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + R() * .3; const len = 2.2 + R() * 2.4; const m = new THREE.Mesh(new THREE.CylinderGeometry(.14, .55 + R() * .4, len, 8), M.bark); m.position.set(Math.cos(a) * (1.7 + len * .2), len * .35, Math.sin(a) * (1.7 + len * .2)); m.rotation.set(Math.sin(a) * .8, 0, -Math.cos(a) * .8); sh(m); g.add(m); }
    // dahan besar ke atas jalan (+z), dan ke kiri-kanan
    const limbs = [[0, 6.5, 1.0, 4.5, 5.5, 8.5], [0, 6.2, -.4, -5.5, 6.5, 2], [0, 6.0, .2, 6.5, 6.8, 1.5], [0, 7.2, 0, 0, 8.4, 7], [0, 6.8, 0, -3, 7.5, 7.5]];
    W.parts.limbs = []; for (const L of limbs) { const c = new THREE.CatmullRomCurve3([V3(0, L[1], L[2]), V3(L[3] * .4, L[1] + .5, L[2] + (L[5] - L[2]) * .4), V3(L[3], L[4], L[5])]); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 14, .42, 8, false), M.bark); sh(m); g.add(m); W.parts.limbs.push(c); }
    // akar gantung
    const rootMat = M.bark; const hang = []; for (let i = 0; i < 90; i++) { const lc = W.parts.limbs[Math.floor(R() * W.parts.limbs.length)]; const p = lc.getPoint(.3 + R() * .7); const len = p.y * (R() < .7 ? 1 : .55 + R() * .3); const pts = [p.clone(), V3(p.x + (R() - .5) * .5, p.y - len * .35, p.z + (R() - .5) * .4), V3(p.x + (R() - .5) * .6, p.y - len * .7, p.z + (R() - .5) * .5), V3(p.x + (R() - .5) * .3, p.y - len, p.z + (R() - .5) * .3)]; const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, .035 + R() * .07, 5, false), rootMat); sh(m, true, false); g.add(m); hang.push(m); }
    W.parts.hangRoots = hang;
    // tajuk: awan gumpalan daun
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2c5a2a, roughness: .85, flatShading: true }); const nLeaf = Q.detail >= 1 ? 900 : 420; const lf = new THREE.InstancedMesh(G.ico, leafMat, nLeaf); const dm2 = new THREE.Object3D(); const cols = new THREE.Color();
    for (let i = 0; i < nLeaf; i++) { const lc = W.parts.limbs[Math.floor(R() * W.parts.limbs.length)]; const p = lc.getPoint(.25 + R() * .75); dm2.position.set(p.x + (R() - .5) * 6, p.y + .5 + R() * 3.5, p.z + (R() - .5) * 6); const s = .9 + R() * 1.7; dm2.scale.set(s * 1.3, s * .8, s * 1.3); dm2.rotation.set(R() * 3, R() * 3, R() * 3); dm2.updateMatrix(); lf.setMatrixAt(i, dm2.matrix); cols.setHSL(.27 + R() * .06, .45 + R() * .2, .17 + R() * .1); lf.setColorAt(i, cols); }
    lf.castShadow = true; lf.receiveShadow = true; g.add(lf); W.parts.leaves = lf;
    // akar yang menjalar di tanah
    for (let i = 0; i < 9; i++) { const a = R() * Math.PI * 2, L = 3 + R() * 3; const c = new THREE.CatmullRomCurve3([V3(Math.cos(a) * 1.2, .5, Math.sin(a) * 1.2), V3(Math.cos(a) * (1.2 + L * .5), .18, Math.sin(a) * (1.2 + L * .5)), V3(Math.cos(a) * (1.2 + L), .02, Math.sin(a) * (1.2 + L))]); sh(new THREE.Mesh(new THREE.TubeGeometry(c, 10, .22, 6, false), M.bark)); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 10, .22, 6, false), M.bark); sh(m); g.add(m); }
    col(TREE.x - 2.2, TREE.x + 2.2, TREE.z - 2.2, TREE.z + 2.2); proxyBox(TREE.x - 2.2, TREE.x + 2.2, 0, 8, TREE.z - 2.2, TREE.z + 2.2);
    // cabang rapuh yang akan jatuh
    const br = new THREE.Group(); const bc = new THREE.Mesh(new THREE.CylinderGeometry(.18, .3, 4.6, 8), M.bark); bc.rotation.z = Math.PI / 2; sh(bc); br.add(bc); for (let i = 0; i < 5; i++) { const lf2 = new THREE.Mesh(G.ico, leafMat); lf2.scale.set(.9, .5, .9); lf2.position.set(-1.8 + i * .9, .2, R() - .5); sh(lf2); br.add(lf2); } br.position.set(TREE.x - 4, 5.6, TREE.z + 7.5); W.parts.branch = br; W.root.add(br);
    return g; }
  banyan();
  // ---------- gerobak bakso
  function cart() { const g = new THREE.Group(); W.root.add(g); const wd = M.wood, red = M.paint(0xc2362b), glass = M.glass;
    bx(g, wd, 0, .95, 0, 1.7, .7, .9); bx(g, red, 0, .62, 0, 1.76, .1, .96); bx(g, M.paint(0xf0e3b8), 0, 1.65, 0, 1.6, .06, .85);
    for (const sx of [-.8, .8]) for (const sz of [-.4, .4]) cy(g, wd, sx, 1.35, sz, .03, 1.0); bx(g, glass, 0, 1.45, .44, 1.6, .7, .02); bx(g, glass, 0, 1.45, -.44, 1.6, .7, .02);
    const roof = bx(g, M.paint(0xe6b422), 0, 1.98, 0, 1.9, .06, 1.15); roof.rotation.z = .0; bx(g, M.paint(0xc2362b), 0, 2.05, 0, 1.9, .04, 1.15);
    const ban = labelTex(512, 140, (c, w, h) => { c.fillStyle = '#d83a2c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff4c4'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#fff4c4'; c.font = 'bold 84px sans-serif'; c.textAlign = 'center'; c.fillText('BAKSO', w / 2, 100); }); for (const s of [-1, 1]) { const b = new THREE.Mesh(G.plane, new THREE.MeshStandardMaterial({ map: ban, roughness: .7 })); b.scale.set(1.6, .44, 1); b.position.set(0, 1.18, s * .46); b.rotation.y = s > 0 ? 0 : Math.PI; sh(b); g.add(b); }
    const pot = cy(g, M.metal, -.45, 1.82, 0, .3, .3); bx(g, M.black, .35, 1.7, .2, .5, .08, .4); for (let i = 0; i < 4; i++) cy(g, M.paint(0xf4f0e8), .15 + i * .13, 1.76, .25, .09, .06);
    const wheels = []; for (const sz of [-.55, .55]) { const w = new THREE.Group(); w.position.set(.1, .38, sz); const tire = new THREE.Mesh(new THREE.TorusGeometry(.36, .06, 8, 22), M.rubber); sh(tire); w.add(tire); for (let i = 0; i < 6; i++) { const sp = bx(w, M.metal, 0, 0, 0, .02, .66, .02); sp.rotation.z = i * Math.PI / 6; } cy(w, M.metal, 0, 0, 0, .06, .1, { rx: Math.PI / 2 }); g.add(w); wheels.push(w); }
    bx(g, wd, 1.2, .95, 0, .9, .06, .5).rotation.z = -.35; for (const sz of [-.3, .3]) bx(g, wd, 1.2, 1.0, sz, 1.0, .05, .05).rotation.z = -.35;   // pegangan dorong
    cy(g, M.metal, -.95, .2, 0, .04, .4); const lan = add(g, G.sph, new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffb050, emissiveIntensity: 0 }), -.95, 1.9, .55, .08, .1, .08); W.parts.cartLamp = lan;
    g.userData.wheels = wheels; W.parts.cart = g; return g; }
  cart();
  // ---------- kereta barang (bergerak sepanjang Z)
  function train() { const g = new THREE.Group(); W.root.add(g); const car = (z, type) => { const c = new THREE.Group(); c.position.z = z; g.add(c);
      const bodyCol = [0x7a2f26, 0x2f4f6b, 0x55603a, 0x6b6b6b, 0x8a6d2b][Math.floor(R() * 5)]; const bm = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: .75, metalness: .35 });
      bx(c, M.black, 0, .9, 0, 2.2, .3, 12); bx(c, bm, 0, 2.5, 0, 2.7, 2.7, 11.5);
      for (let i = 0; i < 9; i++) bx(c, bm, 1.38, 2.5, -5 + i * 1.25, .08, 2.6, .12), bx(c, bm, -1.38, 2.5, -5 + i * 1.25, .08, 2.6, .12);
      bx(c, M.paint(0x222222), 1.4, 2.5, 0, .06, 2.4, 2.2); bx(c, M.rustmetal, 0, 3.9, 0, 2.5, .1, 11.8);
      for (const sz of [-4, 4]) for (const sx of [-1, 1]) for (const k of [-.9, .9]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .14, 16), M.black); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.0, .5, sz + k); sh(w); c.add(w); }
      return c; };
    // lokomotif
    const loco = new THREE.Group(); g.add(loco); const lm = new THREE.MeshStandardMaterial({ color: 0xd9a21b, roughness: .6, metalness: .4 }); bx(loco, M.black, 0, .9, 0, 2.3, .4, 16); bx(loco, lm, 0, 2.2, 1.5, 2.9, 2.3, 11); bx(loco, lm, 0, 2.7, -5.5, 3.0, 3.1, 4); bx(loco, M.glass.clone(), 0, 3.2, -7.52, 2.4, 1.1, .05); bx(loco, M.paint(0x333333), 0, 3.85, 1.5, 2.2, .3, 8); bx(loco, M.black, 0, 1.4, -7.9, 3.0, .35, .35);
    const hl = new THREE.MeshStandardMaterial({ color: 0xfffbe8, emissive: 0xfff2c0, emissiveIntensity: 3 }); for (const sx of [-.8, .8]) add(loco, G.sph, hl, sx, 2.2, -7.85, .22, .22, .08); const spot = new THREE.SpotLight(0xfff2d0, 0, 90, .35, .5, 1); spot.position.set(0, 2.3, -7.8); spot.target.position.set(0, 1, -40); loco.add(spot); loco.add(spot.target); W.parts.trainLight = spot;
    for (const sz of [-5, -1.5, 2, 5.5]) for (const sx of [-1, 1]) for (const k of [-.7, .7]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .16, 18), M.black); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.0, .55, sz + k); sh(w); loco.add(w); }
    loco.position.z = 0; W.parts.cars = []; for (let i = 0; i < 12; i++) { const c = car(11 + i * 12.6, i); W.parts.cars.push(c); }
    g.visible = false; W.parts.train = g; return g; }
  train();
  // ---------- skuter (rongsokan 3D saat jatuh)
  function scooter() { const g = new THREE.Group(); const pm = M.paint(0x5a4f8a); bx(g, pm, 0, .5, 0, .35, .35, 1.2); bx(g, pm, 0, .75, .55, .3, .6, .12); bx(g, M.black, 0, .85, -.1, .32, .12, .7); bx(g, M.black, 0, 1.2, .62, .8, .05, .05); for (const z of [-.5, .55]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .12, 16), M.rubber); w.rotation.z = Math.PI / 2; w.position.set(0, .26, z); sh(w); g.add(w); } add(g, G.sph, new THREE.MeshStandardMaterial({ color: 0xfff3c0, emissive: 0xfff3c0, emissiveIntensity: 1 }), 0, 1.0, .68, .12, .1, .08); g.visible = false; W.root.add(g); W.parts.scooter = g; return g; }
  scooter();
  // ---------- motor parkir ambient
  function parkedBike(x, z, ry, c) { const g = scooter2(c); g.position.set(x, 0, z); g.rotation.y = ry; W.root.add(g); col(x - .5, x + .5, z - .5, z + .5); return g; }
  function scooter2(c) { const g = new THREE.Group(); const pm = M.paint(c); bx(g, pm, 0, .5, 0, .35, .35, 1.2); bx(g, pm, 0, .85, .55, .3, .7, .12); bx(g, M.black, 0, .85, -.1, .32, .12, .7); bx(g, M.black, 0, 1.25, .6, .8, .05, .05); for (const z of [-.5, .55]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .12, 16), M.rubber); w.rotation.z = Math.PI / 2; w.position.set(0, .26, z); sh(w); g.add(w); } bx(g, M.black, .0, 1.0, .64, .3, .22, .05); return g; }
  parkedBike(-8, -4.9, 1.2, 0xb02a2a); parkedBike(12, 4.9, -.4, 0x2a5ab0); parkedBike(33, 5.0, 1.6, 0x2a8a4a); parkedBike(-30, -4.8, 2.0, 0x222222); parkedBike(2, -5.0, .3, 0xd8a32a); parkedBike(58, 4.9, 1.0, 0x8a2a8a); parkedBike(20, 5.1, 3.0, 0x2a8ab0);
  // ---------- pohon (kelapa/mangga), tong sampah, bangku, jemuran, drum
  function palm(x, z, s = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R() * 6; W.root.add(g); const c = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(.3 * s, 3 * s, .1), V3(.9 * s, 6 * s, .3)]); sh(g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 10, .17 * s, 8, false), M.bark)) && g.children[0]); const top = c.getPoint(1); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const f = new THREE.Mesh(new THREE.ConeGeometry(.28, 3.4 * s, 4), new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: .8, side: THREE.DoubleSide })); f.position.set(top.x + Math.cos(a) * 1.3 * s, top.y - .2, top.z + Math.sin(a) * 1.3 * s); f.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); f.scale.set(1, 1, .25); sh(f); g.add(f); } col(x - .3, x + .3, z - .3, z + .3); return g; }
  for (const [x, z] of [[-45, 7.2], [-20, 7.6], [5, 7.4], [28, 7.0], [-35, -7.5], [-5, -7.3], [18, -7.2], [66, 7.8], [80, 8.2]]) palm(x, z, .9 + R() * .4);
  for (const x of [-30, 8, 30, 70]) { cy(W.root, M.paint(0x2e6b3a), x, .45, 6.4, .3, .9); cy(W.root, M.paint(0x1b3d22), x, .93, 6.4, .32, .06); col(x - .35, x + .35, 6.05, 6.75); }
  for (const x of [-12, 16]) { bx(W.root, M.wood, x, .45, -6.2, 1.8, .08, .45); for (const dx of [-.8, .8]) bx(W.root, M.black, x + dx, .22, -6.2, .06, .45, .4); bx(W.root, M.wood, x, .8, -6.45, 1.8, .45, .06); col(x - .95, x + .95, -6.5, -5.95); }
  // dekorasi kecil acak (sampah, daun, kerikil) - instancing
  { const N = 400; const pb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.05, 0), new THREE.MeshStandardMaterial({ color: 0x777064, roughness: 1 }), N); for (let i = 0; i < N; i++) { dm.position.set(-60 + R() * 150, .06, -4 + R() * 8); dm.rotation.set(R() * 3, R() * 3, R() * 3); const s = .5 + R() * 2; dm.scale.set(s, s * .6, s); dm.updateMatrix(); pb.setMatrixAt(i, dm.matrix); } W.root.add(pb); }
  { const N = 70; const lv = new THREE.InstancedMesh(new THREE.PlaneGeometry(.12, .08), new THREE.MeshStandardMaterial({ color: 0x8a7a32, roughness: .9, side: THREE.DoubleSide }), N); for (let i = 0; i < N; i++) { dm.position.set(30 + R() * 40, .07, -10 + R() * 14); dm.rotation.set(-Math.PI / 2, 0, R() * 6); dm.scale.setScalar(1 + R()); dm.updateMatrix(); lv.setMatrixAt(i, dm.matrix); } W.root.add(lv); }
  // ---------- rumah sakit (jauh di ujung jalan) + ruang rawat
  { const g = new THREE.Group(); g.position.set(120, 0, -26); W.root.add(g); bx(g, M.wall[1], 0, 6, 0, 30, 12, 14); bx(g, M.concrete, 0, 12.3, 0, 31, .6, 15); const hs = labelTex(512, 128, (c, w, h) => { c.fillStyle = '#e8f0f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#c82828'; c.fillRect(24, 34, 60, 20); c.fillRect(44, 14, 20, 60); c.fillStyle = '#1b3d4a'; c.font = 'bold 54px sans-serif'; c.fillText('RUMAH SAKIT', 110, 80); }); const sg = new THREE.Mesh(G.plane, new THREE.MeshBasicMaterial({ map: hs })); sg.scale.set(9, 2.2, 1); sg.position.set(0, 10.6, 7.1); g.add(sg);
    const wt = windowGlowTex(7, 10, 3, .6); const wm = new THREE.Mesh(G.plane, new THREE.MeshBasicMaterial({ map: wt, color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false })); wm.scale.set(28, 8.5, 1); wm.position.set(0, 5.5, 7.12); g.add(wm); W.parts.hospital = g; }
  W.parts.room = (() => { const g = new THREE.Group(); g.position.set(300, 0, 300); W.root.add(g); bx(g, M.paint(0xdfe6e4), 0, 1.6, 0, 6, .1, 5).position.y = 0; bx(g, M.wall[1], 0, 1.7, -2.5, 6, 3.4, .12); bx(g, M.wall[1], -3, 1.7, 0, .12, 3.4, 5); bx(g, M.wall[1], 3, 1.7, 0, .12, 3.4, 5); bx(g, M.paint(0xe9eeec), 0, 3.4, 0, 6, .1, 5);
    bx(g, M.paint(0xf2f2f2), 0, .55, -.6, 2.1, .3, 1.0); bx(g, M.paint(0x7aa8c4), 0, .75, -.6, 2.0, .1, .9); bx(g, M.paint(0xffffff), -.8, .88, -.6, .6, .12, .45); bx(g, M.metal, 1.9, 1.0, -.6, .06, 1.5, .06); bx(g, M.black, 2.0, 1.5, -.6, .5, .4, .1);
    const win = new THREE.Mesh(G.plane, new THREE.MeshBasicMaterial({ color: 0x1a2a4a })); win.scale.set(2.0, 1.4, 1); win.position.set(0, 2.0, -2.43); g.add(win); const lt = new THREE.PointLight(0xaaccff, 6, 12, 1.6); lt.position.set(0, 3, 0); g.add(lt); W.parts.roomLight = lt; return g; })();
  W.parts.meadow = (() => { const g = new THREE.Group(); g.position.set(-300, 0, 300); W.root.add(g); const gm = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M.grass); gm.rotation.x = -Math.PI / 2; gm.receiveShadow = true; g.add(gm);
    const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7 }), 600); const cc = new THREE.Color(); for (let i = 0; i < 600; i++) { const a = R() * 6.28, rr = 2 + R() * 30; dm.position.set(Math.cos(a) * rr, .25 + R() * .2, Math.sin(a) * rr); dm.scale.setScalar(.8 + R()); dm.rotation.set(0, 0, 0); dm.updateMatrix(); fl.setMatrixAt(i, dm.matrix); cc.setHSL([.0, .12, .15, .58, .75][i % 5], .7, .65); fl.setColorAt(i, cc); } g.add(fl);
    const bl = new THREE.InstancedMesh(new THREE.ConeGeometry(.03, .5, 4), new THREE.MeshStandardMaterial({ color: 0x6fae4a, roughness: .9 }), 3000); for (let i = 0; i < 3000; i++) { const a = R() * 6.28, rr = R() * 32; dm.position.set(Math.cos(a) * rr, .22, Math.sin(a) * rr); dm.rotation.set((R() - .5) * .4, R() * 6, (R() - .5) * .4); dm.scale.setScalar(.8 + R() * 1.2); dm.updateMatrix(); bl.setMatrixAt(i, dm.matrix); } g.add(bl);
    for (let i = 0; i < 5; i++) { const t = new THREE.Group(); t.position.set(Math.cos(i * 1.7) * 30, 0, Math.sin(i * 1.7) * 30); cy(t, M.bark, 0, 2, 0, .3, 4); add(t, G.ico, new THREE.MeshStandardMaterial({ color: 0x4c8a3a, roughness: .9, flatShading: true }), 0, 5, 0, 2.6, 2, 2.6); g.add(t); } return g; })();
  // ---------- kubah gelap + cambuk kain (efek hantu)
  { const dm3 = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x020204, side: THREE.DoubleSide, transparent: true, opacity: .97, depthWrite: false })); dm3.position.set(TREE.x - 2, 0, TREE.z + 4); dm3.scale.setScalar(.01); dm3.visible = false; dm3.renderOrder = 5; W.root.add(dm3); W.parts.dome = dm3;
    const cl = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: texMat('cloth', { size: 512, seed: 41 }).map, color: 0x14141c, roughness: .85, side: THREE.BackSide, transparent: true, opacity: .0, depthWrite: false })); cl.position.copy(dm3.position); cl.scale.setScalar(.01); cl.visible = false; W.root.add(cl); W.parts.domeCloth = cl;
    W.parts.tendrils = []; for (let i = 0; i < 7; i++) { const mat = new THREE.MeshStandardMaterial({ color: 0x0a0a10, roughness: .6, metalness: .2, emissive: 0x220a30, emissiveIntensity: .6 }); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 1, 0), V3(1, 1.4, 0), V3(2, 1.2, 0), V3(3, 1.0, 0)]), 20, .12, 6, false), mat); m.visible = false; m.frustumCulled = false; W.root.add(m); W.parts.tendrils.push(m); } }
  // ---------- atmosfer: langit, cahaya
  W.sky = { day: skyTex([[0, '#3d7bd6'], [.35, '#8dbbe8'], [.5, '#d6e4ee'], [.52, '#b9a98a'], [1, '#7a6b52']], 512, 256), dusk: skyTex([[0, '#1a2a52'], [.4, '#4a5c8a'], [.5, '#c8785a'], [.52, '#2a2420'], [1, '#14110e']]), night: skyTex([[0, '#02040c'], [.35, '#070d22'], [.5, '#16213c'], [.52, '#0a0a0c'], [1, '#050506']], 512, 256, 420), dark: skyTex([[0, '#000000'], [1, '#000000']], 8, 8), arena: skyTex([[0, '#06020e'], [.3, '#160a2e'], [.48, '#4a2078'], [.52, '#0e0618'], [1, '#05020a']], 512, 256, 520), dream: skyTex([[0, '#9fd2ff'], [.4, '#fff1c8'], [.5, '#ffe6d0'], [.52, '#bfe8a0'], [1, '#8fd070']]) };
  W.hemi = new THREE.HemisphereLight(0xbcd6ff, 0x6a5a40, 1.0); scene.add(W.hemi);
  W.sun = new THREE.DirectionalLight(0xfff0d0, 3.2); W.sun.position.set(-30, 40, -22); W.sun.castShadow = Q.shadows; scene.add(W.sun); scene.add(W.sun.target);
  W.sun.shadow.mapSize.set(Q.shadowSize || 2048, Q.shadowSize || 2048); { const c = W.sun.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 1; c.far = 140; } W.sun.shadow.bias = -.0004; W.sun.shadow.normalBias = .04;
  W.rim = new THREE.DirectionalLight(0x9ab8ff, .6); W.rim.position.set(30, 20, 30); scene.add(W.rim);
  W.lampLights = []; for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xffd9a0, 0, 24, 1.6); scene.add(l); W.lampLights.push(l); }
  W.fill = new THREE.PointLight(0xffc880, 0, 14, 1.7); scene.add(W.fill);       // cahaya hangat dekat gerobak
  W.ghostLight = new THREE.PointLight(0x9a3cff, 0, 16, 1.5); scene.add(W.ghostLight);
  W.heroLight = new THREE.PointLight(0xffc848, 0, 14, 1.5); scene.add(W.heroLight);
  // cahaya palang kereta
  return W;
}
export const STATES = {
  day: { sky: 'day', env: 'day', fog: [0xcfe0ee, .0075], hemi: [0xbfd8ff, 0x7a6a4a, .9], sun: [0xfff0d0, 3.4], rim: .5, exposure: 1.0, bloom: .18, light: [1, .98, .94] },
  night: { sky: 'night', env: 'night', fog: [0x0a1224, .02], hemi: [0x213a66, 0x0a0a10, .38], sun: [0x7f9bff, .55], rim: .2, exposure: 1.1, bloom: .55, light: [.62, .7, .95] },
  dark: { sky: 'dark', env: 'night', fog: [0x000000, .09], hemi: [0x07070d, 0x000000, .06], sun: [0x4a3a7a, .0], rim: 0, exposure: 1.1, bloom: .8, light: [.3, .28, .38] },
  dream: { sky: 'dream', env: 'day', fog: [0xfff4dd, .004], hemi: [0xfff6e0, 0x9fd080, 1.3], sun: [0xfff0c0, 3.0], rim: .4, exposure: 1.1, bloom: .6, light: [1.05, 1.0, .95] },
  room: { sky: 'night', env: 'night', fog: [0x101820, .01], hemi: [0x8aa8c8, 0x203040, .8], sun: [0x7f9bff, .2], rim: 0, exposure: 1.1, bloom: .4, light: [.9, .95, 1.0] },
  arena: { sky: 'arena', env: 'night', fog: [0x160a2c, .0028], hemi: [0x8a60e0, 0x1c0a34, .7], sun: [0xb890ff, .6], rim: .7, exposure: 1.2, bloom: .95, light: [.66, .52, .92] },
  memory: { sky: 'dusk', env: 'night', fog: [0xb89a7a, .012], hemi: [0xd8b890, 0x4a3a28, .9], sun: [0xffb070, 2.2], rim: .2, exposure: 1.05, bloom: .5, light: [1, .88, .72] },
};
