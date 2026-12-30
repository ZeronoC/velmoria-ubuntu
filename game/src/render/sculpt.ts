import * as THREE from 'three';

/**
 * Pemahat tokoh: seluruh badan jadi SATU mesh bertulang (satu draw call).
 * Satuannya piksel gambar konsep di folder karakter/, y ke atas dari telapak kaki, muka menghadap +Z.
 */
export type V3 = [number, number, number];
export type Wt = [number, number][];
export interface Vtx { p: V3; uv?: [number, number]; c?: string | THREE.Color; w?: Wt; l?: number }
export interface Sty {
  c?: string | THREE.Color; w?: Wt | ((p: V3) => Wt);
  glow?: number; metal?: number; line?: number; face?: number;
  /** Normal dibelokkan ke arah luar bola ini supaya bayangannya bersih (rambut, muka). */
  soft?: V3; softK?: number;
  /** Garis tepi memakai warna bahannya sendiri yang digelapkan, bukan hitam (rambut, kulit). */
  lembut?: boolean;
}
export interface GridOpt { loop?: boolean; ext?: boolean; flip?: boolean; back?: number }

const memo = new Map<string, THREE.Color>();
export function C(h: string | THREE.Color): THREE.Color {
  if (typeof h !== 'string') return h;
  let c = memo.get(h); if (!c) memo.set(h, (c = new THREE.Color(h))); return c;
}
export const mix = (a: string | THREE.Color, b: string | THREE.Color, k: number) => C(a).clone().lerp(C(b), k);
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const sstep = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const HP = Math.PI / 2;

