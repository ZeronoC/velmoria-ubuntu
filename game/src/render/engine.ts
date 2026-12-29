import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { GfxMode, HouseId } from '../../shared/data.ts';
import type { MapId } from '../../shared/maps.ts';
import { gfx } from './kit.ts';
import { buildMap, CUT, type MapScene } from './maps3d.ts';

const DPR: Record<GfxMode, number> = { ringan: 1, sedang: 1.5, tinggi: 2 };
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Renderer, langit, cahaya, pantulan lantai, bloom, dan kamera orang ketiga. */
export class Engine {
  r: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(56, 1, 0.12, 220);
  map: MapScene | null = null;
  mapKey = '';
  sun = new THREE.DirectionalLight('#fff', 2);
  hemi = new THREE.HemisphereLight('#fff', '#444', 1);
  sky: THREE.Mesh; skyU: Record<string, THREE.IUniform>;
  composer: EffectComposer | null = null; bloom: UnrealBloomPass | null = null;
  mirrorRT: THREE.WebGLRenderTarget | null = null; mirrorCam = new THREE.PerspectiveCamera();
  mirrorU = { tMir: { value: null as THREE.Texture | null }, uMat: { value: new THREE.Matrix4() }, uK: { value: 0 } };
  envRT: THREE.WebGLRenderTarget | null = null;
  // Kamera orbit
  yaw = Math.PI; pitch = 0.32; dist = 7.6; curDist = 7.6; focus = new THREE.Vector3(0, 1.35, 0); shake = 0; kick = 0; side = 0; lift = 0;
  /** Benda di depan kamera jadi tembus pandang, kecuali saat adegan percakapan. */
  tembus = true; scale = 1; slow = 0; fast = 0; w = 1; h = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.NeutralToneMapping;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, f: { value: new THREE.Color() }, s: { value: 0 }, t: { value: 0 }, gd: { value: new THREE.Vector3(0, 1, 0) }, gc: { value: new THREE.Color(0, 0, 0) }, gs: { value: 0.2 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
      fragmentShader: `varying vec3 d; uniform vec3 a,b,f,gd,gc; uniform float s,t,gs;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
        void main(){ vec3 q=normalize(d); float y=q.y; vec3 c=mix(b,a,smoothstep(.02,.75,y)); c=mix(f,c,smoothstep(-.08,.2,y));
          vec2 u=q.xz/(abs(y)+.28); float cl=n(u*2.2+t*.012)*.5+n(u*4.7-t*.01)*.3+n(u*9.5)*.2; c=mix(c,mix(c,b*1.15+.05,.75),smoothstep(.5,.82,cl)*smoothstep(.02,.3,y)*.7);
          vec2 g=vec2(atan(q.x,q.z)*38.,asin(q.y)*38.); vec2 id=floor(g); float r=h(id); vec2 o=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.7; float st=step(.86,r)*smoothstep(.13,.0,length(o*vec2(cos(asin(q.y)),1.)))*(.6+.4*sin(t*2.+r*90.)); c+=st*s*smoothstep(.02,.3,y)*1.3;
          float k=max(0.,dot(q,normalize(gd))); c+=gc*(pow(k,6./gs)*.9+pow(k,60./gs)*1.2);
          gl_FragColor=vec4(c,1.); #include <tonemapping_fragment>
          #include <colorspace_fragment> }`.replace('; #include', ';\n#include'),
    }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -10;
    this.scene.add(this.sky, this.sun, this.sun.target, this.hemi);
    this.resize();
  }

  setMode(m: GfxMode) {
    gfx.mode = m; this.scale = 1;
    this.r.shadowMap.enabled = m !== 'ringan'; this.sun.castShadow = m !== 'ringan';
    const S = m === 'tinggi' ? 2048 : 1024, sh = this.sun.shadow;
    sh.map?.dispose(); sh.map = null; sh.mapSize.set(S, S); const R = m === 'tinggi' ? 19 : 16;
    Object.assign(sh.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 75 }); sh.camera.updateProjectionMatrix(); sh.bias = -0.0004; sh.normalBias = 0.035; sh.radius = 3;
    this.composer?.dispose(); this.mirrorRT?.dispose(); this.composer = null; this.mirrorRT = null; this.bloom = null;
    if (m === 'tinggi') {
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(this.r, rt);
      this.composer.addPass(new RenderPass(this.scene, this.cam));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.26, 0.45, 1.75);
      this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
      this.mirrorRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    }
    this.mapKey = '';
    this.resize();
  }

  setMap(id: MapId, theme: HouseId, winner: HouseId | null) {
    const key = [id, id === '06_common_room' ? theme : '', winner, gfx.mode].join();
    if (key === this.mapKey) return;
    this.mapKey = key;
    this.map?.dispose(); this.envRT?.dispose(); this.envRT = null;
    const m = (this.map = buildMap(id, theme, winner)), e = m.env, u = this.skyU;
    this.scene.add(m.group);
    this.scene.fog = new THREE.FogExp2(e.fog, e.fogD);
    u.a.value.set(e.sky[0]); u.b.value.set(e.sky[1]); u.f.value.set(e.fog); u.s.value = e.stars;
    if (e.glowSky) { u.gd.value.set(...e.glowSky.dir); u.gc.value.set(e.glowSky.color); u.gs.value = e.glowSky.size; } else u.gc.value.setRGB(0, 0, 0);
    this.sun.color.set(e.sun); this.sun.intensity = e.sunI; this.hemi.color.set(e.hemi[0]); this.hemi.groundColor.set(e.hemi[1]);
    this.hemi.intensity = e.hemi[2] * (gfx.mode === 'ringan' ? 1.7 : 0.95);
    this.r.toneMappingExposure = e.exposure;
    if (gfx.mode === 'tinggi') for (const f of m.mirrors) this.mirrorMat(f.material as THREE.MeshStandardMaterial, m.mirrorK);
    // Pantulan lingkungan diambil sekali dari map itu sendiri. Cermin lantai dikosongkan dulu: isinya masih milik map sebelumnya.
    this.scene.environment = null; this.mirrorU.tMir.value = null; this.mirrorU.uMat.value.identity();
    if (gfx.mode !== 'ringan') {
      m.update(0, 0, this.cam.position);
      const g = new THREE.PMREMGenerator(this.r), tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping;
      this.envRT = g.fromScene(this.scene, 0.02, 0.3, 200, { size: 256, position: new THREE.Vector3(0, 3, 5) } as never); g.dispose(); this.r.toneMapping = tm;
      this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = e.envI;
    }
  }

  private mirrorMat(m: THREE.MeshStandardMaterial, k: number) {
    this.mirrorU.uK.value = k; const U = this.mirrorU;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'uniform mat4 uMat; varying vec4 vMir;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vMir = uMat * modelMatrix * vec4(position, 1.0);');
      s.fragmentShader = 'uniform sampler2D tMir; uniform float uK; varying vec4 vMir;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 mu = vMir.xy / vMir.w + (normal - nonPerturbedNormal).xy * 0.035; float mr = roughnessFactor * 0.012 + 0.0008;
        vec3 mc = texture2D(tMir, mu).rgb * 0.3; for (int i = 0; i < 4; i++) { float an = float(i) * 1.571 + 0.6; mc += texture2D(tMir, mu + vec2(cos(an), sin(an)) * mr).rgb * 0.175; }
        mc = clamp(mc, vec3(0.0), vec3(24.0));
        float mf = pow(1.0 - saturate(dot(nonPerturbedNormal, normalize(vViewPosition))), 2.6);
        outgoingLight = mix(outgoingLight, mc, clamp(uK * (0.13 + 0.62 * mf) * smoothstep(0.95, 0.12, roughnessFactor), 0.0, 0.85));
        #include <opaque_fragment>`);
    };
    m.needsUpdate = true;
  }

  resize(w = innerWidth, h = innerHeight) {
    this.w = w; this.h = h;
    this.cam.aspect = w / h; this.cam.fov = w < h ? 68 : 54; this.cam.updateProjectionMatrix();
    this.applySize();
  }
  private applySize() {
    const pr = Math.min(devicePixelRatio || 1, DPR[gfx.mode]) * this.scale;
    this.r.setPixelRatio(pr); this.r.setSize(this.w, this.h, false);
    if (this.composer) { this.composer.setPixelRatio(pr); this.composer.setSize(this.w, this.h); }
    this.mirrorRT?.setSize(Math.round(this.w * pr * 0.5), Math.round(this.h * pr * 0.5));
  }
  /** Turunkan resolusi pelan-pelan kalau perangkat kewalahan. */
  private avg = 1 / 60; private before = 0; private hold = 0;
  adapt(dt: number) {
    if (document.hidden || dt > 0.12) return;
    this.avg += (dt - this.avg) * 0.05; if (this.hold > 0) { this.hold -= dt; return; }
    if (dt > 1 / 38) { this.slow += dt; this.fast = 0; } else { this.slow = Math.max(0, this.slow - dt * 0.5); if (dt < 1 / 55) this.fast += dt; else this.fast = 0; }
    // Penurunan terakhir tidak mempercepat apa pun: FPS dibatasi browser, bukan kartu grafis.
    if (this.slow > 1.6 && this.before && this.avg > this.before * 0.93) { this.scale = Math.min(1, this.scale + 0.15); this.before = this.slow = 0; this.hold = 45; this.applySize(); }
    else if (this.slow > 1.6 && this.scale > 0.55) { this.before = this.avg; this.scale = Math.max(0.55, this.scale - 0.15); this.slow = 0; this.applySize(); }
    else if (this.fast > 20 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.1); this.fast = 0; this.applySize(); }
  }

  /** Posisikan kamera di belakang titik fokus, tanpa menembus dinding. */
  follow(x: number, z: number, dt: number, snap = false) {
    const f = this.focus, k = snap ? 1e3 : 14;
    f.x = damp(f.x, x, k, dt); f.z = damp(f.z, z, k, dt); f.y = 1.35;
    const cp = Math.cos(this.pitch), dx = -Math.sin(this.yaw) * cp, dz = -Math.cos(this.yaw) * cp, dy = Math.sin(this.pitch);
    let d = this.dist; const c = this.map?.env.cam;
    if (c && 'r' in c) { const b = f.x * dx + f.z * dz, a = dx * dx + dz * dz, q = b * b - a * (f.x * f.x + f.z * f.z - c.r * c.r); if (a > 1e-4 && q > 0) d = Math.min(d, (-b + Math.sqrt(q)) / a); }
    else if (c) { if (Math.abs(dx) > 1e-3) d = Math.min(d, (Math.sign(dx) * c.hx - f.x) / dx); if (Math.abs(dz) > 1e-3) d = Math.min(d, (Math.sign(dz) * c.hz - f.z) / dz); }
    d = Math.max(1.6, d);
    this.curDist = snap || d < this.curDist ? damp(this.curDist, d, snap ? 1e3 : 18, dt) : damp(this.curDist, d, 5, dt);
    this.shake = Math.max(0, this.shake - dt * 2.2); this.kick = damp(this.kick, 0, 6, dt);
    const s = this.shake * this.shake * 0.35, t = performance.now() / 1000;
    this.cam.position.set(f.x + dx * this.curDist + Math.sin(t * 61) * s, Math.max(0.35, f.y + dy * this.curDist + (this.dist - this.curDist) * 0.12 + Math.sin(t * 53) * s), f.z + dz * this.curDist + Math.cos(t * 47) * s);
    this.cam.lookAt(f.x, f.y + 0.25 + this.lift, f.z);
    if (this.side) this.cam.translateX(this.side);
    const fov = (this.w < this.h ? 68 : 54) + this.kick * 9;
    if (Math.abs(fov - this.cam.fov) > 0.02) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
  }

  render(dt: number, t: number) {
    this.skyU.t.value = t;
    const f = this.focus, e = this.map?.env;
    if (e) { // bayangan mengikuti pemain, dikunci ke kisi texel supaya tidak bergetar
      const q = 0.5, x = Math.round(f.x / q) * q, z = Math.round(f.z / q) * q, d = new THREE.Vector3(...e.sunDir).normalize().multiplyScalar(36);
      this.sun.target.position.set(x, 0, z); this.sun.position.set(x + d.x, d.y, z + d.z);
    }
    this.map?.update(dt, t, this.cam.position);
    this.cam.updateMatrixWorld();
    CUT.value.set(f.x, 1, f.z).applyMatrix4(this.cam.matrixWorldInverse); if (!this.tembus) CUT.value.z = 1e4;
    if (this.mirrorRT && this.map?.mirrors.length) this.mirror(this.map.mirrorY);
    if (this.composer) this.composer.render(dt); else this.r.render(this.scene, this.cam);
  }

  private mirror(y: number) {
    const v = this.mirrorCam, c = this.cam, m = this.map!;
    v.fov = c.fov; v.aspect = c.aspect; v.near = c.near; v.far = 90;
    // Kamera dicerminkan terhadap bidang y
    const p = c.position, dir = new THREE.Vector3(0, 0, -1).transformDirection(c.matrixWorld);
    v.position.set(p.x, 2 * y - p.y, p.z); v.up.set(0, -1, 0); v.lookAt(p.x + dir.x, 2 * y - p.y - dir.y, p.z + dir.z);
    v.updateMatrixWorld(); v.projectionMatrix.copy(c.projectionMatrix);
    this.mirrorU.uMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // Bidang dekat miring: buang benda di bawah lantai
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y - 0.01)).applyMatrix4(v.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = v.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q));
    P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w;
    const z = CUT.value.z; CUT.value.z = 1e4; const su = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
    this.mirrorU.tMir.value = null; m.mirrors.forEach(q => (q.visible = false));
    this.r.setRenderTarget(this.mirrorRT); this.r.clear(); this.r.render(this.scene, v); this.r.setRenderTarget(null);
    m.mirrors.forEach(q => (q.visible = true)); this.mirrorU.tMir.value = this.mirrorRT!.texture;
    this.r.shadowMap.autoUpdate = su; CUT.value.z = z;
  }
}

/** Saran mode grafik awal dari kemampuan perangkat. */
export function suggestMode(): GfxMode {
  const n = navigator as Navigator & { deviceMemory?: number }, touch = matchMedia('(pointer: coarse)').matches, mem = n.deviceMemory ?? 8, cores = n.hardwareConcurrency ?? 4;
  let gpu = '';
  try { const g = document.createElement('canvas').getContext('webgl2')!, x = g.getExtension('WEBGL_debug_renderer_info'); gpu = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { return 'ringan'; }
  if (/swiftshader|llvmpipe|basic render|software/i.test(gpu) || mem <= 3 || cores <= 3) return 'ringan';
  if (touch) return /Adreno \(TM\) [78]|Apple GPU|Mali-G7[1-9][05]?|Mali-G[67]\d\d|Immortalis/i.test(gpu) && cores >= 6 ? 'sedang' : 'ringan';
  if (/Intel(?!.*Arc)|UHD|Iris|Radeon\(TM\) Graphics|Vega/i.test(gpu)) return 'sedang';
  return 'tinggi';
}
