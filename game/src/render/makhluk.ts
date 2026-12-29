import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { gfx } from './kit.ts';
import { Atlas } from './paint.ts';
import { C, clamp, lerp, lineMat, mix, Sculpt, skinMat, sstep, type SkinU, type Sty, type V3, type Wt } from './sculpt.ts';
import { PX, type Rig, type RigState } from './wizard.ts';

/**
 * Dasar semua makhluk. Seperti tokoh, tiap makhluk satu jala bertulang + satu garis tepi, satuannya piksel konsep (328 = 1 satuan dunia),
 * telapak di y = 0, muka ke +Z. Rujukan bentuk tiap makhluk ada di REFERENSI.md.
 */
export type Tulang = [nama: string, induk: string | null, x: number, y: number, z: number];
export type Sendi = Record<string, THREE.Bone>;
export type Nomor = Record<string, number>;
export interface Rancang {
  tulang: Tulang[]; atlas?: number;
  /** Warna di tekstur yang ikut menyala (ukiran, mata, retakan). */
  kunci?: string;
  pahat: (s: Sculpt, n: Nomor, at: Atlas) => void;
}
export interface Hidup { u: SkinU; nyala: { value: number }; api: THREE.ShaderMaterial[] }
export interface Pilihan {
  tinggi: number; skala?: number; ujung: [string, number, number, number]; bola: [number, number];
  /** Bagian di luar jala utama: api, kabut, cahaya. */
  tempel?: (b: Sendi, h: Hidup) => void;
  gerak: (b: Sendi, dt: number, t: number, s: RigState, h: Hidup) => void;
}

interface Cetak { geo: THREE.BufferGeometry; geoL: THREE.BufferGeometry; tex: THREE.Texture; ref: number }
const CETAK = new Map<string, Cetak>();
function lepas(m: Cetak) { m.ref--; let sisa = 4; for (const [k, c] of [...CETAK].reverse()) if (c.ref <= 0 && sisa-- <= 0) { c.geo.dispose(); c.geoL.dispose(); c.tex.dispose(); CETAK.delete(k); } }

export function rakit(id: string, R: Rancang, o: Pilihan): Rig {
  const low = gfx.mode === 'ringan', kunci = id + ':' + gfx.mode; let m0 = CETAK.get(kunci);
  if (m0) { CETAK.delete(kunci); CETAK.set(kunci, m0); } else {
    const s = new Sculpt(); s.detail = low ? 0.62 : gfx.mode === 'sedang' ? 0.84 : 1; const at = new Atlas(R.atlas ?? 512); s.white = at.white;
    R.pahat(s, Object.fromEntries(R.tulang.map((q, i) => [q[0], i])), at); const geo = s.build();
    m0 = { geo, geoL: s.garis(geo, low ? 0.6 : 0.2), tex: at.texture(), ref: 0 }; CETAK.set(kunci, m0);
  }
  const cetak = m0; cetak.ref++;
  const root = new THREE.Group(), px = new THREE.Group(), b: Sendi = {}, B = R.tulang.map(([n, induk, x, y, z]) => { const q = new THREE.Bone(), i = induk ? R.tulang.find(k => k[0] === induk)! : null; q.position.set(x - (i?.[2] ?? 0), y - (i?.[3] ?? 0), z - (i?.[4] ?? 0)); if (induk) b[induk].add(q); q.userData.p = q.position.clone(); return (b[n] = q); });
  const h: Hidup = { u: { uBlink: { value: 0 }, uFlash: { value: 0 }, uGlow: { value: gfx.mode === 'tinggi' ? 2.2 : 1.3 }, uMove: { value: new THREE.Vector2() } }, nyala: { value: 1 }, api: [] };
  const mat = skinMat(cetak.tex, h.u, R.kunci ? { kunci: { uKunci: { value: C(R.kunci) }, uNyala: h.nyala } } : {}), mesh = new THREE.SkinnedMesh(cetak.geo, mat); px.add(B[0], mesh); px.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(B); mesh.bind(sk); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, o.bola[0], 0), o.bola[1]); mesh.castShadow = !low;
  const lm = lineMat(cetak.tex), garis = new THREE.SkinnedMesh(cetak.geoL, lm); garis.bind(sk, mesh.bindMatrix); garis.boundingSphere = mesh.boundingSphere; px.add(garis);
  const tip = new THREE.Object3D(); tip.position.set(o.ujung[1], o.ujung[2], o.ujung[3]); b[o.ujung[0]].add(tip); o.tempel?.(b, h);
  px.scale.setScalar(PX * (o.skala ?? 1)); root.add(px); const bagi = 0.6 + Math.random() * 7;
  return {
    root, tip, height: o.tinggi,
    update: (dt, t, s) => { for (const m of h.api) m.uniforms.uT.value = t + bagi; o.gerak(b, dt, t + bagi, s, h); },
    flash: on => { h.u.uFlash.value = on ? 1 : 0; for (const m of h.api) m.uniforms.uKilat.value = on ? 1 : 0; },
    dispose: () => { root.removeFromParent(); lepas(cetak); mat.dispose(); lm.dispose(); sk.dispose(); px.traverse(q => { const x = q as THREE.Mesh; if (x === mesh || x === garis) return; if (x.isMesh && !x.userData.pinjam) x.geometry.dispose(); if ((x as unknown as THREE.Sprite).isSprite || x.userData.api) (x.material as THREE.Material).dispose(); }); },
  };
}

