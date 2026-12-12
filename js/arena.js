/* arena.js - ruang raksasa di dalam kubah (arena tarung). Beringin hanya terlihat kecil di tengah lantai batu seluas ~280 m.
   Semua gerak = fungsi murni waktu. */
import * as THREE from 'three';
import { labelTex, glowSprite } from './textures.js';
import { rnd } from './util.js';
const CX = 53, CZ = -7.5, R_FLOOR = 150, R_WALL = 165;
function stoneTex() { return labelTex(512, 512, (g, w, h) => { const r = rnd(11); g.fillStyle = '#2a2236'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 34 + r() * 26; g.fillStyle = `rgb(${v},${v - 6},${v + 14})`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
  g.strokeStyle = 'rgba(8,4,14,.9)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
  g.strokeStyle = 'rgba(10,4,20,.8)'; g.lineWidth = 2; for (let k = 0; k < 26; k++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r() - .5) * 60; y += (r() - .5) * 60; g.lineTo(x, y); } g.stroke(); } }); }
function runeTex() { return labelTex(1024, 128, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rnd(5); g.strokeStyle = 'rgba(190,120,255,.95)'; g.shadowColor = '#a050ff'; g.shadowBlur = 10; g.lineWidth = 4;
  for (let i = 0; i < 32; i++) { const x = i * 32 + 16; g.beginPath(); const k = Math.floor(r() * 4); if (k === 0) { g.moveTo(x - 8, 30); g.lineTo(x + 8, 98); g.moveTo(x + 8, 30); g.lineTo(x - 8, 98); } else if (k === 1) { g.arc(x, 64, 18, 0, 7); g.moveTo(x - 18, 64); g.lineTo(x + 18, 64); } else if (k === 2) { g.moveTo(x - 12, 100); g.lineTo(x, 28); g.lineTo(x + 12, 100); g.moveTo(x - 8, 70); g.lineTo(x + 8, 70); } else { g.rect(x - 12, 36, 24, 56); g.moveTo(x, 36); g.lineTo(x, 92); } g.stroke(); }
  g.shadowBlur = 0; g.fillStyle = 'rgba(180,100,255,.9)'; g.fillRect(0, 4, w, 5); g.fillRect(0, h - 9, w, 5); }); }
