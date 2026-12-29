import * as THREE from 'three';
import type { Equip, Look } from '../../shared/data.ts';
import { dark, light, paintFace, tone, type Atlas, type Reg } from './paint.ts';
import { C, clamp, lerp, mix, sstep, table, type Sculpt, type Sty, type V3, type Wt } from './sculpt.ts';

/** Tulang. Semua sumbu sejajar dunia pada pose diam. */
export const BN = { root: 0, hip: 1, waist: 2, chest: 3, neck: 4, head: 5, armL: 6, foreL: 7, handL: 8, armR: 9, foreR: 10, handR: 11, legL: 12, shinL: 13, footL: 14, legR: 15, shinR: 16, footR: 17, hair1: 18, hair2: 19, hair3: 20, wand: 21, gem: 22 } as const;
const UP: number[] = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 3, 9, 10, 1, 12, 13, 1, 15, 16, 5, 18, 19, 11, 21];

/** Ukuran badan (piksel gambar; y dari atas gambar, telapak di 700). Pria: lembar Kaelen. Wanita: lembar Lyra/Aria/Freya. */
export interface Dim { fem: boolean; sh: V3; el: V3; wr: V3; leg: number; hipY: number; knee: number; ankle: number; neckR: number; k: number }
export const MALE: Dim = { fem: false, sh: [51, 213, -4], el: [80, 301, -9], wr: [89, 384, 4], leg: 27, hipY: 398, knee: 508, ankle: 655, neckR: 14.5, k: 1 };
export const FEMALE: Dim = { fem: true, sh: [40, 217, -4], el: [62, 299, -8], wr: [72, 376, 4], leg: 21, hipY: 398, knee: 512, ankle: 658, neckR: 10.8, k: 0.82 };
export interface Ctx3 { s: Sculpt; at: Atlas; d: Dim; look: Look; equip: Equip; house: string; pri: string; acc: string; glow: string; seed: number }

