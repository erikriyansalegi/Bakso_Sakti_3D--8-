/* fx.js - efek partikel berbasis GPU; semua posisi = fungsi murni waktu (aman untuk seek). */
import * as THREE from 'three';
const mkPts = (n, seedFn) => { const g = new THREE.BufferGeometry(); const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = seedFn(i); a[i * 3] = v[0]; a[i * 3 + 1] = v[1]; a[i * 3 + 2] = v[2]; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('seed', new THREE.BufferAttribute(a, 3)); return g; };
let seedS = 77; const R = () => { seedS ^= seedS << 13; seedS >>>= 0; seedS ^= seedS >>> 17; seedS ^= seedS << 5; seedS >>>= 0; return seedS / 4294967296; };
const FRAG = `uniform vec3 uColor; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d)*2.; float a=1.-smoothstep(0.,1.,r); a*=a; if(a<.01) discard; gl_FragColor=vec4(uColor*(1.+a), a*vA); }`;
/* Sparkles: partikel mengorbit/naik di sekitar titik pusat */
export class Sparkles {
  constructor(o) { this.o = Object.assign({ count: 140, color: 0xffcc44, radius: 1.2, height: 2.2, speed: 1.5, rise: .6, size: 14 }, o);
    const g = mkPts(this.o.count, () => [R(), R(), R()]);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uI: { value: 0 }, uColor: { value: new THREE.Color(this.o.color) }, uRad: { value: this.o.radius }, uH: { value: this.o.height }, uSp: { value: this.o.speed }, uRise: { value: this.o.rise }, uSize: { value: this.o.size } },
      vertexShader: `attribute vec3 seed; uniform float uT,uI,uRad,uH,uSp,uRise,uSize; uniform vec3 uC; varying float vA;
        void main(){ float a=seed.x*6.2832+uT*uSp*(.5+seed.y); float r=uRad*(.2+seed.z); float y=mod(seed.y*uH+uT*uRise*(.3+seed.x),uH);
          vec3 p=uC+vec3(cos(a)*r,y,sin(a)*r); vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
          float tw=.6+.4*sin(uT*7.+seed.x*40.); vA=uI*tw*smoothstep(0.,.15,y/uH)*(1.-smoothstep(.75,1.,y/uH)); gl_PointSize=clamp(uSize*uI*(.4+seed.z)*(40./max(.5,-mv.z)),0.,60.); }`, fragmentShader: FRAG });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.visible = false; this.pts.renderOrder = 8; }
  update(center, t, I) { this.pts.visible = I > .01; this.mat.uniforms.uI.value = I; this.mat.uniforms.uT.value = t; this.mat.uniforms.uC.value.set(center.x, center.y, center.z); }
}
/* Burst: ledakan partikel balistik sekali jalan pada waktu t0 */
export class Burst {
  constructor(o) { this.o = Object.assign({ count: 90, color: 0xffd060, speed: 6, up: 3, grav: 9, dur: 1.6, size: 12, t0: 0, pos: [0, 1, 0] }, o);
    const g = mkPts(this.o.count, () => [R(), R(), R()]);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: o && o.normal ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 }, uT0: { value: this.o.t0 }, uO: { value: new THREE.Vector3(...this.o.pos) }, uColor: { value: new THREE.Color(this.o.color) }, uSp: { value: this.o.speed }, uUp: { value: this.o.up }, uG: { value: this.o.grav }, uD: { value: this.o.dur }, uSize: { value: this.o.size } },
      vertexShader: `attribute vec3 seed; uniform float uT,uT0,uSp,uUp,uG,uD,uSize; uniform vec3 uO; varying float vA;
        void main(){ float tau=uT-uT0; if(tau<0.||tau>uD){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; vA=0.; return; }
          float a=seed.x*6.2832; float el=(seed.y-.3)*1.6; vec3 v=vec3(cos(a)*cos(el),sin(el)*.6+.6,sin(a)*cos(el))*uSp*(.3+seed.z); v.y+=uUp*seed.y;
          vec3 p=uO+v*tau; p.y+=-.5*uG*tau*tau; p.y=max(p.y,.03); vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vA=1.-tau/uD; gl_PointSize=clamp(uSize*(.4+seed.z)*vA*(40./max(.5,-mv.z)),0.,64.); }`, fragmentShader: FRAG });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 8; this.pts.visible = false; }
  update(t) { const tau = t - this.o.t0; this.pts.visible = tau >= 0 && tau <= this.o.dur; this.mat.uniforms.uT.value = t; }
}
/* Rain: garis hujan membungkus di sekitar kamera; 'fall' = waktu dunia (ikut slow-mo) */
export class Rain {
  constructor(n = 2600) { const g = new THREE.BufferGeometry(); const p = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = R() * 28, y = R() * 14, z = R() * 28; for (let k = 0; k < 2; k++) { p.set([x, y, z], i * 6 + k * 3); e[i * 2 + k] = k; } }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(e, 1)); this.n = n; this.g = g;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uFall: { value: 0 }, uCam: { value: new THREE.Vector3() }, uA: { value: 0 }, uColor: { value: new THREE.Color(0xb8d0ea) }, uLen: { value: .5 } },
      vertexShader: `attribute float aEnd; uniform float uFall,uA,uLen; uniform vec3 uCam; varying float vA;
        void main(){ vec3 b=position; float H=14.; float y=mod(b.y-uFall,H); vec2 xz=uCam.xz+mod(b.xz-uCam.xz+14.,28.)-14.; vec3 p=vec3(xz.x,uCam.y-4.+y,xz.y); p+=aEnd*vec3(.05,uLen,.03);
          vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float d=length(mv.xyz); vA=uA*(1.-smoothstep(8.,14.,d))*(.35+.65*fract(b.x*7.31))*(1.-.6*aEnd); }`, fragmentShader: `uniform vec3 uColor; varying float vA; void main(){ gl_FragColor=vec4(uColor,vA); }` });
    this.lines = new THREE.LineSegments(g, this.mat); this.lines.frustumCulled = false; this.lines.renderOrder = 9; this.lines.visible = false; }
  update(cam, fall, a) { this.lines.visible = a > .01; this.mat.uniforms.uFall.value = fall * 11; this.mat.uniforms.uCam.value.copy(cam.position); this.mat.uniforms.uA.value = a; }
}
/* DashTrail: jejak komet emas (sprite berantai) */
export class DashTrail {
  constructor(tex, n = 16) { this.s = []; this.group = new THREE.Group(); for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: tex, color: 0xffcc55, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }); const sp = new THREE.Sprite(m); sp.renderOrder = 8; this.group.add(sp); this.s.push(sp); } this.group.visible = false; }
  update(fn, u, on) { this.group.visible = on; if (!on) return; const n = this.s.length; for (let i = 0; i < n; i++) { const uu = Math.max(0, u - i * .025); const p = fn(uu); const sp = this.s[i]; sp.position.set(p[0], p[1], p[2]); const k = 1 - i / n; sp.scale.setScalar(1.8 * k + .3); sp.material.opacity = k * .9; } }
}
