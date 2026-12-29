import * as THREE from 'three';
import { dark, fold, ink, light, line, poly, rgba, tone, trim, type Ctx, type Reg } from './paint.ts';
import { juntai, stamp } from './karya.ts';
import { POLA } from './pola.ts';
import { clamp, lerp, mix, skinMat, sstep, table, type SkinU, type Sty, type V3 } from './sculpt.ts';
import { BN, buckle, only, type Ctx3 } from './tubuh.ts';

/** Kain jubah: disimulasikan (Verlet) tapi selalu ditarik kembali ke bentuk di gambar konsep. */
export interface CapeSpec { pijar?: boolean; nu: number; nv: number; goal: (s: number, v: number) => V3; out: (c: Ctx) => void; inn: (c: Ctx) => void; h: number; stiff?: number }
const RUNE = ['M0 0v10M0 1l5 4-5 4', 'M0 0v10M0 1l5 3M0 4l5 3', 'M0 10V0l5 3v7', 'M0 0v10M5 0v10M0 4l5 3', 'M2.5 0v10M0 3l5 4', 'M2.5 0v10M0 0l2.5 4L5 0', 'M0 10V0l5 4-5 3 5 3', 'M0 0l5 10M5 0L0 10', 'M0 0v10h5V5H0', 'M4 0L0 5l4 5M4 5h2', 'M2.5 0v10M0 2l2.5-2L5 2M0 8l2.5 2L5 8', 'M0 10V0l2.5 4L5 0v10'];
/** Barisan rune emas mengikuti garis f(x). */
export function runes(c: Ctx, x0: number, x1: number, f: (x: number) => number, h: number, col: string, gap = 11, seed = 3) {
  let r = seed * 7919; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let x = x0; x <= x1; x += gap) { r = (r * 16807) % 2147483647; const y = f(x), a = Math.atan2(f(x + 3) - f(x - 3), 6); c.save(); c.translate(x, y); c.rotate(a); c.scale(h / 10, h / 10); c.translate(-2.5, -5); c.lineWidth = 1.45; c.stroke(new Path2D(RUNE[r % RUNE.length])); c.restore(); }
}

