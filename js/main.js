/* main.js - perekat: renderer, dunia, pemeran, kamera, audio (jam utama), atmosfer, efek, UI. Tanpa teks subtitle. */
import * as THREE from 'three';
import { buildWorld, STATES, XC, TREE, heightAt } from './world.js';
import { setTexQuality, glowSprite } from './textures.js';
import { Cast } from './chars.js';
import { CAST, XRIGS, TRACKS, evalTrack, ATMOS, INTRO, OUTRO, CART_PARK, CART_NIGHT, CRASH } from './story.js';
import { Fight } from './fight.js';
import { FIGHT as FIGHT_LEN } from './fightdata.js';
import { buildArena } from './arena.js';
import { CameraRig } from './camera.js';
import { resolveCircle } from './physics.js';
import { Sparkles, Burst, Rain, DashTrail } from './fx.js';
import { Post } from './post.js';
import { clamp, lerp, smooth, tsec, fmt, parseSRT } from './util.js';
const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search); const QN = qs.get('q') || 'mid';
const QUAL = { low: { pr: 1, shadow: 1024, aniso: 4, post: false, size: 512 }, mid: { pr: Math.min(devicePixelRatio, 1.25), shadow: 2048, aniso: 8, post: true, size: 1024 }, high: { pr: Math.min(devicePixelRatio, 2), shadow: 4096, aniso: 16, post: true, size: 1024 } }[QN] || {};
const showErr = m => { const e = $('err'); e.style.display = 'block'; e.textContent += m + '\n'; console.error(m); };
addEventListener('error', e => showErr('Error: ' + e.message)); addEventListener('unhandledrejection', e => showErr('Error: ' + (e.reason && e.reason.message || e.reason)));
const setProg = (p, t) => { $('bar').style.width = (p * 100).toFixed(0) + '%'; if (t) $('ltxt').textContent = t; };
/* ---------- waktu: jam utama = audio ---------- */
/* pertarungan 2 menit disisipkan di jeda sunyi narasi (SRT 6:05.9, antara 'tumbang' dan 'But right as I raised my fist') */
const SPLIT = 365.9, FIGHT = FIGHT_LEN, TOTAL = INTRO + 600.49 + FIGHT + OUTRO;
const mapT = t => { const u = t - INTRO; if (u < SPLIT) return { s: u, tl: t, f: -1 }; if (u < SPLIT + FIGHT) return { s: SPLIT, tl: SPLIT + INTRO, f: u - SPLIT }; return { s: u - FIGHT, tl: t - FIGHT, f: -1 }; };
/* slow-mo: skala waktu dunia */
const SM = [99.8, 100.8, 116.4, 117.0];
const scaleAt = s => s < SM[0] ? 1 : s < SM[1] ? lerp(1, .05, (s - SM[0]) / (SM[1] - SM[0])) : s < SM[2] ? .05 : s < SM[3] ? lerp(.05, 1, (s - SM[2]) / (SM[3] - SM[2])) : 1;
const WT = []; { let w = 0; for (let i = 0; i <= 1400; i++) { const s = i * .1; WT.push(w); w += scaleAt(s + .05) * .1; } }
const worldTime = s => { if (s <= 0) return s; const f = Math.min(s * 10, WT.length - 1.001), i = Math.floor(f); const w = lerp(WT[i], WT[i + 1], f - i); return s > 140 ? WT[WT.length - 1] + (s - 140) : w; };
const WC = worldTime(117.6), TRAIN_V = 28;
const noseZ = w => TRAIN_V * (WC - w);
/* ---------- init ---------- */
let renderer, scene, camera, W, cast, rig, post, fx = {}, items = {}, audio, env = {}, env_, arena, fightFx, subs = [], subOn = true;
const clock = { playing: false, tl: 0, lastA: -1, lastP: 0, base: 0, started: false };
const lipEnv = { fps: 50, lip: [] };
const INTRO_A = tsec('2:18.4'), INTRO_B = tsec('2:52.0');   // perkenalan hantu: tanpa NPC lain, akar gantung dekat hantu disembunyikan, aura ungu
const lastPos = {}; const MAIN = new Set(['hero', 'pria', 'pria2', 'anak', 'anakKecil', 'hantu']);
function resolver(name, tl) { const e = evalTrack(name === 'hero' || TRACKS[name] ? name : 'hero', tl); if (e.vis) { let fx = e.fx, fz = e.fz; if (fx != null) { const l = Math.hypot(fx, fz); if (l > 1e-6) { fx /= l; fz /= l; } else fx = fz = null; } lastPos[name] = { x: e.x, y: e.y || 0, z: e.z, fx, fz, vis: true }; return lastPos[name]; } return Object.assign({}, lastPos[name] || lastPos.hero || { x: 24, y: 0, z: 2 }, { vis: false }); }
async function init() {
  setProg(.02, 'Menyiapkan renderer…');
  const canvas = $('c'); renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(QUAL.pr); renderer.setSize(innerWidth, innerHeight); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; setTexQuality(QUAL.size, QUAL.aniso);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .1, 900); scene.add(camera); scene.fog = new THREE.FogExp2(0xcfe0ee, .0075);
  setProg(.05, 'Membangun dunia 3D…'); await new Promise(r => setTimeout(r, 30));
  W = buildWorld(scene, { shadows: true, anisotropy: QUAL.aniso, detail: 1, shadowSize: QUAL.shadow }); W.root.updateMatrixWorld(true);
  // langit: dua bola untuk crossfade
  const mkSky = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, transparent: true })); m.scale.setScalar(600); m.renderOrder = -10; m.frustumCulled = false; scene.add(m); return m; };
  items.skyA = mkSky(); items.skyB = mkSky();
  const pm = new THREE.PMREMGenerator(renderer); for (const k of ['day', 'night']) { const t = W.sky[k]; t.mapping = THREE.EquirectangularReflectionMapping; env[k] = pm.fromEquirectangular(t).texture; }
  setProg(.1, 'Memuat karakter (puppet)…');
  scene.userData.W = W; cast = new Cast(scene); const ids = [...new Set([...CAST.map(c => c[1]), ...Object.values(XRIGS)])];
  await cast.loadRigs(ids, p => setProg(.1 + p * .3));
  items.chars = {}; for (const [name, rigId, h] of CAST) items.chars[name] = cast.add({ name, rig: rigId, h });
  // figuran jalan bolak-balik (siang) supaya jalan tidak sepi
  const EXTRA = [['xA', 1.6, -30, 62, 5.4, 1.15, .0], ['xB', 1.64, 70, -20, 5.7, .8, .31], ['xC', 1.72, -25, 40, -5.6, 1.6, .55], ['xD', 1.55, 46, -28, -5.9, 1.05, .12], ['xE', 1.74, -12, 46, -5.3, 1.3, .77], ['xF', 1.62, 55, -22, 5.9, .95, .44]];
  items.extra = EXTRA.map((e, i) => { const rigId = XRIGS[e[0]]; const it = cast.add({ name: 'extra' + i, rig: rigId, h: e[1] * (.96 + i * .015) }); return { it, a: e[2], b: e[3], z: e[4], sp: e[5], ph: e[6], tint: new THREE.Color(1, 1, 1) }; });
  const env_json = await (await fetch('data/envelope.json')).json(); lipEnv.lip = env_json.lip; lipEnv.fps = env_json.fps;
  cast.lipFn = t => { const ta = t - INTRO >= SPLIT ? t + FIGHT : t; const i = Math.floor(ta * lipEnv.fps); return clamp((lipEnv.lip[i] || 0) / 120, 0, 1.2); };
  try { subs = parseSRT(await (await fetch('data/narasi.srt')).text()); } catch (e) { showErr('Subtitle gagal dimuat: ' + e.message); }
  rig = new CameraRig(camera, W, resolver, CAST.map(c => c[0]));
  // efek
  const glow = glowSprite(); items.glow = glow;
  fx.rain = new Rain(); scene.add(fx.rain.lines);
  fx.heroGold = new Sparkles({ color: 0xffc83a, radius: 1.0, height: 2.4, size: 16 }); fx.ghostGlow = new Sparkles({ color: 0xffe8a0, count: 160, radius: 1.3, height: 3.2, rise: .8, size: 18 }); fx.dome = new Sparkles({ color: 0x9a50ff, count: 260, radius: 11, height: 6, rise: .15, speed: .25, size: 12 }); fx.meadow = new Sparkles({ color: 0xfff0b0, count: 220, radius: 14, height: 4, rise: .1, speed: .2, size: 12 }); fx.petals = new Sparkles({ color: 0xffa8c8, count: 120, radius: 10, height: 5, rise: -.2, speed: .15, size: 14 });
  for (const k of ['heroGold', 'ghostGlow', 'dome', 'meadow', 'petals']) scene.add(fx[k].pts);
  const B = (t0, pos, o) => { const b = new Burst(Object.assign({ t0: tsec(t0), pos }, o)); scene.add(b.pts); return b; };
  fx.bursts = [B('1:49.8', [24.4, 1.2, 1.7], { count: 120, speed: 8, size: 16 }), B('1:51.8', [43, 1, .9], { count: 120, speed: 7, size: 16 }), B('1:56.4', [46.8, 1, 4.8], { count: 100, speed: 6 }), B('3:54.9', [24.5, 1.2, 1.7], { count: 140, speed: 9, size: 18 }),
    B('6:47.3', [44.0, 1.0, .4], { count: 120, color: 0xffe0b0, speed: 9, up: 4, grav: 9, dur: 1.2, size: 15 }), B('6:47.3', [44.0, .5, .4], { count: 90, color: 0xb8a890, speed: 4, up: 2, grav: 1.5, dur: 2, size: 44, normal: true }),
    B('1:05.4', [40.6, 1.0, .9], { count: 110, color: 0xfff0c0, speed: 8, up: 3, grav: 9, dur: 1, size: 15 }), B('1:05.4', [40.5, .4, .9], { count: 80, color: 0xb8a890, speed: 3.5, up: 1.5, grav: 1.5, dur: 2, size: 42, normal: true }), B('1:06.1', [42.0, .15, .8], { count: 70, color: 0xb8a890, speed: 4, up: 2, grav: 2, dur: 1.8, size: 38, normal: true }),
    B('1:05.9', [42.3, .2, 1.1], { count: 70, color: 0xffa040, speed: 7, up: 3, grav: 10, dur: 1.2, size: 12 }), B('1:06.3', [43.4, .2, 1.3], { count: 60, color: 0xffa040, speed: 6, up: 3, grav: 10, dur: 1.1, size: 12 }), B('1:06.8', [44.5, .2, 1.6], { count: 60, color: 0xffa040, speed: 6, up: 3, grav: 10, dur: 1.1, size: 12 }), B('1:08.2', [43.4, .3, .7], { count: 50, color: 0xffffff, speed: 4, up: 2, grav: 8, dur: .8, size: 12 }),
    B('1:10.8', [43.9, .5, .7], { count: 90, color: 0xffa040, speed: 6, up: 3, grav: 9, dur: 1.4, size: 12 }), B('1:10.8', [43.9, .4, .7], { count: 60, color: 0xb8a890, speed: 3, up: 1.5, grav: 1.5, dur: 2.2, size: 40, normal: true }),
    B('4:24.4', [51, .5, -3.5], { count: 160, color: 0x8a3cff, speed: 12, size: 20 }), B('5:01.5', [50.5, 1.2, -5], { count: 100, color: 0xff3060, speed: 7 }), B('5:29.3', [49.6, 1.2, -4.9], { count: 100, color: 0xb060ff, speed: 8 }), B('5:51.4', [50.4, 1.4, -5], { count: 140, color: 0xffffff, speed: 10, size: 18 }),
    B('9:28.9', [47.4, 1.0, -4.3], { count: 120, color: 0x8a5a2a, speed: 6, up: 4, grav: 11, dur: 1.8, size: 14, normal: true }), B('9:28.9', [47.4, 1.0, -4.3], { count: 90, color: 0xd8c8a8, speed: 3, up: 1.2, grav: 1, dur: 2.4, size: 44, normal: true }), B('9:12.0', [50.4, 1.6, -5], { count: 160, color: 0xffe9a0, speed: 5, up: 4, grav: -1, dur: 4, size: 18 })];
  fx.dash = new DashTrail(glow); scene.add(fx.dash.group);
  { const grp = new THREE.Group(); grp.visible = false; scene.add(grp); const tex = glowSprite('rgba(190,100,255,1)', 'rgba(110,0,190,0)'); const mk = (sc, op) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.scale.set(sc, sc, 1); sp.renderOrder = 1; grp.add(sp); return sp; };
    const core = mk(5.2, .6), halo = mk(9, .3); const motes = []; for (let i = 0; i < 18; i++) { const m = mk(.55 + (i % 3) * .2, .8); m.renderOrder = 4; motes.push(m); }
    const light = new THREE.PointLight(0xa040ff, 0, 12, 1.6); grp.add(light); items.aura = { grp, core, halo, motes, light, roots: null }; }
  arena = buildArena(scene, W); fightFx = new Fight(scene, W, cast, items, camera);
  setProg(.45, 'Menyiapkan pascaproses…');
  if (QUAL.post) { try { post = new Post(renderer, scene, camera, { ao: QN !== 'low', dof: true }); } catch (e) { showErr('Pascaproses dimatikan (jatuh ke render langsung): ' + e.message); post = null; } }
  // audio
  setProg(.5, 'Memuat audio…'); audio = $('a'); audio.src = 'audio/mix_full.mp3'; audio.preload = 'auto';
  await new Promise(res => { const done = () => res(); audio.addEventListener('canplaythrough', done, { once: true }); audio.addEventListener('error', () => { showErr('Audio gagal dimuat (jalankan lewat jalankan.ps1/bat, bukan klik dua kali index.html).'); done(); }, { once: true }); setTimeout(done, 15000); });
  // pra-bake sprite awal
  setProg(.6, 'Menggambar sprite karakter awal…'); camera.position.set(10, 1.5, -6); camera.lookAt(20, 1, 2); camera.updateMatrixWorld();
  for (let k = 0; k < 24; k++) { const tl = k * .5; rig.update(tl, tl - INTRO, 0); camera.updateMatrixWorld(); frame(tl, true); }
  const t0 = performance.now(); while (cast.bank.pending > 0 && performance.now() - t0 < 20000) { setProg(.6 + .38 * clamp((performance.now() - t0) / 12000, 0, 1), 'Menggambar sprite karakter… (' + cast.bank.pending + ')'); await new Promise(r => setTimeout(r, 120)); }
  setProg(1, 'Siap'); $('load').classList.add('ready');
}
/* ---------- satu frame ---------- */
const tmpV = new THREE.Vector3(), tmpC = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color();
const LAMP = { day: 0, night: 1, dark: .22, arena: 0, dream: 0, room: 0, memory: .45 };
function atmos(s) { let i = 0; for (let k = 0; k < ATMOS.length; k++) if (ATMOS[k][0] <= s) i = k; const cur = ATMOS[i], prev = ATMOS[Math.max(0, i - 1)]; const b = i === 0 ? 1 : smooth(cur[0], cur[0] + Math.max(.02, cur[2]), s); return { a: STATES[prev[1]], b: STATES[cur[1]], k: b, ka: prev[1], kb: cur[1] }; }
const L = (a, b, k) => a + (b - a) * k;
function applyAtmos(s, lamp) {
  const A = atmos(s), a = A.a, b = A.b, k = A.k;
  cA.set(a.fog[0]).lerp(cB.set(b.fog[0]), k); scene.fog.color.copy(cA); scene.fog.density = L(a.fog[1], b.fog[1], k); renderer.toneMappingExposure = L(a.exposure, b.exposure, k);
  W.hemi.color.copy(cA.set(a.hemi[0]).lerp(cB.set(b.hemi[0]), k)); W.hemi.groundColor.copy(cA.set(a.hemi[1]).lerp(cB.set(b.hemi[1]), k)); W.hemi.intensity = L(a.hemi[2], b.hemi[2], k);
  W.sun.color.copy(cA.set(a.sun[0]).lerp(cB.set(b.sun[0]), k)); W.sun.intensity = L(a.sun[1], b.sun[1], k); W.rim.intensity = L(a.rim, b.rim, k);
  const lc = [0, 1, 2].map(i => L(a.light[i], b.light[i], k)); cast.light.setRGB(lc[0], lc[1], lc[2]);
  // langit
  const ta = W.sky[a.sky], tb = W.sky[b.sky]; items.skyA.material.map = ta; items.skyB.material.map = tb; items.skyA.material.opacity = 1; items.skyB.material.opacity = k; items.skyA.material.needsUpdate = true; items.skyB.material.needsUpdate = true; items.skyA.visible = true; items.skyB.visible = k > .001 && b.sky !== a.sky;
  items.skyA.position.copy(camera.position); items.skyB.position.copy(camera.position);
  scene.background = null; const ek = (k < .5 ? a.env : b.env); if (scene.environment !== env[ek]) scene.environment = env[ek];
  const la = LAMP[A.ka] || 0, lb = LAMP[A.kb] || 0; lamp.v = L(la, lb, k); lamp.bloom = L(a.bloom, b.bloom, k); lamp.night = A.kb; lamp.ka = A.ka; lamp.k = k;
}
function frame(tlR, dry) {
  const M = mapT(tlR), tl = M.tl, s = M.s, w = worldTime(s), dt = Math.max(0, Math.min(.1, tlR - (frame.last == null ? tlR : frame.last))); frame.last = tlR; const fi = M.f, inFight = fi >= 0 && !dry;
  { const h0 = evalTrack('hero', tl); const cp = W.parts.cart; let x0 = CART_PARK[0], z0 = CART_PARK[1]; if (s < 17.4 || (s >= 244.7 && s < 256.4)) { x0 = h0.x + 1.4; z0 = h0.z + .2; } else if (s >= 256.4) { x0 = CART_NIGHT[0]; z0 = CART_NIGHT[1]; } cp.position.set(x0, heightAt(x0, z0), z0); cp.updateMatrixWorld(true); }
  if (!inFight) { rig.update(tl, s, dt); camera.updateMatrixWorld(); }
  if (dry) { for (const [name] of CAST) cast.prefetch(items.chars[name], evalTrack(name, tl), camera, tl); return; }
  const lamp = {}; applyAtmos(s, lamp);
  // pemeran
  const clearIntro = s >= INTRO_A && s < INTRO_B; const ev = {}; for (const [name] of CAST) { const st = evalTrack(name, tl); if (clearIntro && name !== 'hero' && name !== 'hantu') st.vis = false; ev[name] = st; if (st.vis && !MAIN.has(name)) { const [x, z] = resolveCircle(st.x, st.z, .22, W.colliders); st.x = x; st.z = z; } if (inFight) { cast.apply(items.chars[name], { vis: false }, camera, tl, false); continue; } cast.apply(items.chars[name], st, camera, tl, false); cast.prefetch(items.chars[name], evalTrack(name, tl + 1.2), camera, tl + 1.2); }
  const day = lamp.night === 'day' && lamp.k > .5;
  for (const e of items.extra) { const L1 = Math.abs(e.b - e.a), cyc = L1 / e.sp; const ph = ((tl * e.sp / L1 + e.ph) % 2 + 2) % 2, u = ph < 1 ? ph : 2 - ph; const dir = (ph < 1 ? 1 : -1) * Math.sign(e.b - e.a); const x = lerp(e.a, e.b, u);
    const vis = day && s < 240 && !clearIntro; const [ex, ez] = resolveCircle(x, e.z, .25, W.colliders); cast.apply(e.it, vis ? { vis: true, x: ex, z: ez, y: heightAt(ex, ez), pose: 'santai', moving: true, fp: tl * e.sp / 1.25, fx: dir, fz: 0, tint: e.tint, alpha: 1 } : { vis: false }, camera, tl, false); }
  // ---- pertarungan (arena) ----
  let FS = null; if (inFight) { try { FS = fightFx.update(fi, camera, dt); camera.updateMatrixWorld(); cast.apply(items.chars.hero, FS.hero, camera, tl + fi, false); cast.apply(items.chars.hantu, FS.ghost, camera, tl + fi, false); FS.after.forEach((a, k) => cast.apply(fightFx.after[k], a, camera, tl + fi, false)); for (const dd of [.3, .7, 1.3]) fightPrefetch(Math.min(FIGHT, fi + dd)); } catch (e) { if (!fightFx.bad) showErr('Pertarungan error: ' + (e && e.stack || e)); fightFx.bad = true; fightFx.hide(); FS = null; } } else { fightPre(s); fightFx.hide(); }
  // aura ungu hantu + akar gantung disingkirkan dari garis pandang (perkenalan hantu)
  { const A = items.aura, k = clamp((s - INTRO_A) / 1.2, 0, 1) * clamp((INTRO_B - s) / 1.2, 0, 1), on = k > 0 && !inFight && ev.hantu.vis;
    if (!A.roots && W.parts.hangRoots) { A.roots = W.parts.hangRoots.map(m => { m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere.center; return { m, x: c.x + TREE.x, z: c.z + TREE.z }; }); }
    if (A.roots) for (const r of A.roots) r.m.visible = !(on && Math.hypot(r.x - ev.hantu.x, r.z - ev.hantu.z) < 5.5);
    A.grp.visible = on; if (on) { const hx = ev.hantu.x, hz = ev.hantu.z, hy = (ev.hantu.y || 0) + 1.0, tt = tl; camera.getWorldDirection(items._cd || (items._cd = new THREE.Vector3())); const cd = items._cd, bk = .25;
      A.grp.position.set(hx + cd.x * bk, hy, hz + cd.z * bk); const pulse = .85 + .15 * Math.sin(tt * 2.6); A.core.scale.setScalar(5.2 * pulse); A.core.material.opacity = .6 * k; A.halo.scale.setScalar(9 * (.95 + .08 * Math.sin(tt * 1.7))); A.halo.material.opacity = .3 * k; A.light.intensity = 40 * k * pulse;
      A.motes.forEach((m, i) => { const ph = tt * (.6 + (i % 4) * .15) + i * 2.4, r = 1.0 + .35 * Math.sin(ph * 1.3 + i), up = ((tt * .35 + i * .137) % 1); m.position.set(Math.cos(ph) * r - cd.x * bk * 0, -1.0 + up * 3.0, Math.sin(ph) * r - cd.z * bk * 0); m.material.opacity = .8 * k * Math.sin(Math.PI * up); }); } }
  // gerobak
  const cart = W.parts.cart, hs = ev.hero; let cx = CART_PARK[0], cz = CART_PARK[1], cyaw = 0, cwheel = 0;
  if (s < 17.4) { cx = hs.x + 1.4; cz = hs.z + .2; cwheel = cx * 2.6; } else if (s >= 244.7 && s < 256.4) { cx = hs.x + 1.4; cz = hs.z + .1; cwheel = cx * 2.6; } else if (s >= 256.4) { cx = CART_NIGHT[0]; cz = CART_NIGHT[1]; } cart.position.set(cx, heightAt(cx, cz), cz); cart.rotation.y = cyaw; cart.visible = !inFight;
  (cart.userData.wheels || []).forEach(wh => { wh.rotation.z = -cwheel; });
  // gerobak remuk oleh dahan
  const BR = tsec('9:28.9'), fallT = clamp((s - tsec('9:27.4')) / (BR - tsec('9:27.4')), 0, 1), fell = s >= BR; const br = W.parts.branch;
  const f2 = fallT * fallT; br.position.set(lerp(TREE.x - 4, 47.4, f2), lerp(5.6, 1.15, f2), lerp(TREE.z + 7.5, -4.3, f2)); br.rotation.set(0, .3, lerp(.02, .5, f2) + (s > tsec('9:24.2') && !fell ? Math.sin(s * 22) * .01 * clamp((s - tsec('9:24.2')) / 3, 0, 1) : 0)); br.visible = true;
  if (fell) { cart.scale.set(1, .55, 1); cart.rotation.z = .16; } else { cart.scale.set(1, 1, 1); cart.rotation.z = 0; }
  // skuter
  const sc = W.parts.scooter; if ((s > CRASH.t && s < 175) || (s > 440 && s < 476)) { sc.visible = true; scooterPose(sc, s > 300 ? 99 : s - CRASH.t); } else sc.visible = false;
  // palang & lampu kereta
  const bar = (s > 61.5 && s < 128) ? 1 : 0; const down = s > 61.5 && s < 124 ? smooth(61.5, 65.2, s) : (s >= 124 && s < 128 ? 1 - smooth(124, 127.5, s) : 0); const tauB = s - CRASH.t;
  for (const b of W.parts.barriers) { const wob = (b.g.position.x < XC && tauB > 0 && tauB < 3) ? .3 * Math.exp(-tauB * 2.2) * Math.sin(tauB * 17) : 0; b.pivot.rotation.x = b.side * ((1 - down) * 1.35 + wob); }
  const flash = bar ? (Math.floor(tl * 2.2) % 2) : -1; for (const bk of W.blink) { bk.a.emissiveIntensity = flash === 0 ? 4 : 0; bk.b.emissiveIntensity = flash === 1 ? 4 : 0; }
  // kereta (waktu dunia)
  const tr = W.parts.train, memT = s > 399.5 && s < 417, nz = memT ? 1 - 26 * (s - 407.3) : noseZ(w); tr.visible = memT ? nz > -260 : (nz < 380 && nz > -260 && s < 140 && s > 80); tr.position.set(XC, 0, nz + 7.9);
  W.parts.trainLight.intensity = tr.visible ? 400 : 0;
  // lampu jalan & jendela
  const lv = lamp.v; for (const bb of W.bulbs) { const on = bb.type === 'house' ? (lv > .05 ? 1 : 0) : lv; bb.mesh.material.emissiveIntensity = bb.base * on; }
  for (const mat of W.windows || []) mat.emissiveIntensity = (mat.userData && mat.userData.lit ? 1.4 : .1) * lv;
  const st = W.bulbs.filter(b => b.type === 'street'); st.sort((a, b) => Math.hypot(a.x - rig.look.x, a.z - rig.look.z) - Math.hypot(b.x - rig.look.x, b.z - rig.look.z)); for (let i = 0; i < 3; i++) { const b = st[i], l = W.lampLights[i]; if (b) { l.position.set(b.x, b.y, b.z); l.intensity = 30 * lv; } else l.intensity = 0; }
  W.parts.cartLamp.material.emissiveIntensity = 3 * Math.max(lv, .0) + (day ? 0 : 1.5);
  W.fill.position.set(cx, 2.4, cz + .2); W.fill.intensity = 7 * clamp(lv + (lamp.night === 'dark' ? .6 : 0), 0, 1);
  // kubah gelap & sulur
  const dome = W.parts.dome, dcl = W.parts.domeCloth; const D1 = tsec('4:24.4'), D2 = tsec('8:38.9'), D3 = tsec('8:59.3'), D4 = tsec('9:08.5'); let dr = 0;
  if (s >= D1 && s < D2) dr = 12.5 * smooth(D1, D1 + 3.5, s) * (1 - smooth(D2 - 2, D2, s)); else if (s >= D3 && s < D4) dr = 12.5 * smooth(D3, D3 + 1.2, s) * (1 - smooth(D4 - 1.5, D4, s));
  { const M1 = tsec('6:29.9'), M2 = tsec('7:55.2'); dr *= 1 - smooth(M1 - .01, M1 + .4, s) * (1 - smooth(M2 - .01, M2 + .4, s)); }
  dome.visible = dcl.visible = dr > .1; dome.scale.setScalar(Math.max(.01, dr)); dcl.scale.setScalar(Math.max(.01, dr * .985)); dome.position.set(51, 0, -3.5); dcl.position.copy(dome.position); dcl.material.opacity = .55;
  const arenaK = lamp.night === 'arena' ? 1 : 0; arena.set(arenaK, tlR); if (arenaK) dome.visible = dcl.visible = false; const domeSeen = dome.visible || arenaK;
  const fight = s >= tsec('5:01.5') && s < tsec('5:51.4'); const gh = FS ? Object.assign({ vis: true }, fightFx.ghost(fi).p) : ev.hantu; W.parts.tendrils.forEach((t, i) => { const on = dome.visible && ((s >= D1 && s < tsec('6:20')) || false); t.visible = on; if (!on) return; const ang = i * 6.2832 / 7 + Math.sin(s * .9 + i) * .5; t.position.set(51, 1.2 + .5 * Math.sin(s * 2 + i), -3.5); t.rotation.set(0, -ang, Math.sin(s * 1.7 + i * 2) * .25); const len = fight ? 2.2 + 1.6 * Math.abs(Math.sin(s * 3 + i)) : 1.5 + .5 * Math.sin(s + i); t.scale.set(len, 1, 1 + .5 * Math.sin(s * 5 + i)); });
  // lampu dramatis
  W.ghostLight.position.set(gh.x || 0, 1.4, gh.z || 0); W.ghostLight.intensity = gh.vis ? ((lamp.night === 'dark' || lamp.night === 'arena') ? 14 + (fight ? 8 * Math.sin(s * 14) : 0) : 5) : 0;
  const powers = [[105, 116.8], [234.9, 244.7], [518.9, 539]]; let pw = 0; for (const [a, b] of powers) pw = Math.max(pw, smooth(a, a + .8, s) * (1 - smooth(b - .8, b, s))); const hv = ev.hero; const hpos = { x: hv.x || 0, y: (hv.y || 0) + .1, z: hv.z || 0 };
  const dashOn = s >= 109.8 && s < 111.8; W.heroLight.position.set(hpos.x, 1.4, hpos.z); W.heroLight.intensity = (hv.vis ? pw : dashOn ? 1 : 0) * 12; if (FS) { const hp_ = fightFx.hero(fi).p; W.heroLight.position.set(hp_.x, hp_.y + 1.4, hp_.z); W.heroLight.intensity = fi > 2.5 ? 26 : 8; }
  fx.heroGold.update(hpos, w, hv.vis ? pw : 0);
  fx.dash.update(u => [lerp(24.4, 43, u), lerp(1.4, .9, u) + Math.sin(u * 9) * .08, lerp(1.7, .9, u)], clamp((s - 109.8) / 2.0, 0, 1), dashOn);
  const gl = clamp(smooth(tsec('8:25.9'), tsec('8:38.9'), s) * (1 - smooth(tsec('9:12.0'), tsec('9:18'), s)) + smooth(tsec('9:07'), tsec('9:12'), s) * (1 - smooth(tsec('9:12.0'), tsec('9:18'), s)), 0, 1); fx.ghostGlow.update({ x: gh.x || 0, y: (gh.y || 0), z: gh.z || 0 }, tl, gh.vis ? gl : 0);
  fx.dome.update({ x: 51, y: 0, z: -3.5 }, tl, domeSeen ? 1 : 0);
  const mead = s >= tsec('8:46.2') && s < tsec('8:59.3'); fx.meadow.update({ x: -300, y: 0, z: 300 }, tl, mead ? 1 : 0); fx.petals.update({ x: -300, y: 0, z: 300 }, tl, mead ? 1 : 0);
  for (const b of fx.bursts) b.update(s);
  const rainA = Math.max(smooth(98, 100, s) * (1 - smooth(121, 124, s)) * .85, smooth(tsec('9:34.0'), tsec('9:38'), s) * 1.0); fx.rain.update(camera, w + (s > 140 ? s * .0 : 0) + (s > 500 ? s : 0), rainA);
  scene.fog.density *= (1 + rainA * .6);
  // matahari mengikuti fokus (bayangan)
  const f = FS ? fightFx.hero(fi).p : rig.look; W.sun.position.set(f.x - 30, 40, f.z - 22); W.sun.target.position.set(f.x, 0, f.z); W.sun.target.updateMatrixWorld();
  W.sun.castShadow = W.sun.intensity > .1;
  // dramatis kamera: shake sudah di rig. render
  const fade = clamp(Math.min(tlR / 1.2, (TOTAL - tlR) / 1.8), 0, 1);
  if (post && !post._off) { try { post.render({ focus: FS ? fightFx.focus : rig.focusDist, dof: FS ? .1 : rig.dofAmount, bloom: lamp.bloom + pw * .5 + rainA * .1 + (FS ? .5 + .9 * (fightFx.flashV || 0) : 0), time: tlR, fade }); } catch (e) { showErr('Pascaproses error, dimatikan: ' + e.message); post = null; } }
  if (!post || post._off) renderer.render(scene, camera);
  if (rig.debug) debugHud(s, tl);
}
/* ---------- pembantu: skuter jatuh, pra-gambar sprite pertarungan, subtitle ---------- */
function scooterPose(sc, tau) { const C = CRASH, T1 = C.slideV / C.slideA, k = clamp(tau, 0, T1), u = k / T1; const x = C.x + C.slideV * k - .5 * C.slideA * k * k, z = lerp(C.z, 1.7, u);
  const hop = tau < .4 ? .45 * Math.sin(Math.PI * tau / .4) : 0; const fl = smooth(71.0 - C.t, 71.7 - C.t, tau); const lean = smooth(.05, .55, tau) * 1.45 * (1 - 2 * fl);
  sc.position.set(x, .2 + hop + (tau > 3 && fl < 1 ? .55 * Math.sin(Math.PI * fl) : 0), z); sc.rotation.set(0, lerp(Math.PI / 2, 1.2, smooth(.2, T1, tau)), lean); }
