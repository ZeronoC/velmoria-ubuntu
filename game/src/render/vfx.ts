import * as THREE from 'three';
import type { Zone } from '../../shared/enemies.ts';
import { ITEMS, SPELLS, type ItemId, type SpellId } from '../../shared/spells.ts';
import type { Engine } from './engine.ts';
import { G, gfx, glowTexture, halo } from './kit.ts';
import { runeCircle } from './textures.ts';

const { sin, cos, PI, random } = Math;
const hot = (c: THREE.ColorRepresentation, k = 1) => new THREE.Color(c).multiplyScalar((gfx.mode === 'tinggi' ? 2 : 1.15) * k);
interface Fx { t: number; life: number; o: THREE.Object3D; up(k: number, t: number, dt: number): void; keepMat?: boolean }

/** Semua efek sesaat. Partikel memakai satu buffer; sisanya objek pendek umur yang dibuang sendiri. */
export class Vfx {
  root = new THREE.Group();
  eng: Engine;
  // Partikel
  n: number; head = 0;
  pos: Float32Array; col: Float32Array; dat: Float32Array; vel: Float32Array; life: Float32Array; max: Float32Array; grav: Float32Array; size: Float32Array;
  pg = new THREE.BufferGeometry(); pm: THREE.ShaderMaterial;
  list: Fx[] = [];
  zones: { m: THREE.Mesh; id: number; t: number; life: number }[] = [];
  lights: { l: THREE.PointLight; k: number }[] = [];
  trail: { m: THREE.Mesh; pts: { p: THREE.Vector3; t: number }[]; c: THREE.Color };
  target: THREE.Mesh;

