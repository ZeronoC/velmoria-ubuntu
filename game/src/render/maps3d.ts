import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { HOUSES, HOUSE_IDS, type HouseId } from '../../shared/data.ts';
import { DOORS, LANTERNS, MENTOR_POS, PILLARS_AULA, PILLARS_BARA, PILLARS_DUEL, PILLARS_GERHANA, POOL, PRACTICE, TABLES, TREES, type MapId } from '../../shared/maps.ts';
import { HOUSE_ICON } from '../icons.ts';
import { G, gfx, glowTexture, halo, lock, rng, shade, toonRamp } from './kit.ts';
import { permadaniBulat, permadaniLajur } from './permadani.ts';
import { runeCircle, stainedGlass, tex, type TexKind } from './textures.ts';

type V3 = [number, number, number];
export interface MapEnv {
  sky: [string, string]; fog: string; fogD: number; hemi: [string, string, number]; sun: string; sunI: number; sunDir: V3; exposure: number; envI: number;
  cam: { hx: number; hz: number } | { r: number } | null; stars: number; glowSky?: { dir: V3; color: string; size: number };
}
export interface DoorAnim { house: HouseId; x: number; z: number; l: THREE.Object3D; r: THREE.Object3D; k: number; glow: THREE.Mesh }
export interface MapScene {
  group: THREE.Group; env: MapEnv; doors: DoorAnim[]; mirrors: THREE.Mesh[]; mirrorY: number; mirrorK: number;
  update(dt: number, t: number, cam: THREE.Vector3): void; dispose(): void;
}
const { PI, sin, cos } = Math;

