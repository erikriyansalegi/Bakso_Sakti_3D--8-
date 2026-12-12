/* fight.js - mesin pertarungan 2 menit di arena kubah. Semua keadaan = fungsi murni waktu f (aman untuk seek). */
import * as THREE from 'three';
import { HK, GK, EV, CAM, FIGHT, ORIGIN, evalKeys } from './fightdata.js';
import { glowSprite, labelTex } from './textures.js';
import { Sparkles, Burst } from './fx.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / Math.max(1e-6, b - a), 0, 1); return t * t * (3 - 2 * t); };
const eo = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3), ei = u => { u = clamp(u, 0, 1); return u * u * u; };
const hash = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const TREE = [53, -7.5];
const W2 = (u, v, y = 0) => V3(ORIGIN[0] + u, y, ORIGIN[1] + v);
/* ---------- tekstur kecil ---------- */
function crowTex(up, burn) { return labelTex(128, 96, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = burn ? '#ff7a18' : '#07060a'; g.beginPath();
  g.ellipse(64, 50, 16, 9, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(52, 46); g.quadraticCurveTo(24, up ? 4 : 66, 3, up ? 14 : 62); g.quadraticCurveTo(30, up ? 30 : 48, 54, 56); g.fill();
  g.beginPath(); g.moveTo(76, 46); g.quadraticCurveTo(104, up ? 4 : 66, 125, up ? 14 : 62); g.quadraticCurveTo(98, up ? 30 : 48, 74, 56); g.fill(); g.beginPath(); g.moveTo(80, 46); g.lineTo(96, 50); g.lineTo(80, 53); g.fill();
  g.fillStyle = '#ff2030'; g.fillRect(77, 45, 3, 3); }); }
function portalTex() { return labelTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let r = 120; r > 20; r -= 6) { g.strokeStyle = `rgba(${150 + r},${60 + r * .4},255,${.2 + (120 - r) / 200})`; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, r, r * .1, r * .1 + 4.4); g.stroke(); }
  const gr = g.createRadialGradient(128, 128, 5, 128, 128, 125); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.35, 'rgba(180,90,255,.5)'); gr.addColorStop(1, 'rgba(120,40,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c8ff'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke(); }); }