const WALL_VS = `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const WALL_FS = `uniform float uT; varying vec3 vP; void main(){ float h=clamp(vP.y/${R_WALL}.,0.,1.); float a=atan(vP.z,vP.x); vec2 q=vec2(a*22.,vP.y*.13); vec2 g=abs(fract(q)-.5); float hex=smoothstep(.46,.5,max(g.x,g.y)); float rim=pow(1.-h,5.); vec3 c=mix(vec3(.05,.02,.12),vec3(.30,.10,.55),rim)+vec3(.5,.2,.9)*hex*.12*(1.-h)+vec3(.15,.05,.3)*pow(1.-h,10.)*(.7+.3*sin(uT*.8+a*6.)); gl_FragColor=vec4(c,.55+.4*rim); }`;
export function buildArena(scene, W) {
  const g = new THREE.Group(); g.name = 'ARENA'; g.visible = false; scene.add(g); const r = rnd(2024);
  const st = stoneTex(); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(46, 46);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R_FLOOR, 96), new THREE.MeshStandardMaterial({ map: st, color: 0x9a86c0, roughness: .85, metalness: .1, emissive: 0x120620, emissiveIntensity: .6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(CX, -.03, CZ); floor.receiveShadow = true; g.add(floor);
  // cincin rune bercahaya
  const rt = runeTex(); rt.wrapS = THREE.RepeatWrapping; const rings = [];
  for (const [r0, r1, rep] of [[17, 21, 8], [44, 49, 18], [88, 95, 34], [8, 9.2, 1]]) { const t = r1 - r0 > 3 ? rt.clone() : null; const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 120, 1), new THREE.MeshBasicMaterial({ map: t, color: t ? 0xffffff : 0x8a40ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: .9 }));
    if (t) { t.wrapS = THREE.RepeatWrapping; t.repeat.set(rep, 1); t.needsUpdate = true; const uv = m.geometry.attributes.uv, pos = m.geometry.attributes.position; for (let i = 0; i < uv.count; i++) { const x = pos.getX(i), y = pos.getY(i); const a = Math.atan2(y, x) / (Math.PI * 2) + .5, rr = Math.hypot(x, y); uv.setXY(i, a, (rr - r0) / (r1 - r0)); } }
    m.rotation.x = -Math.PI / 2; m.position.set(CX, .03, CZ); m.renderOrder = 1; g.add(m); rings.push(m); }
  // pilar patah
  const pm = new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: .9, flatShading: true, emissive: 0x1a0830, emissiveIntensity: .8 });
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2 + (r() - .5) * .1, rad = 100 + r() * 28, h = 28 + r() * 60, rb = 3 + r() * 2.5; const m = new THREE.Mesh(new THREE.CylinderGeometry(rb * .72, rb, h, 8, 2), pm); m.position.set(CX + Math.cos(a) * rad, h / 2 - 1, CZ + Math.sin(a) * rad); if (r() < .4) { m.rotation.z = (r() - .5) * .25; } g.add(m);
    if (r() < .6) { const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(rb * 1.3, 0), pm); cap.position.set(m.position.x, h + 1.5, m.position.z); cap.rotation.set(r() * 3, r() * 3, 0); g.add(cap); } }
  // batu melayang
  const rm = new THREE.MeshStandardMaterial({ color: 0x4a3c5e, roughness: .9, flatShading: true, emissive: 0x2a0a50, emissiveIntensity: .5 }); const floaters = [];
  for (let i = 0; i < 38; i++) { const a = r() * 6.2832, rad = 30 + r() * 95, s = 2.2 + r() * 7; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), rm); m.position.set(CX + Math.cos(a) * rad, 10 + r() * 55, CZ + Math.sin(a) * rad); m.userData = { y0: m.position.y, ph: r() * 6.28, sp: .2 + r() * .3, rs: (r() - .5) * .5 }; g.add(m); floaters.push(m); }
  // dinding kubah raksasa (tampak dari dalam)
  const wall = new THREE.Mesh(new THREE.SphereGeometry(R_WALL, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, vertexShader: WALL_VS, fragmentShader: WALL_FS, uniforms: { uT: { value: 0 } } })); wall.position.set(CX, 0, CZ); wall.renderOrder = -4; wall.frustumCulled = false; g.add(wall);
  // bulan ungu raksasa
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite('rgba(230,200,255,1)', 'rgba(150,70,255,0)'), color: 0xcaa0ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); moon.position.set(CX - 90, 118, CZ - 140); moon.scale.setScalar(150); moon.renderOrder = -3; g.add(moon);
  const light = new THREE.PointLight(0xa070ff, 900, 220, 1.2); light.position.set(CX, 48, CZ); g.add(light);
  // tabrakan kecil: hanya batang beringin (pangkal) yang tetap menghalangi kamera
  const keepCols = W.colliders.filter(c => Math.hypot((c.minx + c.maxx) / 2 - CX, (c.minz + c.maxz) / 2 - CZ) < 4.5);
  const keepProx = W.proxies.filter(p => Math.hypot(p.position.x - CX, p.position.z - CZ) < 5);
  const keep = new Set([W.parts.tree, W.parts.branch, W.parts.cart, W.parts.dome, W.parts.domeCloth, ...(W.parts.tendrils || [])].filter(Boolean));
  const hidden = new Set(); let on = false, savedCols = null, savedProx = null;
  return {
    group: g, light,
    /* t = waktu dunia (detik); k = 0/1 */
    set(k, t) {
      if (k && !on) { on = true; savedCols = W.colliders; savedProx = W.proxies; W.colliders = keepCols; W.proxies = keepProx; g.visible = true; }
      if (!k && on) { on = false; W.colliders = savedCols; W.proxies = savedProx; g.visible = false; for (const c of hidden) c.visible = true; hidden.clear(); return; }
      if (!on) return;
      for (const c of W.root.children) if (c.visible && !keep.has(c)) { c.visible = false; hidden.add(c); }
      wall.material.uniforms.uT.value = t; for (const m of floaters) { const u = m.userData; m.position.y = u.y0 + Math.sin(t * u.sp + u.ph) * 2.2; m.rotation.y = t * u.rs; m.rotation.x = u.ph + t * u.rs * .6; }
      rings[0].rotation.z = t * .05; rings[1].rotation.z = -t * .03; rings[2].rotation.z = t * .015; rings[3].material.opacity = .6 + .3 * Math.sin(t * 2);
    },
    get on() { return on; }
  };
}