/** Potongan gambar punya tepi bertangga: warnanya dilebarkan sedikit ke luar, alfanya dilembutkan, lalu shader memotongnya tepat di tengah (sculpt.ts). */
function haluskanTepi(cv: HTMLCanvasElement, c: CanvasRenderingContext2D) {
  const W = cv.width, H = cv.height, f = Math.max(2, Math.round(H / 128)), kecil = () => { const k = document.createElement('canvas'); k.width = W / f; k.height = H / f; return k; }, a = kecil(), b = kecil(), x = a.getContext('2d')!, y = b.getContext('2d')!;
  x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, a.width, a.height); for (let i = 0; i < 9; i++) y.drawImage(a, 0, 0);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'destination-over'; c.drawImage(b, 0, 0, W, H); c.drawImage(b, 0, 0, W, H); c.globalCompositeOperation = 'destination-in'; c.drawImage(a, 0, 0, W, H); c.restore();
}
export class Cape {
  mesh: THREE.Mesh; private g: Float32Array; private p: Float32Array; private q: Float32Array; private rest: Float32Array; private restV: Float32Array; private nu: number; private nv: number; private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute;
  private prev = new THREE.Matrix4(); private first = true; private acc = 0; private stiff: number; tex: THREE.CanvasTexture; mat: THREE.Material; idx: number[] = [];
  constructor(o: CapeSpec, u: SkinU, size: number, chestY: number) {
    const { nu, nv } = o, n = (nu + 1) * (nv + 1); this.nu = nu; this.nv = nv; this.stiff = o.stiff ?? 1;
    const cv = document.createElement('canvas'); cv.width = size * 2; cv.height = size; const c = cv.getContext('2d')!;
    for (const k of [0, 1]) { c.save(); c.beginPath(); c.rect(k * size, 0, size, size); c.clip(); c.translate(k * size + size / 2, 0); c.scale((k ? -1 : 1) * size / 300, size / o.h); c.lineCap = c.lineJoin = 'round'; (k ? o.inn : o.out)(c); c.restore(); }
    haluskanTepi(cv, c);
    this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const g = new THREE.BufferGeometry(), uv = new Float32Array(n * 2), ix: number[] = []; this.g = new Float32Array(n * 3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i, s = 1 - (i / nu) * 2, v = j / nv, p = o.goal(s, v); this.g.set([p[0], p[1] - chestY, p[2]], k * 3); uv.set([clamp(i / nu, 0.004, 0.996), 1 - clamp(v, 0.003, 0.997)], k * 2); if (i < nu && j < nv) { const a = k, b = k + 1, d = k + nu + 1, e = d + 1; ix.push(a, d, b, b, d, e); } }
    this.p = this.g.slice(); this.q = this.g.slice(); this.pos = new THREE.BufferAttribute(this.g.slice(), 3).setUsage(THREE.DynamicDrawUsage); this.nor = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); this.idx = ix;
    const D = (a: number, b: number) => Math.hypot(this.g[a * 3] - this.g[b * 3], this.g[a * 3 + 1] - this.g[b * 3 + 1], this.g[a * 3 + 2] - this.g[b * 3 + 2]);
    this.rest = new Float32Array(n); this.restV = new Float32Array(n); for (let k = 0; k < n; k++) { if ((k + 1) % (nu + 1)) this.rest[k] = D(k, k + 1); if (k + nu + 1 < n) this.restV[k] = D(k, k + nu + 1); }
    this.mat = skinMat(this.tex, u, { cloth: true, side: THREE.DoubleSide, pijar: o.pijar }); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.normals();
  }
  /** space = matriks root→dunia; chest = matriks dada→root (piksel); caps = [x,y,z,x,y,z,r]… penghalang di ruang root. */
  update(dt: number, t: number, world: THREE.Matrix4, chest: THREE.Matrix4, caps: number[][], wind: number) {
    const { nu, nv, p, q, g } = this, W = nu + 1, n = p.length / 3, m = chest.elements, tmp = new THREE.Matrix4();
    // gerak tokoh: kain tertinggal sebagian di tempat lamanya
    if (!this.first) { tmp.copy(world).invert().multiply(this.prev); const e = tmp.elements, mv = Math.hypot(e[12], e[13], e[14]); if (mv < 260) for (let k = 0; k < n; k++) { const v = ((k / W) | 0) / nv, f = 0.62 * Math.sqrt(v); for (const a of [p, q]) { const x = a[k * 3], y = a[k * 3 + 1], z = a[k * 3 + 2]; a[k * 3] += (e[0] * x + e[4] * y + e[8] * z + e[12] - x) * f; a[k * 3 + 1] += (e[1] * x + e[5] * y + e[9] * z + e[13] - y) * f * 0.5; a[k * 3 + 2] += (e[2] * x + e[6] * y + e[10] * z + e[14] - z) * f; } } }
    this.prev.copy(world); this.acc = Math.min(0.05, this.acc + dt); let steps = 0;
    while ((this.acc >= 1 / 60 || this.first) && steps < 3) {
      this.acc -= 1 / 60; steps++;
      for (let k = 0; k < n; k++) {
        const j = (k / W) | 0, v = j / nv, i = k % W, a = k * 3, gx = m[0] * g[a] + m[4] * g[a + 1] + m[8] * g[a + 2] + m[12], gy = m[1] * g[a] + m[5] * g[a + 1] + m[9] * g[a + 2] + m[13], gz = m[2] * g[a] + m[6] * g[a + 1] + m[10] * g[a + 2] + m[14];
        if (j === 0 || this.first) { p[a] = q[a] = gx; p[a + 1] = q[a + 1] = gy; p[a + 2] = q[a + 2] = gz; continue; }
        const pull = lerp(0.62, 0.05, Math.pow(v, 0.55)) * this.stiff, w = Math.sin(t * 1.9 - v * 3.6 + i * 0.85) * 0.5 + Math.sin(t * 3.1 - v * 5 + i * 1.7) * 0.28;
        for (let d = 0; d < 3; d++) { const x = p[a + d], vel = (x - q[a + d]) * 0.9; q[a + d] = x; p[a + d] = x + vel + ((d === 0 ? gx : d === 1 ? gy : gz) - x) * pull; }
        p[a + 2] -= (0.12 + w * 0.34) * v * (0.5 + wind); p[a] += w * 0.16 * v * (0.4 + wind); if (wind > 0.3) p[a + 1] += v * v * wind * 0.5;
      }
      for (let it = 0; it < 2; it++) for (let k = 0; k < n; k++) { if ((k + 1) % W) this.link(k, k + 1, this.rest[k], k < W); if (k + W < n) this.link(k, k + W, this.restV[k], k < W); }
      for (const c of caps) for (let k = W; k < n; k++) this.push(k * 3, c);
      this.first = false;
    }
    (this.pos.array as Float32Array).set(p); this.pos.needsUpdate = true; this.normals();
  }
  private link(a: number, b: number, r: number, top: boolean) {
    const p = this.p, A = a * 3, B = b * 3, x = p[B] - p[A], y = p[B + 1] - p[A + 1], z = p[B + 2] - p[A + 2], l = Math.hypot(x, y, z) || 1, e = (l - r) / l; if (l < r && l > r * 0.72) return;
    const f = top ? (b - a === 1 ? 0 : 0.9) : 0.42; if (!top) { p[A] += x * e * f; p[A + 1] += y * e * f; p[A + 2] += z * e * f; } p[B] -= x * e * f; p[B + 1] -= y * e * f; p[B + 2] -= z * e * f;
  }
  private push(a: number, c: number[]) {
    const p = this.p, dx = c[3] - c[0], dy = c[4] - c[1], dz = c[5] - c[2], t = clamp(((p[a] - c[0]) * dx + (p[a + 1] - c[1]) * dy + (p[a + 2] - c[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1)), x = p[a] - c[0] - dx * t, y = p[a + 1] - c[1] - dy * t, z = p[a + 2] - c[2] - dz * t, d = Math.hypot(x, y, z);
    if (d < c[6] && d > 0.01) { const k = c[6] / d - 1; p[a] += x * k; p[a + 1] += y * k; p[a + 2] += z * k; }
  }
  private normals() {
    const P = this.pos.array as Float32Array, N = this.nor.array as Float32Array, { nu, nv } = this, W = nu + 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = (j * W + Math.max(0, i - 1)) * 3, b = (j * W + Math.min(nu, i + 1)) * 3, c = (Math.max(0, j - 1) * W + i) * 3, d = (Math.min(nv, j + 1) * W + i) * 3, k = (j * W + i) * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2], x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux, l = Math.hypot(x, y, z) || 1; N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l;
    }
    this.nor.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); this.tex.dispose(); this.mesh.removeFromParent(); }
}


