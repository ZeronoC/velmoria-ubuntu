import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GfxMode } from '../../shared/data.ts';

/** Bagian-bagian statis digabung per bahan & per sendi, jadi satu karakter cukup belasan draw call. */
export type Cls = 'toon' | 'metal' | 'glow';
export const gfx: { mode: GfxMode } = { mode: 'sedang' };

const ramp = new THREE.DataTexture(new Uint8Array([105, 170, 236, 255]), 4, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
export const toonRamp = ramp;

export function addRim(m: THREE.Material, k = 0.55) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
      `float rimV = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
       outgoingLight += (diffuseColor.rgb * 0.7 + 0.08) * rimV * ${k.toFixed(2)};
       #include <opaque_fragment>`);
  };
  return m;
}
export const TOON = addRim(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide })) as THREE.MeshToonMaterial;
export const METAL = addRim(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.34 }), 0.4) as THREE.MeshStandardMaterial;
export const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
const FLASH = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.4) });
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x0d0a14, side: THREE.BackSide });
outlineMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.0075;'); };
const MATS: Record<Cls, THREE.Material> = { toon: TOON, metal: METAL, glow: GLOW };

type V3 = [number, number, number];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

export class Bake {
  parts: Record<Cls, THREE.BufferGeometry[]> = { toon: [], metal: [], glow: [] };

  add(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, cls: Cls = 'toon', p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 | number = 1): this {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (typeof s === 'number') s = [s, s, s];
    _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...s));
    g.applyMatrix4(_m);
    if (_m.determinant() < 0) flip(g);
    if (!g.attributes.color) {
      const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
      if (cls === 'glow') c.multiplyScalar(gfx.mode === 'tinggi' ? 2.4 : 1.35);
      for (let i = 0; i < n; i++) c.toArray(a, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    this.parts[cls].push(g);
    geo.dispose();
    return this;
  }

  /** Bangun ke dalam sendi `parent`. */
  into(parent: THREE.Object3D, outline = true) {
    for (const cls of ['toon', 'metal', 'glow'] as Cls[]) {
      const list = this.parts[cls];
      if (!list.length) continue;
      const g = mergeGeometries(list)!;
      list.forEach(x => x.dispose());
      const mesh = new THREE.Mesh(g, MATS[cls]);
      mesh.userData.body = cls !== 'glow'; mesh.userData.mat = MATS[cls];
      mesh.castShadow = cls !== 'glow' && gfx.mode !== 'ringan';
      parent.add(mesh);
      if (outline && cls !== 'glow' && gfx.mode !== 'ringan') {
        const o = new THREE.Mesh(g, outlineMat); o.userData.outline = true; parent.add(o);
      }
    }
  }
}
function flip(g: THREE.BufferGeometry) {
  for (const k of ['position', 'normal'] as const) {
    const a = g.attributes[k].array as Float32Array;
    for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; }
  }
}

export function pivot(parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
export function setFlash(root: THREE.Object3D, on: boolean) {
  root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.body) m.material = on ? FLASH : m.userData.mat; });
}
export function disposeTree(root: THREE.Object3D) {
  root.traverse(o => { const m = o as THREE.Mesh; if (m.geometry && !m.userData.shared) m.geometry.dispose(); if (m.userData.ownMat) (m.material as THREE.Material).dispose(); });
  root.removeFromParent();
}

// ---------- Bentuk dasar ----------
export const G = {
  /** Badan putar dari profil [jari-jari, y]; phi 0 menghadap +Z. */
  lathe(pts: [number, number][], seg = 16, start = 0, len = Math.PI * 2, sz = 1) {
    const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg, start, len);
    if (sz !== 1) { g.scale(1, 1, sz); g.computeVertexNormals(); }
    return g;
  },
  /** Anggota badan: pangkal di origin, menjulur ke bawah, ujung membulat. */
  limb(r0: number, r1: number, len: number, seg = 10) {
    return G.lathe([[0.001, r0 * 0.7], [r0 * 0.75, r0 * 0.45], [r0, 0], [(r0 + r1) / 2 * 1.02, -len * 0.5], [r1, -len], [r1 * 0.7, -len - r1 * 0.5], [0.001, -len - r1 * 0.75]].reverse() as [number, number][], seg);
  },
  ball: (r: number, w = 12, h = 10) => new THREE.SphereGeometry(r, w, h),
  box: (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z),
  cyl: (a: number, b: number, h: number, s = 10) => new THREE.CylinderGeometry(a, b, h, s),
  cone: (r: number, h: number, s = 8) => new THREE.ConeGeometry(r, h, s),
  ring: (r: number, t: number, s = 24, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 6, s, arc),
  gem: (r: number) => new THREE.OctahedronGeometry(r, 0),
  rock: (r: number, seed = 1, d = 1) => {
    const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + 0.16 * Math.sin(x * 7 / r + seed) * Math.cos(z * 5 / r + seed * 2) + 0.1 * Math.sin(y * 6 / r + seed * 3);
      p.setXYZ(i, x * n, y * n, z * n);
    }
    g.computeVertexNormals(); return g;
  },
  flat(pts: [number, number][], depth = 0.008) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  },
};

/** Helai rambut/daun: tabung pipih meruncing sepanjang kurva bezier 3 titik, warna bergradasi ke ujung. */
export function lock(a: V3, b: V3, c: V3, w: number, color: string, center: V3 = [0, 0, 0], thick = 0.45, tipLight = 0.16): THREE.BufferGeometry {
  const N = 6, S = 6, pos: number[] = [], idx: number[] = [], col: number[] = [];
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c), O = new THREE.Vector3(...center);
  const curve = new THREE.QuadraticBezierCurve3(A, B, C);
  const base = new THREE.Color(color), tip = base.clone().multiplyScalar(1 + tipLight * 3).addScalar(tipLight * 0.06);
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPoint(t), T = curve.getTangent(t);
    const out = p.clone().sub(O).normalize(); out.addScaledVector(T, -out.dot(T)).normalize();
    const side = new THREE.Vector3().crossVectors(T, out);
    const r = w * (i === N ? 0.02 : (0.75 + 0.55 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.7)) * Math.pow(1 - t, 0.62));
    const cc = base.clone().lerp(tip, t);
    for (let j = 0; j < S; j++) {
      const an = (j / S) * Math.PI * 2, q = p.clone().addScaledVector(side, Math.cos(an) * r).addScaledVector(out, Math.sin(an) * r * thick);
      pos.push(q.x, q.y, q.z); col.push(cc.r, cc.g, cc.b);
      if (i < N) { const n = (j + 1) % S, k = i * S; idx.push(k + j, k + S + j, k + n, k + n, k + S + j, k + S + n); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export const shade = (c: string, k: number) => '#' + new THREE.Color(c).lerp(new THREE.Color(k < 0 ? '#000' : '#fff'), Math.abs(k)).getHexString();
export function rng(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000; }; }

/** Kartu cahaya lembut (sprite) pengganti bloom di mode Ringan/Sedang. */
let glowTex: THREE.Texture | null = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(c));
}
export function halo(color: THREE.ColorRepresentation, size: number, op = 0.7): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); s.userData.shared = true; s.userData.ownMat = true;
  return s;
}