function beamTex(c1, c2) { return labelTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.25, c1); gr.addColorStop(.5, c2); gr.addColorStop(.75, c1); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${.05 + hash(i) * .12})`; g.fillRect(hash(i, 2) * w, hash(i, 3) * h, 2 + hash(i, 4) * 6, 10 + hash(i, 5) * 60); } }); }
function crackTex() { return labelTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#ff9a30'; g.shadowColor = '#ff5a10'; g.shadowBlur = 8; for (let k = 0; k < 9; k++) { let x = 128, y = 128, a = k * .7 + hash(k) * .4; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 9; s++) { a += (hash(k * 9 + s) - .5) * .9; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); g.lineWidth = Math.max(.8, 3 - s * .3); } g.stroke(); } }); }
const SHIELD_VS = `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); vP=position; gl_Position=projectionMatrix*mv; }`;
const SHIELD_FS = `uniform float uA,uPulse,uT; uniform vec3 uC; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main(){ float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2); vec2 q=vec2(atan(vP.z,vP.x)*3.,vP.y*3.4); vec2 g=abs(fract(q+vec2(uT*.1,0.))-.5); float hex=smoothstep(.43,.5,max(g.x,g.y)); float a=uA*(.10+fr*.85+hex*.22+uPulse*(.35+fr)); gl_FragColor=vec4(uC*(1.+fr+uPulse),clamp(a,0.,1.)); }`;
/* ================================================================= kelas Fight */
export class Fight {
  constructor(scene, W, cast, items, camera) {
    this.scene = scene; this.W = W; this.cast = cast; this.items = items; this.camera = camera; this.group = new THREE.Group(); this.group.name = 'FIGHT_FX'; scene.add(this.group); this.group.visible = false; this.bs = EV.filter(x => x.k === 'boulder');
    const glow = items.glow || glowSprite(); this.glowTex = glow;
    // overlay DOM
    this.flashEl = document.getElementById('flash'); this.linesEl = document.getElementById('lines');
    // pools
    this.rings = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 7; this.group.add(m); this.rings.push(m); }
    this.ribbons = []; for (let i = 0; i < 12; i++) this.ribbons.push(this.mkRibbon());
    this.spikes = []; const cg = new THREE.ConeGeometry(1, 1, 7); cg.translate(0, .5, 0); const sm_ = new THREE.MeshStandardMaterial({ color: 0x0b0610, roughness: .4, metalness: .3, emissive: 0x5a14c8, emissiveIntensity: .55 });
    for (let i = 0; i < 64; i++) { const m = new THREE.Mesh(cg, sm_); m.visible = false; m.frustumCulled = false; m.castShadow = false; this.group.add(m); this.spikes.push(m); }
    this.crowMats = [crowTex(true, false), crowTex(false, false), crowTex(true, true), crowTex(false, true)].map(t => new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: true }));
    this.crows = []; for (let i = 0; i < 100; i++) { const s = new THREE.Sprite(this.crowMats[0].clone()); s.visible = false; s.scale.set(1.5, 1.1, 1); s.renderOrder = 4; this.group.add(s); this.crows.push(s); }
    this.beams = {}; for (const [k, c1, c2] of [['kame', 'rgba(80,190,255,.95)', 'rgba(255,255,255,1)'], ['dark', 'rgba(150,40,255,.95)', 'rgba(255,170,255,1)']]) { const tex = beamTex(c1, c2); tex.wrapT = THREE.RepeatWrapping;
      const gm = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); gm.translate(0, .5, 0); const outer = new THREE.Mesh(gm, new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); const core = new THREE.Mesh(gm, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      outer.frustumCulled = core.frustumCulled = false; outer.visible = core.visible = false; outer.renderOrder = 6; core.renderOrder = 6; this.group.add(outer, core); this.beams[k] = { outer, core, tex }; }
    const mkGlow = (c, s = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); sp.visible = false; sp.renderOrder = 8; sp.scale.setScalar(s); this.group.add(sp); return sp; };
    this.mkGlow = mkGlow; this.gAura = mkGlow(0xffc83a); this.gBeamHit = mkGlow(0xffffff); this.gKame = mkGlow(0x7ad8ff); this.gDark = mkGlow(0xb040ff); this.gFist = mkGlow(0xffe070); this.gFire = mkGlow(0xff8a20);
    this.shield = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: SHIELD_VS, fragmentShader: SHIELD_FS, uniforms: { uA: { value: 0 }, uPulse: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color(0xffd860) } } })); this.shield.visible = false; this.shield.renderOrder = 7; this.group.add(this.shield);
    this.portals = []; const pt = portalTex(); for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: pt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.visible = false; m.renderOrder = 7; this.group.add(m); this.portals.push(m); }
    this.cracks = []; const ct = crackTex(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ct, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.y = .05; m.visible = false; this.group.add(m); this.cracks.push(m); }
    this.boulder = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), new THREE.MeshStandardMaterial({ color: 0x6a5a52, roughness: .95, flatShading: true })); { const p = this.boulder.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (hash(Math.round(p.getX(i) * 7 + p.getY(i) * 13 + p.getZ(i) * 17)) - .5) * .35; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } this.boulder.geometry.computeVertexNormals(); }
    this.boulder.visible = false; this.boulder.castShadow = true; this.group.add(this.boulder);
    this.fireLight = new THREE.PointLight(0xff8a30, 0, 40, 1.4); this.group.add(this.fireLight); this.beamLight = new THREE.PointLight(0x9ad8ff, 0, 70, 1.2); this.group.add(this.beamLight); this.flashLight = new THREE.PointLight(0xffffff, 0, 90, 1.2); this.group.add(this.flashLight);
    // api
    { const n = 520, g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([hash(i), hash(i, 1), hash(i, 2)], i * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('seed', new THREE.BufferAttribute(a, 3));
      this.fireMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 }, uO: { value: V3(0, 0, 0) }, uD: { value: V3(1, 0, 0) }, uR: { value: V3(0, 0, 1) }, uU: { value: V3(0, 1, 0) }, uA: { value: 0 }, uLen: { value: 26 } },
        vertexShader: `attribute vec3 seed; uniform float uT,uA,uLen; uniform vec3 uO,uD,uR,uU; varying float vAge; varying float vA; void main(){ float age=fract(seed.x+uT*1.15); float dist=uLen*age*(.35+.65*seed.y); float ang=seed.z*6.2832+uT*2.; float sp=age*(3.4+4.6*seed.y); vec3 p=uO+uD*dist+(uR*cos(ang)+uU*sin(ang))*sp*(.3+.7*seed.y)+uU*age*age*2.5; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vAge=age; vA=uA*(1.-smoothstep(.7,1.,age))*smoothstep(0.,.05,age); gl_PointSize=clamp((26.+age*70.)*(.5+seed.y)/max(.5,-mv.z)*24.,0.,260.); }`,
        fragmentShader: `varying float vAge; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d)*2.; float a=1.-smoothstep(0.,1.,r); a*=a; vec3 c=mix(vec3(1.,.95,.5),vec3(1.,.35,.05),smoothstep(0.,.5,vAge)); c=mix(c,vec3(.35,.05,.02),smoothstep(.5,1.,vAge)); gl_FragColor=vec4(c*1.6,a*vA*.8); }` });
      this.fire = new THREE.Points(g, this.fireMat); this.fire.frustumCulled = false; this.fire.visible = false; this.fire.renderOrder = 8; this.group.add(this.fire); }
    // lightning
    this.bolts = []; for (let i = 0; i < 3; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe880, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); l.frustumCulled = false; l.visible = false; this.group.add(l); this.bolts.push(l); }
    this.after = []; for (let i = 0; i < 3; i++) this.after.push(cast.add({ name: 'after' + i, rig: 'hero', h: 1.72 }));
    // sparkles
    this.spAura = new Sparkles({ color: 0xffc83a, count: 200, radius: 1.3, height: 3.4, speed: 2.2, rise: 1.4, size: 20 }); this.spAura2 = new Sparkles({ color: 0xfff2a0, count: 260, radius: 3.4, height: 8, speed: 3, rise: 3, size: 24 }); this.spPeb = new Sparkles({ color: 0xcaa878, count: 90, radius: 3.6, height: 5, speed: 1.2, rise: 1.6, size: 16 }); this.spHit = new Sparkles({ color: 0xffffff, count: 120, radius: 1.6, height: 1.4, speed: 6, rise: 1.0, size: 22 });
    for (const s of [this.spAura, this.spAura2, this.spPeb, this.spHit]) this.group.add(s.pts);
    // burst statis dari daftar peristiwa
    this.bursts = []; const HP = f => { const e = evalKeys(HK, f); return W2(e.u, e.v, e.y); }, GP = f => { const e = evalKeys(GK, f); return W2(e.u, e.v, e.y); };
    for (const e of EV) { const at = this.pos(e.at, e.t, e); let o = null;
      if (e.k === 'hit') o = { count: 50 + 25 * (e.s || 1), color: e.s > 2 ? 0xffe8a0 : 0xffffff, speed: 6 + 3 * (e.s || 1), up: 2, grav: 8, dur: .9, size: 16 };
      else if (e.k === 'clash') o = { count: 110, color: 0xffd8a0, speed: 14, up: 3, grav: 4, dur: 1.2, size: 20 };
      else if (e.k === 'auraBlast') o = { count: e.small ? 90 : 200, color: 0xffc83a, speed: e.small ? 12 : 20, up: 4, grav: 3, dur: 2, size: 22 };
      else if (e.k === 'shieldbreak') o = { count: 160, color: 0xffd860, speed: 16, up: 4, grav: 6, dur: 1.6, size: 18 };
      else if (e.k === 'boulderBreak') { const b = this.boulderPos(e.t, this.bAt(e.t - .01)); o = { count: 130, color: 0x9a8070, speed: 12, up: 5, grav: 12, dur: 2.0, size: 24, normal: 1 }; if (b) at.copy(b); }
      else if (e.k === 'crack') o = { count: 90, color: 0xff9a40, speed: 9, up: 8, grav: 14, dur: 1.5, size: 18 };
      else if (e.k === 'megaflash') { at.copy(GP(104)); o = { count: 260, color: 0xe0a8ff, speed: 30, up: 8, grav: 5, dur: 3, size: 28 }; }
      if (o) { if (e.k !== 'boulderBreak') at.y = Math.max(at.y, .3); const b = new Burst(Object.assign({ t0: e.t, pos: [at.x, at.y, at.z] }, o)); this.group.add(b.pts); this.bursts.push(b); } }
    this.hairGold = false; this.last = { H: null, G: null };
  }
  /* ---------- util posisi ---------- */
  hero(f) { const e = evalKeys(HK, f); return { e, p: W2(e.u, e.v, e.y) }; }
  ghost(f) { const e = evalKeys(GK, f); return { e, p: W2(e.u, e.v, e.y) }; }
  pos(at, f, ev) { if (at === 'H') return this.hero(f).p.clone(); if (at === 'G') return this.ghost(f).p.clone(); if (at === 'boulder') return this.boulderPos(f, this.bAt(f)) || V3(0, 1, 0); if (Array.isArray(at)) return W2(at[0], at[1], at[2] || 0); return V3(ORIGIN[0], 0, ORIGIN[1]); }
  bAt(f) { let r = null; for (const b of this.bs) if (f >= b.t - 1e-3) r = b; return r; }
  boulderPos(f, b) { if (!b) return null; const h = this.hero(f).p, thr = b.t + b.up; if (f < thr) { const u = clamp((f - b.t) / b.up, 0, 1); return V3(h.x, lerp(-1.8, 3.0, eo(u)) + h.y, h.z); }
    const g0 = this.hero(thr).p, g1 = this.ghost(thr + b.cut).p; const u = clamp((f - thr) / b.cut, 0, 1); const p = g0.clone().lerp(g1, u); p.y = lerp(3.0 + g0.y, g1.y + 1.5, u) + Math.sin(u * Math.PI) * 3; return p; }
  mkRibbon() { const N = 40, g = new THREE.BufferGeometry(); const pos = new Float32Array(N * 2 * 3), col = new Float32Array(N * 2 * 3), idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    for (let i = 0; i < N; i++) { const t = i / (N - 1); for (let s = 0; s < 2; s++) { const k = (i * 2 + s) * 3; const edge = 1; col[k] = .09 + edge * .55 * (1 - t) * (s ? 1 : .5); col[k + 1] = .02 + edge * .08; col[k + 2] = .14 + edge * .75 * (1 - t); } }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: .96, fog: true })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; this.group.add(m); return { m, N, pos }; }
  /* ---------- pita (selendang) ---------- */
  setRibbon(r, S, T, p, lt, wid, o = {}) { const { N, pos } = r; const dir = T.clone().sub(S); const L = dir.length(); const nd = dir.clone().normalize(); const side = V3(-nd.z, 0, nd.x).normalize(); const up = V3(0, 1, 0); const arcH = o.arc != null ? o.arc : 1.2 + L * .1;
    for (let i = 0; i < N; i++) { const s = (i / (N - 1)) * p; const base = S.clone().addScaledVector(dir, s); base.y += 4 * s * (1 - s) * arcH * (o.straight ? .2 : 1);
      const amp = (o.amp != null ? o.amp : .8) * (1 - s * .6) * Math.min(1, s * 6); const w = Math.sin(i * .55 - lt * 22 + (o.ph || 0)) * amp; base.addScaledVector(side, w); base.y += Math.cos(i * .45 - lt * 17) * amp * .6;
      if (o.coil && s > p - .35 * p) { const c = (s - (p - .35 * p)) / (.35 * p + 1e-6); const a = c * 12 + lt * 6; base.copy(T).add(V3(Math.cos(a) * .55, c * 1.6 - .2, Math.sin(a) * .55)); }
      const ww = wid * (.25 + .75 * Math.sin(Math.min(1, (i / (N - 1)) * 1.05) * Math.PI * .55 + .35)) * (1 - (i / (N - 1)) * .55); const k = i * 6; pos[k] = base.x - side.x * ww; pos[k + 1] = base.y - ww * .15; pos[k + 2] = base.z - side.z * ww; pos[k + 3] = base.x + side.x * ww; pos[k + 4] = base.y + ww * .15; pos[k + 5] = base.z + side.z * ww; }
    r.m.geometry.attributes.position.needsUpdate = true; r.m.visible = true; }
  /* ---------- pembaruan utama ---------- */
  update(f, camera, dt) {
    f = clamp(f, 0, FIGHT); this.f = f; const H = this.hero(f), G = this.ghost(f); const he = H.e, ge = G.e; this.group.visible = true;
    // semua kolam: sembunyikan dulu
    for (const r of this.rings) r.visible = false; for (const r of this.ribbons) r.m.visible = false; for (const s of this.spikes) s.visible = false; for (const c of this.crows) c.visible = false;
    for (const k in this.beams) { this.beams[k].outer.visible = false; this.beams[k].core.visible = false; } for (const g of [this.gAura, this.gBeamHit, this.gKame, this.gDark, this.gFist, this.gFire]) g.visible = false;
    this.shield.visible = false; for (const p of this.portals) p.visible = false; for (const c of this.cracks) c.visible = false; this.boulder.visible = false; this.fire.visible = false; this.fireLight.intensity = 0; this.beamLight.intensity = 0; this.flashLight.intensity = 0;
    for (const b of this.bolts) { b.visible = false; } let ri = 0, si = 0, rbi = 0, ci = 0, pi = 0, flash = 0, lines = 0, shake = 0, shieldA = 0, shieldPulse = 0, shieldBreakT = -1;
    const hp = H.p, gp = G.p; const toG = gp.clone().sub(hp); toG.y = 0; const dGH = Math.max(.01, toG.length()); const ndGH = toG.clone().normalize();
    this.hairGold = f >= 2.5 && f < FIGHT - 1.2;
    // ----- peristiwa -----
    let crowOn = null, crowOff = 1e9, crowDive = null, crowBurn = null, tornado = null, scarfSpin = null, shieldEv = null;
    for (const e of EV) { const lt = f - e.t; if (lt < -1e-6) continue;
      switch (e.k) {
        case 'shock': { if (lt <= e.d + .3 && ri < this.rings.length) { const c = this.pos(e.at, e.t, e); const u = lt / e.d; const r = this.rings[ri++]; const R = e.R * eo(u); r.position.set(c.x, .12, c.z); r.scale.set(Math.max(.01, R), Math.max(.01, R), 1); r.material.opacity = Math.pow(clamp(1 - u, 0, 1), 1.4) * .9; r.material.color.set(e.at === 'G' ? 0xc070ff : 0xfff0b0); r.visible = true; shake = Math.max(shake, 1.8 * Math.exp(-lt * 3) * (e.R > 20 ? 1.5 : .6)); } break; }
        case 'shriek': { if (lt <= e.d + .2 && ri < this.rings.length) { const u = lt / (e.d + .2); const r = this.rings[ri++]; const R = 26 * eo(u); r.position.set(gp.x, gp.y + .3, gp.z); r.scale.set(Math.max(.01, R), Math.max(.01, R), 1); r.material.opacity = (1 - u) * .5; r.material.color.set(0xd09aff); r.visible = true; shake = Math.max(shake, .6); } break; }
        case 'flash': if (lt <= e.d) flash = Math.max(flash, e.a * Math.pow(1 - lt / e.d, 2)); break; case 'flashIn': if (lt <= e.d + .05) flash = Math.max(flash, e.a * Math.pow(Math.min(1, lt / e.d), 2)); break;
        case 'megaflash': flash = Math.max(flash, lt < .25 ? lt / .25 : lt < .85 ? 1 : Math.max(0, 1 - (lt - .85) / 1.6)); shake = Math.max(shake, 3 * Math.exp(-lt * 1)); break;
        case 'lines': if (lt <= e.d) lines = Math.max(lines, Math.min(1, lt * 6) * Math.min(1, (e.d - lt) * 4)); break;
        case 'hit': case 'clash': { if (lt < .5) { shake = Math.max(shake, (e.s || 2) * .5 * Math.exp(-lt * 8)); flash = Math.max(flash, .18 * (e.s || 1) * Math.exp(-lt * 14)); if (lt < .35 && ri < this.rings.length) { const c = this.pos(e.at, e.t, e); const r = this.rings[ri++]; const R = (2 + (e.s || 1) * 2.5) * eo(lt / .35); r.position.set(c.x, c.y > .5 ? c.y : .12, c.z); r.rotation.x = c.y > .5 ? 0 : -Math.PI / 2; r.rotation.y = 0; r.scale.set(R, R, 1); r.material.opacity = 1 - lt / .35; r.material.color.set(0xffffff); r.visible = true; if (c.y > .5) r.lookAt(this.camera.position); } } break; }
        case 'crowsOn': crowOn = e; break; case 'crowsOff': crowOff = e.t; break; case 'crowsDive': crowDive = e; break; case 'crowsBurn': crowBurn = e; break;
        case 'tornado': if (lt <= e.d) tornado = e; break; case 'scarfspin': if (lt <= e.d) scarfSpin = e; break;
        case 'shield': if (lt <= e.d) shieldEv = e; break;
        case 'shieldhit': { if (lt < .5) { shieldPulse = Math.max(shieldPulse, Math.exp(-lt * 7)); shake = Math.max(shake, .8 * Math.exp(-lt * 9)); } break; }
        case 'shieldbreak': shieldBreakT = lt; shake = Math.max(shake, 3 * Math.exp(-lt * 2)); break;
        case 'crack': { if (lt < 2.5 && ci < this.cracks.length) { const c = this.pos(e.at, e.t, e); const m = this.cracks[ci++]; const R = 3 + 20 * eo(lt / 1.2); m.position.set(c.x, .06, c.z); m.scale.set(R, R, 1); m.material.opacity = 1 - sm(1.2, 2.5, lt); m.visible = true; } break; }
        case 'portal': { if (lt >= -.01 && lt <= e.d + .3 && pi < 2) { const c = this.pos(e.at, e.t, e); const m = this.portals[pi++]; const k = Math.min(1, lt / .22) * (1 - sm(e.d - .2, e.d + .3, lt)); m.position.copy(c); m.position.y = Math.max(c.y, 1.1); m.scale.setScalar(Math.max(.01, k) * 1.2); m.lookAt(this.camera.position); m.rotation.z += f * 3; m.visible = true; } break; }
        case 'spikefan': { if (lt <= e.d + .3) { const o = e.refl ? this.pos(e.from, e.t, e) : gp.clone().add(V3(0, 1.8 + ge.y * 0, 0)); const T = e.to === 'H' ? hp.clone().add(V3(0, 1.2, 0)) : e.to === 'G' ? gp.clone().add(V3(0, 1.2, 0)) : this.pos(e.to, e.t, e); const d = T.clone().sub(o).normalize(); const yaw = Math.atan2(d.x, d.z);
            const grow = eo(lt / (e.d * .35)) * (1 - sm(e.d * .7, e.d + .3, lt)); for (let k = 0; k < e.n && si < this.spikes.length; k++) { const a = yaw + ((k / (e.n - 1)) - .5) * .7 + (hash(k, e.t) - .5) * .08, pit = (hash(k, 7 + e.t) - .5) * .35 + d.y * .5; const dir = V3(Math.sin(a) * Math.cos(pit), Math.sin(pit), Math.cos(a) * Math.cos(pit)); const L = e.len * grow * (.6 + .4 * hash(k, 3)); this.placeSpike(this.spikes[si++], o, dir, L, .28 + .2 * hash(k, 5)); } } break; }
        case 'spikering': { if (lt <= e.d + .4) { const c = W2(e.c[0], e.c[1], 0); let cc = c; if (e.orbit) cc = gp.clone(); const u = clamp(lt / e.d, 0, 1); for (let k = 0; k < e.n && si < this.spikes.length; k++) { const a = (k / e.n) * Math.PI * 2 + (e.orbit ? f * 1.4 : 0); if (e.orbit) { const r = lerp(e.r0, e.r1, .5 + .5 * Math.sin(f * 1.1 + k)); const o = cc.clone().add(V3(Math.cos(a) * r, 0, Math.sin(a) * r)); const dir = V3(Math.cos(a), .45, Math.sin(a)).normalize(); this.placeSpike(this.spikes[si++], o, dir, 5 * sm(0, 1, lt) * (1 - sm(e.d - .5, e.d, lt)), .3); }
              else { const r = lerp(e.r0, e.r1, eo(u)); const delay = hash(k, 2) * .12; const up = Math.sin(clamp((u - delay) * 3.2, 0, 1) * Math.PI); const o = c.clone().add(V3(Math.cos(a) * r, 0, Math.sin(a) * r)); this.placeSpike(this.spikes[si++], o, V3(Math.cos(a) * .25, 1, Math.sin(a) * .25).normalize(), 6.5 * up, .45); } } } break; }
        case 'boulder': { if (lt <= e.up + e.cut) { const p = this.boulderPos(f, e); this.boulder.position.copy(p); this.boulder.rotation.set(f * (lt < e.up ? 1.2 : 5), f * (lt < e.up ? .8 : 7), 0); this.boulder.scale.setScalar(lt < e.up ? lerp(.35, 1.3, eo(lt / e.up)) : 1.3); this.boulder.visible = true; } break; }
        case 'fire': { if (lt <= e.d + .3) { const a = Math.min(1, lt / .25) * (1 - sm(e.d - .3, e.d + .3, lt)); const o = hp.clone().add(V3(0, 1.45, 0)).addScaledVector(ndGH, .8); const d = gp.clone().add(V3(0, 1.2, 0)).sub(o).normalize(); const r = V3(-d.z, 0, d.x).normalize(); const u = d.clone().cross(r).normalize(); const U = this.fireMat.uniforms; U.uO.value.copy(o); U.uD.value.copy(d); U.uR.value.copy(r); U.uU.value.copy(u); U.uA.value = a; U.uT.value = f; U.uLen.value = 20 + Math.min(26, dGH); this.fire.visible = a > .01; this.fireLight.position.copy(o).addScaledVector(d, 6); this.fireLight.intensity = 60 * a * (.8 + .2 * Math.sin(f * 40)); this.gFire.position.copy(o); this.gFire.scale.setScalar(5 * a); this.gFire.visible = true; shake = Math.max(shake, .5 * a); } break; }
        case 'fistglow': { if (lt <= e.d) { const k = Math.min(1, lt / 1.5); this.gFist.position.copy(hp).add(V3(0, 2.15, 0)).addScaledVector(ndGH, .4); this.gFist.scale.setScalar(2.2 * k * (.9 + .1 * Math.sin(f * 9))); this.gFist.visible = true; } break; }
      } }
    // ----- selendang (whip) -----
    for (const e of EV) { if (e.k !== 'scarf') continue; const lt = f - e.t; if (lt < 0 || lt > e.d + .05) continue; const S = gp.clone().add(V3(0, 1.6 + ge.y * 0, 0)); const T = (e.to === 'H' ? hp.clone().add(V3(0, 1.0, 0)) : e.to === 'boulder' ? this.boulderPos(f, this.bAt(f)) || hp : this.pos(e.to, e.t, e)); T.y = Math.max(T.y, .15);
      const u = lt / e.d; const p = e.catch ? Math.min(1, u * 5) : (u < .3 ? eo(u / .3) : u < .62 ? 1 : 1 - eo((u - .62) / .38)); const r = this.ribbons[e.i % 12]; this.setRibbon(r, S, T, Math.max(.02, p), lt, 1.1, { amp: .9, ph: e.i * 1.7, coil: e.catch ? 1 : 0 });
      if (!e.catch && u > .27 && u < .4 && ri < this.rings.length) { const rr = this.rings[ri++]; const R = 3.2 * eo((u - .27) / .13); rr.position.set(T.x, .12, T.z); rr.rotation.x = -Math.PI / 2; rr.scale.set(R, R, 1); rr.material.opacity = .8 * (1 - (u - .27) / .13); rr.material.color.set(0xb060ff); rr.visible = true; shake = Math.max(shake, .5); } }
    // pusaran selendang (ultimate / perisai)
    if (scarfSpin) { const lt = f - scarfSpin.t; const fade = sm(0, .6, lt) * (1 - sm(scarfSpin.d - .5, scarfSpin.d, lt)); for (let k = 0; k < 4; k++) { const r = this.ribbons[8 + k]; const S = gp.clone().add(V3(0, 1.4, 0)); const a0 = k * Math.PI / 2 + f * 3.2; const pulse = Math.max(0, Math.sin(f * 5.2 + k * 1.6)); const T = S.clone().add(V3(Math.cos(a0) * (6 + 5 * Math.sin(f + k)), 1 + 3 * Math.sin(f * 2 + k), Math.sin(a0) * (6 + 5 * Math.sin(f + k)))); T.lerp(hp.clone().add(V3(0, 1.2, 0)), pulse * pulse * .95); this.setRibbon(r, S, T, .95 * fade + .02, f + k, 1.0, { amp: 1.4, ph: k, arc: 3 }); r.m.visible = fade > .02; } }
    // ----- gagak -----
    this.updCrows(f, crowOn, crowOff, crowDive, crowBurn, tornado, hp, gp);
    // ----- perisai -----
    if (shieldEv) { const lt = f - shieldEv.t; shieldA = sm(0, .3, lt) * (1 - sm(shieldEv.d - .35, shieldEv.d, lt)); } if (shieldBreakT >= 0 && shieldBreakT < .3) shieldA = Math.max(shieldA, 1 - shieldBreakT / .3);
    if (shieldA > .01) { this.shield.visible = true; this.shield.position.copy(hp).add(V3(0, 1.0 + he.y * 0, 0)); this.shield.position.y = hp.y + .95; this.shield.scale.set(1.75, 1.95, 1.75); const U = this.shield.material.uniforms; U.uA.value = shieldA; U.uPulse.value = shieldPulse; U.uT.value = f; }
    // ----- aura -----
    const auraA = sm(2.5, 3.2, f) * (f < FIGHT - .3 ? 1 : 0); const aura2 = EV.find(x => x.k === 'aura2'); const a2 = aura2 && f >= aura2.t ? sm(aura2.t, aura2.t + 1.2, f) * (1 - sm(aura2.t + aura2.d - 1, aura2.t + aura2.d, f)) : 0;
    const heroVis = true; this.spAura.update(V3(hp.x, hp.y, hp.z), f, auraA * .8 + (f < 2.5 ? sm(0, 2.4, f) * .5 : 0)); this.spAura2.update(V3(hp.x, hp.y, hp.z), f, Math.max(a2, f > 14.2 && f < 16 ? 1 : 0, f > 2.5 && f < 5 ? 1 : 0));
    this.gAura.position.copy(hp).add(V3(0, 1.0, 0)); this.gAura.scale.setScalar((3.4 + 3 * a2 + (f > 2.5 && f < 4.2 ? 8 * (1 - (f - 2.5) / 1.7) : 0)) * (auraA > .01 || f < 2.5 ? 1 : 0)); this.gAura.material.opacity = .35 + .25 * auraA + .3 * a2; this.gAura.visible = auraA > .01 || f < 2.5;
    // kamehameha / serangan gelap
    const act = (k, x2 = 0) => EV.find(x => x.k === k && f >= x.t && f < x.t + x.d + x2); const kc = act('kameCharge'), dc = act('darkCharge', .6), pb = act('pebbles');
    if (pb && f >= pb.t && f <= pb.t + pb.d) this.spPeb.update(hp, f, sm(pb.t, pb.t + 1, f) * (1 - sm(pb.t + pb.d - 1, pb.t + pb.d, f))); else this.spPeb.update(hp, f, 0);
    const handH = hp.clone().add(V3(0, 1.25, 0)).addScaledVector(ndGH, .75), handG = gp.clone().add(V3(0, 1.3, 0)).addScaledVector(ndGH, -.9);
    if (kc && f >= kc.t && f < kc.t + kc.d) { const u = (f - kc.t) / kc.d; this.gKame.position.copy(handH).addScaledVector(ndGH, -.1); this.gKame.scale.setScalar(.6 + 3.2 * u); this.gKame.visible = true; }
    if (dc && f >= dc.t && f < dc.t + dc.d + .6) { const u = clamp((f - dc.t) / dc.d, 0, 1); this.gDark.position.copy(handG).addScaledVector(ndGH, .6); this.gDark.scale.setScalar(.8 + 5 * u); this.gDark.visible = true; }
    // adu sinar
    const bk = EV.find(x => x.k === 'beam' && x.col === 'kame' && f >= x.t && f <= x.t + x.d + .6);
    if (bk && f >= bk.t && f <= bk.t + bk.d + .6) { const lt = f - bk.t; const fadeIn = Math.min(1, lt / .35), fadeOut = 1 - sm(bk.d, bk.d + .6, lt);
      // titik tumbukan: bergeser ke hantu setelah ledakan tenaga (t=100)
      const c = bk.solo ? lerp(.05, 1, ei(clamp(lt / .7, 0, 1))) : lt < 3.5 ? .5 + .04 * Math.sin(lt * 9) : lt < 7.5 ? lerp(.5, .96, ei((lt - 3.6) / 3.9)) : .98; const P = handH.clone().lerp(handG, c); const wk = bk.solo ? 1.8 + .3 * Math.sin(lt * 20) : 1 + lt * .08 + (lt > 3.6 ? 1.2 : 0), wd = bk.solo ? 0 : Math.max(.25, 1.1 - (lt > 3.6 ? (lt - 3.6) * .22 : 0));
      this.setBeam(this.beams.kame, handH, P, wk * fadeIn * fadeOut, f); this.setBeam(this.beams.dark, handG, P, wd * fadeIn * fadeOut, f);
      this.gBeamHit.position.copy(P); this.gBeamHit.scale.setScalar((5 + 3 * Math.sin(f * 30)) * fadeIn * fadeOut); this.gBeamHit.visible = true; this.beamLight.position.copy(P); this.beamLight.intensity = 400 * fadeIn * fadeOut; shake = Math.max(shake, 1.6 * fadeIn * fadeOut); this.spHit.update(P, f, fadeIn * fadeOut); this.beamContact = P; }
    else { this.spHit.update(hp, f, 0); this.beamContact = null; }
    // kilat & bayangan-gerak saat dash
    this.dashFx(f, he, hp);
    // lampu kilat besar
    this.flashLight.position.copy(hp).add(V3(0, 4, 0)); this.flashLight.intensity = 3000 * flash * flash;
    for (const b of this.bursts) b.update(f); this.flashV = flash;
    // overlay
    if (this.flashEl) this.flashEl.style.opacity = clamp(flash, 0, 1).toFixed(3);
    if (this.linesEl) { this.linesEl.style.opacity = clamp(lines, 0, 1).toFixed(3); this.linesEl.style.transform = `rotate(${(Math.floor(f * 24) * 37) % 360}deg) scale(1.6)`; }
    this.shakeAmp = shake;
    // ----- kamera -----
    this.cameraUpdate(f, camera, H, G);
    // ----- keadaan tokoh untuk Cast -----
    return this.states(f, camera, H, G);
  }
  setBeam(b, A, B, w, f) { const d = B.clone().sub(A); const L = Math.max(.01, d.length()); const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); for (const [m, k] of [[b.outer, 1.9], [b.core, .55]]) { m.position.copy(A); m.quaternion.copy(q); m.scale.set(Math.max(.01, w * k), L, Math.max(.01, w * k)); m.visible = w > .02; } b.tex.offset.y = -f * 2.4; b.tex.repeat.set(1, Math.max(1, L / 6)); }
  placeSpike(m, O, dir, L, r) { if (L < .05) return; m.position.copy(O); m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); m.scale.set(r, L, r); m.visible = true; }
  updCrows(f, on, offT, dive, burn, tornado, hp, gp) {
    // siklus aktif: on.t <= f < offT
    const act = on && f >= on.t && f < offT + .6; if (!act) return; const n = Math.min(on.n, this.crows.length); const cam = this.camera; const right = V3(1, 0, 0).applyQuaternion(cam.quaternion); const lt = f - on.t;
    const fadeOut = f >= offT ? 1 - (f - offT) / .6 : 1; const diveE = dive && dive.t >= on.t && dive.t <= f ? dive : null; const burnE = burn && burn.t >= on.t && burn.t <= f ? burn : null; const torn = tornado && f >= tornado.t;
    for (let i = 0; i < n; i++) { const s = this.crows[i]; const r1 = hash(i, 1), r2 = hash(i, 2), r3 = hash(i, 3); const spawn = r1 * 1.6; if (lt < spawn) continue;
      const emerge = clamp((lt - spawn) / .9, 0, 1); const ang = r2 * 6.283 + f * (1.2 + r3) * (i % 2 ? 1 : -1); const rad = 4 + r1 * 7; const hgt = 2.5 + r3 * 6 + Math.sin(f * 2 + i) * .8; const center = gp.clone();
      let P = V3(center.x + Math.cos(ang) * rad * emerge, center.y + 1 + hgt * emerge, center.z + Math.sin(ang) * rad * emerge);
      if (torn) { const hh = r3 * 22; const rr = 3.5 + hh * .55 + r1 * 1.5; const a = ang * 1.7 + hh * .25; P.set(ORIGIN[0] + Math.cos(a) * rr, 1 + hh, ORIGIN[1] + Math.sin(a) * rr); }
      let vel = V3(-Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(i % 2 ? 1 : -1);
      if (diveE) { const u = clamp((f - diveE.t - r1 * .5) / diveE.d, 0, 1); const tgt = hp.clone().add(V3((r2 - .5) * 2.4, 1 + r3 * 1.4, (r3 - .5) * 2.4)); const q = ei(u); vel = tgt.clone().sub(P); P.lerp(tgt, q); if (u >= 1) { const a2 = f * 6 + i; P.set(tgt.x + Math.cos(a2) * 2.2, tgt.y + Math.sin(a2 * .7), tgt.z + Math.sin(a2) * 2.2); vel.set(-Math.sin(a2), 0, Math.cos(a2)); } }
      let burning = false, fall = 0; if (burnE) { const ig = burnE.t + hash(i, 9) * burnE.d * .8; if (f >= ig) { burning = true; fall = Math.max(0, f - ig - .35); P.y = Math.max(.2, P.y - fall * fall * 6); P.x += fall * 2; } }
      s.position.copy(P); const flap = Math.sin(f * (16 + r1 * 6) + i * 2) > 0; const dirSign = vel.dot(right) >= 0 ? 1 : -1; const mi = (burning ? 2 : 0) + (flap ? 0 : 1); if (s.material.map !== this.crowMats[mi].map) s.material.map = this.crowMats[mi].map; s.material.opacity = Math.min(1, emerge) * fadeOut * (burning ? 1 - sm(.4, 1.4, fall) : 1);
      const sz = 1.5 + r2 * .8; s.scale.set(sz * dirSign, sz * .75, 1); s.visible = s.material.opacity > .02; } }
  dashFx(f, he, hp) { this.dashing = !!(he.dash && he.seg > 0 && he.seg < 1); if (!this.dashing) return; const b = this.bolts[0]; const t0 = Math.max(0, f - he.lt - .001); const p0 = this.hero(t0).p; const S0 = V3(p0.x, 0, p0.z); const pos = b.geometry.attributes.position.array, n = 24, d = hp.clone().sub(S0), fq = Math.floor(f * 60);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), j = (i === 0 || i === n - 1) ? 0 : 1; pos[i * 3] = S0.x + d.x * t + (hash(i, fq) - .5) * 1.4 * j; pos[i * 3 + 1] = 1.0 + (hash(i, 4 + fq) - .5) * 1.8 * j; pos[i * 3 + 2] = S0.z + d.z * t + (hash(i, 8 + fq) - .5) * 1.4 * j; }
    b.geometry.attributes.position.needsUpdate = true; b.material.opacity = .9 * (1 - he.seg * .5); b.visible = true; }
  /* ---------- kamera ---------- */
  cameraUpdate(f, camera, H, G) {
    let i = 0; for (let k = 0; k < CAM.length; k++) if (CAM[k].t <= f) i = k; const c = CAM[i], p = c.p, lt = f - c.t, u = clamp(lt / Math.max(.01, c.e - c.t), 0, 1);
    const hp = H.p, gp = G.p; const M = hp.clone().add(gp).multiplyScalar(.5); const sepH = Math.hypot(hp.x - gp.x, hp.z - gp.z); const sep = Math.hypot(sepH, hp.y - gp.y);
    let pos, look; const ang = (a, d, h, ctr) => V3(ctr.x + Math.cos(a) * d, h, ctr.z + Math.sin(a) * d);
    if (c.ty === 'mid' || c.ty === 'wide') { const base = Math.atan2(gp.z - hp.z, gp.x - hp.x) + Math.PI / 2 + p.a + p.w * lt; const d = Math.max(p.d, sep * 1.05 + 7); const cy = Math.max(1.4, (hp.y + gp.y) / 2 + 1.0); const center = c.ty === 'wide' ? M.clone().lerp(V3(ORIGIN[0], 0, ORIGIN[1]), .4) : M; pos = ang(c.ty === 'wide' ? p.a + p.w * lt : base, d, p.h + Math.max(0, cy - 1.4) * .6, center); look = V3(M.x, cy, M.z); }
    else if (c.ty === 'over') { const who = c.who === 'G' ? gp : hp, opp = c.who === 'G' ? hp : gp; const dir = V3(opp.x - who.x, 0, opp.z - who.z); const L = Math.max(.01, dir.length()); const az = Math.atan2(dir.z, dir.x) + Math.PI + p.a + p.w * lt; pos = ang(az, p.d, p.h + who.y * .8, who); look = who.clone().lerp(opp, Math.min(.65, 8 / L)); look.y = Math.max(1.3, look.y + 1.0); }
    else { const who = c.who === 'G' ? this.ghost(f) : this.hero(f); const w2 = c.who === 'G' ? this.ghost(f - .12) : this.hero(f - .12); const v = V3(who.p.x - w2.p.x, 0, who.p.z - w2.p.z); const dirn = v.length() > .02 ? v.normalize() : V3(1, 0, 0); const az = Math.atan2(dirn.z, dirn.x) + Math.PI + p.a; pos = ang(az, p.d, p.h + who.p.y * .9, who.p); look = who.p.clone().addScaledVector(dirn, 3.0); look.y = who.p.y + 1.3; }
    // jaga dari pohon (r = 4)
    const tx = pos.x - TREE[0], tz = pos.z - TREE[1], tr = Math.hypot(tx, tz); if (tr < 4.5 && pos.y < 14) { pos.x = TREE[0] + tx / (tr || 1) * 4.5; pos.z = TREE[1] + tz / (tr || 1) * 4.5; }
    pos.y = Math.max(pos.y, .9);
    // guncangan
    const sk = (p.sk || 0) + (this.shakeAmp || 0); const t = f; pos.x += sk * .05 * Math.sin(t * 41) * (1 + .5 * Math.sin(t * 13)); pos.y += sk * .05 * Math.sin(t * 37 + 1); pos.z += sk * .05 * Math.sin(t * 29 + 2);
    camera.position.copy(pos); camera.lookAt(look); camera.rotateZ(sk * .004 * Math.sin(t * 23));
    const fov = lerp(p.z[0], p.z[1], u) + (this.beamContact ? 0 : 0); if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    this.focus = pos.distanceTo(look);
  }
  /* ---------- keadaan Cast ---------- */
  states(f, camera, H, G) {
    const right = V3(1, 0, 0).applyQuaternion(camera.quaternion); const he = H.e, ge = G.e; const hp = H.p, gp = G.p; const toG = gp.clone().sub(hp); toG.y = 0; const nd = toG.length() > .01 ? toG.normalize() : V3(1, 0, 0);
    const mkState = (E, P, who) => { const isH = who === 'H'; let vis = true, alpha = 1; const face = isH ? nd : nd.clone().negate(); let fx = face.x, fz = face.z;
      if (isH) { if (E.nextTp && E.remain < .35) alpha = Math.max(0, E.remain / .35); if (E.tpNow && E.lt < .3) alpha = E.lt / .3; if (f >= FIGHT - .02) alpha = 1; }
      const st = { vis, x: P.x, y: P.y, z: P.z, pose: E.pose, lt: E.lt, oneShot: false, moving: false, talk: false, fx, fz, alpha, scale: 1, rz: E.opt.rz };
      if (isH) { const m = E.pose.match(/^pw:(\w+):([\d.]+):([\d.-]+)$/); if (m) { st.pw = { id: m[1], t: parseFloat(m[2]) + E.lt * parseFloat(m[3]) }; if (E.pose.startsWith('pw:aura:')) { st.pw.t = clamp(st.pw.t, 0, 10.9); } const d = Math.sign((face.x) * right.x + face.z * right.z) || 1; st.dir = d; st.gold = this.hairGold; st.pose = 'santai';
          if (E.dash) { const mv = V3(evalKeys(HK, f + .06).u - E.u, 0, evalKeys(HK, f + .06).v - E.v); if (mv.length() > .001) st.dir = Math.sign(mv.x * 0 + (mv.x * right.x + mv.z * right.z)) || 1; } } else { st.gold = this.hairGold; if (E.dash) { const mv = V3(evalKeys(HK, f + .06).u - E.u, 0, evalKeys(HK, f + .06).v - E.v); if (mv.length() > .001) { st.fx = mv.x; st.fz = mv.z; } } } }
      return st; };
    const hs = mkState(he, hp, 'H'), gs = mkState(ge, gp, 'G'); if (ge.pose === 'berputar') gs.oneShot = false;
    // bayangan-gerak (afterimage)
    const as = []; if (he.dash) for (let k = 0; k < this.after.length; k++) { const ff = Math.max(0, f - (k + 1) * .045); const Hh = this.hero(ff); const s2 = mkState(Hh.e, Hh.p, 'H'); s2.alpha = (hs.alpha || 1) * (.55 - k * .17); s2.tint = new THREE.Color(1, .85, .35); as.push(s2); } else for (let k = 0; k < this.after.length; k++) as.push({ vis: false });
    return { hero: hs, ghost: gs, after: as };
  }
  hide() { this.group.visible = false; if (this.flashEl) this.flashEl.style.opacity = 0; if (this.linesEl) this.linesEl.style.opacity = 0; for (const a of this.after) a.root.visible = false; }
}