function fightPrefetch(f) { if (f < 0 || f > FIGHT || fightFx.bad) return; const H = fightFx.hero(f), G = fightFx.ghost(f); const S = fightFx.states(f, camera, H, G); cast.prefetch(items.chars.hero, S.hero, camera, 0); cast.prefetch(items.chars.hantu, S.ghost, camera, 0); }
let preDone = -1; function fightPre(s) { if (s < SPLIT - 6 || s > SPLIT + .1 || preDone === 1 || fightFx.bad) return; preDone = 1; for (let f = 0; f < 8; f += .083) { const H = fightFx.hero(f), G = fightFx.ghost(f); const S = fightFx.states(f, camera, H, G); for (const d of [1, -1]) { const h = Object.assign({}, S.hero); if (h.pw) h.dir = d; cast.prefetch(items.chars.hero, h, camera, 0); } cast.prefetch(items.chars.hantu, S.ghost, camera, 0); } }
function updateSub(t) { const el = $('sub'); if (!el) return; const m = mapT(t); let txt = ''; if (subOn && m.f < 0 && m.s >= 0) for (const c of subs) { if (m.s >= c.t0 - .02 && m.s <= c.t1 + .2) { txt = c.text; break; } } if (el._t !== txt) { el._t = txt; el.textContent = txt; el.classList.toggle('on', !!txt); } }
/* ---------- debug (G) ---------- */
let dbgGroup = null;
function debugHud(s, tl) { const el = $('dbg'); const i = rig.info; el.style.display = 'block'; el.textContent = `t=${tl.toFixed(2)} (SRT ${fmt(s)})\nshot #${i.shot} ${i.mode} fov ${i.fov && i.fov.toFixed(0)}\nfokus ${i.dist && i.dist.toFixed(1)} m  anti-tembus: ${i.clipped ? 'AKTIF' : '-'}\nsprite antri: ${cast.bank.pending} (cache ${cast.bank.map.size})`; }
function toggleDebug() { rig.debug = !rig.debug; if (!rig.debug) $('dbg').style.display = 'none';
  if (!dbgGroup) { dbgGroup = new THREE.Group(); const m = new THREE.LineBasicMaterial({ color: 0x00ff88 }); for (const c of W.colliders) { const g = new THREE.BoxGeometry(c.maxx - c.minx, 3, c.maxz - c.minz); const l = new THREE.LineSegments(new THREE.EdgesGeometry(g), m); l.position.set((c.minx + c.maxx) / 2, 1.5, (c.minz + c.maxz) / 2); dbgGroup.add(l); } scene.add(dbgGroup); } dbgGroup.visible = rig.debug; }