// ---------- Alat pahat ----------
export const acak = (s: number) => () => { s = (s * 16807) % 2147483647; return (s & 0xffffff) / 0xffffff; };
/** Bobot menurut t pada deretan [t, tulang]. */
export const bobot = (...L: [number, number][]) => (t: number): Wt => { if (t <= L[0][0]) return [[L[0][1], 1]]; for (let i = 1; i < L.length; i++) if (t < L[i][0]) { const k = sstep(L[i - 1][0], L[i][0], t); return [[L[i - 1][1], 1 - k], [L[i][1], k]]; } return [[L[L.length - 1][1], 1]]; };
/** Nilai halus dari deretan [t, ...nilai]. */
export const lajur = (R: number[][]) => (t: number): number[] => {
  const n = R.length; if (t <= R[0][0]) return R[0].slice(1); if (t >= R[n - 1][0]) return R[n - 1].slice(1); let i = 0; while (R[i + 1][0] < t) i++;
  const a = R[i], b = R[i + 1], p = R[Math.max(0, i - 1)], q = R[Math.min(n - 1, i + 2)], k = (t - a[0]) / (b[0] - a[0]), k2 = k * k, k3 = k2 * k;
  return a.slice(1).map((_, j) => { const x = j + 1, h = b[0] - a[0], ma = ((b[x] - p[x]) / Math.max(1e-6, b[0] - p[0])) * h, mb = ((q[x] - a[x]) / Math.max(1e-6, q[0] - a[0])) * h; return (2 * k3 - 3 * k2 + 1) * a[x] + (k3 - 2 * k2 + k) * ma + (3 * k2 - 2 * k3) * b[x] + (k3 - k2) * mb; });
};
/** Helai pipih yang meruncing: bulu, lumut, lidah api. */
export function helai(s: Sculpt, p: V3[], w: number, tebal: number, c0: string, c1: string, q: Sty, o: { up?: V3; puncak?: number; steps?: number; seg?: number; w?: (t: number, p: V3) => Wt; pangkal?: number } = {}) {
  const P = o.puncak ?? 0.3, a = o.pangkal ?? 0.45;
  return s.tube(p, o.seg ?? 6, t => { const k = Math.max(0.02, t < P ? a + (1 - a) * Math.sin((t / P) * Math.PI / 2) : Math.pow(1 - (t - P) / (1 - P), 0.78)); return [w * k, tebal * k]; }, q, { up: o.up, steps: o.steps ?? 5, c: t => mix(c0, c1, sstep(0.08, 0.95, t)), w: o.w });
}
/** Batu pahat: bidang-bidang datar dari titik di permukaan superelips. kotak 2 = bulat, 5 = balok. */
export function batu(s: Sculpt, p: V3, r: V3, c: string, q: Sty, o: { seed?: number; rot?: V3; n?: number; kotak?: number; gelap?: number; uv?: (p: V3, n: V3) => [number, number] | undefined; kasar?: number } = {}) {
  const R = acak((o.seed ?? 1) * 7919 + 13), n = o.n ?? 30, e = o.kotak ?? 2.8, P: THREE.Vector3[] = [], ks = o.kasar ?? 0.07;
  for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + (R() - 0.5) * 0.5, k = Math.sqrt(1 - y * y), v = [Math.cos(a) * k, y, Math.sin(a) * k], m = Math.pow(v.reduce((t, x) => t + Math.pow(Math.abs(x), e), 0), -1 / e) * (1 - R() * ks); P.push(new THREE.Vector3(v[0] * m, v[1] * m, v[2] * m)); }
  const atas = mix(c, '#fff6e0', 0.16), bawah = mix(c, '#1c1428', o.gelap ?? 0.42), M = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))), new THREE.Vector3(...r));
  return s.geo(new ConvexGeometry(P), M, q, { uv: o.uv, c: (v, m) => { const k = clamp((v[1] - p[1] + r[1]) / (2 * r[1])) * 0.55 + (m[1] * 0.5 + 0.5) * 0.45; return k < 0.5 ? bawah.clone().lerp(C(c), k * 2) : C(c).clone().lerp(atas, k * 2 - 1); } });
}
const Y = new THREE.Vector3(0, 1, 0);
/** Kristal bertabiat kuarsa: prisma segi enam dengan enam bidang ujung yang tidak sama besar. */
export function kristal(s: Sculpt, p: V3, d: V3, L: number, r: number, c0: string, c1: string, q: Sty, seed = 1) {
  const R = acak(seed * 104729 + 7), P: THREE.Vector3[] = [], b = 0.6 + R() * 0.16;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3, k = 0.86 + R() * 0.2; P.push(new THREE.Vector3(Math.cos(a) * k * 0.8, 0, Math.sin(a) * k * 0.8), new THREE.Vector3(Math.cos(a) * k, b + (R() - 0.5) * 0.14, Math.sin(a) * k)); }
  P.push(new THREE.Vector3((R() - 0.5) * 0.5, 1, (R() - 0.5) * 0.5)); const D = new THREE.Vector3(...d).normalize(), O = new THREE.Vector3(...p);
  const M = new THREE.Matrix4().compose(O, new THREE.Quaternion().setFromUnitVectors(Y, D), new THREE.Vector3(r, L, r)), a = C(c0), z = C(c1), v = new THREE.Vector3();
  return s.geo(new ConvexGeometry(P), M, q, { c: (x, n) => { const k = clamp(v.set(...x).sub(O).dot(D) / L); return a.clone().lerp(z, clamp(k * 0.9 + n[0] * 0.12 + n[1] * 0.12)); } });
}
/** Daun dari kisi: lobus > 0 membuat tepinya berlekuk seperti daun ek. */
export function daun(s: Sculpt, p: V3, d: V3, up: V3, L: number, W: number, c0: string, c1: string, q: Sty, o: { lobus?: number; lengkung?: number; lipat?: number; satu?: boolean } = {}) {
  const D = new THREE.Vector3(...d).normalize(), U = new THREE.Vector3(...up); U.addScaledVector(D, -U.dot(D)).normalize(); const S = new THREE.Vector3().crossVectors(U, D), lb = o.lobus ?? 0, lk = o.lengkung ?? 0.25, lp = o.lipat ?? 0.22;
  const a = C(c0), z = C(c1), nv = lb ? lb * 2 + 1 : 5;
  return s.grid(4, nv, (i, j) => { const v = j / nv, u = i / 2 - 1, env = Math.pow(Math.sin(Math.PI * Math.pow(clamp(v * 0.94 + 0.05), 0.72)), 0.85), k = env * (lb ? (j % 2 ? 1.12 : 0.62) : 1) * (j === nv ? 0.05 : 1), x = u * W * k, y = -Math.abs(u) * W * k * lp - lk * L * v * v, l = v * L + (lb && Math.abs(u) > 0.6 ? L * 0.06 : 0); return { p: [p[0] + S.x * x + U.x * y + D.x * l, p[1] + S.y * x + U.y * y + D.y * l, p[2] + S.z * x + U.z * y + D.z * l], c: a.clone().lerp(z, clamp(v * 0.55 + Math.abs(u) * 0.45)) }; }, q, { ext: false, back: o.satu ? undefined : 0.6 });
}
/** Mata rantai bersilang tegak & datar, menggantung sepanjang jalur. */
export function rantai(s: Sculpt, p: V3[], r: number, tebal: number, c: string, w: (i: number) => Wt) {
  for (let i = 0; i < p.length - 1; i++) { const a = new THREE.Vector3(...p[i]), b = new THREE.Vector3(...p[i + 1]), d = b.clone().sub(a), l = d.length(), M = new THREE.Matrix4().compose(a.lerp(b, 0.5), new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(Y, i % 2 ? Math.PI / 2 : 0)), new THREE.Vector3(1, 1, 1)); s.geo(new THREE.TorusGeometry(r, tebal, 5, 10).scale(0.72, (l * 0.5 + tebal * 1.6) / (r + tebal), 1), M, { c, metal: 1, w: w(i), line: 0.7 }); }
}
/** Penampang bebas sepanjang z: baris [z, y, lebar, atas, bawah, pangkat]. Dipakai kepala dan moncong. */
export function moncong(s: Sculpt, o: V3, R: number[][], seg: number, q: Sty, x: { uv?: (a: number, z: number) => [number, number]; c?: (a: number, z: number) => THREE.Color; steps?: number } = {}) {
  const f = lajur(R), z0 = R[0][0], z1 = R[R.length - 1][0], N = s.k(x.steps ?? R.length * 2), S = s.k(seg, 8);
  return s.grid(S, N, (i, j) => { const z = lerp(z0, z1, j / N), [y, w, up, dn, e] = f(z), a = (i / S) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), k = Math.pow(Math.pow(Math.abs(d), e) + Math.pow(Math.abs(c), e), -1 / e); return { p: [o[0] + d * k * w, o[1] + y + c * k * (c > 0 ? up : dn), o[2] + z], uv: x.uv?.(a, z), c: x.c?.(a, z) }; }, q, { ext: true });
}