// ---------- Jubah Akademi (lembar Kaelen) ----------
const GOLD = '#b08d5c';
/** Bentuk jubah dari pola bersama, dirampingkan untuk postur ramping. */
export const goal = (id: string, k: number): CapeSpec['goal'] => { const f = POLA[id]; return (s, v) => { const p = f(s, v); return [p[0] * (k > 1 ? lerp(k, 1, v * 0.8) : k), p[1], p[2]]; }; };
export function akademi(q: Ctx3, pri: string): CapeSpec {
  const k = q.d.fem ? 0.84 : 1, K = '#322e2d', H = 350, hem = (x: number) => H - 9 - 6 * Math.cos((x / 150) * Math.PI);
  return {
    nu: 16, nv: 13, h: H, goal: goal('akademi', k),
    out: c => {
      c.fillStyle = K; c.fillRect(-150, 0, 300, H);
      for (const [x, w, a] of [[-128, 20, 0.5], [-84, 15, 0.42], [-46, 20, 0.5], [-14, 9, 0.35], [26, 16, 0.42], [66, 20, 0.5], [112, 18, 0.45]] as number[][]) fold(c, [x * 0.55, 30, x + w * 0.2, 150, x + w, H, x - w * 0.6, H, x - w * 0.4, 160], '#1f1a22', a);
      for (const [x, w] of [[-106, 12], [-62, 10], [8, 9], [48, 10], [92, 12]] as number[][]) fold(c, [x * 0.6, 60, x + w * 0.3, 180, x + w * 0.7, H, x - w * 0.5, H, x - w * 0.2, 190], '#4d4642', 0.4);
      line(c, [-150, hem(-150) - 26, ...[-120, -90, -60, -30, 0, 30, 60, 90, 120].flatMap(x => [x, hem(x) - 26]), 150, hem(150) - 26], 2.6, GOLD); line(c, [-150, hem(-150) - 8, ...[-120, -90, -60, -30, 0, 30, 60, 90, 120].flatMap(x => [x, hem(x) - 8]), 150, hem(150) - 8], 2.6, GOLD);
      runes(c, -141, 141, x => hem(x) - 17, 11, light(GOLD, 0.12), 12.4, 5);
      for (const s of [1, -1]) { trim(c, [s * 147, H * 0.34, s * 147, H], 4.6, GOLD); line(c, [s * 148.5, 0, s * 148.5, H * 0.34], 2.4, '#171216'); for (const [x, y] of [[104, 60], [122, 92], [132, 40]]) fold(c, [s * 150, 4, s * (x + 12), y * 0.6, s * x, y + 40, s * (x + 9), y + 26, s * 146, 26], '#1f1a22', 0.5); }
      // belahan belakang bertepi emas
      poly(c, [0, 236, 21, H + 4, -21, H + 4], dark(GOLD, 0.8)); trim(c, [-20, H, 0, 240, 20, H], 5, GOLD); c.globalCompositeOperation = 'destination-out'; poly(c, [0, 252, 16.5, H + 4, -16.5, H + 4], '#000'); c.globalCompositeOperation = 'source-over';
    },
    inn: c => {
      const R = tone(pri, '#4a1622', 0.35); c.fillStyle = R; c.fillRect(-150, 0, 300, H);
      for (const [x, w] of [[-124, 22], [-70, 16], [-24, 18], [30, 20], [84, 16], [128, 18]] as number[][]) fold(c, [x * 0.6, 20, x + w * 0.4, 170, x + w, H, x - w * 0.7, H, x - w * 0.2, 170], tone(pri, '#ffd9c0', 0.12), 0.62);
      for (const [x, w] of [[-98, 14], [-46, 12], [4, 12], [58, 13], [106, 14]] as number[][]) fold(c, [x * 0.6, 20, x + w * 0.4, 170, x + w, H, x - w * 0.7, H, x - w * 0.2, 170], dark(pri, 0.55), 0.6);
      for (const s of [1, -1]) line(c, [s * 148, 0, s * 148, H], 2.6, dark(pri, 0.7)); c.globalCompositeOperation = 'destination-out'; poly(c, [0, 252, 16.5, H + 4, -16.5, H + 4], '#000'); c.globalCompositeOperation = 'source-over';
    },
  };
}
/** Tudung terlipat di pundak + kancing rantai. */
export function akademiHood(q: Ctx3, pri: string, o: { K?: string; trim?: string; reg?: Reg; clasp?: boolean; r?: number } = {}) {
  const k = q.d.fem ? 0.82 : 1, K = o.K ?? '#322e2d', TR = o.trim ?? GOLD, R = o.K ? pri : tone(pri, '#4a1622', 0.2), w: Sty['w'] = p => { const x = Math.abs(p[0]), t = sstep(30, 62, x) * 0.35; return [[BN.chest, 1 - t], [p[0] > 0 ? BN.armL : BN.armR, t]]; };
  // sudut 0 = belakang, 1 = kancing depan: [bibir dalam], [bibir atas], [punggung tudung], [tepi bawah] sebagai [r samping x, y, z]
  const key = (rows: number[][]) => table(rows), inn = key([[0, 0, 181, -30], [0.35, 18, 176, -25], [0.65, 24, 177, 0], [0.85, 21, 190, 20], [1, 21, 210, 36]]), rim = key([[0, 0, 207, -49], [0.2, 22, 194, -47], [0.42, 39, 182, -30], [0.62, 43, 181, -2], [0.82, 36, 196, 22], [1, 27.5, 214, 38]]), top = key([[0, 0, 214, -64], [0.2, 27, 202, -60], [0.42, 48, 189, -39], [0.62, 53, 191.5, -5], [0.82, 43.5, 205.5, 22], [1, 29.5, 217, 38]]), low = key([[0, 0, 255, -58], [0.2, 26, 236, -55], [0.42, 53, 206, -42], [0.62, 64, 204, -8], [0.82, 52, 214, 20], [1, 31, 221, 37]]);
  const at = (f: (y: number) => number[], u: number): V3 => { const s = u < 0 ? -1 : 1, [x, y, z] = f(Math.abs(u)); return [s * x * k, 700 - y, z]; };
  const N = 30, U = (i: number) => (1 - (i / N) * 2);
  // lapisan dalam (warna asrama)
  q.s.grid(N, 4, (i, j) => { const u = U(i), a = at(inn, u), b = at(rim, u), t = j / 4, p = [0, 1, 2].map(d => lerp(b[d], a[d], t)) as V3; p[1] -= Math.sin(t * Math.PI) * 2.5; return { p, c: mix(R, dark(R, 0.5), t * 0.8) }; }, { w, line: 0.7 }, { flip: true, back: 0.01 });
  q.s.grid(N, 7, (i, j) => { const u = U(i), a = at(rim, u), m = at(top, u), b = at(low, u), t = j / 7, p = [0, 1, 2].map(d => (1 - t) * (1 - t) * a[d] + 2 * t * (1 - t) * (2 * m[d] - (a[d] + b[d]) / 2) + t * t * b[d]) as V3; const art = o.reg && Math.abs(u) < 0.72; return { p, uv: art ? o.reg!.uv(-p[0], 700 - p[1]) : o.reg ? o.reg.uv(o.reg.ox + 1, o.reg.oy + o.reg.h - 1) : undefined, c: o.reg ? '#ffffff' : mix(K, '#1f1a22', sstep(0.55, 1, t) * 0.6 + 0.2 * Math.max(0, Math.sin(u * 13)) * t) }; }, { w }, { back: 0.01 });
  q.s.tube(Array.from({ length: 21 }, (_, i) => at(rim, 1 - i / 10)), 6, () => [o.r ?? 1.5, o.r ?? 1.5], { c: TR, metal: 0.7, w, line: 0.5 }, { steps: 40 });
  if (o.clasp !== false) clasp(q, k);
}
export function clasp(q: Ctx3, k: number, col = GOLD) {
  const w = only(BN.chest); for (const s of [1, -1]) { q.s.ball([s * 29 * k, 700 - 215.5, 39.5], [5.6, 5.6, 3], { c: col, metal: 0.9, w }, 12, 8); q.s.ball([s * 29 * k, 700 - 215.5, 42], [2.4, 2.4, 1.6], { c: light(col, 0.3), metal: 0.9, w, line: 0.4 }, 8, 6); }
  q.s.tube([[-27 * k, 482, 41], [-14 * k, 477.5, 44], [0, 476, 45], [14 * k, 477.5, 44], [27 * k, 482, 41]], 6, () => [1.35, 1.35], { c: col, metal: 0.8, w, line: 0.6 }, { steps: 14 }); void rgba; void buckle;
}