export function skeleton(d: Dim, grip: V3, gem: V3, hair: [V3, V3, V3]): THREE.Bone[] {
  const y = (v: number) => 700 - v, P = (p: V3, s = 1): V3 => [p[0] * s, y(p[1]), p[2]];
  const at: V3[] = [[0, 0, 0], [0, y(386), 0], [0, y(334), 0], [0, y(268), 0], [0, y(190), -3], [0, y(168), -1], P(d.sh), P(d.el), P(d.wr), P(d.sh, -1), P(d.el, -1), P(d.wr, -1),
    [d.leg, y(d.hipY), -2], [d.leg + 1, y(d.knee), 0], [d.leg + 2, y(d.ankle), -3], [-d.leg, y(d.hipY), -2], [-d.leg - 1, y(d.knee), 0], [-d.leg - 2, y(d.ankle), -3], P(hair[0]), P(hair[1]), P(hair[2]), grip, gem];
  const b = at.map(() => new THREE.Bone());
  at.forEach((p, i) => { const u = UP[i], q = u < 0 ? [0, 0, 0] : at[u]; b[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (u >= 0) b[u].add(b[i]); });
  return b;
}
/** Bobot badan: panggul → pinggang → dada, bahu ikut lengan sebagian. */
export const torsoW = (d: Dim) => (p: V3): Wt => {
  const y = 700 - p[1], a = sstep(376, 342, y), b = sstep(318, 276, y), x = Math.abs(p[0]), k = sstep(d.sh[0] * 0.72, d.sh[0] * 1.18, x) * sstep(262, 222, y) * 0.55;
  const w: Wt = [[BN.hip, 1 - a], [BN.waist, a * (1 - b)], [BN.chest, a * b * (1 - k)]]; if (k > 0) w.push([p[0] > 0 ? BN.armL : BN.armR, a * b * k]); return w;
};
/** Kain yang menggantung dari pinggang: makin ke bawah makin ikut paha. */
export const skirtW = (d: Dim, y0: number, y1: number, k = 0.5) => (p: V3): Wt => {
  const y = 700 - p[1], t = sstep(y0, y1, y) * k, l = sstep(-d.leg * 0.9, d.leg * 0.9, p[0]), a = sstep(376, 342, y);
  return [[BN.hip, (1 - t) * (1 - a)], [BN.waist, (1 - t) * a], [BN.legL, t * l], [BN.legR, t * (1 - l)]];
};
export const only = (b: number): Wt => [[b, 1]];

// ---------- Kepala ----------
const HEAD = table([[79, 1, 1, 2], [82, 11, 13, 14], [87, 18.5, 20.5, 22], [94, 23.4, 27.5, 28], [103, 26.4, 33.4, 31.5], [113, 27.6, 37.2, 33], [124, 27.4, 39, 32.5], [133, 26.2, 38, 29.5], [143, 24, 38.4, 22], [150, 21.1, 37.8, 12], [155, 17.6, 37, 2], [160, 12.8, 36.2, -9], [165, 7.6, 35, -20], [169, 3.5, 33.4, -27], [171.4, 0.8, 31, -30]]);
/** Setengah lebar, depan, belakang kepala pada tinggi y (belakang dihitung positif ke belakang). */
export const headAt = (y: number) => HEAD(y);
/** Kubah rambut: di atas y 104 melengkung mulus sampai puncak `top`, di bawahnya mengikuti batok kepala. */
export function kubah(y: number, top: number, lift: number): [number, number, number] { const [w, f, b] = HEAD(Math.max(104, y)), s = y >= 104 ? 1 : Math.sqrt(Math.max(0.0004, 1 - ((104 - y) / (104 - top)) ** 2)); return [(w + lift) * s, (f + lift) * s, (b + lift) * s]; }
export const HC: V3 = [0, 700 - 122, 2];
export function headZ(x: number, y: number, front: boolean, lift = 0): number {
  const [w, f, b] = HEAD(clamp(y, 82, 160)), t = Math.min(1, Math.abs(x) / (w + lift)), n = front ? 2.4 : 2;
  return front ? (f + lift) * Math.pow(1 - Math.pow(t, n), 1 / n) : -(b + lift) * Math.pow(1 - t * t, 0.5);
}
/** Tambahan lebar muka [setinggi mata, rahang, dagu] per bentuk, diukur dari potret: [tegap, ramping]. */
const RUPA: Record<string, number[][]> = { tirus_anime: [[-0.4, 3.0, 3.0], [2.4, 0.8, 0.5]], tegas_ksatria: [[0.3, 1.6, 1.6], [2.6, 2.2, 1.6]], lembut_bulat: [[1.2, 3.6, 3.2], [4, 4.4, 2.6]], tajam_misterius: [[-1, 0, 0.6], [1.8, 1.6, 0.8]], berwibawa: [[0, 2.3, 2.4], [2.4, 2, 1.4]], ramping_elf: [[-1.4, -0.6, 0], [1.4, 0.4, 0.2]] };
export function head(q: Ctx3, f: { id: string }, o: { tua?: boolean } = {}): { move: THREE.Vector2 } {
  const { s, at, d, look: l } = q, W = 64, H = 86, D = 4.7, A = at.reg(W, H, D, -32, 92), B = at.reg(W, H, D, -32, 92);
  A.pen(c => paintFace(c, { look: l, fem: d.fem, glow: q.glow, tua: o.tua })); B.pen(c => paintFace(c, { look: l, fem: d.fem, glow: q.glow, tua: o.tua, shut: true }));
  const a0 = A.uv(0, 130), b0 = B.uv(0, 130), [e0, r0, c0] = (RUPA[f.id] ?? RUPA.tegas_ksatria)[d.fem ? 1 : 0], tambah = table([[96, 0], [118, e0 * 0.6], [133, e0], [146, (e0 + r0) / 2 + 0.5], [157, r0], [164, c0], [168, c0 * 0.55], [171.4, 0.3]]);
  const skin = l.warnaKulit, sd = mix(skin, '#9a5a50', 0.35), st: Sty = { w: only(BN.head), soft: [0, 700 - 122, -62], softK: 0.86, line: 0.62, lembut: true };
  // muka: tekstur ditempel lurus dari depan, jadi mata jatuh persis di tempat gambarnya
  for (const k of [0, 1]) s.hull(26, 30, v => { const y = 79 + 92.4 * Math.pow(v, 0.94), [w, zf, zb] = HEAD(y); return { y, rx: w + tambah(y)[0], f: zf, b: zb, n: 2.45, nb: 2.05 }; }, { ...st, c: '#ffffff', face: 1 }, {
    from: () => (k ? 1e9 : 0), uv: (x, y, _a, _r, _v, side) => (side === 0 ? A.uv(x, y) : A.uv(28, 128)),
    c: (_a, _v, p) => mix('#ffffff', '#c08f8a', sstep(152, 164, 700 - p[1]) * sstep(26, 6, p[2]) * 0.75),
    push: p => { const y = 700 - p[1], x = Math.abs(p[0]); if (p[2] > 20) { const n = Math.exp(-((x / 3.4) ** 2)), tip = Math.exp(-(((y - 142) / 3.6) ** 2)), br = sstep(124, 141, y) * (1 - sstep(141, 146, y)); p[2] += n * (tip * (d.fem ? 3.6 : 5.6) + br * (d.fem ? 1.4 : 2.8)); const e = Math.exp(-(((x - 14.5) / 8.5) ** 2) - (((y - 134) / 5.5) ** 2)); p[2] -= e * 1.5; const m = Math.exp(-((x / 8) ** 2) - (((y - 155.5) / 4) ** 2)); p[2] += m * 0.9; } },
  }), k;
  // telinga
  for (const k of [1, -1]) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(k * (28.6 + e0 * 0.8), 700 - 134.5, -6.5), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, k * 0.5, k * -0.24)), new THREE.Vector3(1, 1, 1));
    if (d.fem) m.scale(new THREE.Vector3(0.7, 0.78, 0.8)); s.at(m, () => { s.ball([0, 0, 0], [3.1, 10.8, 6.8], { ...st, soft: undefined, c: skin }, 10, 8); s.ball([k * 1.5, 0.6, 0.6], [2.2, 7.6, 4.4], { ...st, soft: undefined, c: sd, line: 0 }, 8, 6); });
  }
  // leher
  const r = d.neckR; s.hull(6, 14, v => ({ y: lerp(152, 200, v), z: lerp(-1, -4, v), rx: lerp(r, r * 1.16, v * v), f: lerp(r * 1.06, r * 1.1, v), b: lerp(r * 1.1, r * 1.3, v) }), { c: skin, line: 0.8 }, { w: (_p, v) => [[BN.head, 1 - sstep(0.1, 0.75, v)], [BN.neck, sstep(0.1, 0.75, v)]], c: (_a, v) => mix(mix(skin, '#8a4238', 0.5), skin, sstep(0.5, 0.6, v) * 0.9) });
  return { move: new THREE.Vector2(b0[0] - a0[0], b0[1] - a0[1]) };
}