// ---------- Api dan kabut ----------
const API_V = `uniform float uT; uniform float uAyun; varying vec2 vU;
void main() { vU = uv; vec3 p = position; float k = uv.y * uv.y; p.x += sin( uT * 3.1 + uv.y * 4.6 ) * uAyun * k; p.z += cos( uT * 2.3 + uv.y * 3.9 ) * uAyun * 0.7 * k; gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 1.0 ); }`;
const API_F = `uniform float uT; uniform float uTerang; uniform float uKilat; uniform float uAlfa; uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec4 uQ; uniform vec3 uB; varying vec2 vU;
float h( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float ns( vec2 p, float N ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); float a = mod( i.x, N ), b = mod( i.x + 1.0, N ); return mix( mix( h( vec2( a, i.y ) ), h( vec2( b, i.y ) ), f.x ), mix( h( vec2( a, i.y + 1.0 ) ), h( vec2( b, i.y + 1.0 ) ), f.x ), f.y ); }
void main() {
  float x = vU.x + vU.y * uB.z, n = ns( vec2( x * uQ.x, vU.y * uQ.y - uT * uQ.z ), uQ.x ) * 0.66 + ns( vec2( x * uQ.x * 2.0 + 0.5, vU.y * uQ.y * 2.1 - uT * uQ.z * 1.7 ), uQ.x * 2.0 ) * 0.34;
  float q = vU.y + ( n - 0.5 ) * uQ.w, a = 1.0 - smoothstep( 0.86, 0.90, q ); if ( a < 0.03 ) discard;
  vec3 c = mix( uC0, uC1, smoothstep( uB.x - 0.03, uB.x + 0.03, q ) ); c = mix( c, uC2, smoothstep( uB.y - 0.03, uB.y + 0.03, q ) ); if ( ! gl_FrontFacing ) c = mix( c, uC2, 0.65 );
  gl_FragColor = vec4( mix( c * uTerang, vec3( 1.6, 1.5, 1.4 ), uKilat ), a * uAlfa );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** Api berlapis warna tegas (inti, badan, tepi) yang digerogoti derau dari ujungnya; dipakai juga untuk kabut dan asap. */
export function apiMat(h: Hidup, c: [string, string, string], o: { sel?: number; panjang?: number; laju?: number; gerigi?: number; batas?: [number, number]; pilin?: number; ayun?: number; terang?: number; alfa?: number } = {}): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({ vertexShader: API_V, fragmentShader: API_F, transparent: true, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uKilat: { value: 0 }, uAlfa: { value: o.alfa ?? 1 }, uAyun: { value: o.ayun ?? 14 }, uTerang: { value: (o.terang ?? 1) * (gfx.mode === 'tinggi' ? 1.7 : 1.15) }, uC0: { value: C(c[0]) }, uC1: { value: C(c[1]) }, uC2: { value: C(c[2]) }, uQ: { value: new THREE.Vector4(o.sel ?? 6, o.panjang ?? 1.6, o.laju ?? 1.5, o.gerigi ?? 0.8) }, uB: { value: new THREE.Vector3(...(o.batas ?? [0.3, 0.58]), o.pilin ?? 0) } } });
  h.api.push(m); return m;
}
export function pasang(induk: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.ShaderMaterial, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]): THREE.Mesh { const x = new THREE.Mesh(g, m); x.position.set(...p); x.rotation.set(...r); x.userData.api = true; induk.add(x); return x; }
/** Selubung putar untuk api: baris [jari-jari, y, geser z, geser x], v = 0 di baris pertama (pangkal). */
export function selubung(R: number[][], seg = 18, nv = 14): THREE.BufferGeometry {
  const f = lajur(R.map((q, i) => [i / (R.length - 1), q[0], q[1], q[2] ?? 0, q[3] ?? 0])), P: number[] = [], U: number[] = [], I: number[] = []; if (gfx.mode === 'ringan') { seg = Math.round(seg * 0.7); nv = Math.round(nv * 0.7); }
  for (let j = 0; j <= nv; j++) { const [r, y, z, x] = f(j / nv); for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; P.push(x + Math.sin(a) * Math.max(0.5, r), y, z + Math.cos(a) * Math.max(0.5, r)); U.push(i / seg, j / nv); } }
  const naik = R[R.length - 1][1] > R[0][1]; for (let j = 0; j < nv; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; naik ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
/** Lembar api: u menyusuri pangkal, v menuju ujung. */
export function lembar(f: (u: number, v: number) => V3, nu = 12, nv = 8, sel = 1): THREE.BufferGeometry {
  const P: number[] = [], U: number[] = [], I: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push((i / nu) * sel, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
/** Beberapa bulu api dalam satu jala: tiap bulu [pangkal, arah, arah lebar, panjang, lebar, lengkung]. */
export function buluApi(L: { p: V3; d: V3; s: V3; l: number; w: number; k: V3 }[], nv = 8): THREE.BufferGeometry {
  const P: number[] = [], U: number[] = [], I: number[] = [];
  L.forEach(({ p, d, s, l, w, k }, n) => { const b = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= 3; i++) { const v = j / nv, u = i / 3, e = (u - 0.5) * 2 * w * Math.pow(Math.sin(Math.PI * Math.pow(0.1 + v * 0.9, 0.62)), 0.8), c = (1 - (u * 2 - 1) ** 2) * w * 0.22; for (let q = 0; q < 3; q++) P.push(p[q] + d[q] * l * v + s[q] * e + k[q] * (l * v * v + c * 0.02)); U.push(u * 0.5 + n * 0.37, v); } for (let j = 0; j < nv; j++) for (let i = 0; i < 3; i++) { const a = b + j * 4 + i; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
export const redam = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