const PERAK = '#8d9598';
const lipat = (c: Ctx, L: number[][], H: number, col: string, a: number) => { for (const [x, w, k = 1] of L) fold(c, [x * 0.6, 24, x + w * 0.35, H * 0.48, x + w, H + 2, x - w * 0.6, H + 2, x - w * 0.25, H * 0.5], col, a * k); };
// ---------- Jubah panjang Vesperyn (lembar Damien): dua ular perak dari gambar aslinya ----------
export function vesperyn(q: Ctx3): CapeSpec {
  const H = 430, k = q.d.fem ? 0.84 : 1, K = '#26282b', G = '#24433b';
  return {
    nu: 18, nv: 14, h: H, goal: goal('vesperyn', k),
    out: c => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, K); g.addColorStop(0.45, K); g.addColorStop(1, G); c.fillStyle = g; c.fillRect(-150, 0, 300, H);
      lipat(c, [[-132, 14], [130, 14], [-120, 9], [118, 9]], H, '#15161a', 0.55);
      sobek(c, 'damien.jubah', H, 0.72, K);
      for (const s of [1, -1]) { trim(c, [s * 147, 40, s * 147, H], 4, PERAK); trim(c, [s * 150, H - 4, s * 128, H - 5, s * 107, H - 9], 3.4, PERAK); for (let i = 0; i < 5; i++) ink(c, [s * (144 - i * 7), H - 16 + (i % 2) * 5, s * (140 - i * 7), H - 11 - (i % 2) * 5, s * (136 - i * 7), H - 16 + (i % 2) * 5], 1.5, light(PERAK, 0.1), 0.6, 0.6); }
    },
    inn: c => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#132824'); g.addColorStop(0.6, '#1d3a35'); g.addColorStop(1, '#33524d'); c.fillStyle = g; c.fillRect(-150, 0, 300, H); lipat(c, [[-120, 18], [-66, 15], [-22, 16], [30, 18], [82, 15], [124, 16]], H, '#4a6a62', 0.35); lipat(c, [[-94, 13], [-44, 11], [8, 11], [58, 12], [104, 13]], H, '#0e1c1b', 0.55); lubang(c, 'damien.jubah', H, 0.72); },
  };
}
/** Kerah tegak berujung runcing. [atas], [bawah] = baris [u, x, y, z]; u 0 = belakang, 1 = ujung depan. */
export function standCollar(q: Ctx3, o: { top: number[][]; low: number[][]; out: string; inn: string; trim?: string; r?: number }) {
  const k = q.d.fem ? 0.82 : 1, a = table(o.top), b = table(o.low), N = 28, w: Sty['w'] = [[BN.chest, 0.75], [BN.neck, 0.25]], at = (f: (y: number) => number[], u: number): V3 => { const s = u < 0 ? -1 : 1, [x, y, z] = f(Math.abs(u)); return [s * x * k, 700 - y, z]; }, U = (i: number) => 1 - (i / N) * 2;
  const pt = (i: number, j: number, off: number): V3 => { const A = at(a, U(i)), B = at(b, U(i)), t = j / 5, r = Math.hypot(A[0], A[2]) || 1, e = -Math.sin(t * Math.PI) * 3.5 + off; return [lerp(A[0], B[0], t) + (A[0] / r) * e, lerp(A[1], B[1], t), lerp(A[2], B[2], t) + (A[2] / r) * e]; };
  q.s.grid(N, 5, (i, j) => ({ p: pt(i, j, 0.7), c: mix(o.out, dark(o.out, 0.5), 0.5 * (j / 5)) }), { w, line: 0.9 });
  q.s.grid(N, 5, (i, j) => ({ p: pt(i, j, -0.7), c: mix(o.inn, dark(o.inn, 0.6), (j / 5) * 0.8) }), { w, line: 0 }, { flip: true });
  if (o.trim) { const P: V3[] = [at(b, 1)]; for (let i = 0; i <= 20; i++) P.push(at(a, 1 - i / 10)); P.push(at(b, -1)); q.s.tube(P, 6, () => [o.r ?? 1.6, o.r ?? 1.6], { c: o.trim, metal: 0.8, w, line: 0.5 }, { steps: 52 }); }
}
/** Bros wajik + rantai: dipakai jubah Vesperyn. */
export function wajik(q: Ctx3, p: V3, r: number, col: string, w: Sty['w'], gem?: string) {
  q.s.plate([[0, -r * 1.15], [r, 0], [0, r * 1.15], [-r, 0]], 3.4, [p[0], p[1], p[2] - 1.2], [1, 0, 0], [0, 1, 0], { c: col, metal: 0.95, w }, 1);
  q.s.plate([[0, -r * 0.6], [r * 0.52, 0], [0, r * 0.6], [-r * 0.52, 0]], 2, [p[0], p[1], p[2] + 1.8], [1, 0, 0], [0, 1, 0], { c: gem ?? light(col, 0.35), metal: gem ? 0 : 0.95, glow: gem ? 0.5 : 0, w, line: 0.4 }, 0.6);
}
export function rantai(q: Ctx3, P: V3[], col: string, w: Sty['w'], r = 1.25) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); const n = Math.max(6, Math.round(L / 2.6)); q.s.tube(P, 5, t => { const e = r * (0.72 + 0.42 * Math.abs(Math.sin(t * n * Math.PI * 0.5))); return [e, e]; }, { c: col, metal: 0.85, w, line: 0.5 }, { steps: n }); }
export function vesperynTop(q: Ctx3) {
  const k = q.d.fem ? 0.82 : 1, w = only(BN.chest), T = q.at.reg(170, 92, 1.2, -85, 172); T.pen(c => { c.fillStyle = '#2a292d'; c.fillRect(-90, 170, 180, 100); stamp(c, 'damien.tudung', -85, 172, 170, 92); });
  akademiHood(q, '#1f5545', { K: '#2a2a2e', trim: PERAK, reg: T, clasp: false, r: 1.7 });
  standCollar(q, { out: '#26262a', inn: '#1c4a3c', trim: PERAK, top: [[0, 0, 149, -47], [0.35, 27, 151, -40], [0.7, 48, 159, -6], [1, 55, 167, 30]], low: [[0, 0, 186, -36], [0.35, 21, 184, -29], [0.7, 29, 186, -2], [1, 25, 209, 33]] });
  for (const s of [1, -1]) { wajik(q, [s * 32.5 * k, 700 - 207, 41], 7, PERAK, w); rantai(q, [[s * 32.5 * k, 700 - 214, 42], [s * 32 * k, 700 - 224, 42.5], [s * 32 * k, 700 - 232, 42.5]], PERAK, w); wajik(q, [s * 32 * k, 700 - 238, 42], 4, PERAK, w); }
  rantai(q, [[-27 * k, 700 - 211, 43], [-14 * k, 700 - 217, 46], [0, 700 - 219, 47], [14 * k, 700 - 217, 46], [27 * k, 700 - 211, 43]], PERAK, w);
}