  constructor(eng: Engine) {
    this.eng = eng; eng.scene.add(this.root);
    const n = (this.n = gfx.mode === 'tinggi' ? 1800 : gfx.mode === 'sedang' ? 1000 : 420);
    this.pos = new Float32Array(n * 3).fill(-999); this.col = new Float32Array(n * 3); this.dat = new Float32Array(n * 2); this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.grav = new Float32Array(n); this.size = new Float32Array(n);
    this.pg.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.pg.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); this.pg.setAttribute('dat', new THREE.BufferAttribute(this.dat, 2));
    this.pm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { m: { value: glowTexture() }, h: { value: 700 } },
      vertexShader: 'attribute vec3 color; attribute vec2 dat; varying vec3 c; varying float a; uniform float h; void main(){ c=color; a=dat.y; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(220.,dat.x*h/max(.2,-q.z)); }',
      fragmentShader: 'uniform sampler2D m; varying vec3 c; varying float a; void main(){ if(a<=0.) discard; float k=texture2D(m,gl_PointCoord).a; gl_FragColor=vec4((c*k+vec3(1.)*pow(k,3.)*.45)*a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    const p = new THREE.Points(this.pg, this.pm); p.frustumCulled = false; this.root.add(p);
    if (gfx.mode !== 'ringan') for (let i = 0; i < 2; i++) { const l = new THREE.PointLight('#fff', 0, 13, 1.7); l.position.y = 1.6; this.root.add(l); this.lights.push({ l, k: 0 }); }
    // Jejak tongkat saat menggambar
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48 * 6), 3)); tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(48 * 6), 3));
    const ix: number[] = []; for (let i = 0; i < 47; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix);
    const tm = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); tm.frustumCulled = false; tm.visible = false; this.root.add(tm);
    this.trail = { m: tm, pts: [], c: new THREE.Color('#fff') };
    this.target = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: hot('#ff5a4a') }, t: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float t; void main(){ float r=length(u), a=atan(u.y,u.x)+t; float s=smoothstep(.03,.0,abs(r-.86))*step(.25,fract(a*4./6.2832)); float q=abs(fract(a*4./6.2832-.125)-.5)*2.; float ar=step(r,.8)*step(.8-q*.0-.22,r)*step(1.-(.8-r)*2.6,1.-(1.-q)*1.2)*.0; gl_FragColor=vec4(c*(s+ar+smoothstep(.09,.0,abs(r-.7))*.18),1.); }',
    })); this.target.rotation.x = -PI / 2; this.target.position.y = 0.07; this.target.visible = false; this.root.add(this.target);
  }
  dispose() { this.clear(); this.root.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); if (m.material && !(m.material as THREE.MeshBasicMaterial).map) (m.material as THREE.Material).dispose(); }); this.root.removeFromParent(); }
  clear() { for (const f of this.list) this.kill(f); this.list = []; for (const z of this.zones) { z.m.removeFromParent(); (z.m.material as THREE.Material).dispose(); } this.zones = []; this.life.fill(0); this.pos.fill(-999); this.trail.pts = []; this.target.visible = false; }
  private kill(f: Fx) { f.o.removeFromParent(); f.o.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh && !(o as THREE.Sprite).isSprite) return; if (m.isMesh) m.geometry.dispose(); (m.material as THREE.Material).dispose(); }); }

  // ---------- Partikel ----------
  p(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: THREE.Color, size: number, life: number, g = 0) {
    const i = this.head; this.head = (i + 1) % this.n; const k = i * 3;
    this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z; this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz; c.toArray(this.col, k); this.life[i] = this.max[i] = life; this.grav[i] = g; this.size[i] = size;
  }
  private q(n: number) { return Math.max(1, Math.round(n * (gfx.mode === 'tinggi' ? 1.3 : gfx.mode === 'sedang' ? 0.8 : 0.4))); }
  burst(x: number, y: number, z: number, color: THREE.ColorRepresentation, n: number, sp: number, size = 0.22, life = 0.6, g = -3, up = 0.3) {
    const c = hot(color); for (let i = this.q(n); i--;) { const a = random() * 6.283, e = random() * 1.8 - 0.6, s = sp * (0.35 + random() * 0.65); this.p(x, y, z, cos(a) * cos(e) * s, (sin(e) + up) * s, sin(a) * cos(e) * s, c, size * (0.6 + random() * 0.8), life * (0.6 + random() * 0.6), g); }
  }
  ringBurst(x: number, z: number, r: number, color: THREE.ColorRepresentation, n: number, up = 1.5, life = 0.9, y = 0.15) {
    const c = hot(color); for (let i = this.q(n); i--;) { const a = random() * 6.283; this.p(x + cos(a) * r, y, z + sin(a) * r, 0, up * (0.5 + random()), 0, c, 0.17 + random() * 0.14, life * (0.6 + random() * 0.6), 0); }
  }
  flash(x: number, y: number, z: number, c: THREE.ColorRepresentation, k: number) { const l = this.lights.sort((a, b) => a.k - b.k)[0]; if (!l) return; l.k = k; l.l.color.set(c); l.l.position.set(x, y, z); }
  /** Percikan halus yang ditinggalkan proyektil. */
  puff(x: number, y: number, z: number, c: THREE.ColorRepresentation, size: number, life = 0.35) { this.p(x + (random() - 0.5) * 0.12, y + (random() - 0.5) * 0.12, z + (random() - 0.5) * 0.12, (random() - 0.5) * 0.6, random() * 0.5, (random() - 0.5) * 0.6, hot(c, 0.8), size, life); }

  // ---------- Objek sesaat ----------
  add(o: THREE.Object3D, life: number, up: Fx['up']) { this.root.add(o); this.list.push({ t: 0, life, o, up }); up(0, 0, 0); return o; }
  private basic(c: THREE.ColorRepresentation, k = 1, map?: THREE.Texture) { return new THREE.MeshBasicMaterial({ color: hot(c, k), ...(map ? { map } : {}), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); }
  wave(x: number, z: number, r: number, c: THREE.ColorRepresentation, life = 0.5, y = 0.08, thick = 0.16) {
    const m = new THREE.Mesh(new THREE.RingGeometry(1 - thick, 1, 56), this.basic(c)); m.rotation.x = -PI / 2; m.position.set(x, y, z);
    this.add(m, life, k => { const e = 1 - (1 - k) ** 3; m.scale.setScalar(Math.max(0.01, r * e)); (m.material as THREE.Material).opacity = 1 - k; });
  }
  glowSprite(x: number, y: number, z: number, c: THREE.ColorRepresentation, size: number, life: number) { const h = halo(hot(c, 0.9), size, 1); h.position.set(x, y, z); this.add(h, life, k => { h.scale.setScalar(size * (0.5 + k * 0.9)); h.material.opacity = (1 - k) ** 1.6; }); }
  rune(x: number, z: number, r: number, c: THREE.ColorRepresentation, life: number, sp = 1.2, follow?: () => [number, number] | null) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.basic(c, 0.9, runeCircle())); m.rotation.x = -PI / 2; m.position.set(x, 0.09, z);
    this.add(m, life, (k, t) => { const f = follow?.(); if (f) { m.position.x = f[0]; m.position.z = f[1]; } m.scale.setScalar(r * Math.min(1, 0.3 + t * 5)); m.rotation.z = t * sp; (m.material as THREE.Material).opacity = Math.min(1, (1 - k) * 4) * 0.95; }); return m;
  }
  boom(x: number, z: number, r: number, c: string) {
    if (r < 1) { this.burst(x, 1.1, z, c, 14, 4.5, 0.17, 0.4, -4); this.glowSprite(x, 1.1, z, c, 1.7, 0.22); this.flash(x, 1.4, z, c, 14); return; }
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: hot(c) }, k: { value: 0 } }, vertexShader: 'varying vec3 n,v; varying vec3 q; uniform float k; void main(){ q=position; vec3 p=position*(1.+.12*sin(position.x*9.+k*14.)*sin(position.z*8.-k*10.)); vec4 w=modelViewMatrix*vec4(p,1.); n=normalize(normalMatrix*normal); v=normalize(-w.xyz); gl_Position=projectionMatrix*w; }', fragmentShader: 'varying vec3 n,v,q; uniform vec3 c; uniform float k; void main(){ float f=pow(1.-abs(dot(n,v)),1.6); float s=.5+.5*sin(q.x*12.+q.y*9.+k*20.)*sin(q.z*11.-k*13.); float a=(f*1.1+s*.35*(1.-k))*(1.-k); gl_FragColor=vec4(mix(c,vec3(1.6,1.4,1.),(1.-k)*.4*s)*a,1.); }' }));
    m.position.set(x, 0.5, z); this.add(m, 0.55, k => { m.scale.setScalar(Math.max(0.01, r * (1 - (1 - k) ** 3))); (m.material as THREE.ShaderMaterial).uniforms.k.value = k; });
    this.wave(x, z, r * 1.25, c, 0.5); this.wave(x, z, r * 0.8, '#ffffff', 0.32, 0.1, 0.08); this.glowSprite(x, 0.9, z, c, r * 2.6, 0.35);
    this.burst(x, 0.6, z, c, 34 + r * 6, r * 2.6, 0.26, 0.8, -5, 0.6); this.burst(x, 0.6, z, '#fff2c8', 12, r * 3.2, 0.13, 0.5, -7, 0.5); this.flash(x, 1.8, z, c, 30 + r * 12);
  }
  /** Zona peringatan serangan musuh: batas tegas, isi memenuhi zona tepat saat serangan mendarat. */
  zone(id: number, z: Zone, ms: number, c: string) {
    const R = z.k === 'line' ? z.len / 2 + 0.5 : z.r + 0.4, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide,
      uniforms: { c: { value: new THREE.Color(c) }, k: { value: 0 }, f: { value: 1 }, S: { value: new THREE.Vector2() }, T: { value: { circle: 0, ring: 1, line: 2, cone: 3 }[z.k] }, A: { value: new THREE.Vector4() } },
      vertexShader: 'varying vec2 u; uniform vec2 S; void main(){ u=position.xy*S; gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*S,0.,1.); }',
      fragmentShader: `varying vec2 u; uniform vec3 c; uniform float k,f; uniform int T; uniform vec4 A;
        void main(){ float d,p; float r=length(u);
          if(T==0){ d=r-A.x; p=r/A.x; } else if(T==1){ d=max(r-A.x,A.y-r); p=(r-A.y)/(A.x-A.y); }
          else if(T==2){ d=max(abs(u.x)-A.x,abs(u.y)-A.y); p=(u.y+A.y)/(2.*A.y); }
          else { float a=abs(atan(u.x,u.y)); d=max(r-A.x,(a-A.y)*r); p=r/A.x; }
          if(d>0.03) discard; float e=smoothstep(-.14,-.03,d); float fill=step(p,k)*.34+smoothstep(.09,0.,abs(p-k))*.5; float h=.13+.05*sin((u.x+u.y)*9.);
          float a=clamp(e*.95+fill+h,0.,.95)*f; gl_FragColor=vec4(mix(c,vec3(1.,.93,.8),e*.35+step(.97,k)*.5),a);
          #include <colorspace_fragment>
        }`,
    }));
    const u = (m.material as THREE.ShaderMaterial).uniforms; m.rotation.x = -PI / 2; m.position.set(z.x, 0.06 + (this.zones.length % 8) * 0.004, z.z);
    if (z.k === 'line') { m.position.x += sin(z.a) * z.len / 2; m.position.z += cos(z.a) * z.len / 2; m.rotation.z = z.a + PI; u.S.value.set(z.w + 0.4, z.len + 0.4); u.A.value.set(z.w / 2, z.len / 2, 0, 0); }
    else { u.S.value.set(R * 2, R * 2); if (z.k === 'cone') { m.rotation.z = z.a + PI; u.A.value.set(z.r, z.half, 0, 0); } else u.A.value.set(z.r, z.k === 'ring' ? z.r0 : 0, 0, 0); }
    this.root.add(m); this.zones.push({ m, id, t: 0, life: ms / 1000 });
  }
  /** Musuh batal menyerang (terikat/mati): hapus zonanya. */
  dropZones(id: number) { for (const z of this.zones) if (z.id === id && z.t < z.life - 0.12) z.t = z.life + 0.05; }

  bolt(ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: string, w = 0.09) {
    const A = new THREE.Vector3(ax, ay, az), B = new THREE.Vector3(bx, by, bz), len = A.distanceTo(B), n = Math.max(5, Math.round(len * 1.7));
    const pts = Array.from({ length: n + 1 }, (_, i) => { const q = A.clone().lerp(B, i / n); if (i && i < n) q.add(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.8)); return q; });
    const pos: number[] = [], ix: number[] = [], cam = this.eng.cam.position;
    pts.forEach((p, i) => { const d = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]), s = d.cross(cam.clone().sub(p)).normalize().multiplyScalar(w * (1 + random() * 0.6)); pos.push(p.x + s.x, p.y + s.y, p.z + s.z, p.x - s.x, p.y - s.y, p.z - s.z); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } if (i % 2) this.burst(p.x, p.y, p.z, c, 2, 1.4, 0.12, 0.35, 0); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, this.basic(c, 1.6));
    this.add(m, 0.28, k => { m.visible = k < 0.25 || random() > 0.35; (m.material as THREE.Material).opacity = 1 - k; });
  }
  /** Pita tebasan pedang/cakar yang menyapu setengah lingkaran. */
  slash(x: number, z: number, yaw: number, r: number, c: string, y = 1.05) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.55, r, 40, 1, PI / 2 - 1.25, 2.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: hot(c, 1.2) }, k: { value: 0 }, r: { value: r } }, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float k,r; void main(){ float a=(atan(u.x,u.y)+1.25)/2.5; float h=k*1.7; float b=smoothstep(h-.75,h,a)*step(a,h); float e=smoothstep(r*.55,r*.95,length(u)); gl_FragColor=vec4(mix(c,vec3(2.),b*e*.5)*b*e*(1.-k),1.); }' }));
    m.rotation.set(-PI / 2, 0, yaw + PI, 'XYZ'); m.position.set(x, y, z); this.add(m, 0.32, k => { (m.material as THREE.ShaderMaterial).uniforms.k.value = k; });
  }
  chains(get: () => [number, number, number] | null, ms: number) {
    const g = new THREE.Group(), mat = this.basic('#b04dff', 1.1); mat.blending = THREE.NormalBlending; mat.color.set('#a63cff').multiplyScalar(gfx.mode === 'tinggi' ? 1.7 : 1);
    for (let j = 0; j < 3; j++) { const r = new THREE.Group(); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, l = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 5, 9), mat.clone()); l.position.set(cos(a), 0, sin(a)); l.rotation.set(i % 2 ? PI / 2 : 0, -a, 0); l.scale.x = 1.5; r.add(l); } r.position.y = 0.45 + j * 0.55; r.rotation.set((j - 1) * 0.35, 0, (j - 1) * 0.25); g.add(r); }
    this.add(g, ms / 1000, (k, t) => { const p = get(); if (p) g.position.set(p[0], 0, p[1]); const R = (p?.[2] ?? 0.8) * (1 + Math.max(0, 0.5 - t * 3)); g.children.forEach((r, i) => { r.rotation.y = t * (i % 2 ? -1.4 : 1.4); r.scale.set(R, 1, R); }); g.visible = k < 0.9 || sin(t * 40) > 0; }); mat.dispose();
  }
  /** Efek saat mantra dirapal. */
  cast(s: SpellId, o: { x: number; z: number; a: number; perfect: boolean; to?: [number, number][]; r?: number; ms?: number; tip: THREE.Vector3; house: string; pos: () => [number, number] | null; hit?: () => [number, number, number] | null }) {
    const c = SPELLS[s].warna, { x, z, tip } = o;
    this.glowSprite(tip.x, tip.y, tip.z, c, 1.5, 0.25); this.burst(tip.x, tip.y, tip.z, c, 10, 3, 0.15, 0.4, 0); this.flash(tip.x, tip.y, tip.z, c, 16);
    if (o.perfect) { this.wave(x, z, 2.6, o.house, 0.5, 0.07); this.rune(x, z, 1.5, o.house, 0.7, 3); this.ringBurst(x, z, 0.9, o.house, 26, 3.2, 0.8); }
    if (s === 'aegis_ward') { this.wave(x, z, 2.2, c, 0.4); this.ringBurst(x, z, 0.9, c, 18, 2.4); }
    if (s === 'umbra_step') { this.burst(x, 1, z, c, 28, 2.6, 0.32, 0.6, 0.6); for (let i = 0; i < 5; i++) this.glowSprite(x + sin(o.a) * i * 1.2, 1, z + cos(o.a) * i * 1.2, c, 1.6, 0.25 + i * 0.06); }
    if (s === 'verdant_bloom') { this.rune(x, z, o.r ?? 4, c, (o.ms ?? 5000) / 1000, 0.5); this.wave(x, z, o.r ?? 4, c, 0.6); const cc = c; let acc = 0; const d = new THREE.Object3D(); this.add(d, (o.ms ?? 5000) / 1000, (_k, _t, dt) => { acc += dt * 26; while (acc > 1) { acc--; const a = random() * 6.283, r = Math.sqrt(random()) * (o.r ?? 4); this.p(x + cos(a) * r, 0.1, z + sin(a) * r, 0, 1.3 + random(), 0, hot(cc), 0.2, 1.1); } }); }
    if (s === 'chrono_pulse') { for (let i = 0; i < 3; i++) setTimeout(() => this.wave(x, z, (o.r ?? 8.5) * (1 - i * 0.18), c, 0.75, 0.1 + i * 0.25, 0.07), i * 90); this.rune(x, z, 3.2, c, 1.1, -4); this.ringBurst(x, z, 3, c, 30, 2); }
    if (s === 'tempest_arc' && o.to) { let [ax, ay, az] = [tip.x, tip.y, tip.z]; o.to.forEach(([bx, bz], i) => { const p = [ax, ay, az] as const; setTimeout(() => { this.bolt(...p, bx, 1.1, bz, c); this.bolt(...p, bx, 1.1, bz, '#ffffff', 0.035); this.boom(bx, bz, 0.8, c); }, i * 70); [ax, ay, az] = [bx, 1.1, bz]; }); }
    if (s === 'umbra_bind' && o.to) { const [bx, bz] = o.to[0]; this.wave(bx, bz, 2.2, c, 0.5); this.rune(bx, bz, 1.7, c, 1.4, -2); this.burst(bx, 1, bz, c, 20, 2, 0.24, 0.6, 1); if (o.hit) this.chains(o.hit, 2700); this.bolt(tip.x, tip.y, tip.z, bx, 1, bz, c, 0.05); }
    if (s === 'astral_nova' && o.to) { const [bx, bz] = o.to[0], T = (o.ms ?? 700) / 1000; this.rune(bx, bz, o.r ?? 6.5, c, T + 0.4, 2.5); const st = halo(hot('#ffd6f6'), 3, 1); this.add(st, T, k => { st.position.set(bx, 17 * (1 - k * k) + 0.6, bz); st.scale.setScalar(1.6 + k * 4); this.puff(bx, st.position.y, bz, c, 0.9, 0.5); }); }
  }
  item(id: ItemId, x: number, z: number, to?: [number, number]) {
    const c = ITEMS[id].warna;
    if (to) { const h = halo(hot(c), 0.9, 1), b = new THREE.Mesh(G.lathe([[0.001, -0.14], [0.1, -0.12], [0.11, 0.02], [0.03, 0.1], [0.03, 0.18]], 8), this.basic(c)); const g = new THREE.Group(); g.add(h, b); this.add(g, 0.45, k => { g.position.set(x + (to[0] - x) * k, 1.3 + sin(k * PI) * 2.1, z + (to[1] - z) * k); g.rotation.x = k * 12; this.puff(g.position.x, g.position.y, g.position.z, c, 0.25); }); setTimeout(() => { this.burst(to[0], 0.9, to[1], c, 34, 3, 0.36, 1, -1.5); this.wave(to[0], to[1], 2, c, 0.5); }, 450); return; }
    this.ringBurst(x, z, 0.6, c, 26, 2.6, 0.9); this.wave(x, z, 1.6, c, 0.45); this.glowSprite(x, 1.1, z, c, 2.4, 0.4); if (id === 'phoenix_tear') this.boom(x, z, 2.4, c);
  }

  // ---------- Jejak tongkat ----------
  draw(on: boolean, p: THREE.Vector3 | null, color: THREE.ColorRepresentation) {
    const t = performance.now() / 1000, T = this.trail; if (on && p) { T.c.copy(hot(color, 1.1)); const l = T.pts[T.pts.length - 1]; if (!l || l.p.distanceTo(p) > 0.025) { T.pts.push({ p: p.clone(), t }); if (T.pts.length > 48) T.pts.shift(); this.puff(p.x, p.y, p.z, color, 0.1, 0.5); } }
    while (T.pts.length && t - T.pts[0].t > 0.55) T.pts.shift();
    T.m.visible = T.pts.length > 1; if (!T.m.visible) return;
    const a = T.m.geometry.attributes.position as THREE.BufferAttribute, c = T.m.geometry.attributes.color as THREE.BufferAttribute, cam = this.eng.cam.position, n = T.pts.length, d = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < 48; i++) { const j = Math.min(i, n - 1), q = T.pts[j].p, k = (1 - (t - T.pts[j].t) / 0.55); d.copy(T.pts[Math.min(n - 1, j + 1)].p).sub(T.pts[Math.max(0, j - 1)].p); d.cross(v.copy(cam).sub(q)).normalize().multiplyScalar(0.05 * k); a.setXYZ(i * 2, q.x + d.x, q.y + d.y, q.z + d.z); a.setXYZ(i * 2 + 1, q.x - d.x, q.y - d.y, q.z - d.z); c.setXYZ(i * 2, T.c.r * k, T.c.g * k, T.c.b * k); c.setXYZ(i * 2 + 1, T.c.r * k, T.c.g * k, T.c.b * k); }
    a.needsUpdate = c.needsUpdate = true;
  }
  aim(x: number, z: number, r: number, t: number) { const m = this.target; m.visible = true; m.position.x = x; m.position.z = z; m.scale.setScalar(r * 1.25 + 0.45); (m.material as THREE.ShaderMaterial).uniforms.t.value = t * 1.1; }

  update(dt: number, t: number) {
    const { pos, vel, life, max, dat, grav, size } = this;
    for (let i = 0; i < this.n; i++) {
      if (life[i] <= 0) { dat[i * 2 + 1] = 0; continue; }
      life[i] -= dt; const k = Math.max(0, life[i] / max[i]), j = i * 3; vel[j + 1] += grav[i] * dt; const f = 1 - dt * 1.6; vel[j] *= f; vel[j + 1] *= f; vel[j + 2] *= f;
      pos[j] += vel[j] * dt; pos[j + 1] = Math.max(0.05, pos[j + 1] + vel[j + 1] * dt); pos[j + 2] += vel[j + 2] * dt; dat[i * 2] = size[i] * (0.35 + 0.65 * k); dat[i * 2 + 1] = Math.min(1, k * 1.8);
    }
    this.pg.attributes.position.needsUpdate = this.pg.attributes.color.needsUpdate = this.pg.attributes.dat.needsUpdate = true;
    this.pm.uniforms.h.value = this.eng.r.domElement.height * 0.95;
    this.list = this.list.filter(f => { f.t += dt; if (f.t >= f.life) { this.kill(f); return false; } f.up(f.t / f.life, f.t, dt); return true; });
    this.zones = this.zones.filter(z => { z.t += dt; const u = (z.m.material as THREE.ShaderMaterial).uniforms; u.k.value = Math.min(1, z.t / z.life); u.f.value = z.t < z.life ? Math.min(1, z.t * 8) : Math.max(0, 1 - (z.t - z.life) * 6); if (z.t > z.life + 0.17) { z.m.removeFromParent(); z.m.geometry.dispose(); (z.m.material as THREE.Material).dispose(); return false; } return true; });
    for (const l of this.lights) { l.k = Math.max(0, l.k - l.k * dt * 7 - dt); l.l.intensity = l.k; }
    void t;
  }
}

