/* chars.js - karakter 2D sebagai billboard di dunia 3D (bidang tegak, selalu sejajar bidang kamera, hanya yaw).
   Arah hadap dipilih lewat parameter rig (by/hy: 0 depan, 90 samping kanan, 180 belakang, -90 kiri) -
   bidangnya TIDAK pernah dimiringkan. */
import * as THREE from 'three';
import { loadPuppet, rigSVG, SpriteBank } from './puppets.js';
import { wrapAngle } from './util.js';
import { glowSprite } from './textures.js';
const K_PX = .6;                 // piksel tekstur per satuan SVG
let blobTex = null;
function blob() { if (blobTex) return blobTex; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.6, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); blobTex = new THREE.CanvasTexture(c); return blobTex; }
export class Cast {
  constructor(scene) { this.scene = scene; this.rigs = {}; this.inst = []; this.bank = new SpriteBank(1000, 2); this.light = new THREE.Color(1, 1, 1); this.lipFn = () => 0; this.cam = null; this.fwd = new THREE.Vector3(); }
  async loadRigs(ids, onp) { let n = 0; await Promise.all(ids.map(async id => { this.rigs[id] = await loadPuppet(id); onp && onp(++n / ids.length); })); }
  add(def) { // def: {name, rig, h, ...}
    const rig = this.rigs[def.rig]; const pxPerM = rig.heightUnits / def.h; const W = rig.crop.w / pxPerM, H = rig.crop.h / pxPerM;
    const cw = Math.round(rig.crop.w * K_PX), ch = Math.round(rig.crop.h * K_PX);
    const canvas = document.createElement('canvas'); canvas.width = cw; canvas.height = ch; const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .3, depthWrite: true, side: THREE.DoubleSide, toneMapped: true });
    const geo = new THREE.PlaneGeometry(W, H); const mesh = new THREE.Mesh(geo, mat); mesh.name = 'char_' + def.name; mesh.renderOrder = 2;
    const root = new THREE.Group(); root.name = 'charroot_' + def.name; mesh.position.y = H / 2 - 28 / pxPerM; root.add(mesh);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(def.h * .55, def.h * .3), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, opacity: .9 })); sh.rotation.x = -Math.PI / 2; sh.position.y = .03; sh.renderOrder = 1; root.add(sh);
    this.scene.add(root);
    const it = { def, rig, root, mesh, mat, tex, canvas, ctx: canvas.getContext('2d'), cw, ch, W, H, pxPerM, shadow: sh, key: '', want: '', ang: 0, vis: false, state: null, glow: null };
    this.inst.push(it); return it;
  }
  /* st: {vis,x,y,z,pose,lt,moving,fp,fx,fz,talk,rz,motor,scale,tint,alpha} */
  apply(it, st, cam, tl, dry) {
    if (!st || !st.vis) { if (!dry) { it.root.visible = false; it.vis = false; } return; }
    if (!dry) { it.root.visible = true; it.vis = true; it.root.position.set(st.x, st.y || 0, st.z); it.root.scale.setScalar(st.scale || 1); }
    cam.getWorldDirection(this.fwd); const cf = Math.hypot(this.fwd.x, this.fwd.z) || 1, cx = this.fwd.x / cf, cz = this.fwd.z / cf;
    if (!dry) it.root.rotation.y = Math.atan2(-cx, -cz);
    // arah hadap relatif terhadap kamera -> sudut rig
    let fx = st.fx, fz = st.fz; if (fx == null) { fx = -cx; fz = -cz; }
    const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
    const fr = fx * (-cz) + fz * cx, ff = fx * cx + fz * cz;
    let ang = Math.atan2(fr, -ff) * 180 / Math.PI; ang = Math.round(ang / 45) * 45; if (ang === -180) ang = 180; if (!dry) it.ang = ang;
    // kunci sprite
    const moving = !!st.moving; const lt = st.lt || 0; let tq;
    if (st.oneShot) tq = Math.round(Math.min(lt, 2.5) * 10) / 10; else if (moving) tq = 0; else tq = (Math.round((tl || 0) * 4) / 4) % 3;
    let fpq = 0; if (moving) fpq = Math.round((((st.fp || 0) % 1) + 1) % 1 * 8) % 8;
    let q = 0; if (st.talk) { const v = this.lipFn(tl); q = v < .12 ? 0 : v < .5 ? 1 : 2; }
    const mk = st.motor ? (st.motorPhase || 0) % 8 : 0; const mo = st.motor ? { by: ang, wf: mk * 45, wr: mk * 45, steer: 0 } : null;
    if (st.pw) { const tq = Math.round(st.pw.t * 12) / 12, dr = st.dir >= 0 ? 1 : -1; const pk = 'pw|' + st.pw.id + '|' + tq + '|' + dr + '|' + (st.gold ? 1 : 0) + '|' + (st.rz || 0); const specp = { pw: { id: st.pw.id, t: tq }, dir: dr, gold: st.gold, rz: st.rz, w: it.cw, h: it.ch };
      if (dry) { if (!this.bank.has(pk)) this.bank.request(pk, () => rigSVG(it.rig, specp), it.cw, it.ch, 0); return; } it.want = pk; const bmp = this.bank.get(pk);
      if (bmp) { if (it.key !== pk) { it.ctx.clearRect(0, 0, it.cw, it.ch); it.ctx.drawImage(bmp, 0, 0, it.cw, it.ch); it.tex.needsUpdate = true; it.key = pk; } } else this.bank.request(pk, () => rigSVG(it.rig, specp), it.cw, it.ch, st.prio || 2);
      it.mat.color.copy(this.light); if (st.tint) it.mat.color.multiply(st.tint); it.mat.opacity = st.alpha == null ? 1 : st.alpha; it.mat.transparent = true; it.shadow.visible = (st.y || 0) < 1.5 && st.alpha !== 0; return; }
    const key = [it.def.rig, st.pose, tq, ang, moving ? fpq : '-', q, st.rz || 0, st.motor ? 'm' + mk : '', st.pose2 || ''].join('|');
    if (dry) { if (!this.bank.has(key)) this.bank.request(key, () => rigSVG(it.rig, { pose: st.pose, t: tq, lt: tq, ang, moving, fp: fpq / 8 * Math.PI * 2, op: q === 0 ? 0 : q === 1 ? .45 : .95, mw: .5, rz: st.rz, motor: mo, w: it.cw, h: it.ch }), it.cw, it.ch, 0); return; }
    it.want = key;
    const bmp = this.bank.get(key);
    if (bmp) { if (it.key !== key) { it.ctx.clearRect(0, 0, it.cw, it.ch); it.ctx.drawImage(bmp, 0, 0, it.cw, it.ch); it.tex.needsUpdate = true; it.key = key; } }
    else this.bank.request(key, () => rigSVG(it.rig, { pose: st.pose, t: tq, lt: tq, ang, moving, fp: fpq / 8 * Math.PI * 2, op: q === 0 ? 0 : q === 1 ? .45 : .95, mw: .5, rz: st.rz, motor: mo, w: it.cw, h: it.ch }), it.cw, it.ch, st.prio || 1);
    it.mat.color.copy(this.light); if (st.tint) it.mat.color.multiply(st.tint);
    it.mat.opacity = st.alpha == null ? 1 : st.alpha; it.mat.transparent = true;
    it.shadow.visible = (st.y || 0) < .4 && st.alpha !== 0;
  }
  prefetch(it, st, cam, tl) { this.apply(it, st, cam, tl, true); }
  clear() { for (const it of this.inst) this.scene.remove(it.root); this.inst.length = 0; }
}