/** Tempel potongan jubah dari gambar; bagian yang tembus di gambar (belahan, tepi sobek) ikut berlubang. */
function sobek(c: Ctx, id: string, H: number, s: number, base: string, celah = false) {
  const w = 150 * s; c.save(); c.beginPath(); c.rect(-w, 0, w * 2, H + 2); c.clip(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fillRect(-w, 0, w * 2, H + 2); c.globalCompositeOperation = 'source-over'; if (!stamp(c, id, -150, 0, 300, H)) { c.fillStyle = base; c.fillRect(-w, 0, w * 2, H); } c.restore(); if (celah) return;
  c.save(); c.globalCompositeOperation = 'destination-over'; c.fillStyle = base; c.fillRect(-w, 0, w * 2, H * 0.12); c.restore();
}
function lubang(c: Ctx, id: string, H: number, s: number, celah = false) {
  const w = 150 * s, y0 = celah ? 0 : H * 0.12; c.save(); c.beginPath(); c.rect(-w, y0, w * 2, H); c.clip(); c.scale(-1, 1); c.globalCompositeOperation = 'destination-in'; if (!stamp(c, id, -150, 0, 300, H)) { c.globalCompositeOperation = 'source-over'; } c.restore();
}
export interface Seni { art: string; pola: string; H: number; c: string; lin: [string, string]; trim?: string; tw?: number; s?: number; nu?: number; nv?: number; satu?: boolean; pijar?: boolean; fem?: boolean; tepi?: number; stiff?: number; depan?: boolean; lipit?: string; celah?: boolean; /** bagian atas yang tertutup rambut di gambar dilukis sebagai langit malam */ langit?: boolean; /** bagian gambar yang dipakai sebelum tepinya diteruskan ke samping */ tepiGambar?: number; /** bagian tinggi (0..1) yang tidak diteruskan ke samping, misalnya sinar lambang */ lewati?: [number, number]; hias?: (c: Ctx, H: number) => void }
export function seniJubah(q: Ctx3, o: Seni): CapeSpec {
  const H = o.H, s0 = o.satu ? 1 : o.s ?? 0.66, k = q.d.fem === !!o.fem ? 1 : q.d.fem ? 0.84 : 1.2, g0 = goal(o.pola, k), TW = o.tw ?? 4.2;
  return {
    nu: o.nu ?? 18, nv: o.nv ?? 14, h: H, pijar: o.pijar, stiff: o.stiff, goal: o.satu ? (s, v) => g0((s + 1) / 2, v) : g0,
    out: c => {
      c.fillStyle = o.c; c.fillRect(-150, 0, 300, H); if (!o.satu && !o.depan && !o.celah) for (const e of [1, -1]) { const g = o.tepiGambar ?? 0.94; juntai(c, o.art, e * s0 * (g - 0.03), e > 0 ? 150 * s0 * g - 2 : -152, 150 * (1 - s0 * g) + 4, H, o.lewati); }
      if (!o.satu && !o.depan) { const terang = parseInt(o.c.slice(1, 3), 16) > 150, K = dark(o.c, terang ? 0.2 : 0.5), A = terang ? 0.45 : 0.55; for (const e of [1, -1]) { fold(c, [e * 104, 10, e * 120, H * 0.4, e * 128, H + 2, e * 112, H + 2, e * 104, H * 0.5], K, A); fold(c, [e * 126, 10, e * 134, H * 0.4, e * 142, H + 2, e * 133, H + 2, e * 126, H * 0.5], K, A * 0.8); } }
      if (o.langit) { const g = c.createLinearGradient(0, 0, 0, H * 0.42); g.addColorStop(0, '#1d2049'); g.addColorStop(1, rgba('#2b2c60', 0.9)); c.fillStyle = g; c.fillRect(-150, 0, 300, H * 0.42); let r = 23; for (let i = 0; i < 120; i++) { r = (r * 16807) % 2147483647; const e = 0.35 + ((r >> 5) % 10) / 11; c.fillStyle = `rgba(226,232,255,${0.3 + e * 0.4})`; c.beginPath(); c.arc((r % 300) - 150, (r >> 9) % (H * 0.42 | 0), e, 0, 7); c.fill(); } }
      sobek(c, o.art, H, o.depan || o.satu ? 1 : o.celah ? s0 : s0 * (o.tepiGambar ?? 0.94), o.c, o.celah); o.hias?.(c, H);
      if (o.trim && !o.satu) for (const e of [1, -1]) { trim(c, [e * 147.4, H * (o.tepi ?? 0.05), e * 147.4, H], TW, o.trim); if (!o.depan) trim(c, [e * 150, H - 3, e * 150 * s0, H - 3], TW * 0.9, o.trim); }
    },
    inn: c => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, o.lin[0]); g.addColorStop(1, o.lin[1]); c.fillStyle = g; c.fillRect(-150, 0, 300, H);
      lipat(c, [[-120, 18], [-66, 15], [-22, 16], [30, 18], [82, 15], [124, 16]], H, light(o.lin[1], 0.14), 0.4); lipat(c, [[-94, 13], [-44, 11], [8, 11], [58, 12], [104, 13]], H, dark(o.lin[0], 0.5), 0.5);
      if (o.lipit) { let r = 11; for (let i = 0; i < 90; i++) { r = (r * 16807) % 2147483647; const x = (r % 300) - 150, y = (r >> 9) % H, e = 0.5 + ((r >> 5) % 10) / 9; c.fillStyle = rgba(o.lipit, 0.35 + e * 0.35); c.beginPath(); c.arc(x, y, e, 0, 7); c.fill(); } }
      lubang(c, o.art, H, o.depan ? 1 : s0, o.celah);
    },
  };
}
export const JUBAH = {
  bahu_api: { art: 'lyra.jubah', pola: 'bahu_api', H: 300, c: '#8c3330', lin: ['#4a1c22', '#6d2a30'], satu: true, fem: true, nu: 11, nv: 13 },
  selene: { art: 'selene.jubah', pola: 'selene', H: 430, c: '#1f3a33', lin: ['#152723', '#35564e'], s: 0.72, trim: '#8d9598', tw: 4.4, fem: true, celah: true, hias: (c, H) => { for (const e of [1, -1]) for (let i = 0; i < 9; i++) { const x = e * (112 + i * 4.2), y = H - 12 - i * 13; line(c, [x, y - 5, x + e * 4, y - 1, x + e * 1, y + 5], 1.7, '#8d9598'); } } },
  bintang: { art: 'aria.jubah', pola: 'bintang', H: 380, c: '#2a3263', lin: ['#1b2148', '#33457f'], trim: '#a97e52', fem: true, lipit: '#dfe6ff', langit: true },
  freya: { art: 'freya.jubah', pola: 'freya', H: 150, c: '#ded3c0', lin: ['#b5a78f', '#cbbda6'], trim: '#c39a45', fem: true, nv: 7, stiff: 1.7, tw: 4.6 },
  orion: { art: 'orion.jubah', pola: 'orion', H: 150, c: '#33314b', lin: ['#23223a', '#2f2e48'], nv: 7, stiff: 1.9, pijar: true, depan: true },
  hutan: { art: 'rowan.jubah', pola: 'hutan', H: 380, c: '#55512f', lin: ['#26241a', '#4d4836'], trim: '#a8823c', tw: 5 },
  alaric: { art: 'alaric.jubah', pola: 'alaric', H: 430, c: '#d9d2c6', lin: ['#1a2342', '#2d3c66'], trim: '#b8954f', tw: 5.4, pijar: true, tepiGambar: 0.86 },
  gerhana: { art: 'malrik.jubah', pola: 'gerhana', H: 440, c: '#282330', lin: ['#1c1219', '#54202b'], pijar: true, tepiGambar: 0.86, lewati: [0.2, 0.31] },
} satisfies Record<string, Seni>;