// ---------- Lengan & tangan ----------
export interface Arm { r: (t: number) => [number, number]; reg?: Reg; c?: string | ((t: number, a: number) => THREE.Color); from?: number; to?: number; line?: number; steps?: number; metal?: number }
export const armP = (d: Dim, s: number, t: number, off = 0): V3 => {
  const S = d.sh, E = d.el, W = d.wr, a = t < 0.5 ? S : E, b = t < 0.5 ? E : W, k = t < 0.5 ? t * 2 : t * 2 - 1, bend = Math.sin(Math.PI * clamp((t - 0.38) / 0.24)) * -1.2;
  return [s * (lerp(a[0], b[0], k) + off), 700 - lerp(a[1], b[1], k), lerp(a[2], b[2], k) + bend];
};
export const armW = (s: number) => (t: number): Wt => { const A = s > 0 ? BN.armL : BN.armR, F = A + 1, k = sstep(0.42, 0.58, t), c = (1 - sstep(-0.02, 0.1, t)) * 0.45; return [[BN.chest, c], [A, (1 - k) * (1 - c)], [F, k]]; };
export function arm(q: Ctx3, s: number, o: Arm) {
  const { d } = q, f = o.from ?? -0.05, to = o.to ?? 1, N = o.steps ?? 16, P: V3[] = Array.from({ length: N + 1 }, (_, i) => armP(d, s, lerp(f, to, i / N))), w = armW(s), len = 176;
  q.s.tube(P, 14, t => o.r(lerp(f, to, t)), { c: typeof o.c === 'string' ? o.c : '#ffffff', line: o.line, metal: o.metal }, { steps: N, up: () => [0, 0, 1], w: t => w(lerp(f, to, t)), uv: o.reg ? (a, t) => o.reg!.uv((0.5 * Math.sin(a) + Math.asin(Math.max(-1, Math.min(1, Math.sin(a)))) / Math.PI) * s * 15.6, lerp(f, to, t) * len) : undefined, c: typeof o.c === 'function' ? (t, a) => (o.c as (t: number, a: number) => THREE.Color)(lerp(f, to, t), a) : undefined });
}
/** Tangan. Kiri rileks, kanan menggenggam batang yang sumbunya menghadap depan (+Z). */
export function hand(q: Ctx3, s: number, grip: boolean, col?: string, cuff?: string) {
  const { d } = q, k = d.fem ? 0.86 : 1, B = s > 0 ? BN.handL : BN.handR, w = only(B), c = col ?? q.look.warnaKulit, st: Sty = { c, w, line: 0.7 }, W: V3 = [s * d.wr[0], 700 - d.wr[1], d.wr[2]];
  const P = (x: number, y: number, z: number): V3 => [W[0] + s * x * k, W[1] + y * k, W[2] + z * k], T = (p: V3[], r0: number, r1: number, seg = 7) => q.s.tube(p, seg, t => { const e = Math.min(1, (1 - t) * 6), g = lerp(r0, r1, t) * k * Math.sqrt(1 - (1 - e) * (1 - e)) + 0.02; return [g, g]; }, st, { steps: 6 });
  q.s.tube([P(0, 5, 0), P(0.4, -6, 0.5), P(0.4, -15, 1), P(0, -23, 1.2)], 10, t => { const e = Math.sqrt(1 - Math.pow(Math.max(0, t - 0.82) / 0.18, 2)); return [lerp(5.4, 4.6, t) * k * e + 0.02, lerp(6.6, 9.6, sstep(0, 0.6, t)) * k * e + 0.02]; }, st, { up: [0, 0, 1], steps: 9, n: 2.4, line: t => (t > 0.75 ? 0 : 0.7) });
  if (grip) for (let i = 0; i < 4; i++) { const z = 7.4 - i * 4.7; T([P(4, -17, z), P(1.5, -25.5, z), P(-5.5, -25, z), P(-8.5, -17.5, z), P(-5.5, -12.5, z)], 2.75, 2.2); }
  else { const L = [20, 22.5, 21, 16]; for (let i = 0; i < 4; i++) { const z = 7 - i * 4.6; T([P(0, -20, z), P(-0.6, -21 - L[i] * 0.5, z + 0.9), P(-4.6, -20 - L[i], z + 1.4)], 2.65, 1.75); } }
  if (grip) T([P(1.5, -6, 8), P(-4, -10, 13), P(-9, -14.5, 11.5)], 3, 2.3); else T([P(0.5, -4.5, 6.5), P(-1.5, -12.5, 12), P(-4.4, -21, 12.4)], 3, 2);
  if (cuff) q.s.tube([P(0, 9, 0), P(0, 1, 0)], 12, () => [8.6 * k, 10 * k], { c: cuff, w, line: 0.6 }, { up: [0, 0, 1], steps: 1 });
}
/** Titik tengah genggaman tangan kanan. */
export const gripAt = (d: Dim): V3 => { const k = d.fem ? 0.86 : 1; return [-(d.wr[0] - 3 * k), 700 - d.wr[1] - 18.5 * k, d.wr[2] + 0.5]; };