const SHIELD = { vertexShader: 'varying vec3 n,v,q; void main(){ q=position; vec4 w=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-w.xyz); gl_Position=projectionMatrix*w; }', fragmentShader: 'varying vec3 n,v,q; uniform vec3 c; uniform float t,a; float hx(vec2 p){ p=abs(p); return max(dot(p,vec2(.5,.866)),p.x);} void main(){ float f=pow(1.-abs(dot(n,v)),2.2); vec2 u=vec2(atan(q.x,q.z)*3.2,q.y*3.4); vec2 r=vec2(1.,1.732),h=r*.5; vec2 A=mod(u,r)-h,B=mod(u-h,r)-h; vec2 g=dot(A,A)<dot(B,B)?A:B; float e=smoothstep(.4,.5,hx(g)); float w=.5+.5*sin(q.y*5.-t*5.); gl_FragColor=vec4(c*(f*1.2+e*(.14+.3*w)+.03)*a,1.); }' };
/** Gelembung perisai Aegis (atau pelindung ramuan). */
export function shieldMesh(c: string) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.08, 26, 18), new THREE.ShaderMaterial({ ...SHIELD, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: hot(c, 0.8) }, t: { value: 0 }, a: { value: 1 } } })); m.position.y = 1; m.visible = false; return m; }