/** Baris tabel ukuran: [y gambar, nilai...]; dibaca dengan interpolasi halus. */
export function table(rows: number[][]): (y: number) => number[] {
  const n = rows.length, m = rows[0].length;
  return y => {
    if (y <= rows[0][0]) return rows[0].slice(1); if (y >= rows[n - 1][0]) return rows[n - 1].slice(1);
    let i = 0; while (rows[i + 1][0] < y) i++;
    const a = rows[i], b = rows[i + 1], h = b[0] - a[0], t = (y - a[0]) / h, t2 = t * t, t3 = t2 * t, out: number[] = [];
    for (let k = 1; k < m; k++) {
      const s = (b[k] - a[k]) / h, p = i ? (a[k] - rows[i - 1][k]) / (a[0] - rows[i - 1][0]) : s, q = i + 2 < n ? (rows[i + 2][k] - b[k]) / (rows[i + 2][0] - b[0]) : s;
      const ma = p * s <= 0 ? 0 : (2 * p * s) / (p + s), mb = q * s <= 0 ? 0 : (2 * q * s) / (q + s); // monoton: tidak melampaui ukuran
      out.push((2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * ma + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * mb);
    }
    return out;
  };
}

export class Sculpt {
  private p: number[] = []; private n: number[] = []; private t: number[] = []; private c: number[] = [];
  private si: number[] = []; private sw: number[] = []; private f: number[] = []; private ln: number[] = []; private ix: number[] = [];
  white: [number, number] = [0, 0];
  /** Kerapatan jala: 1 penuh, lebih kecil untuk mode grafis ringan. */
  detail = 1;
  k(n: number, min = 3) { return Math.max(min, Math.round(n * this.detail)); }
  private M: THREE.Matrix4 | null = null; private NM = new THREE.Matrix3();
  /** Semua yang dibuat di dalam fn digeser/diputar dengan m. */
  at(m: THREE.Matrix4, fn: () => void) { const o = this.M, q = this.NM.clone(); this.M = o ? o.clone().multiply(m) : m; this.NM.getNormalMatrix(this.M); fn(); this.M = o; this.NM.copy(q); return this; }
  get count() { return this.p.length / 3; }
  get tris() { return this.ix.length / 3; }

  private put(p: V3, n: V3, uv: [number, number] | undefined, c: THREE.Color, w: Wt, s: Sty, ln: V3, line: number) {
    if (this.M) { const v = new THREE.Vector3(...p).applyMatrix4(this.M), a = new THREE.Vector3(...n).applyMatrix3(this.NM).normalize(), b = new THREE.Vector3(...ln).applyMatrix3(this.NM).normalize(); p = v.toArray() as V3; n = a.toArray() as V3; ln = b.toArray() as V3; }
    this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.t.push(...(uv ?? this.white)); this.c.push(c.r, c.g, c.b);
    let sum = 0; const k = w.length > 4 ? [...w].sort((a, b) => b[1] - a[1]).slice(0, 4) : w; for (const q of k) sum += q[1];
    for (let i = 0; i < 4; i++) { this.si.push(k[i]?.[0] ?? 0); this.sw.push(k[i] ? k[i][1] / sum : 0); }
    this.f.push((s.glow ?? 0) * 255, (s.metal ?? 0) * 255, (s.face ?? 0) * 255, 0);
    this.ln.push(ln[0] * 127, ln[1] * 127, ln[2] * 127, clamp(line, 0, 2) * (s.lembut ? -63 : 63));
  }

  /** Permukaan dari kisi titik. u ke kanan & v ke bawah bila dilihat dari luar. */
  grid(nu: number, nv: number, f: (i: number, j: number) => Vtx, s: Sty = {}, o: GridOpt = {}) {
    const W = nu + 3, P: Vtx[] = [];
    for (let j = -1; j <= nv + 1; j++) for (let i = -1; i <= nu + 1; i++) P.push(f(o.loop ? (i + nu) % nu : o.ext ? i : clamp(i, 0, nu), clamp(j, 0, nv)));
    const at = (i: number, j: number) => P[(j + 1) * W + i + 1].p, base = this.count, sg = o.flip ? -1 : 1;
    const col = C(s.c ?? '#ffffff'), fw = typeof s.w === 'function' ? s.w : null, cw = fw ? [] : (s.w as Wt) ?? [[0, 1]], N: V3[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      let a = at(i - 1, j), b = at(i + 1, j);
      if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 < 1e-3) { const q = j === 0 ? 1 : j === nv ? nv - 1 : j; a = at(i - 1, q); b = at(i + 1, q); }
      const c = at(i, j - 1), d = at(i, j + 1), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
      let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const l = Math.hypot(x, y, z) * sg || 1; x /= l; y /= l; z /= l; N.push([x, y, z]);
    }
    const lay = (off: number, fl: boolean) => {
      const b0 = this.count;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const v = P[(j + 1) * W + i + 1], n0 = N[j * (nu + 1) + i], e = off ? off * clamp(Math.min(i, nu - i, j, nv - j)) : 0;
        const g: V3 = fl ? [-n0[0], -n0[1], -n0[2]] : n0, p: V3 = e ? [v.p[0] - n0[0] * e, v.p[1] - n0[1] * e, v.p[2] - n0[2] * e] : v.p; let n = g;
        if (s.soft) { const k = s.softK ?? 0.6, dx = p[0] - s.soft[0], dy = p[1] - s.soft[1], dz = p[2] - s.soft[2], q = Math.hypot(dx, dy, dz) || 1, x = lerp(g[0], dx / q, k), y = lerp(g[1], dy / q, k), z = lerp(g[2], dz / q, k), m = Math.hypot(x, y, z) || 1; n = [x / m, y / m, z / m]; }
        this.put(p, n, v.uv, C(v.c ?? col), v.w ?? (fw ? fw(v.p) : cw), s, g, v.l ?? s.line ?? 1);
      }
      const fa = fl !== (sg < 0);
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (fa) this.ix.push(a, b, c, b, d, c); else this.ix.push(a, c, b, b, c, d); }
    };
    lay(0, false); if (o.back !== undefined) lay(o.back || 0.01, true);
    void base; return this;
  }

  /** Badan berlapis cincin. ring(v, a) → jari-jari pada baris v. Dibagi dua muka (depan, belakang) supaya tekstur depan/belakang gambar menempel. */
  hull(nv: number, seg: number, at: (v: number) => { y: number; x?: number; z?: number; rx: number; f: number; b: number; n?: number; nb?: number }, s: Sty,
    o: { uv?: (x: number, y: number, a: number, r: number, v: number, k: number) => [number, number] | undefined; c?: (a: number, v: number, p: V3) => THREE.Color; w?: (p: V3, v: number) => Wt; push?: (p: V3, a: number, v: number) => void; from?: (v: number) => number; to?: (v: number) => number; back?: number; line?: (a: number, v: number) => number; half?: boolean } = {}) {
    nv = this.k(nv, 2); seg = this.k(seg, 8); const R = Array.from({ length: nv + 1 }, (_, j) => at(j / nv));
    const pt = (a: number, j: number, side = 0): Vtx => {
      const q = R[j], c = Math.cos(a), d = Math.sin(a), e = c >= 0 ? q.n ?? 2 : q.nb ?? q.n ?? 2, k = e === 2 ? 1 : 1 / Math.pow(Math.pow(Math.abs(d), e) + Math.pow(Math.abs(c), e), 1 / e);
      const p: V3 = [(q.x ?? 0) + q.rx * d * k, 700 - q.y, (q.z ?? 0) + (c >= 0 ? q.f : q.b) * c * k]; const v = j / nv; o.push?.(p, a, v);
      return { p, uv: o.uv?.(p[0], q.y, a, q.rx, v, side), c: o.c?.(a, v, p), w: o.w?.(p, v), l: o.line?.(a, v) };
    };
    const h = Math.max(2, Math.round(seg / 2));
    if (o.from && o.to) this.grid(seg, nv, (i, j) => { const v = j / nv, a = o.from!(v), b = o.to!(v); return pt(a + ((b - a) * i) / seg, j); }, s, { ext: false, back: o.back });
    else if (o.half === false) this.grid(seg, nv, (i, j) => pt((i / seg) * Math.PI * 2 - Math.PI, j), s, { loop: false, ext: true, back: o.back });
    else for (const k of [0, 1]) this.grid(h, nv, (i, j) => pt((k ? HP : -HP) + (i / h) * Math.PI, j, k), s, { ext: true, back: o.back });
    return this;
  }

  /** Tabung sepanjang jalur; r(t) → [lebar, tebal]. `up` = arah tebal di pangkal. */
  tube(path: V3[], seg: number, r: (t: number) => [number, number], s: Sty, o: { up?: V3 | ((p: V3) => V3); uv?: (a: number, t: number) => [number, number]; c?: (t: number, a: number) => THREE.Color; w?: (t: number, p: V3) => Wt; n?: number; steps?: number; close?: boolean; line?: (t: number) => number; flat?: boolean } = {}) {
    seg = this.k(seg, 4); const N = this.k(o.steps ?? Math.max(2, (path.length - 1) * 3), Math.min(3, o.steps ?? 3)), pts = path.length > 2 ? curve(path, N, o.close) : Array.from({ length: N + 1 }, (_, i) => [0, 1, 2].map(k => lerp(path[0][k], path[1][k], i / N)) as V3);
    const F: { T: THREE.Vector3; U: THREE.Vector3; S: THREE.Vector3 }[] = []; let prev: THREE.Vector3 | null = null;
    for (let i = 0; i <= N; i++) {
      const a = pts[o.close ? (i - 1 + N) % N : Math.max(0, i - 1)], b = pts[o.close ? (i + 1) % N : Math.min(N, i + 1)], T = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const u = typeof o.up === 'function' ? o.up(pts[i]) : prev ? prev.toArray() as V3 : o.up ?? (Math.abs(T.y) > 0.9 ? [0, 0, 1] : [0, 1, 0]);
      const U = new THREE.Vector3(...u); U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-6) U.set(T.y, T.z, T.x).addScaledVector(T, -(T.y * T.x + T.z * T.y + T.x * T.z)); U.normalize(); prev = U;
      F.push({ T, U, S: new THREE.Vector3().crossVectors(U, T).normalize() });
    }
    const e = o.n ?? 2;
    this.grid(seg, N, (i, j) => {
      const t = j / N, a = (i / seg) * Math.PI * 2, [ra, rb] = r(t), { U, S } = F[j], c = Math.cos(a), d = Math.sin(a), k = e === 2 ? 1 : 1 / Math.pow(Math.pow(Math.abs(d), e) + Math.pow(Math.abs(c), e), 1 / e), q = pts[j];
      const x = d * k * ra, y = c * k * rb, p: V3 = [q[0] + S.x * x + U.x * y, q[1] + S.y * x + U.y * y, q[2] + S.z * x + U.z * y];
      return { p, uv: o.uv?.(a, t), c: o.c?.(t, a), w: o.w?.(t, p), l: o.line?.(t) };
    }, s, { ext: true });
    return this;
  }
  ball(c: V3, r: V3 | number, s: Sty, seg = 12, nv = 8, o: { c?: (a: number, v: number) => THREE.Color } = {}) {
    seg = this.k(seg, 6); nv = this.k(nv, 4); const [a, b, d] = typeof r === 'number' ? [r, r, r] : r;
    return this.grid(seg, nv, (i, j) => { const u = (i / seg) * Math.PI * 2, v = (j / nv) * Math.PI; return { p: [c[0] + a * Math.sin(v) * Math.sin(u), c[1] + b * Math.cos(v), c[2] + d * Math.sin(v) * Math.cos(u)], c: o.c?.(u, j / nv) }; }, s, { ext: true });
  }
  /** Bentuk bawaan three.js (kotak, kerucut, ekstrusi) ditaruh lewat matriks. */
  geo(g: THREE.BufferGeometry, m: THREE.Matrix4, s: Sty, o: { uv?: (p: V3, n: V3) => [number, number] | undefined; c?: (p: V3, n: V3) => THREE.Color } = {}) {
    g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, b = this.count, col = C(s.c ?? '#ffffff'), key = (i: number) => `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`, sum = new Map<string, V3>();
    for (let i = 0; i < p.count; i++) { const k = key(i), a = sum.get(k) ?? [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); sum.set(k, a); }
    for (let i = 0; i < p.count; i++) { const q: V3 = [p.getX(i), p.getY(i), p.getZ(i)], a = sum.get(key(i))!, l = Math.hypot(...a) || 1; const nn: V3 = [n.getX(i), n.getY(i), n.getZ(i)]; this.put(q, nn, o.uv?.(q, nn), o.c?.(q, nn) ?? col, typeof s.w === 'function' ? s.w(q) : s.w ?? [[0, 1]], s, [a[0] / l, a[1] / l, a[2] / l], s.line ?? 1); }
    const neg = m.determinant() < 0, ix = g.index; const N = ix ? ix.count : p.count;
    for (let i = 0; i < N; i += 3) { const q = [0, 1, 2].map(k => b + (ix ? ix.getX(i + k) : i + k)); if (neg) q.reverse(); this.ix.push(...q); }
    g.dispose(); return this;
  }
  /** Lempeng dari garis luar 2D, ditaruh di titik `o` dengan sumbu kanan `x` & atas `y`. */
  plate(pts: [number, number][], depth: number, o: V3, x: V3, y: V3, s: Sty, bevel = 0) {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.1, depth - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 });
    const X = new THREE.Vector3(...x).normalize(), Y = new THREE.Vector3(...y), Z = new THREE.Vector3().crossVectors(X, Y).normalize(); Y.crossVectors(Z, X).normalize();
    g.translate(0, 0, bevel); return this.geo(g, new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(...o), s);
  }
  /** Titik-titik sejak `from` dipindah oleh fn (dipakai untuk memutar aksesori). */
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), F = (a: number[], n: number) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.t, 2)); g.setAttribute('color', F(this.c, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.si), 4)); g.setAttribute('skinWeight', F(this.sw, 4));
    g.setAttribute('aFx', new THREE.BufferAttribute(new Uint8Array(this.f), 4, true)); g.setAttribute('aLine', new THREE.BufferAttribute(new Int8Array(this.ln.map(Math.round)), 4, true));
    g.setIndex(new THREE.BufferAttribute(this.count > 65535 ? new Uint32Array(this.ix) : new Uint16Array(this.ix), 1));
    return g;
  }
  /** Bidang yang ikut menggambar garis tepi; hiasan kecil dilewati supaya ringan. */
  garis(g: THREE.BufferGeometry, min: number): THREE.BufferGeometry {
    const h = new THREE.BufferGeometry(), ix: number[] = [], m = min * 63; for (const k of Object.keys(g.attributes)) h.setAttribute(k, g.attributes[k]);
    for (let i = 0; i < this.ix.length; i += 3) { const [a, b, c] = [this.ix[i], this.ix[i + 1], this.ix[i + 2]]; if (Math.max(Math.abs(this.ln[a * 4 + 3]), Math.abs(this.ln[b * 4 + 3]), Math.abs(this.ln[c * 4 + 3])) > m) ix.push(a, b, c); }
    h.setIndex(new THREE.BufferAttribute(this.count > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); return h;
  }
}