/** Posisi pemain di ruang kamera: benda statis yang menutupi pemain dibuat tembus pandang berpola. */
export const CUT = { value: new THREE.Vector3(0, 0, 1e4) };
function cutaway<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = s => {
    s.uniforms.uCut = CUT;
    s.fragmentShader = 'uniform vec3 uCut;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uCut.z < 0.0) { vec3 fv = -vViewPosition; float ct = dot(fv, uCut) / dot(uCut, uCut); float cd = length(fv - uCut * ct) / (0.25 + 1.15 * ct);
        if (ct > 0.0 && ct < 0.9 && cd < 1.0 && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) > smoothstep(0.45, 1.0, cd)) discard; }`);
  };
  return m;
}

/** Kumpulkan geometri statis per bahan; UV diproyeksikan dari posisi dunia supaya kerapatan tekstur seragam. */
class Builder {
  root = new THREE.Group();
  buckets = new Map<string, { mat: THREE.Material; uv: number; list: THREE.BufferGeometry[]; shadow: boolean }>();
  anim: ((dt: number, t: number, cam: THREE.Vector3) => void)[] = [];
  lights: { p: V3; c: string; i: number; d: number }[] = [];
  cards: { p: V3; n: V3; s: number; c: string }[] = [];
  kain = new Map<string, THREE.Texture>();
  flames: { o: THREE.Object3D; h: THREE.Sprite; s: number; ph: number }[] = [];
  mats: THREE.Material[] = [];

  own<T extends THREE.Material>(m: T): T { this.mats.push(m); return m; }
  bucket(key: string, uv: number, shadow: boolean, mk: () => THREE.Material) {
    let b = this.buckets.get(key);
    if (!b) { b = { mat: this.own(mk()), uv, list: [], shadow }; this.buckets.set(key, b); }
    return b;
  }
  /** Bahan bertekstur. uv = meter per ulangan. */
  T(kind: TexKind, tint = '#ffffff', uv = 3, metal = 0) {
    return this.bucket(kind + tint + metal + uv, uv, true, () => cutaway(new THREE.MeshStandardMaterial({ ...tex(kind), color: tint, metalness: metal, roughness: gfx.mode === 'ringan' ? 0.75 : 1 })));
  }
  C(color: string, rough = 0.7, metal = 0) { return this.bucket('c' + color + rough + metal, 0, true, () => cutaway(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }))); }
  get gold() { return this.C('#d8a83c', 0.3, 0.85); }
  L(color: string, k = 1) { return this.bucket('g' + color + k, 0, false, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar((gfx.mode === 'tinggi' ? 2.2 : 1.25) * k) })); }

  add(b: ReturnType<Builder['bucket']>, geo: THREE.BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 | number = 1, parent?: THREE.Matrix4) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
    if (parent) m.premultiply(parent);
    g.applyMatrix4(m);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (b.uv) boxUV(g, b.uv);
    b.list.push(g); geo.dispose();
    return this;
  }
  mesh(geo: THREE.BufferGeometry, mat: THREE.Material, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], parent: THREE.Object3D = this.root) {
    const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); parent.add(m); return m;
  }
  /** Botol ramuan: cairan, kaca, dan gabus. Bentuknya sama dengan ikon: 0 bulat, 1 kerucut, 2 kotak, 3 tetes. */
  botol(p: V3, c: string, jenis = 0, s = 1) {
    const B: [number, number][] = [
      [[0.001, 0], [0.085, 0.004], [0.13, 0.05], [0.142, 0.11], [0.12, 0.175], [0.058, 0.225], [0.042, 0.25], [0.04, 0.33], [0.058, 0.335], [0.058, 0.358], [0.036, 0.36]],
      [[0.001, 0], [0.145, 0.004], [0.152, 0.028], [0.066, 0.23], [0.044, 0.265], [0.042, 0.345], [0.06, 0.35], [0.06, 0.373], [0.038, 0.375]],
      [[0.001, 0], [0.125, 0.004], [0.14, 0.02], [0.14, 0.2], [0.075, 0.25], [0.05, 0.262], [0.05, 0.33], [0.07, 0.335], [0.07, 0.358], [0.045, 0.36]],
      [[0.001, 0], [0.06, 0.006], [0.112, 0.075], [0.108, 0.14], [0.055, 0.26], [0.032, 0.35], [0.046, 0.355], [0.046, 0.375], [0.028, 0.377]],
    ][jenis % 4] as [number, number][], n = jenis % 4 === 2 ? 4 : 16, top = B[B.length - 1][1], hi = top * [0.46, 0.4, 0.5, 0.5][jenis % 4], ke = B.findIndex(q => q[1] > hi), [x0, y0] = B[ke - 1], [x1, y1] = B[ke], isi = [...B.slice(0, ke), [x0 + ((x1 - x0) * (hi - y0)) / (y1 - y0), hi]].map(([x, y]) => [x * 0.88, y + 0.006]), l = isi[isi.length - 1], a: V3 = [0, jenis % 4 === 2 ? PI / 4 : 0, 0];
    this.add(this.bucket('cairan' + c, 0, false, () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.38, roughness: 0.25 })), G.lathe([...isi, [0.001, l[1] + 0.002]] as [number, number][], n), p, a, s);
    this.add(this.bucket('kacabotol', 0, false, () => new THREE.MeshStandardMaterial({ color: '#dcebf5', transparent: true, opacity: 0.36, roughness: 0.08, metalness: 0.1, envMapIntensity: 2.4, depthWrite: false })), G.lathe(B, n), p, a, s);
    return this.add(this.C('#8a5f38', 0.95), G.cyl(0.04, 0.034, 0.075, 10), [p[0], p[1] + (top + 0.018) * s, p[2]], [0, 0, 0], s).add(this.gold, G.ring(jenis % 4 === 2 ? 0.05 : 0.044, 0.007, 14), [p[0], p[1] + (top - 0.05) * s, p[2]], [PI / 2, 0, 0], s);
  }
  /** Kelompok bergerak yang isinya tetap digabung. */
  part(p: V3, fn: (b: Builder) => void): THREE.Group {
    const sub = new Builder(); fn(sub); sub.bake(); sub.root.position.set(...p); this.root.add(sub.root); this.mats.push(...sub.mats); this.anim.push(...sub.anim); return sub.root;
  }
  bake() {
    if (this.cards.length) leafCards(this);
    for (const b of this.buckets.values()) {
      if (!b.list.length) continue;
      const m = new THREE.Mesh(mergeGeometries(b.list)!, b.mat); b.list.forEach(g => g.dispose());
      m.castShadow = b.shadow && gfx.mode !== 'ringan'; m.receiveShadow = b.shadow; this.root.add(m);
    }
    this.buckets.clear();
  }

  // ---------- Komponen arsitektur ----------
  flame(p: V3, c = '#ffa23c', s = 1, light = true) {
    const o = new THREE.Group(); o.position.set(...p);
    const g = G.lathe([[0.001, -0.1], [0.085, 0], [0.075, 0.12], [0.03, 0.28], [0.001, 0.42]], 8);
    const m1 = this.own(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(gfx.mode === 'tinggi' ? 2.6 : 1.3), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    o.add(new THREE.Mesh(g, m1)); const g2 = new THREE.Mesh(g.clone(), this.own(new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2c0').multiplyScalar(1.5) }))); g2.scale.setScalar(0.5); o.add(g2);
    const h = halo(c, 1.9 * s, 0.55); h.position.y = 0.12; o.add(h); o.scale.setScalar(s); this.root.add(o);
    this.flames.push({ o, h, s, ph: p[0] * 3 + p[2] * 7 });
    if (light) this.lights.push({ p: [p[0], p[1] + 0.3, p[2]], c, i: 26 * s, d: 13 });
  }
  torch(x: number, y: number, z: number, ry: number, c = '#ffa23c') {
    const k = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    this.add(this.gold, G.lathe([[0.001, -0.5], [0.05, -0.42], [0.04, -0.1], [0.13, 0.04], [0.16, 0.14], [0.12, 0.16]], 10), [0, 0, 0.35], [0, 0, 0], 1, k).add(this.gold, G.box(0.07, 0.07, 0.4), [0, -0.25, 0.17], [0.4, 0, 0], 1, k);
    this.flame([x + sin(ry) * 0.35, y + 0.22, z + cos(ry) * 0.35], c, 1);
  }
  /** Kolom gotik berumpun dengan umpak & kepala berukir. */
  column(x: number, z: number, h: number, r: number, stone = this.T('bata', '#d9cdb8', 2.6), trim = this.gold) {
    this.add(stone, G.box(r * 3, 0.35, r * 3), [x, 0.17, z]).add(stone, G.lathe([[r * 1.45, 0.35], [r * 1.45, 0.5], [r * 1.2, 0.62], [r * 1.28, 0.78], [r * 0.9, 0.95]], 20), [x, 0, z]);
    this.add(stone, G.cyl(r * 0.8, r * 0.85, h - 1.6, 14), [x, h / 2, z]);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; this.add(stone, G.cyl(r * 0.2, r * 0.2, h - 1.6, 6), [x + cos(a) * r * 0.82, h / 2, z + sin(a) * r * 0.82]); }
    this.add(stone, G.lathe([[r * 0.95, h - 1.1], [r * 1.02, h - 0.9], [r * 1.1, h - 0.55], [r * 1.5, h - 0.22], [r * 1.5, h]], 16), [x, 0, z]);
    this.add(trim, G.ring(r * 1.05, 0.05, 26), [x, h - 1, z], [PI / 2, 0, 0]).add(trim, G.ring(r * 1.05, 0.045, 26), [x, 1.05, z], [PI / 2, 0, 0]).add(trim, G.ring(r * 1.05, 0.035, 26), [x, h * 0.45, z], [PI / 2, 0, 0]);
  }
  /** Rusuk lengkung runcing antar dua titik. */
  rib(a: V3, b: V3, rise: number, t = 0.16, stone = this.T('bata', '#d9cdb8', 2.6)) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), M = A.clone().add(B).multiplyScalar(0.5); M.y += rise;
    for (const [p, q] of [[A, M], [B, M]]) { const c = p.clone().lerp(q, 0.35); c.y = p.y + (q.y - p.y) * 0.82; this.add(stone, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p, c, q), 10, t, 6)); }
    this.add(this.gold, G.ball(t * 1.7, 8, 6), [M.x, M.y - 0.05, M.z]);
  }
  /** Dinding batu dengan jendela kaca patri runcing. Menghadap +Z lokal. */
  wall(p: V3, ry: number, w: number, h: number, wins: { x: number; w: number; y: number; h: number; pal?: string[] }[], stone = this.T('bata', '#cfc3ae', 3), th = 0.8, light = 1) {
    const k = new THREE.Matrix4().makeRotationY(ry).setPosition(...p);
    const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(q => new THREE.Vector2(q[0], q[1])));
    for (const q of wins) s.holes.push(arch(q.x, q.y, q.w, q.h, true) as THREE.Path);
    this.add(stone, new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 6 }), [0, 0, -th], [0, 0, 0], 1, k);
    const trim = this.T('bata', '#efe6d4', 2);
    for (const q of wins) {
      const o = arch(q.x, q.y - 0.2, q.w + 0.5, q.h + 0.5, false) as THREE.Shape; o.holes.push(arch(q.x, q.y, q.w, q.h, true) as THREE.Path);
      this.add(trim, new THREE.ExtrudeGeometry(o, { depth: 0.22, bevelEnabled: false, curveSegments: 6 }), [0, 0, -0.04], [0, 0, 0], 1, k);
      this.add(trim, G.box(q.w + 0.9, 0.2, 0.5), [q.x, q.y - 0.2, 0.08], [0, 0, 0], 1, k);
      const g = new THREE.ShapeGeometry(arch(q.x, q.y, q.w, q.h, false) as THREE.Shape, 6), ps = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < ps.count; i++) uv.setXY(i, (ps.getX(i) - q.x) / q.w + 0.5, (ps.getY(i) - q.y) / q.h);
      const m = this.mesh(g, this.own(new THREE.MeshBasicMaterial({ map: stainedGlass(q.pal ?? GLASS), color: new THREE.Color(1, 1, 1).multiplyScalar((gfx.mode === 'tinggi' ? 1.7 : 1.15) * light), side: THREE.DoubleSide })));
      m.matrix.copy(k).multiply(new THREE.Matrix4().makeTranslation(0, 0, -th * 0.4)); m.matrixAutoUpdate = false;
    }
    this.add(this.gold, G.box(w, 0.12, 0.12), [0, 1.35, 0.02], [0, 0, 0], 1, k).add(trim, G.box(w, 0.5, 0.18), [0, 0.25, 0.05], [0, 0, 0], 1, k);
  }
  /** Karpet lajur berjumbai: motifnya diulang sepanjang lajur. */
  karpet(x: number, z: number, w: number, l: number, ry: number, dasar: string, aksen: string, y = 0.026) {
    const k = dasar + aksen, t = this.kain.get(k) ?? permadaniLajur(dasar, aksen); this.kain.set(k, t);
    const g = new THREE.PlaneGeometry(w, l).rotateX(-PI / 2), uv = g.attributes.uv, n = Math.max(1, Math.round(l / (w * 2))); for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * n);
    this.mesh(g, this.own(new THREE.MeshStandardMaterial({ map: t, roughness: 0.96 })), [x, y, z], [0, ry, 0]).receiveShadow = true;
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z); for (const s of [-1, 1]) for (let i = 0, q = Math.round(w / 0.09); i < q; i++) this.add(this.C('#e2d2ac', 0.95), G.box(0.045, 0.012, 0.17), [(i + 0.5) / q * w - w / 2, y - 0.004, s * (l / 2 + 0.07)], [0, (i % 3 - 1) * 0.12, 0], 1, m);
  }
  banner(p: V3, ry: number, h: HouseId, w = 1.6, len = 3.6) {
    let t = this.kain.get('panji' + h); if (!t) { const H = HOUSES[h], c = document.createElement('canvas'); c.width = 256; c.height = 576; const x = c.getContext('2d')!;
    x.fillStyle = H.warnaUtama; x.beginPath(); x.moveTo(0, 0); x.lineTo(256, 0); x.lineTo(256, 500); x.lineTo(128, 576); x.lineTo(0, 500); x.fill();
    x.strokeStyle = H.warnaAksen; x.lineWidth = 12; x.beginPath(); x.moveTo(16, 0); x.lineTo(16, 488); x.lineTo(128, 552); x.lineTo(240, 488); x.lineTo(240, 0); x.stroke();
    x.fillStyle = H.warnaAksen; x.save(); x.translate(38, 150); x.scale(2.8, 2.8); x.fill(new Path2D(HOUSE_ICON[h])); x.restore();
    for (let i = 0; i < 3; i++) { x.save(); x.translate(128, 405 + i * 34); x.rotate(PI / 4); x.fillRect(-7, -7, 14, 14); x.restore(); }
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.kain.set('panji' + h, t); }
    const g = new THREE.PlaneGeometry(w, len, 6, 10), base = (g.attributes.position.array as Float32Array).slice();
    const m = this.mesh(g, this.own(new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 })), p, [0, ry, 0]); m.position.y -= len / 2; m.castShadow = gfx.mode !== 'ringan';
    this.add(this.gold, G.cyl(0.05, 0.05, w + 0.4, 8), [p[0], p[1], p[2]], [0, ry, PI / 2]);
    if (gfx.mode !== 'ringan') this.anim.push((_d, tm) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = 0.5 - base[i * 3 + 1] / len; a.setZ(i, sin(tm * 1.6 + k * 4 + p[0]) * 0.09 * k); } a.needsUpdate = true; });
  }
  rays(list: { p: V3; to: V3; w: number }[], color: string, op: number) {
    if (gfx.mode === 'ringan') { list = list.filter((_, i) => i % 2 === 0); op *= 0.8; }
    const mat = this.own(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color) }, o: { value: op }, t: { value: 0 } },
      vertexShader: 'varying vec2 u; varying vec3 w; void main(){u=uv; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: 'varying vec2 u; varying vec3 w; uniform vec3 c; uniform float o,t; void main(){ float e=smoothstep(0.,.32,u.x)*smoothstep(1.,.68,u.x); float s=.7+.3*sin(u.x*23.+t*.35)*sin(u.x*11.-t*.2); float l=smoothstep(0.,.22,u.y)*mix(.35,1.,u.y); float n=smoothstep(1.5,6.,distance(w,cameraPosition)); gl_FragColor=vec4(c*e*s*l*o*n,1.); }',
    }));
    const ms = list.map(r => { const a = new THREE.Vector3(...r.p), d = a.clone().sub(new THREE.Vector3(...r.to)), len = d.length(), m = new THREE.Mesh(new THREE.PlaneGeometry(r.w, len), mat); m.position.copy(a).addScaledVector(d, -0.5); this.root.add(m); m.userData.y = d.normalize(); return m; });
    const X = new THREE.Vector3(), Z = new THREE.Vector3(), B = new THREE.Matrix4();
    this.anim.push((_d, t, cam) => { mat.uniforms.t.value = t; for (const m of ms) { const y = m.userData.y as THREE.Vector3; X.crossVectors(y, Z.copy(cam).sub(m.position)).normalize(); Z.crossVectors(X, y); m.quaternion.setFromRotationMatrix(B.makeBasis(X, y, Z)); } });
  }
  motes(c: string, n: number, spread: [number, number, number], rise = 0, size = 0.09) {
    n = Math.round(n * (gfx.mode === 'tinggi' ? 1.6 : gfx.mode === 'sedang' ? 1 : 0.4));
    const p = new Float32Array(n * 3), r = rng(n + 7); for (let i = 0; i < n; i++) { p[i * 3] = (r() - 0.5) * spread[0]; p[i * 3 + 1] = r() * spread[1] + 0.2; p[i * 3 + 2] = (r() - 0.5) * spread[2]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = this.own(new THREE.PointsMaterial({ color: c, size: size * 2.2, map: glowTexture(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    const o = new THREE.Points(g, m); o.frustumCulled = false; this.root.add(o);
    this.anim.push((dt, t) => { for (let i = 0; i < n; i++) { p[i * 3] += sin(t * 0.6 + i) * dt * 0.18; p[i * 3 + 2] += cos(t * 0.5 + i * 2) * dt * 0.18; p[i * 3 + 1] += dt * (rise + sin(t + i) * 0.12); if (p[i * 3 + 1] > spread[1]) p[i * 3 + 1] = 0.1; } g.attributes.position.needsUpdate = true; });
  }
  rune(x: number, z: number, r: number, c: string, sp = 0.12, op = 0.85, y = 0.045) {
    const m = this.mesh(new THREE.PlaneGeometry(r * 2, r * 2), this.own(new THREE.MeshBasicMaterial({ map: runeCircle(), color: new THREE.Color(c).multiplyScalar(gfx.mode === 'tinggi' ? 1.3 : 1.1), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })), [x, y, z], [-PI / 2, 0, 0]);
    this.anim.push((_d, t) => { m.rotation.z = t * sp; }); return m;
  }
  floor(geo: THREE.BufferGeometry, kind: TexKind, uv: number, y = 0, tint = '#ffffff') {
    const g = geo.toNonIndexed(); g.rotateX(-PI / 2); g.translate(0, y, 0); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); boxUV(g, uv);
    const m = new THREE.Mesh(g, this.own(new THREE.MeshStandardMaterial({ ...tex(kind), color: tint, roughness: gfx.mode === 'ringan' ? 0.5 : 1, metalness: 0.08 }))); m.receiveShadow = true; this.root.add(m); return m;
  }
  shelf(p: V3, ry: number, w: number, h: number, seed: number) {
    const k = new THREE.Matrix4().makeRotationY(ry).setPosition(...p), wd = this.T('kayu', '#c9a27e', 1.6), r = rng(seed * 97 + 5);
    for (const s of [-1, 1]) this.add(wd, G.box(0.18, h, 0.75), [s * w / 2, h / 2, 0], [0, 0, 0], 1, k);
    this.add(wd, G.box(w, h, 0.08), [0, h / 2, -0.34], [0, 0, 0], 1, k).add(wd, G.box(w + 0.5, 0.28, 0.95), [0, h, 0], [0, 0, 0], 1, k).add(this.gold, G.box(w + 0.52, 0.05, 0.97), [0, h - 0.16, 0], [0, 0, 0], 1, k);
    const rows = Math.floor(h / 0.95), cols = ['#7a2323', '#1f4a3c', '#27407c', '#7c5a1f', '#4c2a63', '#8a8069', '#2b2b38'];
    for (let j = 0; j < rows; j++) {
      const y = 0.12 + j * (h / rows); this.add(wd, G.box(w, 0.07, 0.72), [0, y, 0], [0, 0, 0], 1, k);
      let x = -w / 2 + 0.16;
      while (x < w / 2 - 0.2) { const bw = 0.07 + r() * 0.09, bh = 0.45 + r() * 0.28; if (r() > 0.1) this.add(this.C(cols[Math.floor(r() * 7)], 0.75), G.box(bw * 0.92, bh, 0.42 + r() * 0.12), [x + bw / 2, y + 0.04 + bh / 2, 0.06], [0, 0, r() > 0.92 ? 0.18 : 0], 1, k); x += bw; }
    }
  }
  tree(x: number, z: number, h: number, seed: number, cols: string[], far = false) {
    const r = rng(seed * 131 + 17), bark = this.T('kulit_kayu', '#cdbfae', 2), lean = (r() - 0.5) * 0.9, n = far ? 0 : 5;
    const top: V3 = [x + lean, h, z + (r() - 0.5)];
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, -0.2, z), new THREE.Vector3(x + lean * 0.1, h * 0.5, z), new THREE.Vector3(...top));
    const tb = new THREE.TubeGeometry(c, 7, 0.42, far ? 5 : 8), ps = tb.attributes.position; // meruncing ke atas
    for (let i = 0; i < ps.count; i++) { const k = Math.max(0, Math.min(1, ps.getY(i) / h)), m = c.getPoint(k), w = 1.25 - k * 0.72; ps.setX(i, m.x + (ps.getX(i) - m.x) * w); ps.setZ(i, m.z + (ps.getZ(i) - m.z) * w); }
    this.add(bark, tb);
    for (let i = 0; i < n; i++) { const a = i * 1.257 + r(); this.add(bark, lock([x + cos(a) * 0.3, 0.75, z + sin(a) * 0.3], [x + cos(a) * 0.7, 0.3, z + sin(a) * 0.7], [x + cos(a) * 1.35, -0.05, z + sin(a) * 1.35], 0.22, '#fff', [x, 0, z], 0.9)); this.add(bark, lock([x + lean * 0.5, h * 0.62, z], [x + cos(a) * 1.2, h * 0.8, z + sin(a) * 1.2], [x + cos(a) * 2, h * 0.98, z + sin(a) * 2], 0.13, '#fff', [x, 0, z], 0.9)); }
    const m = far ? 3 : gfx.mode === 'ringan' ? 8 : 5;
    if (gfx.mode !== 'ringan') { const cn = far ? 9 : gfx.mode === 'tinggi' ? 95 : 60, R = far ? 2.6 : 2.35; for (let i = 0; i < cn; i++) { const y = 1 - 1.7 * ((i + 0.5) / cn), q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + seed, w = R * (0.82 + r() * 0.38), nn: V3 = [cos(a) * q, y, sin(a) * q]; this.cards.push({ p: [top[0] + nn[0] * w * 1.15, h + 0.95 + y * w * 0.72, top[2] + nn[2] * w * 1.15], n: nn, s: (far ? 2.5 : 1.35) * (0.8 + r() * 0.5), c: cols[Math.floor(r() * cols.length)] }); } }
    for (let i = 0; i < m; i++) { const a = i * 2.4 + r(), d = i ? 1 + r() * 1.1 : 0; this.add(this.leaf(cols[i % cols.length]), G.rock(((far ? 2.1 : 1.35) + r() * 0.55) * (gfx.mode === 'ringan' ? 1 : 0.8), seed + i, far ? 1 : 2), [top[0] + cos(a) * d, h + 0.2 + r() * 1.7 - d * 0.35, top[2] + sin(a) * d], [r(), r() * 6, 0], [1.15, 0.72, 1.15]); }
  }
  /** Lorong berlengkung di balik gerbang: pandangan dirunut per lengkung, jadi punya kedalaman walau hanya satu bidang. */
  lorong(w: number, h: number, p: V3, ry: number, [gelap, tengah, ujung]: [string, string, string], jarak: number) {
    const m = this.own(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, A: { value: new THREE.Color(gelap) }, B: { value: new THREE.Color(tengah) }, C: { value: new THREE.Color(ujung).multiplyScalar(gfx.mode === 'tinggi' ? 1.5 : 1.1) }, W: { value: w / 2 }, H: { value: h }, J: { value: jarak }, eye: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 q; varying vec3 e; void main(){ q=position; e=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 q; varying vec3 e; uniform vec3 A,B,C; uniform float W,H,J,t;
        // jarak ke lengkung lancip: negatif di dalam
        float lk(vec2 p){ float s=H*.58; if(p.y<s) return max(abs(p.x)-W,-p.y); float k=(H-s)/W, R=W*(k*k+1.)*.5; return length(vec2(abs(p.x)+R-W,p.y-s))-R; }
        void main(){ vec3 d=normalize(q-e); d/=max(1e-3,-d.z); vec3 c=C; float hit=0.;
          for(int i=0;i<6;i++){ float z=float(i)*J; vec2 a=q.xy+d.xy*z, b=q.xy+d.xy*(z+J*.24); float f=float(i)/5.; vec3 bt=mix(A,B,f*f*.4+f*.6);
            float sa=lk(a)+.42, sb=lk(b)+.42; if(a.y<.02){ float zz=q.y/max(1e-4,-d.y); float g=clamp(zz/(J*5.),0.,1.), ln=step(.93,fract(zz/J*2.)); c=mix(mix(A,B,.35),C,g*g)*(1.-.22*ln); hit=1.; break; }
            if(sa>0.){ float sj=step(.9,fract(atan(a.x,a.y-H*.5)*3.5+.5)); c=bt*(1.-.3*sj); if(sa<.09) c=mix(c,C,.5); hit=1.; break; } if(sb>0.){ c=mix(bt*.62,C,.1+.14*f); hit=1.; break; } }
          c*=mix(.94+.06*sin(t*3.),1.,hit); gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    this.mesh(new THREE.ShapeGeometry(arch(0, 0, w, h, false) as THREE.Shape, 9), m, p, [0, ry, 0]); this.anim.push((_d, t) => { m.uniforms.t.value = t; });
  }
  /** Semak: inti gelap di dalam, kulitnya helai daun; sebagian berbunga. */
  semak(x: number, z: number, s: number, seed: number, cols: string[]) {
    const r = rng(seed * 17 + 5), polos = gfx.mode === 'ringan', n = gfx.mode === 'tinggi' ? 34 : 22;
    this.add(this.leaf(polos ? cols[seed % cols.length] : '#24502f'), G.rock(s * (polos ? 1 : 0.86), seed, 1), [x, 0.3 * s, z], [0, r() * 6, 0], [1.2, 0.8, 1.2]); if (polos) return;
    for (let i = 0; i < n; i++) { const y = 1 - 0.95 * ((i + 0.5) / n), q = Math.sqrt(1 - y * y), a = i * 2.39996 + seed, w = s * (0.92 + r() * 0.28); this.cards.push({ p: [x + cos(a) * q * w * 1.2, 0.3 * s + y * w * 0.86, z + sin(a) * q * w * 1.2], n: [cos(a) * q, y, sin(a) * q], s: s * (0.78 + r() * 0.4), c: cols[Math.floor(r() * cols.length)] }); }
    if (seed % 3 === 0) for (let i = 0; i < 7; i++) { const a = r() * 6.28, y = 0.25 + r() * 0.6, q = Math.sqrt(1 - y * y), w = s * 1.17; this.add(this.L(seed % 2 ? '#fff1c9' : '#ffc4e6', 0.8), G.gem(0.055 + r() * 0.03), [x + cos(a) * q * w * 1.2, 0.3 * s + y * w * 0.88, z + sin(a) * q * w * 1.2], [r(), r() * 3, 0], [1, 0.6, 1]); }
  }
  leaf(c: string) { return this.bucket('daun' + c, 0, true, () => cutaway(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true }))); }
}
const GLASS = ['#f3b13c', '#d1482e', '#2f6fd1', '#1f9d74', '#f6dc93', '#8a4fd0'];

function arch(cx: number, y: number, w: number, h: number, hole: boolean): THREE.Shape | THREE.Path {
  const s = hole ? new THREE.Path() : new THREE.Shape(), a = w / 2, sp = y + h * 0.58;
  s.moveTo(cx - a, y); s.lineTo(cx + a, y); s.lineTo(cx + a, sp); s.quadraticCurveTo(cx + a * 0.95, y + h * 0.84, cx, y + h); s.quadraticCurveTo(cx - a * 0.95, y + h * 0.84, cx - a, sp); s.lineTo(cx - a, y);
  return s;
}
/** Kusen gerbang tanpa ambang bawah. */
function frame(w: number, h: number, iw: number, ih: number): THREE.Shape {
  const s = new THREE.Shape(), a = w / 2, b = iw / 2, p = h * 0.58, q = ih * 0.58;
  s.moveTo(-a, 0); s.lineTo(-a, p); s.quadraticCurveTo(-a * 0.95, h * 0.84, 0, h); s.quadraticCurveTo(a * 0.95, h * 0.84, a, p); s.lineTo(a, 0);
  s.lineTo(b, 0); s.lineTo(b, q); s.quadraticCurveTo(b * 0.95, ih * 0.84, 0, ih); s.quadraticCurveTo(-b * 0.95, ih * 0.84, -b, q); s.lineTo(-b, 0); s.lineTo(-a, 0);
  return s;
}
function boxUV(g: THREE.BufferGeometry, m: number) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
    const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z);
    for (let j = i; j < i + 3; j++) { const X = p.getX(j), Y = p.getY(j), Z = p.getZ(j); uv[j * 2] = (y > x && y > z ? X : x > z ? Z : X) / m; uv[j * 2 + 1] = (y > x && y > z ? Z : Y) / m; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// =====================================================================
export function buildMap(id: MapId, theme: HouseId, winner: HouseId | null): MapScene {
  const b = new Builder(), mirrors: THREE.Mesh[] = [], doors: DoorAnim[] = [];
  let mirrorY = 0, mirrorK = 0.75, env: MapEnv;
  const sw = gfx.mode !== 'ringan';

  if (id === '00a_mansion_gerbang') {
    env = { sky: ['#6f8fc7', '#f7d9a4'], fog: '#c9a77a', fogD: 0.006, hemi: ['#ffe8c4', '#6b5340', 1.15], sun: '#ffdca0', sunI: 2.7, sunDir: [14, 15, 5], exposure: 1, envI: 0.55, cam: { hx: 16.2, hz: 15 }, stars: 0 };
    mirrors.push(b.floor(new THREE.PlaneGeometry(36, 32), 'marmer', 7));
    const W = (x: number, y = 3) => ({ x, w: 2.6, y, h: 7.6 });
    b.wall([0, 0, -14.4], 0, 36, 15, [-12, -4, 4, 12].map(x => ({ x, w: 2.4, y: 9.4, h: 4.4 })));
    b.wall([-17.2, 0, 0], PI / 2, 32, 15, [W(-11, 6), W(-5.5, 6), W(0, 6), W(5.5, 6), W(11, 6)]);
    b.wall([17.2, 0, 0], -PI / 2, 32, 15, [W(-11, 6), W(-5.5, 6), W(0, 6), W(5.5, 6), W(11, 6)]);
    b.wall([0, 0, 15.8], PI, 36, 15, [W(-11, 4), W(11, 4), { x: 0, w: 3, y: 8, h: 5 }]);
    const st = b.T('bata', '#efe3cc', 2.6);
    // Balkon & langkan
    b.add(st, G.box(36, 0.5, 2.6), [0, 8.3, -13.2]).add(b.gold, G.box(36, 0.12, 0.2), [0, 9.45, -12]);
    for (let x = -17; x <= 17; x += 0.85) b.add(st, G.lathe([[0.1, 0], [0.12, 0.08], [0.06, 0.2], [0.13, 0.45], [0.05, 0.75], [0.1, 0.88]], 7), [x, 8.55, -12]);
    for (const x of [-14.8, -7.7, 0, 7.7, 14.8]) b.column(x, -12.9, 8.1, 0.42, st);
    for (const x of [-15.4, 15.4]) for (const z of [-7.5, -2.7, 2.7, 8.2]) if (z < -7 || z > 7) b.column(x, z, 14, 0.5, st);
    // Tangga kembar
    for (const s of [-1, 1]) {
      for (let i = 0; i < 17; i++) { b.add(st, G.box(2.9, 0.49 * (i + 1), 0.72), [s * 15.6, 0.245 * (i + 1), 6 - i * 0.98]).add(b.C('#7e1f22', 0.95), G.box(1.7, 0.03, 0.99), [s * 15.6, 0.49 * (i + 1) + 0.015, 6 - i * 0.98]); b.add(st, G.cyl(0.05, 0.07, 0.9, 6), [s * 14.2, 0.49 * (i + 1) + 0.45, 6 - i * 0.98]); }
      b.add(b.gold, G.box(0.14, 0.12, 18.6), [s * 14.2, 5.35, -1.9], [0.464, 0, 0]);
      b.add(st, G.box(0.6, 1.7, 0.6), [s * 14.2, 0.85, 6.6]).add(b.gold, G.ball(0.3, 14, 10), [s * 14.2, 1.95, 6.6]);
    }
    HOUSE_IDS.forEach((h, i) => b.banner([[-7.7, 0, 7.7, 14.8][i] - 3.7 + (i === 3 ? -0 : 0), 8, -11.7], 0, h, 0.01, 0.01));
    if (winner) for (const x of [-13, 0, 13]) b.banner([x, 13.6, -13.9], 0, winner, 1.9, 4);
    // Segel ritual
    b.rune(0, 1.8, 3.1, '#ffce5a', 0.1); b.add(b.gold, G.ring(3.2, 0.05, 64), [0, 0.03, 1.8], [PI / 2, 0, 0]);
    // Lampu gantung kristal
    const ch = b.part([0, 8.6, 1.5], q => {
      q.add(q.gold, G.cyl(0.05, 0.05, 6, 6), [0, 3.4, 0]);
      for (const [r, y, n] of [[2.7, 0, 16], [1.7, 0.9, 10], [0.9, 1.7, 6]]) { q.add(q.gold, G.ring(r, 0.07, 40), [0, y, 0], [PI / 2, 0, 0]); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, x = cos(a) * r, z = sin(a) * r; q.add(q.C('#fff6e0'), G.cyl(0.05, 0.06, 0.3, 7), [x, y + 0.2, z]).add(q.L('#ffd27a', 1.4), G.lathe([[0.001, 0], [0.05, 0.06], [0.001, 0.2]], 6), [x, y + 0.36, z]).add(q.C('#e8f1ff', 0.05, 0.3), G.gem(0.1), [x, y - 0.25, z], [0, 0, 0], [0.6, 1.8, 0.6]); } }
      for (let i = 0; i < 6; i++) q.add(q.gold, lock([0, 2.4, 0], [cos(i * 1.047) * 1.6, 1.8, sin(i * 1.047) * 1.6], [cos(i * 1.047) * 2.7, 0, sin(i * 1.047) * 2.7], 0.07, '#fff'));
      q.add(q.L('#ffe2a0', 0.9), G.gem(0.4), [0, -0.5, 0], [0, 0, 0], [0.7, 1.6, 0.7]);
      const h = halo('#ffc96b', 9, 0.4); q.root.add(h);
    });
    b.anim.push((_d, t) => { ch.rotation.y = t * 0.06; }); b.lights.push({ p: [0, 7.5, 1.5], c: '#ffd08a', i: 90, d: 26 });
    // 4 pintu besar
    for (const d of DOORS) {
      const H = HOUSES[d.house], k = new THREE.Matrix4().makeRotationY(d.ry).setPosition(d.x, 0, d.z), grp = new THREE.Group(); grp.position.set(d.x, 0, d.z); grp.rotation.y = d.ry; b.root.add(grp);
      const fr = b.T('bata', shade(H.warnaUtama, 0.55), 2), o = frame(5.4, 7.5, 3.7, 6.1);
      b.add(fr, new THREE.ExtrudeGeometry(o, { depth: 1.1, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 8 }), [0, 0, -0.6], [0, 0, 0], 1, k);
      const tr = frame(4.1, 6.5, 3.8, 6.2);
      b.add(b.C(H.warnaAksen, 0.3, 0.8), new THREE.ExtrudeGeometry(tr, { depth: 0.2, bevelEnabled: false, curveSegments: 8 }), [0, 0, 0.5], [0, 0, 0], 1, k);
      for (const s of [-1, 1]) {
        b.add(fr, G.box(0.9, 0.5, 1.5), [s * 2.35, 0.25, 0.15], [0, 0, 0], 1, k).add(fr, G.cyl(0.2, 0.2, 4, 10), [s * 2.35, 2.4, 0.72], [0, 0, 0], 1, k).add(b.C(H.warnaAksen, 0.3, 0.8), G.lathe([[0.22, 0], [0.34, 0.25], [0.34, 0.35]], 12), [s * 2.35, 4.35, 0.72], [0, 0, 0], 1, k);
        b.add(fr, G.lathe([[0.34, 0], [0.24, 0.15], [0.17, 0.9], [0.3, 1.15], [0.32, 1.25]], 10), [s * 2.9, 0, 1.9], [0, 0, 0], 1, k);
        const cr = b.part([d.x + cos(d.ry) * s * 2.9 + sin(d.ry) * 1.9, 1.85, d.z - sin(d.ry) * s * 2.9 + cos(d.ry) * 1.9], q => { q.add(q.L(H.warnaCahaya), G.gem(0.24), [0, 0, 0], [0, 0, 0], [0.7, 1.5, 0.7]); q.root.add(halo(H.warnaCahaya, 1.9, 0.6)); });
        b.anim.push((_x, t) => { cr.rotation.y = t; cr.position.y = 1.85 + sin(t * 1.7 + s + d.x) * 0.08; });
      }
      // Cakram lambang di atas pintu
      const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d')!; x.fillStyle = shade(H.warnaUtama, -0.25); x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill(); x.strokeStyle = H.warnaAksen; x.lineWidth = 14; x.stroke(); x.fillStyle = H.warnaAksen; x.translate(48, 48); x.scale(2.5, 2.5); x.fill(new Path2D(HOUSE_ICON[d.house]));
      const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace; b.kain.set('cakram' + d.house, ct); b.mesh(new THREE.CircleGeometry(0.82, 32), b.own(new THREE.MeshStandardMaterial({ map: ct, emissive: '#ffffff', emissiveMap: ct, emissiveIntensity: 0.5, roughness: 0.5 })), [0, 6.7, 0.8], [0, 0, 0], grp);
      b.add(b.C(H.warnaAksen, 0.3, 0.8), G.ring(0.85, 0.08, 36), [0, 6.7, 0.8], [0, 0, 0], 1, k);
      const gm = b.mesh(new THREE.ShapeGeometry(arch(0, 0, 3.7, 6.1, false) as THREE.Shape, 8), b.own(new THREE.MeshBasicMaterial({ color: new THREE.Color(H.warnaCahaya).multiplyScalar(gfx.mode === 'tinggi' ? 1.6 : 1.1) })), [0, 0, -0.45], [0, 0, 0], grp);
      const leaf = (s: number) => {
        const pv = b.part([0, 0, 0], q => {
          const sh = new THREE.Shape(), a = 1.82; sh.moveTo(0, 0); sh.lineTo(a, 0); sh.lineTo(a, 6.02); sh.quadraticCurveTo(a * 0.1, 5.1, 0, 3.54); sh.lineTo(0, 0);
          const dm = q.T('papan_cat', shade(H.warnaUtama, 0.12), 2.2), g1 = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: false, curveSegments: 8 });
          q.add(dm, g1, [0, 0, 0], [0, 0, 0], [s, 1, 1]); const au = q.C(H.warnaAksen, 0.32, 0.8);
          for (const y of [0.5, 2.2, 3.6]) q.add(au, G.box(1.7, 0.14, 0.05), [s * 0.88, y, 0.2]).add(au, G.gem(0.13), [s * 0.88, y, 0.23]);
          q.add(au, G.box(0.07, 5.7, 0.05), [s * 1.76, 2.9, 0.2]).add(au, G.ring(0.17, 0.035, 18), [s * 1.45, 2.85, 0.28]).add(au, G.ball(0.07, 8, 6), [s * 1.45, 3.02, 0.26]);
        });
        pv.position.set(-s * 1.84, 0, 0.1); grp.add(pv); return pv;
      };
      doors.push({ house: d.house, x: d.x, z: d.z + 1.5, l: leaf(1), r: leaf(-1), k: 0, glow: gm });
      // Karpet penuntun
      const dx = d.x * 0.93, dz = d.z + 1.4 - 1.8, L = Math.hypot(dx, dz) - 3.4, an = Math.atan2(dx, dz), mx = sin(an) * (3.3 + L / 2), mz = 1.8 + cos(an) * (3.3 + L / 2);
      b.karpet(mx, mz, 2, L, an, H.warnaUtama, H.warnaAksen);
      b.lights.push({ p: [d.x, 3.2, d.z + 2.4], c: H.warnaCahaya, i: 26, d: 9 });
    }
    // Gerbang ke Aula
    const o = frame(5, 6.6, 3.4, 5.4);
    b.add(st, new THREE.ExtrudeGeometry(o, { depth: 0.9, bevelEnabled: false, curveSegments: 8 }), [0, 0, 14.7]);
    b.lorong(3.4, 5.4, [0, 0, 15.3], PI, ['#6b4a34', '#c98f55', '#ffe2a0'], 2.1);
    b.karpet(0, 10, 2.5, 9, 0, '#8a2226', '#dcae55');
    b.rays([-11, -5.5, 0, 5.5, 11].flatMap(z => [{ p: [17, 13, -z] as V3, to: [2, -1, -z - 5] as V3, w: 3 }]), '#ffcf80', 0.34);
    b.motes('#ffe2a0', 130, [30, 9, 28]);
  }

  else if (id === '00_aula_akademi') {
    env = { sky: ['#5f86c9', '#f3cf96'], fog: '#b08e66', fogD: 0.007, hemi: ['#ffe6c0', '#5c4a3d', 1.05], sun: '#ffd894', sunI: 2.8, sunDir: [-14, 17, 4], exposure: 1, envI: 0.55, cam: { hx: 16.2, hz: 16.2 }, stars: 0 };
    mirrors.push(b.floor(new THREE.PlaneGeometry(36, 36), 'marmer_hitam', 7)); mirrorK = 0.8;
    const st = b.T('bata', '#e8dbc3', 2.6), W = (x: number) => ({ x, w: 3, y: 3.4, h: 9.4 });
    b.wall([-17.3, 0, 0], PI / 2, 36, 16, [W(-7.6), W(0), W(7.6)]); b.wall([17.3, 0, 0], -PI / 2, 36, 16, [W(-7.6), W(0), W(7.6)]);
    b.wall([0, 0, -17.3], 0, 36, 16, [{ x: 0, w: 5.6, y: 4.6, h: 10 }, { x: -7, w: 2.8, y: 4, h: 7.6 }, { x: 7, w: 2.8, y: 4, h: 7.6 }]); b.wall([0, 0, 17.3], PI, 36, 16, [W(-9), W(9), { x: 0, w: 3.4, y: 8.5, h: 5.5 }]);
    PILLARS_AULA.forEach(([x, z]) => { b.column(x, z, 11, 0.62, st); b.torch(x - Math.sign(x) * 0.62, 3.4, z, x < 0 ? PI / 2 : -PI / 2); });
    for (const z of [-11, -3.5, 4, 11]) b.rib([-11.8, 11, z], [11.8, 11, z], 4.4, 0.2, st);
    for (const x of [-11.8, 11.8]) for (const [a, c] of [[-11, -3.5], [-3.5, 4], [4, 11]]) b.rib([x, 11, a], [x, 11, c], 2.2, 0.15, st);
    b.karpet(0, 1, 3.9, 27.8, 0, '#7c2028', '#d9a94f', 0.03); b.karpet(0, 0, 2.8, 23.8, PI / 2, '#24407e', '#d9a94f', 0.018);
    // Waystone
    b.add(st, G.lathe([[2.5, 0], [2.5, 0.18], [2.2, 0.2], [2.2, 0.38], [1.9, 0.42], [0.001, 0.42]], 32)).add(b.gold, G.ring(2.2, 0.05, 48), [0, 0.4, 0], [PI / 2, 0, 0]); b.rune(0, 0, 1.8, '#64c8ff', -0.3, 0.9, 0.45);
    waystone(b, 0, 2.5, 0, 1);
    b.lights.push({ p: [0, 2.6, 0], c: '#6fc6ff', i: 40, d: 12 });
    // Podium Piala
    b.add(st, G.box(6.4, 0.35, 3.6), [0, 0.17, -13]).add(st, G.box(5.2, 0.35, 2.8), [0, 0.5, -13]).add(b.gold, G.box(5.25, 0.07, 2.85), [0, 0.68, -13]).add(st, G.lathe([[0.8, 0], [0.62, 0.15], [0.5, 0.9], [0.7, 1.05], [0.7, 1.15]], 16), [0, 0.68, -13]);
    b.part([0, 1.85, -13], q => { q.add(q.gold, G.lathe([[0.34, 0], [0.36, 0.08], [0.1, 0.18], [0.08, 0.42], [0.2, 0.52], [0.5, 0.85], [0.56, 1.35], [0.5, 1.36], [0.42, 0.9], [0.001, 0.7]], 24)); for (const s of [-1, 1]) q.add(q.gold, G.ring(0.27, 0.045, 18, PI), [s * 0.52, 1.02, 0], [0, 0, s * -PI / 2]); HOUSE_IDS.forEach((h, i) => q.add(q.L(HOUSES[h].warnaCahaya, 0.8), G.gem(0.09), [sin(i * PI / 2) * 0.55, 1.08, cos(i * PI / 2) * 0.55])); const f = halo('#ffd35c', 3.4, 0.5); f.position.y = 1; q.root.add(f); q.anim.push((_d, t) => { q.root.rotation.y = t * 0.4; }); });
    // Pos mentor
    (Object.entries(MENTOR_POS) as [HouseId, V3 | [number, number]][]).forEach(([h, p]) => {
      const [x, z] = p, H = HOUSES[h], s = Math.sign(x);
      b.add(st, G.lathe([[1.35, 0], [1.35, 0.1], [1.15, 0.12], [0.001, 0.12]], 28), [x, 0, z]).add(b.C(H.warnaAksen, 0.3, 0.8), G.ring(1.2, 0.035, 40), [x, 0.12, z], [PI / 2, 0, 0]);
      b.rune(x, z, 1.1, H.warnaCahaya, 0.25, 0.7, 0.14); b.banner([x + s * 5.9, 8.4, z], -s * PI / 2, h, 1.9, 4.4);
      b.shelf([x + s * 5.4, 0, z + 2.2], -s * PI / 2, 2.6, 2.9, x + z); b.shelf([x + s * 5.4, 0, z - 2.2], -s * PI / 2, 2.6, 2.9, x - z);
    });
    // Lapak Garrick & cermin
    const wd = b.T('papan', '#e6c5a0', 2);
    b.add(wd, G.box(3.2, 0.95, 0.7), [6, 0.47, -10.6]).add(b.gold, G.box(3.3, 0.06, 0.8), [6, 0.97, -10.6]);
    for (const s of [-1, 1]) b.add(wd, G.box(0.14, 3, 0.14), [6 + s * 1.55, 1.5, -11.9]).add(wd, G.box(0.14, 2.6, 0.14), [6 + s * 1.55, 1.3, -10.4]);
    for (let i = 0; i < 6; i++) b.add(b.C(i % 2 ? '#e9ddc4' : '#8c2a2a', 0.95), G.box(0.56, 0.05, 1.95), [4.6 + i * 0.56, 2.85, -11.15], [0.28, 0, 0]);
    ([['#d8262f', 0, -1.22, 0.05], ['#2f7fe8', 1, -0.86, -0.12], ['#d8262f', 0, -0.62, 0.12], ['#69b52c', 0, 0.62, 0.02], ['#e0a02c', 2, 0.94, -0.1], ['#f0672a', 3, 1.2, 0.1]] as const).forEach(([c, j, x, z]) => b.botol([6 + x, 1, -10.6 + z], c, j, 0.92));
    mirror(b, -6, -12.4);
    // Lingkaran latihan
    b.rune(PRACTICE.x, PRACTICE.z, PRACTICE.r, '#ffe08a', 0.05, 0.75); b.add(b.gold, G.ring(PRACTICE.r, 0.04, 64), [PRACTICE.x, 0.02, PRACTICE.z], [PI / 2, 0, 0]);
    // Lilin melayang
    const cn = gfx.mode === 'tinggi' ? 46 : gfx.mode === 'sedang' ? 28 : 12, r = rng(91);
    for (let k = 0; k < 4; k++) { const g = b.part([0, 0, 0], q => { for (let i = k; i < cn; i += 4) { const x = (r() - 0.5) * 20, z = (r() - 0.5) * 28, y = 5.6 + r() * 3.8; q.add(q.C('#fff8e6', 0.8), G.cyl(0.055, 0.06, 0.5, 8), [x, y, z]).add(q.L('#ffcf70', 1.5), G.lathe([[0.001, 0], [0.045, 0.07], [0.001, 0.2]], 6), [x, y + 0.27, z]); if (sw) { const h = halo('#ffb347', 1.1, 0.5); h.position.set(x, y + 0.35, z); q.root.add(h); } } }); b.anim.push((_d, t) => { g.position.y = sin(t * 0.9 + k * 1.6) * 0.16; }); }
    if (winner) for (const x of [-3.6, 3.6]) b.banner([x, 13.2, -16.9], 0, winner, 1.8, 4.6);
    b.rays([-7.6, 0, 7.6].flatMap(z => [-0.8, 0.8].map(o => ({ p: [-17, 12, z + o] as V3, to: [0, -1, z + o - 4] as V3, w: 2.6 }))), '#ffcb78', 0.3);
    b.motes('#ffe2a0', 140, [30, 9, 30]);
  }

  else if (id === '01_hutan_kabut') {
    env = { sky: ['#3f7f86', '#d9efc4'], fog: '#8fb9a0', fogD: 0.021, hemi: ['#d6f2dc', '#4a5a38', 1.25], sun: '#fff0b8', sunI: 2.9, sunDir: [9, 16, -6], exposure: 1.02, envI: 0.5, cam: null, stars: 0, glowSky: { dir: [9, 9, -6], color: '#fff3c0', size: 0.22 } };
    const g = new THREE.PlaneGeometry(110, 110, 60, 60), ps = g.attributes.position;
    for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), y = ps.getY(i), d = Math.max(0, Math.max(Math.abs(x), Math.abs(y)) - 19); const inPool = Math.hypot(x - POOL.x, -y - POOL.z) < POOL.r + 0.4; ps.setZ(i, inPool ? -0.9 : Math.min(7, d * 0.2) * (0.7 + 0.5 * sin(x * 0.35) * cos(y * 0.3))); }
    g.computeVertexNormals(); b.floor(g, 'lumut', 7);
    const r = rng(33), stone = b.T('batu', '#ffffff', 2.6);
    for (let i = 0; i < 46; i++) { const z = 15.5 - (i / 46) * 27, x = sin(z * 0.2) * 1.5 + (i % 2 ? 0.75 : -0.75) + (r() - 0.5) * 0.4; b.add(stone, new THREE.CylinderGeometry(0.62 + r() * 0.2, 0.7 + r() * 0.2, 0.14, 7), [x, 0.03, z], [0, r() * 6, 0]); }
    const LV = ['#3f7d42', '#57984a', '#2f6440', '#7bb054'];
    TREES.forEach(([x, z], i) => b.tree(x, z, 5.6 + (i % 4) * 1.1, i + 1, LV));
    for (let i = 0; i < (sw ? 74 : 40); i++) { const a = i * 2.39996, d = 23 + (i % 9) * 2.6 + r() * 2; b.tree(cos(a) * d, sin(a) * d, 6 + r() * 5, i + 50, LV, true); }
    // Kolam mata air
    const pool = b.floor(new THREE.CircleGeometry(POOL.r, 48), 'safir', 9, 0, '#6fd6d2'); pool.position.set(POOL.x, 0.06, POOL.z); mirrorY = 0.06; mirrorK = 0.95; mirrors.push(pool);
    (pool.material as THREE.MeshStandardMaterial).roughness = 0.6;
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; b.add(stone, G.rock(0.42 + r() * 0.22, i), [POOL.x + cos(a) * (POOL.r + 0.25), 0.08, POOL.z + sin(a) * (POOL.r + 0.25)], [r() * 3, r() * 3, 0], [1.1, 0.75, 1]); }
    for (let i = 0; i < 9; i++) { const a = i * 2.1, d = 1.2 + (i % 4) * 0.75, x = POOL.x + cos(a) * d, z = POOL.z + sin(a) * d; b.add(b.C('#3d8a4a', 0.7), G.cyl(0.34, 0.34, 0.03, 14), [x, 0.09, z]); if (i % 2) for (let k = 0; k < 7; k++) b.add(b.L('#ffb7e4', 0.75), lock([x, 0.1, z], [x + cos(k * 0.9) * 0.14, 0.2, z + sin(k * 0.9) * 0.14], [x + cos(k * 0.9) * 0.2, 0.34, z + sin(k * 0.9) * 0.2], 0.05, '#fff', [x, 0, z])); }
    const cr = b.part([POOL.x, 1.5, POOL.z], q => { q.add(q.L('#5dffc0'), G.gem(0.42), [0, 0, 0], [0, 0, 0], [0.7, 1.5, 0.7]); q.root.add(halo('#5dffc0', 3, 0.6)); }); b.anim.push((_d, t) => { cr.rotation.y = t * 0.8; cr.position.y = 1.5 + sin(t * 1.6) * 0.15; }); b.lights.push({ p: [POOL.x, 1.8, POOL.z], c: '#5dffc0', i: 24, d: 11 });
    // Gerbang reruntuhan
    const o = frame(8, 7.4, 5, 5.7);
    b.add(stone, new THREE.ExtrudeGeometry(o, { depth: 1.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 1, curveSegments: 7 }), [0, -0.1, -12.1]);
    for (const s of [-1, 1]) { b.add(stone, G.box(1.9, 0.6, 1.9), [s * 3.2, 0.3, -11.5]); for (let i = 0; i < 5; i++) b.add(b.L('#8dffb0', 0.8), G.box(0.1, 0.3, 0.04), [s * 3.2, 1.4 + i * 0.62, -10.84], [0, 0, (i % 3 - 1) * 0.5]); }
    for (let i = 0; i < 9; i++) b.add(stone, G.rock(0.4 + r() * 0.45, i + 9), [(r() - 0.5) * 13, 0.15, -12.5 - r() * 2.5], [r() * 3, r() * 3, 0]);
    for (let i = 0; i < 14; i++) b.add(b.leaf('#4b8a3c'), lock([(r() - 0.5) * 6, 6.6 - r(), -10.8], [(r() - 0.5) * 6.5, 5, -10.6], [(r() - 0.5) * 6.5, 3.5 + r(), -10.7], 0.08, '#fff', [0, 5, -13]));
    // Lentera, altar, jamur, semak
    LANTERNS.forEach(([x, z], i) => { const w = b.T('kayu', '#a98a6c', 1.4); b.add(w, G.cyl(0.08, 0.11, 2.6, 7), [x, 1.3, z]).add(w, G.box(0.75, 0.09, 0.09), [x + 0.28, 2.55, z]).add(b.C('#2c2420', 0.5, 0.6), G.lathe([[0.17, 0], [0.19, 0.03], [0.19, 0.06]], 6), [x + 0.55, 1.92, z]).add(b.C('#2c2420', 0.5, 0.6), G.cone(0.24, 0.2, 6), [x + 0.55, 2.42, z]); b.flame([x + 0.55, 2.06, z], '#ffb648', 0.62, i % 2 === 0); });
    b.add(stone, G.lathe([[1.5, 0], [1.4, 0.3], [1.1, 0.34], [1, 0.85], [1.2, 0.95], [1.2, 1.08], [0.001, 1.1]], 12), [-9.5, 0, -1]); b.rune(-9.5, -1, 1.1, '#ffd35c', 0.3, 0.9, 1.14); const orb = b.part([-9.5, 2, -1], q => { q.add(q.L('#ffd35c'), G.gem(0.26)); q.root.add(halo('#ffd35c', 1.8, 0.6)); }); b.anim.push((_d, t) => { orb.rotation.y = t; });
    for (let i = 0; i < 34; i++) { const [tx, tz] = TREES[i % TREES.length], a = r() * 6.28, x = tx + cos(a) * (0.8 + r() * 0.8), z = tz + sin(a) * (0.8 + r() * 0.8), s = 0.5 + r() * 0.8, c = i % 3 ? '#66e0ff' : '#ff9be8'; b.add(b.C('#efe6d2'), G.cyl(0.04 * s, 0.06 * s, 0.3 * s, 6), [x, 0.15 * s, z]).add(b.L(c, 0.65), G.lathe([[0.001, 0.16], [0.1, 0.12], [0.17, 0], [0.14, -0.02]], 10), [x, 0.3 * s, z], [0, 0, 0], s); }
    for (let i = 0; i < 40; i++) { const a = i * 2.4, d = 16.5 + r() * 4, x = cos(a) * d, z = sin(a) * d; b.semak(x, z, 0.72 + r() * 0.5, i, LV); }
    if (sw) grass(b, gfx.mode === 'tinggi' ? 5200 : 2400);
    b.rays(Array.from({ length: 12 }, (_, i) => { const a = i * 2.4, d = 4 + (i % 4) * 3.4, x = cos(a) * d, z = sin(a) * d; return { p: [x + 5.5, 11, z - 3.7] as V3, to: [x, -0.5, z] as V3, w: 1.7 + (i % 3) * 0.6 }; }), '#fff0b0', 0.24);
    b.motes('#d8ffb0', 170, [36, 6, 36], 0.03, 0.1);
  }

  else if (id === '02_menara_kristal') {
    env = { sky: ['#22408f', '#a9d4ff'], fog: '#35508f', fogD: 0.008, hemi: ['#cfe0ff', '#3a3a66', 1.15], sun: '#d7e6ff', sunI: 2.4, sunDir: [10, 18, 7], exposure: 1, envI: 0.6, cam: { r: 13.1 }, stars: 0.4 };
    mirrors.push(b.floor(new THREE.CircleGeometry(16.5, 8, PI / 8), 'safir', 7)); mirrorK = 0.85;
    const st = b.T('bata', '#a9b6d8', 2.8), pal = ['#6fc3ff', '#3a63d8', '#b48cff', '#ffe39a', '#2a3fa0', '#8df0e0'];
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4, x = sin(a) * 15.2, z = cos(a) * 15.2;
      b.wall([x, 0, z], a + PI, 12.8, 16, [{ x: 0, w: 2.6, y: 7.8, h: 6.6, pal }], st);
      b.shelf([sin(a) * 14.3, 0, cos(a) * 14.3], a + PI, 7.6, 6.6, i + 3);
      const a2 = a + PI / 8; b.column(sin(a2) * 15.4, cos(a2) * 15.4, 15.5, 0.5, st); b.torch(sin(a2) * 14.7, 3.6, cos(a2) * 14.7, a2 + PI, '#7ac8ff');
      b.rib([sin(a2) * 15.2, 15.5, cos(a2) * 15.2], [sin(a2 + PI) * 15.2, 15.5, cos(a2 + PI) * 15.2], 6, 0.2, st);
    }
    // Kristal Aether + astrolab
    b.add(st, G.lathe([[1.7, 0], [1.7, 0.2], [1.45, 0.24], [1.45, 0.42], [0.001, 0.44]], 8)).add(b.gold, G.ring(1.45, 0.05, 40), [0, 0.42, 0], [PI / 2, 0, 0]); b.rune(0, 0, 3.6, '#5fb8ff', 0.15, 0.8); b.rune(0, 0, 1.3, '#bfe4ff', -0.4, 0.9, 0.47);
    const cr = b.part([0, 3.6, 0], q => { q.add(q.L('#5fbcff', 0.8), G.gem(1.05), [0, 0, 0], [0, 0, 0], [0.62, 1.75, 0.62]); for (let i = 0; i < 6; i++) q.add(q.L('#cdeaff', 0.8), G.gem(0.22), [cos(i * 1.047) * 1.2, sin(i * 2) * 0.8, sin(i * 1.047) * 1.2], [0, 0, 0], [0.6, 1.6, 0.6]); q.root.add(halo('#5fb8ff', 7.5, 0.55)); });
    b.anim.push((_d, t) => { cr.rotation.y = t * 0.5; cr.position.y = 3.6 + sin(t * 1.2) * 0.2; }); b.lights.push({ p: [0, 4, 0], c: '#69bdff', i: 110, d: 20 });
    [2.4, 3.1, 3.8].forEach((R, i) => { const g = b.part([0, 7.4, 0], q => { q.add(q.gold, G.ring(R, 0.07, 64)).add(q.gold, G.ball(0.2, 10, 8), [R, 0, 0]).add(q.L(['#ffcf6a', '#7ad0ff', '#c69bff'][i]), G.ball(0.15, 10, 8), [-R, 0, 0]); for (let k = 0; k < 24; k++) q.add(q.gold, G.box(0.03, 0.16, 0.1), [cos(k * PI / 12) * R, sin(k * PI / 12) * R, 0], [0, 0, k * PI / 12 + PI / 2]); }); b.anim.push((_d, t) => { g.rotation.set(1.1 + i * 0.35 + sin(t * 0.2) * 0.1, t * (0.25 - i * 0.06), t * 0.15); }); });
    // Meja alkimia
    TABLES.forEach(([x, z], i) => {
      const w = b.T('papan', '#d8b48e', 2), c = i % 2 ? '#b06cff' : '#3dffa6'; b.add(w, G.box(2.9, 0.14, 1.5), [x, 0.98, z]); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(w, G.lathe([[0.09, 0], [0.06, 0.2], [0.11, 0.5], [0.07, 0.95]], 8), [x + u * 1.28, 0, z + v * 0.6]);
      b.add(b.C('#2b2d38', 0.4, 0.7), G.lathe([[0.001, 0], [0.32, 0.05], [0.46, 0.3], [0.42, 0.55], [0.48, 0.6]], 18), [x - 0.4, 1.08, z]).add(b.L(c), G.cyl(0.41, 0.41, 0.03, 18), [x - 0.4, 1.6, z]); const h = halo(c, 1.8, 0.55); h.position.set(x - 0.4, 1.8, z); b.root.add(h);
      ['#d8262f', '#e0a02c', '#2f7fe8'].forEach((k, j) => b.botol([x + 0.42 + j * 0.3, 1.05, z + (j % 2) * 0.32 - 0.15], k, [0, 2, 1][j])); b.add(b.C('#8c2a2a'), G.box(0.5, 0.1, 0.36), [x + 0.8, 1.1, z - 0.4], [0, 0.4, 0]); if (i < 2) b.lights.push({ p: [x, 2.2, z], c, i: 16, d: 7 });
    });
    // Buku melayang
    for (let i = 0; i < (sw ? 12 : 5); i++) { const a = i * 0.9, R = 7 + (i % 4) * 1.6, g = b.part([cos(a) * R, 5 + (i % 5) * 0.9, sin(a) * R], q => { for (const s of [-1, 1]) q.add(q.C(['#7a2323', '#27407c', '#1f4a3c'][i % 3]), G.box(0.42, 0.04, 0.6), [s * 0.2, 0.05, 0], [0, 0, s * 0.3]).add(q.C('#f4ead2'), G.box(0.38, 0.05, 0.54), [s * 0.19, 0.09, 0], [0, 0, s * 0.3]); }); b.anim.push((_d, t) => { g.rotation.y = t * 0.3 + i; g.rotation.x = 0.4; g.position.y = 5 + (i % 5) * 0.9 + sin(t * 1.1 + i) * 0.25; }); }
    b.rays([0, 1, 2, 3].flatMap(i => { const a = (i + 0) * PI / 4 - 0.1; return [{ p: [sin(a) * 15, 13, cos(a) * 15] as V3, to: [sin(a) * 2 - 3, -1, cos(a) * 2 - 3] as V3, w: 2.8 }]; }), '#9cc8ff', 0.36);
    b.motes('#a9dcff', 150, [26, 9, 26]);
  }

  else if (id === '03_katakomba_bara') {
    env = { sky: ['#1a0a0c', '#5c1c10'], fog: '#3a140d', fogD: 0.017, hemi: ['#ffb68a', '#6a2a1c', 1.5], sun: '#ffb070', sunI: 1.7, sunDir: [-6, 18, -9], exposure: 1.05, envI: 0.4, cam: { hx: 17, hz: 21 }, stars: 0 };
    const fl = b.floor(new THREE.PlaneGeometry(23.6, 36), 'basal', 6); mirrors.push(fl); mirrorK = 0.45;
    const lm = tex('lava'), mat = b.own(new THREE.MeshBasicMaterial({ map: lm.map, color: new THREE.Color(1, 1, 1).multiplyScalar(gfx.mode === 'tinggi' ? 1.9 : 1.25) })), lava = b.mesh(new THREE.PlaneGeometry(80, 80), mat, [0, -1.7, 0], [-PI / 2, 0, 0]); lm.map.repeat.set(9, 9); b.anim.push((_d, t) => { lm.map.offset.set(sin(t * 0.1) * 0.04, t * 0.018); lava.position.y = -1.7 + sin(t * 0.7) * 0.05; });
    const st = b.T('basal', '#ffffff', 4), r = rng(5);
    for (const s of [-1, 1]) { b.add(st, G.box(0.7, 2.6, 36.4), [s * 11.9, -0.9, 0]); for (let z = -17; z <= 17; z += 2.4) b.add(st, G.box(0.85, 0.55 + r() * 0.25, 1.5), [s * 11.85, 0.35, z], [0, r() * 0.1, 0]); for (let i = 0; i < 16; i++) b.add(st, G.rock(3 + r() * 2.6, i + (s > 0 ? 20 : 0), 2), [s * (21 + r() * 4), 1.5 + (i % 4) * 4, -21 + (i / 16) * 44], [r(), r() * 6, r()], [0.8, 1.3, 1]); }
    for (let i = 0; i < 14; i++) b.add(st, G.rock(3.4 + r() * 2, i + 70, 2), [-20 + i * 3.1, 2 + (i % 3) * 4.4, -27 - r() * 2], [r(), r() * 6, 0], [1, 1.4, 0.8]);
    for (const z of [18, -18]) b.add(st, G.box(24, 2.6, 0.8), [0, -1.2, z]);
    const dk = b.T('basal', '#c9b3ab', 2.6), iron = b.C('#2a2224', 0.45, 0.8);
    PILLARS_BARA.forEach(([x, z], i) => { const h = 5.6 + (i % 3) * 0.5; b.add(dk, G.box(2.3, 0.5, 2.3), [x, 0.25, z]).add(dk, G.cyl(0.72, 0.95, h, 8), [x, h / 2 + 0.3, z]).add(dk, G.box(1.9, 0.4, 1.9), [x, h + 0.4, z], [0, 0.2 * (i % 3), 0]).add(iron, G.lathe([[0.3, 0], [0.75, 0.2], [0.95, 0.6], [0.88, 0.62], [0.6, 0.3]], 12), [x, h + 0.55, z]); for (let k = 0; k < 3; k++) b.add(b.L('#ff5a14', 0.9), G.box(0.07, 0.8, 0.05), [x + (x < 0 ? 0.84 : -0.84), 1.6 + k, z + (k - 1) * 0.16], [0, PI / 2, (k - 1) * 0.5]); b.flame([x, h + 1, z], '#ff7a1c', 2.6, i % 2 === 0); });
    for (let i = 0; i < 6; i++) { const x = i % 2 ? 7 : -7, z = -13 + i * 5; for (let k = 0; k < 12; k++) b.add(iron, G.ring(0.16, 0.045, 10), [x, 13 - k * 0.42, z], [0, (k % 2) * PI / 2, 0], [0.7, 1.2, 1]); b.add(iron, G.lathe([[0.5, 0], [0.55, 0.1], [0.5, 0.2]], 10), [x, 7.8, z]); b.flame([x, 8, z], '#ff8a2c', 1.3, false); }
    b.rune(0, -10, 4.4, '#ff5a1c', 0.12, 0.95); b.add(b.C('#8a4a20', 0.4, 0.8), G.ring(4.5, 0.09, 60), [0, 0.04, -10], [PI / 2, 0, 0]);
    // Gerbang di belakang boss
    const o = frame(9, 9.5, 5.6, 7.4); b.add(dk, new THREE.ExtrudeGeometry(o, { depth: 1.6, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.1, bevelSegments: 1, curveSegments: 7 }), [0, 0, -20.2]);
    b.lorong(5.6, 7.4, [0, 0, -19.6], 0, ['#2a0f0c', '#a2300f', '#ffb04a'], 2.6); const gh = halo('#ff6a1c', 15, 0.36); gh.position.set(0, 4, -18.6); b.root.add(gh);
    for (const s of [-1, 1]) b.lights.push({ p: [s * 14, 1.5, 0], c: '#ff5a14', i: 120, d: 20 });
    b.rays([[-3, 4], [4, -4], [0, -10]].map(([x, z]) => ({ p: [x - 4, 17, z - 6] as V3, to: [x, -0.5, z] as V3, w: 3.4 })), '#ff9a50', 0.24);
    b.motes('#ff8a3c', 210, [40, 10, 40], 0.9, 0.09);
  }

  else if (id === '04_benteng_gerhana') {
    env = { sky: ['#08040f', '#57206e'], fog: '#2c1145', fogD: 0.011, hemi: ['#d9b8ff', '#3a1a52', 1], sun: '#ff9ad8', sunI: 2, sunDir: [2, 13, -17], exposure: 1.08, envI: 0.55, cam: null, stars: 1, glowSky: { dir: [0, 7, -19], color: '#e0409a', size: 0.34 } };
    mirrors.push(b.floor(new THREE.CircleGeometry(18.6, 64), 'obsidian', 7)); mirrorK = 1;
    const ob = b.T('obsidian', '#cbb8ea', 3, 0.3), gl = b.L('#c64bff'), gd = b.C('#a97a3f', 0.35, 0.85), r = rng(8);
    b.add(ob, G.lathe([[18.6, 0], [18.9, -0.6], [16.5, -2.4], [11, -6.5], [4, -11], [0.001, -13]], 28)); b.add(gd, G.ring(18.3, 0.09, 96), [0, 0.03, 0], [PI / 2, 0, 0]).add(gl, G.ring(17.9, 0.035, 96), [0, 0.03, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; b.add(ob, G.cone(0.3, 1.1 + (i % 3) * 0.6, 5), [cos(a) * 18.7, 0.4, sin(a) * 18.7], [sin(a) * 0.35, 0, -cos(a) * 0.35]); }
    b.rune(0, 0, 6.2, '#e04bd0', 0.08, 0.95); b.rune(0, 0, 3, '#ffb35c', -0.2, 0.7);
    PILLARS_GERHANA.forEach(([x, z], i) => { const h = 4 + (i % 3); b.column(x, z, h + 1.2, 0.62, ob, gd); for (let k = 0; k < 4; k++) b.add(gl, G.box(0.05, 0.7, 0.05), [x * 0.955, 1.3 + k * 0.75, z * 0.955], [0, Math.atan2(-x, -z), k % 2 ? 0.45 : -0.45]); const f = b.part([x, h + 3, z], q => { q.add(q.T('obsidian', '#cbb8ea', 3, 0.3), G.cyl(0.5, 0.62, 2.2, 8), [0, 0, 0], [0.2, i, 0.15]).add(q.C('#a97a3f', 0.35, 0.85), G.ring(0.62, 0.05, 20), [0, 0.6, 0], [PI / 2 + 0.2, 0, 0]).add(q.L('#c64bff'), G.gem(0.24), [0, -1.6, 0]); }); b.anim.push((_d, t) => { f.position.y = h + 3 + sin(t * 0.8 + i) * 0.3; f.rotation.y = t * 0.12 + i; }); });
    // Tahta
    for (let i = 0; i < 4; i++) b.add(ob, G.box(8.4 - i * 1.3, 0.35, 4.2 - i * 0.6), [0, 0.17 + i * 0.35, -16]);
    b.add(ob, G.box(2.4, 0.7, 1.7), [0, 1.75, -16]).add(b.C('#5a1a4a', 0.9), G.box(2, 0.14, 1.5), [0, 2.15, -15.9]); const o = arch(0, 0, 2.9, 6, false) as THREE.Shape; b.add(ob, new THREE.ExtrudeGeometry(o, { depth: 0.5, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.08, bevelSegments: 1 }), [0, 1.4, -17.2]).add(gd, G.ring(0.85, 0.08, 32), [0, 5.2, -16.55]).add(gl, G.ring(0.66, 0.05, 32), [0, 5.2, -16.55]);
    for (const s of [-1, 1]) { b.add(ob, G.box(0.45, 1.3, 1.6), [s * 1.35, 2.2, -16]).add(gd, G.ball(0.24, 10, 8), [s * 1.35, 3, -15.3]); for (let i = 0; i < 4; i++) b.add(ob, lock([s * 1.3, 3 + i, -16.9], [s * (2.6 + i * 0.3), 4 + i * 1.2, -17.1], [s * (2.3 + i * 0.5), 6 + i * 1.3, -17], 0.24, '#fff', [0, 3, -17], 0.8)); }
    // 4 patung ksatria
    [[-8.6, -14.6], [8.6, -14.6], [-15.9, -7.4], [15.9, -7.4]].forEach(([x, z]) => { const k = new THREE.Matrix4().makeRotationY(Math.atan2(-x, -z)).setPosition(x * 1.03, 0, z * 1.03); b.add(ob, G.box(1.7, 1, 1.7), [0, 0.5, 0], [0, 0, 0], 1, k).add(ob, G.lathe([[0.75, 0], [0.5, 1.2], [0.62, 1.9], [0.7, 2.4], [0.28, 2.65]], 10), [0, 1, 0], [0, 0, 0], [1, 1, 0.75], k).add(ob, G.ball(0.36, 10, 8), [0, 3.95, 0], [0, 0, 0], [0.9, 1.15, 1], k).add(gl, G.box(0.4, 0.06, 0.06), [0, 3.98, 0.34], [0, 0, 0], 1, k).add(ob, G.box(0.16, 2.9, 0.06), [0, 2.2, 0.75], [0, 0, 0], 1, k).add(gd, G.box(0.8, 0.1, 0.12), [0, 3.3, 0.75], [0, 0, 0], 1, k); for (const s of [-1, 1]) b.add(ob, G.ball(0.4, 10, 8), [s * 0.7, 3.3, 0], [0, 0, 0], [1, 0.8, 1], k); });
    // Gerhana raksasa
    const ec = b.part([0, 15.5, -46], q => { q.add(q.C('#020104', 1), new THREE.SphereGeometry(8.6, 40, 30)).add(q.L('#ff5ab0', 1.25), G.ring(8.75, 0.24, 90)).add(q.L('#ffd08a', 0.9), G.ring(9.05, 0.07, 90)); for (const [c, s, a] of [['#ff3d8f', 46, 0.75], ['#9a3cff', 74, 0.5]] as const) { const h = halo(c, s, a); h.position.z = -3; q.root.add(h); } }); (ec.children as THREE.Mesh[]).forEach(m => { const q = m.material as THREE.Material & { fog?: boolean }; q.fog = false; });
    [12.5, 15].forEach((R, i) => { const g = b.part([0, 15.5, -45], q => { q.add(q.C('#a97a3f', 0.4, 0.8), G.ring(R, 0.14, 90)); for (let k = 0; k < 16; k++) q.add(q.L(i ? '#ffb35c' : '#e04bd0', 0.8), G.gem(0.4), [cos(k * PI / 8) * R, sin(k * PI / 8) * R, 0], [0, 0, 0], [0.6, 1.4, 0.6]); }); b.anim.push((_d, t) => { g.rotation.set(sin(t * 0.13 + i) * 0.35, cos(t * 0.1) * 0.35, t * (i ? -0.05 : 0.07)); }); });
    for (let i = 0; i < 22; i++) { const a = i * 2.4, d = 26 + r() * 20, y = -5 + r() * 16, q = b.part([cos(a) * d, y, sin(a) * d], k => k.add(k.T('obsidian', '#9b86c4', 4, 0.3), G.rock(0.9 + r() * 2.2, i, 1), [0, 0, 0], [0, 0, 0], [1, 1.4, 1])); b.anim.push((_d, t) => { q.position.y = y + sin(t * 0.4 + i) * 0.5; q.rotation.y = t * 0.05 + i; }); }
    b.lights.push({ p: [0, 6, -13], c: '#ff4da6', i: 130, d: 24 }, { p: [-11, 4, 5], c: '#a04bff', i: 60, d: 17 }, { p: [11, 4, 5], c: '#a04bff', i: 60, d: 17 });
    b.rays([[-6, -2], [6, -2], [0, 4], [-11, 5], [11, 5]].map(([x, z]) => ({ p: [x * 0.6, 15, z - 17] as V3, to: [x, -0.5, z] as V3, w: 3.2 })), '#e868c8', 0.16);
    b.motes('#e87bff', 200, [38, 11, 38], 0.55, 0.1);
  }

  else if (id === '05_arena_duel') {
    env = { sky: ['#37508f', '#ffb469'], fog: '#c58b62', fogD: 0.006, hemi: ['#ffdcb0', '#5d4a55', 1.15], sun: '#ffc070', sunI: 3, sunDir: [-15, 10, -9], exposure: 1, envI: 0.55, cam: { r: 15.5 }, stars: 0.15, glowSky: { dir: [-15, 6, -9], color: '#ffd28a', size: 0.32 } };
    mirrors.push(b.floor(new THREE.CircleGeometry(16.2, 64), 'duel', 7)); mirrorK = 0.7;
    const st = b.T('bata', '#f0dfc6', 2.8);
    b.add(b.gold, G.ring(14, 0.07, 96), [0, 0.025, 0], [PI / 2, 0, 0]).add(b.L('#ffc04d', 0.8), G.ring(14.2, 0.04, 96), [0, 0.04, 0], [PI / 2, 0, 0]).add(b.L('#6fc3ff', 0.7), G.box(28, 0.02, 0.09), [0, 0.02, 0]); b.rune(0, 0, 3.4, '#ffd35c', 0.1, 0.9);
    PILLARS_DUEL.forEach(([x, z]) => b.column(x, z, 4.6, 0.82, st));
    // Tribun bertingkat
    b.add(st, G.lathe([[16.2, 0], [16.2, 2.6], [16.6, 2.6], [16.6, 2.2], [18.2, 2.2], [18.2, 3.3], [19.8, 3.3], [19.8, 4.4], [21.4, 4.4], [21.4, 5.5], [23, 5.5], [23, 11], [23.8, 11], [23.8, 0]], 64)).add(b.gold, G.ring(16.4, 0.09, 96), [0, 2.66, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) * PI / 8; b.column(sin(a) * 22.6, cos(a) * 22.6, 11.6, 0.5, st); b.rib([sin(a) * 22.6, 11.6, cos(a) * 22.6], [sin(a + PI / 8) * 22.6, 11.6, cos(a + PI / 8) * 22.6], 2, 0.2, st); if (i % 2) b.torch(sin(a) * 16.25, 1.7, cos(a) * 16.25, a + PI, '#ffb648'); if (i % 2 === 0) b.banner([sin(a) * 22, 10.6, cos(a) * 22], a + PI, HOUSE_IDS[(i / 2) % 4], 2.4, 4.6); }
    const rel = b.T('papan', '#c79a68', 2); for (const [R, y] of [[18.2, 3.34], [19.8, 4.44], [21.4, 5.54]]) b.add(rel, G.ring(R, 0.075, 96), [0, y, 0], [PI / 2, 0, 0]); for (let i = 0; i < 64; i++) { const a = (i + 0.5) / 64 * 6.283; b.add(rel, G.cyl(0.05, 0.06, 0.4, 6), [sin(a) * 16.4, 2.86, cos(a) * 16.4]); } b.add(rel, G.ring(16.4, 0.07, 96), [0, 3.06, 0], [PI / 2, 0, 0]);
    const seg = new THREE.Shape([new THREE.Vector2(-0.24, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0, -0.62)]); for (let i = 0; i < 128; i++) { const a = (i + 0.5) / 128 * 6.283, k = (i % 8) / 8 + 1 / 16, H = HOUSES[HOUSE_IDS[Math.floor(((a + PI / 8) / 6.283) * 8) % 4]]; b.add(b.C(i % 2 ? H.warnaAksen : shade(H.warnaUtama, 0.05), 0.9), new THREE.ShapeGeometry(seg), [sin(a) * 16.1, 2.5 - 4 * k * (1 - k) * 0.5, cos(a) * 16.1], [0, a + PI, (k - 0.5) * 0.5]); }
    crowd(b);
    b.rays([-8, -2, 4, 10].map(o => ({ p: [-20 + o * 0.3, 13, -13 + o] as V3, to: [4 + o * 0.3, -1, 3 + o] as V3, w: 3.4 })), '#ffb860', 0.26);
    b.motes('#ffe0a0', 110, [28, 8, 28]);
  }

  else {
    const H = HOUSES[theme], V: Record<HouseId, { env: Partial<MapEnv>; floor: TexKind; pal: string[]; wall: string; ray: string }> = {
      pyrendor: { env: { hemi: ['#ffd2a0', '#5a2c22', 1.15], sun: '#ffb870', fog: '#7a4630', sky: ['#40283a', '#f0a060'] }, floor: 'papan', pal: ['#f59e0b', '#b91c1c', '#ffcf70', '#7c1d1d'], wall: '#e2bfa2', ray: '#ffb060' },
      vesperyn: { env: { hemi: ['#a8f0d8', '#17403a', 1.1], sun: '#a8ffe0', fog: '#1d5a4c', sky: ['#062a28', '#1f8a70'] }, floor: 'marmer_hitam', pal: ['#10b981', '#065f46', '#8df0d0', '#0b3b38'], wall: '#a3bdb0', ray: '#6fffd0' },
      aetheris: { env: { hemi: ['#c4d6ff', '#2c3266', 1.1], sun: '#cfdcff', fog: '#2f4486', sky: ['#0a1238', '#4a68c0'], stars: 1 }, floor: 'safir', pal: ['#38bdf8', '#1d4ed8', '#ffd48a', '#24307a'], wall: '#aeb9dc', ray: '#a0c4ff' },
      alderhart: { env: { hemi: ['#fff0c0', '#5a6a30', 1.3], sun: '#ffe6a0', fog: '#b8a864', sky: ['#7fb0d0', '#fff0c0'] }, floor: 'papan', pal: ['#fde047', '#84cc16', '#fff7d0', '#b45309'], wall: '#ecdcb4', ray: '#ffe890' },
    };
    const v = V[theme];
    env = { sky: ['#000', '#fff'], fog: '#000', fogD: 0.01, hemi: ['#fff', '#000', 1], sun: '#fff', sunI: 2.2, sunDir: [9, 14, 5], exposure: 1.02, envI: 0.5, cam: { r: 12.6 }, stars: 0, ...v.env };
    mirrors.push(b.floor(new THREE.CircleGeometry(14, 12), v.floor, 6)); mirrorK = v.floor === 'papan' ? 0.3 : 0.8;
    const st = b.T('bata', v.wall, 2.8);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; const back = i === 6; b.wall([sin(a) * 13, 0, cos(a) * 13], a + PI, 7.1, 9, back ? [] : [{ x: 0, w: 2.2, y: 2.6, h: 5.2, pal: v.pal }], st); const a2 = a + PI / 12; b.column(sin(a2) * 13.1, cos(a2) * 13.1, 9, 0.36, st); if (i % 3 === 1) b.torch(sin(a2) * 12.6, 2.9, cos(a2) * 12.6, a2 + PI, theme === 'vesperyn' ? '#5fffc4' : theme === 'aetheris' ? '#8fc4ff' : '#ffac4a'); if (i < 6) b.rib([sin(a2) * 13, 9, cos(a2) * 13], [-sin(a2) * 13, 9, -cos(a2) * 13], 4.6, 0.17, st); }
    const pm = permadaniBulat(theme); b.kain.set('bulat', pm); b.mesh(new THREE.CircleGeometry(6.6, 72).rotateX(-PI / 2), b.own(new THREE.MeshStandardMaterial({ map: pm, roughness: 0.96 })), [0, 0.022, 0]).receiveShadow = true;
    const wd = b.T('papan', '#d8b48e', 2);
    b.add(wd, G.lathe([[0.9, 0], [0.7, 0.12], [0.35, 0.3], [0.35, 0.65], [1.6, 0.78], [1.6, 0.9], [0.001, 0.92]], 28)).add(b.gold, G.ring(1.6, 0.04, 44), [0, 0.86, 0], [PI / 2, 0, 0]); b.rune(0, 0, 1.35, H.warnaCahaya, 0.3, 0.95, 0.96); waystone(b, 0, 2.05, 0, 0.55, H.warnaCahaya);
    for (const [x, z] of [[3.9, 3.9], [-3.9, 3.9], [3.9, -3.9], [-3.9, -3.9]]) { sofa(b, new THREE.Matrix4().makeRotationY(Math.atan2(-x, -z)).setPosition(x, 0, z), shade(H.warnaUtama, -0.3), H.warnaAksen); }
    mirror(b, -10.4, 0, PI / 2);
    // Mimbar Kodeks
    b.add(wd, G.lathe([[0.5, 0], [0.4, 0.1], [0.14, 0.25], [0.14, 0.95]], 12), [10, 0, 0]).add(wd, G.box(0.75, 0.08, 1), [10, 1.1, 0], [0, 0, 0.4]); for (const s of [-1, 1]) b.add(b.C('#f7edd6'), G.box(0.6, 0.08, 0.44), [9.97, 1.2, s * 0.22], [s * 0.1, 0, 0.4]); b.add(b.L(H.warnaCahaya, 0.7), G.gem(0.1), [9.9, 1.6, 0]);
    // Penanda khas di utara
    if (theme === 'pyrendor') {
      const o = frame(6.4, 6.6, 3.4, 3.4); b.add(b.T('bata', '#b89a86', 2), new THREE.ExtrudeGeometry(o, { depth: 2.2, bevelEnabled: false }), [0, 0, -12.4]).add(b.C('#120807', 1), G.box(3.6, 3.6, 0.2), [0, 1.7, -12.2]).add(wd, G.box(6.8, 0.3, 0.9), [0, 3.9, -9.9]);
      for (let i = 0; i < 4; i++) b.add(b.T('kulit_kayu', '#8a7060', 1), G.cyl(0.16, 0.16, 2.3, 8), [(i % 2) * 0.2 - 0.1, 0.2 + i * 0.2, -11 + (i % 2) * 0.3], [0, i * 0.4 - 0.5, PI / 2]); for (const [x, s] of [[-0.7, 2.4], [0, 3.4], [0.7, 2.5]]) b.flame([x, 0.6, -11], '#ff7a1c', s, x === 0); b.banner([0, 8.4, -10.1], 0, theme, 2, 3.4);
    } else if (theme === 'vesperyn') {
      b.mesh(new THREE.ShapeGeometry(arch(0, 0, 7, 7.4, false) as THREE.Shape, 10), b.own(new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float t; void main(){ vec2 p=u*1.3; float c=0.; for(int i=0;i<4;i++){ float f=float(i); p+=vec2(sin(p.y*1.4+t*.5+f),cos(p.x*1.2+t*.4+f*2.))*.45; c+=.5/abs(sin(p.x+p.y)*3.+.25);} vec3 k=mix(vec3(.01,.12,.12),vec3(.05,.5,.4),clamp(u.y/7.,0.,1.)); gl_FragColor=vec4(k+vec3(.25,1.,.8)*c*.11,1.); }' })), [0, 0.4, -11.9]);
      const m = b.root.children.at(-1) as THREE.Mesh; b.anim.push((_d, t) => { (m.material as THREE.ShaderMaterial).uniforms.t.value = t; }); const o = frame(8.4, 8.6, 7, 7.4); b.add(b.C('#c4d2d8', 0.3, 0.85), new THREE.ExtrudeGeometry(o, { depth: 0.6, bevelEnabled: false }), [0, 0.4, -12]); for (const s of [-1, 1]) b.shelf([s * 5.9, 0, -9.6], -s * 0.55, 2.8, 5, 9 + s); b.lights.push({ p: [0, 3.5, -9.5], c: '#4dffc0', i: 70, d: 14 });
    } else if (theme === 'aetheris') {
      const g = b.gold; b.add(wd, G.lathe([[1.4, 0], [1.4, 0.2], [0.4, 0.4], [0.3, 1.9]], 14), [0, 0, -10]).add(g, G.lathe([[0.3, -2.2], [0.34, -2.1], [0.34, -0.4], [0.46, -0.3], [0.46, 1.4], [0.62, 1.5], [0.62, 2.7], [0.72, 2.75], [0.72, 2.9], [0.55, 2.9]], 20), [0, 2.9, -10], [-0.75, 0, 0]).add(b.L('#a8dcff', 0.9), G.cyl(0.58, 0.58, 0.03, 20), [0, 4.95, -11.93], [-0.75, 0, 0]);
      [1.5, 1.9, 2.3].forEach((R, i) => { const o = b.part([-4.6, 4.2, -8.4], q => { q.add(q.gold, G.ring(R, 0.045, 48)).add(q.L(['#ffd48a', '#6fc3ff', '#ff9ac0'][i]), G.ball(0.13 + i * 0.04, 10, 8), [R, 0, 0]); if (!i) q.add(q.L('#ffe9b0'), G.ball(0.42, 14, 10)); }); b.anim.push((_d, t) => { o.rotation.set(1.2 + i * 0.3, t * (0.5 - i * 0.12), 0); }); }); b.motes('#dbe8ff', 160, [22, 9, 22], 0, 0.12);
    } else {
      b.tree(0, -10.3, 4.6, 5, ['#8bbf3f', '#c8d84a', '#f0c84a', '#6aa63a']); const r = rng(4); for (let i = 0; i < 40; i++) { const a = 1.7 + (i / 40) * 2.9, x = sin(a) * (10.6 + r()), z = cos(a) * (10.6 + r()); const s = 0.5 + r() * 0.6; b.add(b.C('#a8623c', 0.9), G.lathe([[0.001, 0], [0.2, 0], [0.28, 0.35], [0.3, 0.36]], 10), [x, 0, z], [0, 0, 0], s); for (let k = 0; k < 5; k++) b.add(b.leaf(k % 2 ? '#5f9a38' : '#7db548'), lock([x, 0.3 * s, z], [x + cos(k * 1.26) * 0.25, 0.8 * s, z + sin(k * 1.26) * 0.25], [x + cos(k * 1.26) * 0.5 * s, 0.8 * s, z + sin(k * 1.26) * 0.5 * s], 0.1 * s, '#fff', [x, 0, z])); if (i % 2) b.add(b.L(['#ffd35c', '#ff9ac0', '#fff0b0'][i % 3], 0.6), G.gem(0.09), [x, 0.95 * s, z]); }
      for (let i = 0; i < 12; i++) { const h = halo('#ffe27a', 0.7, 0.8); h.position.set(sin(i * 2.4) * 2, 4 + (i % 4) * 0.6, -10 + cos(i * 2.4) * 2); b.root.add(h); }
    }
    b.rays([0.9, 1.5, 2.1].map(a => ({ p: [sin(a) * 12.8, 7.6, cos(a) * 12.8] as V3, to: [sin(a) * 1 - 2, -1, cos(a) - 2] as V3, w: 2.4 })), v.ray, 0.32); b.motes(H.warnaCahaya, 90, [20, 6, 20]);
    b.lights.push({ p: [0, 3.2, 0], c: H.warnaCahaya, i: 30, d: 11 });
  }

  b.bake();
  // Lampu dinamis dibatasi per mode grafik
  const max = gfx.mode === 'tinggi' ? 6 : gfx.mode === 'sedang' ? 3 : 0;
  const ls = [...b.lights].sort((x, y) => y.i - x.i).slice(0, max).map(l => { const p = new THREE.PointLight(l.c, l.i, l.d, 1.8); p.position.set(...l.p); b.root.add(p); return { p, i: l.i }; });
  return {
    group: b.root, env, doors, mirrors, mirrorY, mirrorK,
    update(dt, t, cam) {
      for (const f of b.anim) f(dt, t, cam);
      for (const f of b.flames) { const k = 0.88 + sin(t * 13 + f.ph) * 0.1 + sin(t * 23 + f.ph * 2) * 0.06; f.o.scale.set(f.s * (0.95 + k * 0.08), f.s * k * 1.08, f.s); (f.h.material as THREE.SpriteMaterial).opacity = 0.42 + k * 0.16; }
      ls.forEach((l, i) => { l.p.intensity = l.i * (0.94 + sin(t * 11 + i * 2) * 0.06); });
    },
    dispose() { b.root.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); if ((o as THREE.Sprite).isSprite) (o as THREE.Sprite).material.dispose(); }); b.mats.forEach(m => m.dispose()); b.kain.forEach(t => t.dispose()); b.root.removeFromParent(); },
  };
}

function waystone(b: Builder, x: number, y: number, z: number, s: number, c = '#64c8ff') {
  const core = b.part([x, y, z], q => { q.add(q.L(c, 0.9), G.gem(0.62 * s), [0, 0, 0], [0, 0, 0], [0.7, 1.7, 0.7]).add(q.L('#ffffff', 0.7), G.gem(0.3 * s), [0, 0, 0], [0, 0, 0], [0.7, 1.7, 0.7]); q.root.add(halo(c, 4.6 * s, 0.6)); });
  const rings = [1.35, 1.6].map((R, i) => b.part([x, y, z], q => { q.add(q.gold, G.ring(R * s, 0.055 * s, 48)); for (let k = 0; k < 4; k++) q.add(q.L(c), G.gem(0.12 * s), [cos(k * PI / 2) * R * s, sin(k * PI / 2) * R * s, 0]); void i; }));
  b.anim.push((_d, t) => { core.rotation.y = t * 0.9; core.position.y = y + sin(t * 1.5) * 0.12 * s; rings[0].rotation.set(sin(t * 0.5) * 0.5, t * 0.7, 0); rings[1].rotation.set(PI / 2 + cos(t * 0.4) * 0.4, 0, t * 0.5); });
}
function mirror(b: Builder, x: number, z: number, ry = 0) {
  const k = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), o = arch(0, 0.25, 2, 3.5, false) as THREE.Shape; o.holes.push(arch(0, 0.45, 1.55, 3.05, true) as THREE.Path);
  b.add(b.gold, new THREE.ExtrudeGeometry(o, { depth: 0.2, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1, curveSegments: 8 }), [0, 0, 0], [0, 0, 0], 1, k).add(b.gold, G.gem(0.18), [0, 3.85, 0.1], [0, 0, 0], 1, k);
  for (const s of [-1, 1]) b.add(b.gold, G.box(0.16, 0.3, 0.9), [s * 0.9, 0.15, 0.1], [0, 0, 0], 1, k);
  b.add(b.bucket('kaca', 0, false, () => new THREE.MeshStandardMaterial({ color: '#cfe4ff', metalness: 1, roughness: 0.06, envMapIntensity: 2.2, emissive: '#23406e', emissiveIntensity: 0.5 })), new THREE.ShapeGeometry(arch(0, 0.45, 1.55, 3.05, false) as THREE.Shape, 8), [0, 0, 0.1], [0, 0, 0], 1, k);
}
/** Daun: kartu bertekstur dengan normal bola, supaya tajuk tampak rimbun dan lembut. */
let leafT: THREE.Texture | null = null;
function leafCards(b: Builder) {
  if (!leafT) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, r = rng(21);
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 46, k = 150 + r() * 105; x.save(); x.translate(64 + cos(a) * d, 64 + sin(a) * d); x.rotate(a + r()); x.fillStyle = `rgb(${k},${k},${k})`; x.beginPath(); x.moveTo(-12, 0); x.quadraticCurveTo(0, -9, 14, 0); x.quadraticCurveTo(0, 9, -12, 0); x.fill(); x.restore(); }
    leafT = new THREE.CanvasTexture(c); leafT.colorSpace = THREE.SRGBColorSpace;
  }
  const L = b.cards, n = L.length, pos = new Float32Array(n * 18), nor = new Float32Array(n * 18), uv = new Float32Array(n * 12), col = new Float32Array(n * 18), r = rng(77), N = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), c = new THREE.Color();
  const Q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  L.forEach((o, i) => {
    N.set(o.n[0] + (r() - 0.5) * 1.3, o.n[1] + (r() - 0.5) * 1.3, o.n[2] + (r() - 0.5) * 1.3).normalize(); X.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(N).normalize(); Y.crossVectors(N, X); c.set(o.c).multiplyScalar(0.75 + r() * 0.5);
    Q.forEach(([u, v], j) => { const k = i * 18 + j * 3, h = o.s / 2; pos[k] = o.p[0] + (X.x * u + Y.x * v) * h; pos[k + 1] = o.p[1] + (X.y * u + Y.y * v) * h; pos[k + 2] = o.p[2] + (X.z * u + Y.z * v) * h; nor[k] = o.n[0]; nor[k + 1] = o.n[1] + 0.25; nor[k + 2] = o.n[2]; c.toArray(col, k); uv[i * 12 + j * 2] = (u + 1) / 2; uv[i * 12 + j * 2 + 1] = (v + 1) / 2; });
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = cutaway(b.own(new THREE.MeshStandardMaterial({ map: leafT, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }))), o = m.onBeforeCompile;
  m.onBeforeCompile = (s, q) => { o(s, q); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; b.root.add(q); b.cards = [];
}
/** Rumput instanced yang bergoyang tertiup angin. */
function grass(b: Builder, n: number) {
  const pos: number[] = [], w = 0.035; for (let i = 0; i < 3; i++) { const a = i * 2.1, c = cos(a), s = sin(a), l = 0.09; pos.push(-w * c, 0, -w * s, w * c, 0, w * s, l * s, 0.34 + i * 0.05, -l * c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(9).fill([0, 1, 0]).flat(), 3));
  const mat = b.own(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 })), u = { value: 0 };
  mat.onBeforeCompile = s => { s.uniforms.uT = u; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position; vec3 ip=vec3(instanceMatrix[3]); float sw=position.y*position.y*1.6; transformed.x+=sin(uT*1.8+ip.x*.6+ip.z*.4)*sw; transformed.z+=cos(uT*1.4+ip.x*.4)*sw*.6;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;'); };
  const im = new THREE.InstancedMesh(g, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), r = rng(12), c = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0); let k = 0;
  while (k < n) { const x = (r() - 0.5) * 44, z = (r() - 0.5) * 44; if (Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 0.7 || (Math.abs(x - sin(z * 0.2) * 1.5) < 1.5 && z > -12 && r() > 0.12)) continue; if (Math.max(Math.abs(x), Math.abs(z)) > 19) continue; const s = 0.6 + r() * 1.1; m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(Y, r() * 6.3), new THREE.Vector3(s * 1.3, s, s * 1.3)); im.setMatrixAt(k, m); im.setColorAt(k, c.set(['#6f9f45', '#89b653', '#527f3a', '#a8c868'][Math.floor(r() * 4)])); k++; }
  im.receiveShadow = true; im.frustumCulled = false; b.root.add(im); b.anim.push((_d, t) => { u.value = t; });
}
/** Penonton arena dalam warna 4 asrama. */
/** Penonton: murid berjubah asrama dengan empat sikap (sorak, tepuk, panji, topi), bergerak bergelombang mengelilingi tribun. */
function crowd(b: Builder) {
  type P = [THREE.BufferGeometry, string | number, number, V3?, V3?, (V3 | number)?]; // geometri, warna, 0 = ikut warna asrama, 1 = warna sendiri, 2 = warna rambut
  const kulit = '#f0c29c', jubah = (() => { const g = G.lathe([[0.36, 0], [0.33, 0.3], [0.25, 0.78], [0.23, 0.98], [0.1, 1.08]], 14), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), w = 1 + 0.12 * cos(Math.atan2(p.getZ(k), p.getX(k)) * 7) * Math.max(0, 1 - y / 0.8); p.setXYZ(k, p.getX(k) * w * 1.08, y, p.getZ(k) * w * 0.86); } g.computeVertexNormals(); return g; });
  const lengan = (x: number, y: number, z: number, s: number): P[] => { const A = new THREE.Vector3(s * 0.2, 0.95, 0), B = new THREE.Vector3(x, y, z), d = B.clone().sub(A), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())), r: V3 = [e.x, e.y, e.z]; return [[G.cyl(0.115, 0.07, L, 6), 0.86, 0, [(A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2], r], [G.ball(0.062, 6, 4), kulit, 1, [x + d.x * 0.05, y + d.y * 0.05, z + d.z * 0.05]]]; };
  const badan = (): P[] => [[jubah(), 1, 0], [G.cyl(0.055, 0.07, 0.12, 6), kulit, 1, [0, 1.1, 0]], [G.ball(0.165, 9, 7), kulit, 1, [0, 1.27, 0.01], [0, 0, 0], [0.92, 1.08, 0.95]], [new THREE.SphereGeometry(0.19, 10, 6, 0, PI * 2, 0, PI * 0.56), 1, 2, [0, 1.29, -0.025], [-0.42, 0, 0], [0.97, 1.02, 1]], [new THREE.TorusGeometry(0.12, 0.05, 5, 10), 1.75, 0, [0, 1.09, 0.01], [PI / 2 + 0.12, 0, 0]], [G.box(0.09, 0.34, 0.03), 1.75, 0, [0.07, 0.9, 0.21], [-0.14, 0, 0.08]]];
  const sikap: P[][] = [
    [...badan(), ...lengan(0.42, 1.56, 0.06, 1), ...lengan(-0.44, 1.52, 0.02, -1)],
    [...badan(), ...lengan(0.05, 1.12, 0.4, 1), ...lengan(-0.05, 1.14, 0.4, -1)],
    [...badan(), ...lengan(0.34, 1.5, 0.12, 1), ...lengan(-0.32, 0.6, 0.12, -1), [G.cyl(0.016, 0.016, 1.05, 5), '#7a5a3a', 1, [0.36, 1.85, 0.13], [0, 0, -0.06]], [new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [0.56, -0.16], [0, -0.36]].map(([x, y]) => new THREE.Vector2(x, y)))), 1.5, 0, [0.39, 2.36, 0.13], [0, 0, -0.06]]],
    [...badan(), ...lengan(0.3, 0.62, 0.16, 1), ...lengan(-0.4, 1.5, 0.08, -1), [G.cyl(0.33, 0.35, 0.03, 12), 0.5, 0, [0, 1.38, 0], [-0.1, 0, 0]], [G.cone(0.18, 0.5, 9), 0.55, 0, [0.02, 1.63, -0.04], [-0.16, 0, -0.1]]],
  ];
  const rows = [[17.4, 2.2], [19, 3.3], [20.6, 4.4], [22, 5.5]], n = gfx.mode === 'ringan' ? 80 : gfx.mode === 'sedang' ? 176 : 232, r = rng(3), m = new THREE.Matrix4(), warna = new THREE.Color(), RB = ['#2b1d18', '#6b3f22', '#c8923e', '#8c3a22', '#d9d2c4', '#22222c'];
  const mat = b.own(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp, side: THREE.DoubleSide }));
  mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT; attribute vec3 aR;').replace('#include <color_vertex>', '#include <color_vertex>\n vColor.xyz = aT > 1.5 ? aR : aT > 0.5 ? color.xyz : vColor.xyz;'); };
  const T: { im: THREE.InstancedMesh; d: { x: number; y: number; z: number; a: number; p: number }[] }[] = sikap.map((L, k) => {
    const g = mergeGeometries(L.map(([q0, c, t, p = [0, 0, 0], e = [0, 0, 0], s = 1]) => { const q = q0.index ? q0.toNonIndexed() : q0; for (const h of Object.keys(q.attributes)) if (h !== 'position' && h !== 'normal') q.deleteAttribute(h); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] as V3 : s)))); const u = q.attributes.position.count, C = new Float32Array(u * 3); if (typeof c === 'number') C.fill(c); else { warna.set(c); for (let v = 0; v < u; v++) warna.toArray(C, v * 3); } q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(u).fill(t), 1)); return q; }))!;
    const N = Math.floor(n / 4), rb = new Float32Array(N * 3), im = new THREE.InstancedMesh(g, mat, N), d: { x: number; y: number; z: number; a: number; p: number }[] = [];
    for (let i = 0; i < N; i++) { const o = i * 4 + k, [R, y] = rows[(i + k) % 4], a = (o / n) * 6.283 + (r() - 0.5) * 0.06; d.push({ x: sin(a) * R, y, z: cos(a) * R, a: a + PI + (r() - 0.5) * 0.3, p: r() * 6 }); im.setColorAt(i, warna.set(HOUSES[HOUSE_IDS[Math.floor(((a + PI / 8) / 6.283) * 8) % 4]].warnaUtama).lerp(new THREE.Color('#fff'), 0.05 + r() * 0.12)); warna.set(RB[Math.floor(r() * RB.length)]).toArray(rb, i * 3); }
    g.setAttribute('aR', new THREE.InstancedBufferAttribute(rb, 3)); im.frustumCulled = false; b.root.add(im); return { im, d };
  });
  const up = new THREE.Quaternion(), tm = new THREE.Vector3(), sk = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const put = (t: number) => T.forEach(({ im, d }, k) => { d.forEach((o, i) => { const g = Math.max(0, sin(o.a - t * 1.1)) ** 10, l = Math.max(0, sin(t * (k === 1 ? 7 : 4.4) + o.p)) * (k === 1 ? 0.05 : 0.1) + g * 0.3; m.compose(tm.set(o.x, o.y + l, o.z), up.setFromAxisAngle(Y, o.a + sin(t * 2 + o.p) * 0.12), sk.set(1, 1 + g * 0.06, 1)); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; });
  put(0); if (gfx.mode !== 'ringan') b.anim.push((_d, t) => put(t));
}
/** Sofa Chesterfield: sandaran berkancing dalam, lengan bergulung setinggi sandaran, paku kuningan, kaki bubut. */
function sofa(b: Builder, k: THREE.Matrix4, kulit: string, aksen: string) {
  const f = b.C(kulit, 0.52), gelap = b.C(shade(kulit, -0.06), 0.6), kayu = b.T('papan', '#8a5c3a', 2), W = 1.16, bulat = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, gfx.mode === 'ringan' ? 1 : 2, r);
  b.add(gelap, bulat(2.3, 0.34, 0.98, 0.07), [0, 0.32, 0], [0, 0, 0], 1, k); for (const s of [-1, 1]) b.add(f, bulat(1.05, 0.25, 0.86, 0.1), [s * 0.525, 0.58, 0.05], [0, 0, 0], 1, k);
  // sandaran berkancing
  const nu = 30, nv = 9, P: number[] = [], I: number[] = [], K: [number, number][] = []; for (let r = 0; r < 3; r++) for (let c = 0; c < (r % 2 ? 6 : 7); c++) K.push([(c - (r % 2 ? 2.5 : 3)) * 0.36, 0.74 + r * 0.15]);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = (i / nu * 2 - 1) * W, y = 0.6 + (j / nv) * 0.52; let c = 0; for (const [a, e] of K) c = Math.max(c, Math.exp(-((x - a) ** 2 * 60 + (y - e) ** 2 * 170))); P.push(x, y, -0.33 - (j / nv) * 0.07 - c * 0.1); if (i < nu && j < nv) { const o = j * (nu + 1) + i; I.push(o, o + 1, o + nu + 2, o, o + nu + 2, o + nu + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); b.add(f, g, [0, 0, 0], [0, 0, 0], 1, k); for (const [x, y] of K) b.add(gelap, G.ball(0.026, 6, 4), [x, y, -0.46 - (y - 0.74) * 0.13], [0, 0, 0], 1, k);
  b.add(gelap, bulat(2.5, 0.92, 0.12, 0.05), [0, 0.62, -0.51], [-0.05, 0, 0], 1, k).add(f, G.cyl(0.15, 0.15, 2.62, 14), [0, 1.13, -0.49], [0, 0, PI / 2], 1, k);
  for (const s of [-1, 1]) { b.add(f, bulat(0.2, 0.84, 1.02, 0.06), [s * 1.2, 0.62, 0], [0, 0, 0], 1, k).add(f, G.cyl(0.165, 0.165, 1.08, 14), [s * 1.26, 1.05, 0.01], [PI / 2, 0, 0], 1, k).add(gelap, G.ring(0.09, 0.02, 14), [s * 1.26, 1.05, 0.552], [0, 0, 0], 1, k).add(b.gold, G.ball(0.03, 6, 4), [s * 1.26, 1.05, 0.555], [0, 0, 0], 1, k); for (let i = 0; i < 7; i++) b.add(b.gold, G.ball(0.017, 5, 3), [s * 1.2 + s * 0.07, 0.24 + i * 0.1, 0.512], [0, 0, 0], 1, k); for (const z of [-0.42, 0.42]) b.add(kayu, G.lathe([[0.03, 0], [0.055, 0.03], [0.035, 0.07], [0.06, 0.12], [0.06, 0.17]], 9), [s * 1.12, 0, z], [0, 0, 0], 1, k); }
  for (let i = 0; i < 14; i++) b.add(b.gold, G.ball(0.017, 5, 3), [-1.04 + i * 0.16, 0.22, 0.492], [0, 0, 0], 1, k);
  b.add(b.C(aksen, 0.9), bulat(0.5, 0.46, 0.17, 0.08), [0.72, 0.92, -0.16], [-0.34, -0.25, 0.16], 1, k).add(b.C('#efe3c8', 0.92), bulat(0.4, 0.36, 0.15, 0.07), [-0.78, 0.88, -0.14], [-0.36, 0.3, -0.2], 1, k);
}