/** Tampilan proyektil. */
export function projectile(kind: string): { o: THREE.Group; c: string; s: number } {
  const o = new THREE.Group(), mk: Record<string, [string, number]> = { lumen_bolt: ['#ffe9a8', 0.24], ignis_flare: ['#ff6b2b', 0.46], 'm:wisp': ['#4fe0b0', 0.3], 'm:grimoire': ['#7ad0ff', 0.28], 'm:arsiparis': ['#a47bff', 0.4], 'm:roh_bara': ['#ff7a22', 0.34], 'm:pengawal_ordo': ['#ff4da6', 0.34], 'm:bayangan_malrik': ['#c64bff', 0.34], 'm:malrik': ['#e040d0', 0.46] };
  const [c, s] = mk[kind] ?? ['#ff5a4d', 0.32];
  const core = new THREE.Mesh(kind === 'lumen_bolt' ? G.gem(s * 0.8) : new THREE.SphereGeometry(s * 0.55, 10, 8), new THREE.MeshBasicMaterial({ color: hot('#fff6e0', 1.1) })); if (kind === 'lumen_bolt') core.scale.set(0.55, 0.55, 2.2);
  o.add(core, halo(hot(c, 0.9), s * 4.6, 0.95)); return { o, c, s };
}
/** Botol ramuan yang jatuh di lantai. */
export function dropMesh(id: ItemId) {
  const c = ITEMS[id].warna, g = new THREE.Group(), b = new THREE.Group();
  b.add(new THREE.Mesh(G.lathe([[0.001, -0.18], [0.13, -0.15], [0.15, 0], [0.05, 0.12], [0.05, 0.22]], 12), new THREE.MeshBasicMaterial({ color: hot(c, 0.75) })), new THREE.Mesh(G.cyl(0.06, 0.05, 0.08, 8), new THREE.MeshBasicMaterial({ color: '#8a5a34' }))); b.children[1].position.y = 0.25;
  b.position.y = 0.7; const h = halo(hot(c, 0.7), 1.5, 0.7); h.position.y = 0.7; const r = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.46, 30), new THREE.MeshBasicMaterial({ color: hot(c), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); r.rotation.x = -PI / 2; r.position.y = 0.06; g.add(b, h, r);
  return { g, spin(t: number) { b.rotation.y = t * 2; b.position.y = 0.7 + sin(t * 2.4) * 0.09; } };
}
let blobT: THREE.Texture | null = null;
/** Bayangan bulat murah untuk mode Ringan. */
export function blob(r: number) {
  if (!blobT) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); blobT = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.6, r * 2.6), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.position.y = 0.04; m.renderOrder = 1; return m;
}