/** Kurva Catmull-Rom lewat titik-titik, dicacah jadi n ruas. */
export function curve(pts: V3[], n: number, close = false): V3[] {
  const m = pts.length, k = close ? m : m - 1, out: V3[] = [], g = (i: number) => close ? pts[(i + m) % m] : i < 0 ? ([0, 1, 2].map(q => 2 * pts[0][q] - pts[1][q]) as V3) : i >= m ? ([0, 1, 2].map(q => 2 * pts[m - 1][q] - pts[m - 2][q]) as V3) : pts[i];
  for (let j = 0; j <= n; j++) {
    const s = Math.min(k - 1e-6, (j / n) * k), i = Math.floor(s), t = s - i, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    out.push([0, 1, 2].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)) as V3);
  }
  return out;
}

// ---------- Bahan ----------
/** Bayangan bertingkat dua seperti gambar konsep: sisi gelap condong ungu-cokelat, bukan abu-abu. */
const TOON_FN = `
uniform vec3 uS1; uniform vec3 uS2;
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection ) * 0.5 + 0.5;
  return mix( mix( uS1, uS2, smoothstep( 0.34, 0.40, d ) ), vec3( 1.0 ), smoothstep( 0.53, 0.60, d ) );
}`;
const S1 = { value: new THREE.Color(0.50, 0.44, 0.52) }, S2 = { value: new THREE.Color(0.72, 0.67, 0.72) };
/** Engine memakai NeutralToneMapping yang memangkas kanal terkecil (warna gelap jadi pekat & terlalu jenuh); ini kebalikannya supaya warna di layar = warna di gambar. */
const UNTONE = 'float mnc = max( 0.0, min( outgoingLight.r, min( outgoingLight.g, outgoingLight.b ) ) ); outgoingLight += mnc < 0.04 ? 0.4 * sqrt( mnc ) - mnc : 0.04;';
export interface SkinU { uBlink: { value: number }; uFlash: { value: number }; uGlow: { value: number }; uMove: { value: THREE.Vector2 } }
export function skinMat(map: THREE.Texture, u: SkinU, o: { side?: THREE.Side; cloth?: boolean; pijar?: boolean; kunci?: { uKunci: { value: THREE.Color }; uNyala: { value: number } } } = {}): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ map, vertexColors: !o.cloth, side: o.side ?? THREE.FrontSide, alphaToCoverage: !!o.cloth });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, o.kunci, { uS1: S1, uS2: S2 });
    if (!o.cloth) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFx; varying vec4 vFx; uniform float uBlink; uniform vec2 uMove;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vFx = aFx; vMapUv += uMove * ( uBlink * step( 0.5, aFx.z ) );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${o.cloth ? '' : 'varying vec4 vFx;'} uniform float uFlash; uniform float uGlow; ${o.kunci ? 'uniform vec3 uKunci; uniform float uNyala;' : ''}`)
      .replace('#include <gradientmap_pars_fragment>', TOON_FN)
      .replace('#include <map_fragment>', o.cloth ? '#ifdef USE_MAP\n vec4 sampledDiffuseColor = texture2D( map, vec2( ( gl_FrontFacing ? 0.0 : 0.5 ) + vMapUv.x * 0.5, vMapUv.y ) ); float af = max( fwidth( sampledDiffuseColor.a ), 1e-3 ), al = smoothstep( 0.5 - af, 0.5 + af, sampledDiffuseColor.a ); if ( al < 0.02 ) discard; diffuseColor *= vec4( sampledDiffuseColor.rgb, al );\n#endif' : o.kunci ? '#include <map_fragment>\n float kj = 1.0 - smoothstep( 0.10, 0.34, distance( sampledDiffuseColor.rgb, uKunci ) );' : '#include <map_fragment>')
      .replace('#include <opaque_fragment>', `
        vec3 N0 = normalize( normal ), V0 = normalize( vViewPosition ); float fr = 1.0 - saturate( dot( N0, V0 ) );
        outgoingLight += diffuseColor.rgb * smoothstep( 0.62, 0.80, fr ) * ${o.cloth ? '0.30' : '( 0.30 - 0.18 * vFx.y )'};
        ${o.cloth ? '' : `if ( vFx.y > 0.02 ) { // logam: dua pita kilau tajam + sisi bawah gelap, seperti emas di lembar zirah
          vec3 r = reflect( -V0, N0 ); float a = dot( r, normalize( vec3( 0.35, 0.80, 0.50 ) ) );
          outgoingLight = mix( outgoingLight, outgoingLight * ( 0.72 + 0.28 * smoothstep( -0.5, 0.15, r.y ) ) + mix( outgoingLight, vec3( dot( outgoingLight, vec3( 0.34, 0.5, 0.16 ) ) ), 0.38 ) * ( smoothstep( 0.52, 0.60, a ) * 0.36 + smoothstep( 0.86, 0.90, a ) * 0.62 ), vFx.y ); }
        outgoingLight = mix( outgoingLight, diffuseColor.rgb * uGlow, vFx.x );`}
        ${o.pijar ? '{ vec3 pj = diffuseColor.rgb; float pc = smoothstep( 0.10, 0.34, min( pj.g, pj.b ) - pj.r ) * smoothstep( 0.45, 0.8, pj.b ) + smoothstep( 0.12, 0.36, min( pj.r, pj.b ) - pj.g ) * smoothstep( 0.35, 0.7, pj.r ); outgoingLight = mix( outgoingLight, pj * uGlow * 1.15, min( pc, 1.0 ) ); }' : ''}
        ${o.kunci ? 'outgoingLight = mix( outgoingLight, uKunci * uNyala, kj );' : ''}
        outgoingLight = mix( outgoingLight, vec3( 1.6, 1.5, 1.4 ), uFlash ); ${UNTONE}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (o.cloth ? 'kain' : 'kulit') + (o.pijar ? '-pijar' : '') + (o.kunci ? '-kunci' : '');
  return m;
}
/** Garis tepi: hull terbalik, warnanya versi gelap dari warna bagian itu, lebarnya mengikuti jarak kamera (rujukan: kuliah toon line Arc System Works). */
export function lineMat(map: THREE.Texture): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLine; varying float vHalus;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = aLine.xyz;')
      .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
        #ifndef USE_SKINNING
        vec3 objectNormal = aLine.xyz; // three hanya menyiapkannya untuk objek bertulang
        #endif
        vec3 ln = normalize( normalMatrix * objectNormal ); vHalus = step( aLine.w, -0.002 ); float lw = abs( aLine.w ) * 2.0 * clamp( -mvPosition.z * 0.0013, 0.0034, 0.022 );
        mvPosition.xyz += ln * lw; mvPosition.z -= lw * 0.35; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHalus;').replace('#include <opaque_fragment>', 'outgoingLight = mix( diffuseColor.rgb * 0.17 / ( 1.0 + 6.0 * dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ), diffuseColor.rgb * vec3( 0.2, 0.17, 0.19 ), vHalus ) + vec3( 0.0032, 0.0016, 0.0022 );\n' + UNTONE + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'garis';
  return m;
}
