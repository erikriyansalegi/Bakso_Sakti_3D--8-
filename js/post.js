/* post.js - pipeline pascaproses: ScenePass (RT + depth) -> DOF+SSAO kustom -> NaN-clean -> Bloom -> NaN-clean -> OutputPass -> Grade/vignette/grain -> FXAA.
   Semua smoothstep memakai edge0 < edge1. Bila gagal dibuat, main.js jatuh ke render langsung. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
const NAN_SHADER = { uniforms: { tDiffuse: { value: null } }, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); bool bad=any(isnan(c))||any(isinf(c)); if(bad) c=vec4(0.,0.,0.,1.); c.rgb=clamp(c.rgb,0.,48.); c.a=1.; gl_FragColor=c; }` };
const GRADE = { uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: .32 }, uGrain: { value: .035 }, uSat: { value: 1.06 }, uFade: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: NAN_SHADER.vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime,uVig,uGrain,uSat,uFade; uniform vec3 uTint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec4 c=texture2D(tDiffuse,vUv); float l=dot(c.rgb,vec3(.299,.587,.114)); c.rgb=mix(vec3(l),c.rgb,uSat)*uTint;
      vec2 q=vUv-.5; float v=1.-smoothstep(.25,.85,length(q*vec2(1.1,1.))); c.rgb*=mix(1.-uVig,1.,v);
      c.rgb+=(h(vUv*1000.+fract(uTime)*37.)-.5)*uGrain; c.rgb*=uFade; gl_FragColor=vec4(clamp(c.rgb,0.,1.),1.); }` };
/* DOF + SSAO dalam satu shader di atas RT hasil render adegan */
const DOFAO = { uniforms: { tColor: { value: null }, tDepth: { value: null }, uNear: { value: .1 }, uFar: { value: 700 }, uFocus: { value: 8 }, uAp: { value: 0 }, uAO: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) }, uProj: { value: 1 } },
  vertexShader: NAN_SHADER.vertexShader,
  fragmentShader: `uniform sampler2D tColor,tDepth; uniform float uNear,uFar,uFocus,uAp,uAO,uProj; uniform vec2 uRes; varying vec2 vUv;
    float lin(float d){ float z=d*2.-1.; return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear)); }
    float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
    void main(){ float d=texture2D(tDepth,vUv).x; float z=lin(d); vec3 col=texture2D(tColor,vUv).rgb;
      float coc=clamp(abs(z-uFocus)/max(uFocus,.5)*uAp,0.,1.)*(d<.9999?1.:0.); float rad=coc*7.; float rot=hash(vUv*uRes)*6.2832;
      vec3 acc=col; float wsum=1.;
      if(rad>.5){ for(int i=0;i<12;i++){ float a=rot+float(i)*2.39996; float r=sqrt((float(i)+.5)/12.)*rad; vec2 o=vec2(cos(a),sin(a))*r/uRes; float zs=lin(texture2D(tDepth,vUv+o).x); float w=(zs>z-.5||abs(zs-uFocus)>abs(z-uFocus)*.6)?1.:.2; acc+=texture2D(tColor,vUv+o).rgb*w; wsum+=w; } col=acc/wsum; }
      float ao=1.;
      if(uAO>0.&&d<.9999){ float occ=0.; float R=clamp(.9/max(z,.5),.004,.03); for(int i=0;i<8;i++){ float a=rot+float(i)*.7854; float r=R*(.35+.65*fract(float(i)*.618+rot)); vec2 o=vec2(cos(a),sin(a))*r*vec2(1.,uRes.x/uRes.y); float zs=lin(texture2D(tDepth,vUv+o).x); float dz=z-zs; occ+=step(.05,dz)*(1.-smoothstep(.5,2.5,dz)); } ao=1.-clamp(occ/8.*1.15,0.,.6)*uAO; }
      gl_FragColor=vec4(col*ao,1.); }` };
class ScenePass extends Pass {
  constructor(scene, camera, w, h) { super(); this.scene = scene; this.camera = camera; this.needsSwap = true; this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 0 }); this.rt.depthTexture = new THREE.DepthTexture(w, h); this.rt.depthTexture.type = THREE.UnsignedIntType;
    this.mat = new THREE.ShaderMaterial(DOFAO); this.mat.uniforms = THREE.UniformsUtils.clone(DOFAO.uniforms); this.fsq = new FullScreenQuad(this.mat); this.mat.depthTest = false; this.mat.depthWrite = false; }
  setSize(w, h) { this.rt.setSize(w, h); this.mat.uniforms.uRes.value.set(w, h); }
  render(renderer, writeBuffer) { const old = renderer.getRenderTarget(); renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(this.scene, this.camera); const u = this.mat.uniforms; u.tColor.value = this.rt.texture; u.tDepth.value = this.rt.depthTexture; u.uNear.value = this.camera.near; u.uFar.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.fsq.render(renderer); renderer.setRenderTarget(old); }
}
export class Post {
  constructor(renderer, scene, camera, o = {}) { const sz = renderer.getSize(new THREE.Vector2()); const pr = renderer.getPixelRatio(); this.renderer = renderer; this.pr = pr;
    const rt = new THREE.WebGLRenderTarget(sz.x * pr, sz.y * pr, { type: THREE.HalfFloatType });
    this.composer = new EffectComposer(renderer, rt); this.composer.setPixelRatio(pr); this.composer.setSize(sz.x, sz.y);
    this.scenePass = new ScenePass(scene, camera, sz.x * pr, sz.y * pr); this.composer.addPass(this.scenePass);
    this.nan1 = new ShaderPass(NAN_SHADER); this.composer.addPass(this.nan1);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(sz.x, sz.y), .4, .55, .9); this.composer.addPass(this.bloom);
    this.nan2 = new ShaderPass(NAN_SHADER); this.composer.addPass(this.nan2);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GRADE); this.composer.addPass(this.grade);
    this.fxaa = new ShaderPass(FXAAShader); this.fxaa.uniforms.resolution.value.set(1 / (sz.x * pr), 1 / (sz.y * pr)); this.composer.addPass(this.fxaa);
    this.scenePass.mat.uniforms.uAO.value = o.ao === false ? 0 : 1; this.dofOn = o.dof !== false; this.setSize(sz.x, sz.y); }
  setSize(w, h) { this.composer.setPixelRatio(this.pr); this.composer.setSize(w, h); this.scenePass.setSize(w * this.pr, h * this.pr); this.fxaa.uniforms.resolution.value.set(1 / (w * this.pr), 1 / (h * this.pr)); this.bloom.resolution.set(w, h); }
  render(p) { const u = this.scenePass.mat.uniforms; u.uFocus.value = Math.max(.5, p.focus || 8); u.uAp.value = this.dofOn ? (p.dof || 0) * 2.2 : 0; this.bloom.strength = p.bloom == null ? .4 : p.bloom; this.grade.uniforms.uTime.value = p.time || 0; this.grade.uniforms.uFade.value = p.fade == null ? 1 : p.fade; if (p.tint) this.grade.uniforms.uTint.value.set(...p.tint); this.composer.render(); }
}