/* ---------- jam utama ---------- */
function now() { if (!clock.playing) return clock.tl; const a = audio.currentTime; const p = performance.now(); if (a !== clock.lastA) { clock.lastA = a; clock.lastP = p; clock.base = a; } let t = clock.base + Math.min(.12, (p - clock.lastP) / 1000); if (audio.error || audio.readyState < 2 && audio.paused) { t = clock.tl + .016; } return clamp(t, 0, TOTAL); }
function loop() { requestAnimationFrame(loop); if (!clock.started) return; const t = clock.playing ? now() : clock.tl; clock.tl = t; frame(t, false); updateSub(t);
  if (clock.playing && t >= TOTAL - .02) { clock.playing = false; audio.pause(); $('play').textContent = '↻'; }
  $('seek').value = (t / TOTAL * 1000) | 0; $('time').textContent = fmt(t) + ' / ' + fmt(TOTAL); }
function seekTo(t) { t = clamp(t, 0, TOTAL - .05); clock.tl = t; try { audio.currentTime = t; } catch (e) {} clock.lastA = -1; frame.last = null; lastPos.hero = lastPos.hero; }
function play() { if (clock.tl >= TOTAL - .1) seekTo(0); audio.play().catch(e => showErr('Audio diblokir: ' + e.message)); clock.playing = true; clock.lastA = -1; $('play').textContent = '❚❚'; }
function pause() { clock.playing = false; audio.pause(); $('play').textContent = '▶'; }
/* ---------- UI ---------- */
function ui() {
  $('start').onclick = () => { $('load').style.display = 'none'; clock.started = true; seekTo(0); play(); };
  $('play').onclick = () => clock.playing ? pause() : play();
  $('seek').oninput = e => { seekTo(e.target.value / 1000 * TOTAL); };
  $('vol').oninput = e => { audio.volume = e.target.value / 100; };
  $('qual').value = QN; $('qual').onchange = e => { const u = new URL(location.href); u.searchParams.set('q', e.target.value); location.href = u.toString(); };
  $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); clock.playing ? pause() : play(); } else if (e.code === 'ArrowRight') seekTo(clock.tl + 5); else if (e.code === 'ArrowLeft') seekTo(clock.tl - 5); else if (e.code === 'KeyG') toggleDebug(); else if (e.code === 'KeyF') $('full').click(); else if (e.code === 'KeyC') { subOn = !subOn; } else if (e.code === 'KeyH') $('ui').classList.toggle('hide'); else if (e.code === 'KeyP') { if (post) { post._off = !post._off; } } });
  let idle; addEventListener('mousemove', () => { $('ui').classList.remove('fade'); clearTimeout(idle); idle = setTimeout(() => clock.playing && $('ui').classList.add('fade'), 3000); });
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); post && post.setSize(innerWidth, innerHeight); });
}
export async function start() { try { ui(); await init(); loop(); } catch (e) { showErr('Gagal memulai: ' + (e && e.stack || e)); } }

/* API khusus render headless: setiap panggilan mengevaluasi satu waktu tanpa clock/audio. */
export function renderAt(t) {
  frame.last = null;
  frame(clamp(t, 0, TOTAL), false);
  updateSub(t);
}