// ---------- Kaki ----------
export const legW = (s: number, d: Dim) => (p: V3): Wt => { const L = s > 0 ? BN.legL : BN.legR, y = 700 - p[1], h = 1 - sstep(d.hipY - 14, d.hipY + 24, y), k = sstep(d.knee - 15, d.knee + 15, y), f = sstep(d.ankle - 10, d.ankle + 8, y); return [[BN.hip, h * 0.6], [L, (1 - k) * (1 - h * 0.6)], [L + 1, k * (1 - f)], [L + 2, f]]; };
export const legX = (d: Dim, y: number) => d.leg + 2 * sstep(d.hipY, d.ankle, y);
const TROUSER = table([[388, 27.5, 27, 32], [420, 26.8, 26, 30], [450, 25, 24, 27], [480, 22.6, 22, 24], [505, 20.4, 21, 21], [530, 20, 19.4, 21.5], [555, 20.6, 19.4, 22.5], [570, 20.4, 19, 21.6], [584, 16, 15.5, 17]]);
const LONG = table([[388, 27.5, 27, 32], [420, 26.8, 26, 30], [450, 25, 24, 27], [480, 22.6, 22, 24], [505, 20.6, 21, 21.4], [540, 19.4, 19.4, 21], [580, 18.4, 18.4, 20.6], [615, 17.4, 17.4, 19.4], [630, 18, 18, 19.6], [648, 17.2, 17.6, 18.4], [656, 17, 17.6, 18.4]]);
const BARE = table([[388, 22.5, 22, 27], [420, 21.8, 22, 25.5], [450, 19.6, 20.5, 22], [480, 16.8, 18.4, 18.5], [505, 14.2, 16.4, 14.8], [518, 13.8, 15.8, 14.8], [545, 13.9, 13.2, 18], [575, 13, 11.6, 17], [610, 10.4, 9.6, 12.6], [640, 8.4, 8.6, 9.4], [665, 8.4, 9, 9]]);
export function leg(q: Ctx3, s: number, o: { reg?: Reg; back?: Reg; c?: string; bare?: boolean; long?: boolean; to?: number; fat?: number; line?: number }) {
  const { d } = q, T = o.bare ? BARE : o.long ? LONG : TROUSER, y1 = o.to ?? (o.long ? 656 : 584), k = (o.bare ? (d.fem ? 1 : 1.14) : d.fem ? 0.82 : 1) * (o.fat ?? 1);
  q.s.hull(17, 16, v => { const y = lerp(386, y1, v), [w, f, b] = T(y); return { y, x: s * legX(d, y), z: -2, rx: w * k, f: f * k, b: b * k }; }, { c: o.c ?? '#ffffff', w: legW(s, d), line: o.line }, { c: o.bare && o.c === q.look.warnaKulit ? (a, v) => { const y = lerp(386, y1, v), c = Math.cos(a); return mix(mix(o.c!, '#dd8573', Math.max(0, c) * 0.3 * Math.exp(-(((y - d.knee) / 13) ** 2))), '#c9745f', 0.2 * sstep(0.1, -0.9, Math.cos(a - s * 0.5))); } : undefined, uv: o.reg ? (x, y, _a, r, _v, side) => (side ? o.back ?? o.reg! : o.reg!).uv(((x - s * legX(d, y)) / r) * s * 24, y) : undefined });
}

// ---------- Sepatu ----------
const FOOT = table([[-20, 5, 20], [-17.5, 9.4, 32], [-12, 12.2, 45], [-4, 13.4, 52], [5, 13.6, 52], [13, 13.4, 43], [21, 13.6, 32.5], [30, 14.4, 25.5], [40, 15, 22], [48, 14.4, 20], [54, 12, 17.5], [58.5, 8.4, 13.5], [61, 3.6, 8]]);
const ZF = [-20, -20, -17.5, -13, -7, 0, 7, 14, 20, 26, 30.9, 31.1, 37, 43, 48.5, 53, 56.5, 59.2, 61, 61];
export interface Boot { top: number; c: string; c2: string; metal?: number; r?: (y: number) => [number, number]; heel?: number; slim?: number; toe?: number; /** tanpa batang (batangnya dari potongan gambar) */ shaft?: boolean; ujung?: string; punggung?: string; /** pelat di atas punggung kaki / penutup tumit */ lidah?: string; tumit?: string; sol?: string }
export function boot(q: Ctx3, s: number, o: Boot) {
  const { d } = q, k = (d.fem ? 0.88 : 1) * (o.slim ?? 1), x0 = s * (d.leg + 2), w = legW(s, d), lift = Math.max(5, o.heel ?? 0), st: Sty = { c: o.c, w, metal: o.metal }, SH = table([[520, 18.6, 21], [578, 17.4, 19.6], [604, 16.4, 18.4], [628, 15.2, 16.8], [642, 14.2, 15.8], [652, 12.6, 14.6], [662, 9, 11]]), dk = dark(o.c, 0.35);
  const N = ZF.length - 1, hiL = light(o.c, 0.2), kz = lerp(1, k, 0.55), kaki = only(s > 0 ? BN.footL : BN.footR), sol = o.sol ?? dark(o.c, 0.68), up = (z: number) => lift * (1 - sstep(4, 26, z)), kap = (z: number) => Math.exp(-(((z - 44) / 7) ** 2));
  const mukaKaki = (z: number, a: number, g = 0): V3 => { const [w1, h1] = FOOT(z), c = Math.cos(a), b = Math.sin(a); return [x0 + Math.sign(b) * Math.pow(Math.abs(b), 0.8) * (w1 * k + g), 4 + up(z) + g * c + h1 * lerp(1, k, 0.4) * 0.5 * (1 + Math.sign(c) * Math.pow(Math.abs(c), c < 0 ? 0.35 : 0.85)), z * kz]; };
  // badan sepatu: punggung kaki melandai, kotak jari membulat
  q.s.grid(16, N, (i, j) => { const z = ZF[j], [w1, h1] = FOOT(z), en = j === 0 || j === N, w0 = en ? 0.01 : w1, a = (i / 16) * Math.PI * 2, c = Math.cos(a), b = Math.sin(a), hh = (h1 - (o.toe ? sstep(26, 46, z) * 2 : 0)) * lerp(1, k, 0.4), kl = sstep(0.55, 0.95, c) * kap(z); return { p: [x0 + Math.sign(b) * Math.pow(Math.abs(b), 0.8) * w0 * k, 4 + up(z) + hh * 0.5 * (en ? 0.8 : 1 + Math.sign(c) * Math.pow(Math.abs(c), c < 0 ? 0.35 : 0.85)), (z + (j === 0 ? -0.6 : j === N ? 1 : 0)) * kz], c: o.ujung && z > 31 ? mix(mix(o.ujung, dark(o.ujung, 0.4), sstep(0.3, -0.7, c) * 0.7), light(o.ujung, 0.4), kl * 0.75) : mix(mix(o.punggung && z > 4 && z < 31 ? o.punggung : o.lidah && c > 0.2 && z > 4 ? o.lidah : o.tumit && z < -6 ? o.tumit : o.c, dk, sstep(0.25, -0.8, c) * 0.8), light(o.c, 0.3), kl * 0.55) }; }, st, { ext: true });
  // jahitan kotak jari
  const jari: V3[] = []; for (let i = -5; i <= 5; i++) { const a = i * 0.27, c = Math.cos(a), b = Math.sin(a), [w1, h1] = FOOT(31); jari.push([x0 + Math.sign(b) * Math.pow(Math.abs(b), 0.8) * (w1 * k + 0.2), 4.2 + h1 * lerp(1, k, 0.4) * 0.5 * (1 + Math.pow(c, 0.85)), 31 * kz]); }
  q.s.tube(jari, 4, () => [0.8, 0.8], { c: dark(o.ujung ?? o.c, 0.55), w: kaki, line: 0 }, { steps: 10, up: [0, 0, 1] });
  // sol mengikuti garis luar kaki + hak kecil
  const M = 13, tapak = (z0: number, z1: number, tebal: (z: number, v: number) => number, g: number) => { const at = (i: number): [number, number] => { const j = i <= M ? i : 2 * M - i, z = lerp(z0, z1, 0.5 - 0.5 * Math.cos((j / M) * Math.PI)), W = FOOT(clamp(z, -19.4, 60.4))[0] * k + g; return [(i <= M ? 1 : -1) * (j === 0 || j === M ? W * 0.55 : W), z * kz]; }; q.s.grid(M * 2, 3, (i, j) => { const n = M * 2, [x, z] = at((((n - i) % n) + n) % n), e = j === 3 ? 0.1 : j === 0 ? 0.985 : 1; return { p: [x0 + x * e, tebal(z / kz, j === 0 ? 1 : j === 1 ? 0.75 : 0), z * (j === 3 ? 0.9 : 1)], c: mix(sol, light(sol, 0.22), j === 0 ? 0.8 : 0) }; }, { c: '#ffffff', w: kaki, line: 0.8 }, { ext: true }); };
  tapak(-21.2, 62.4, (z, v) => up(z) * 0.98 + v * 5, 1.1); tapak(-21, 0, (z, v) => v * (up(z) + 2.4), 0.5);
  if (o.shaft === false) return { x0, k, w, lift, kaki: mukaKaki };
  // batang sepatu
  const n = Math.max(6, Math.round((655 - o.top) / 11));
  q.s.hull(n, 16, v => { const y = lerp(o.top, 662, v), [a, b] = o.r ? o.r(y) : SH(y); return { y: y - lift * 0.6, x: x0 - s * 2 * (1 - sstep(d.knee, d.ankle, y)), z: -3 + sstep(640, 660, y) * 2, rx: a * k, f: b * k, b: b * k }; }, st, { c: (a, v) => { const g = Math.cos(a - s * 0.35); return g > 0.88 ? mix(o.c, hiL, 0.75) : mix(o.c, dk, clamp(sstep(0.35, -0.5, g) * 0.75 + sstep(0.74, 0.9, v) * 0.45 * (Math.sin(v * 46 + a) > 0.2 ? 1 : 0))); } });
  return { x0, k, w, lift, kaki: mukaKaki };
}
/** Gesper kecil persegi. */
export function buckle(q: Ctx3, p: V3, w: number, h: number, c: string, wt: Sty['w'], nx: V3 = [1, 0, 0], ny: V3 = [0, 1, 0]) {
  const X = new THREE.Vector3(...nx).normalize(), Y = new THREE.Vector3(...ny).normalize(), at = (a: number, b: number): V3 => [p[0] + X.x * a + Y.x * b, p[1] + X.y * a + Y.y * b, p[2] + X.z * a + Y.z * b];
  const e = 0.8, f = 0.62; q.s.tube([at(-w, -h * f), at(-w * e, -h), at(w * e, -h), at(w, -h * f), at(w, h * f), at(w * e, h), at(-w * e, h), at(-w, h * f)], 5, () => [1.05, 1.05], { c, metal: 1, w: wt, line: 0.6 }, { close: true, steps: 24 });
  q.s.tube([at(-w, 0), at(w * 0.55, 0)], 5, () => [0.7, 0.7], { c, metal: 1, w: wt, line: 0.4 }, { steps: 1 });
}
export { C, tone, light };
