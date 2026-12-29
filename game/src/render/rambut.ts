import * as THREE from 'three';
import { GAYA } from './gaya.ts';
import { dark, paintHair, tone, type Reg } from './paint.ts';
import { clamp, lerp, mix, sstep, type Sculpt, type Sty, type V3, type Wt } from './sculpt.ts';
import { BN, HC, headAt, headZ, kubah, only, type Ctx3 } from './tubuh.ts';

/**
 * Rambut disusun dari helai besar. Tiap helai diukur dari lembar konsep:
 * [x, y] = tampak depan/belakang (x dari tengah muka, kanan gambar = +), z opsional = tampak samping; tanpa z menempel di batok kepala.
 */
type H = [number, number, number?];
export interface Lock { p: H[]; w: number; /** muka 1 depan, -1 belakang */ d?: 1 | -1; /** tebal relatif */ t?: number; /** gelap 0..1 */ k?: number; /** angkat dari batok */ l?: number; /** jangan disambung ke puncak kepala */ bebas?: boolean; /** sisi lebarnya menghadap depan (helai yang terurai di samping badan) */ hadap?: true | V3; f?: 'lancip' | 'tumpul' | 'pita'; /** lebar pangkal relatif */ r?: number; b?: 'kepala' | 'dada' | 'ekor'; tip?: number }
export interface Style { shell: { lift: number; front: number; side: number; back: number; /** puncak rambut */ top?: number }; locks: Lock[]; ring?: number; ends?: string; long?: boolean; hias?: (s: Sculpt, R: Reg, w: (p: V3) => Wt) => void }

const L = (w: number, p: H[], o: Partial<Lock> = {}): Lock => ({ p, w, ...o });
/** Cermin kiri-kanan. */
const M = (l: Lock[]): Lock[] => l.flatMap(q => [q, { ...q, p: q.p.map(([x, y, z]) => [-x, y, z] as H) }]);

const spiky: Style = {
  shell: { lift: 6, front: 104, side: 126, back: 150 },
  locks: [
    // belakang, dari tengkuk ke atas
    ...[-20, -11, -1, 9, 18].map((x, i) => L(8.5, [[x * 0.8, 118, -40], [x, 142, -35], [x * 1.04, 160 + (i % 2) * 4, -20]], { k: 0.8 })),
    L(8, [[-20, 112, -28], [-30, 132, -20], [-27, 157, -10]], { k: 0.6 }), L(8, [[20, 112, -28], [30, 130, -20], [27, 156, -10]], { k: 0.6 }),
    L(12, [[-4, 84, -20], [-16, 106, -42], [-12, 124, -46], [-15, 141, -38]], { k: 0.3 }), L(12, [[8, 86, -22], [14, 108, -42], [9, 126, -46], [12, 140, -38]], { k: 0.3 }), L(12.5, [[2, 84, -22], [-2, 108, -45], [0, 128, -47], [-2, 144, -37]], { k: 0.2 }),
    L(11, [[-10, 86, -14], [-26, 108, -32], [-28, 124, -34], [-37, 137, -28]], { k: 0.2 }), L(11, [[14, 86, -14], [27, 108, -32], [29, 122, -34], [39, 131, -30]], { k: 0.2 }),
    L(13.5, [[4, 80, -2], [12, 86, -28], [17, 103, -43], [23, 119, -58]]), L(13.5, [[0, 78, 2], [-10, 88, -30], [-15, 105, -45], [-20, 122, -56]]), L(14.5, [[4, 75, 8], [-1, 79, -24], [-3, 92, -44], [-6, 110, -60]]), L(13.5, [[8, 77, 18], [4, 69, -8], [2, 74, -29], [-1, 88, -52]]),
    // sisi kiri gambar
    L(6.5, [[-25, 108, -8], [-33.5, 124, -14], [-36, 148, -18]], { k: 0.4 }), L(10, [[-10, 90, 18], [-33, 106, 4], [-41, 122, -6], [-50, 138, -14]]), L(13.5, [[2, 84, 24], [-25, 87, 18], [-40, 101, 5], [-46, 113, -4], [-58, 118, -12]]), L(13, [[7, 81, 25], [-14, 76, 18], [-35, 83, 6], [-54, 84, -6]]),
    // sisi kanan gambar
    L(6, [[27, 110, -8], [35.5, 126, -14], [37.5, 144, -18]], { k: 0.4 }), L(6.5, [[31, 108, -8], [41, 122, -14], [44, 139, -20]], { k: 0.25 }), L(9.5, [[20, 92, 20], [37, 108, 6], [44, 121, -4], [54, 131, -12]]), L(12.5, [[14, 83, 25], [34, 92, 16], [44, 107, 4], [58, 116.5, -8]]), L(11.5, [[13, 81, 26], [30, 79, 20], [42, 89, 8], [54.5, 91.5, -2]]),
    // puncak
    L(10, [[9, 82, 27], [-2, 71, 16], [-13, 71.5, 0], [-24, 60, -14]]), L(4.8, [[14, 83, 27], [20.5, 77, 33], [19.5, 68, 31], [6, 58, 19]], { t: 0.6 }),
    // cambang di depan telinga
    L(5.6, [[-24, 100, 20], [-29, 118, 15], [-28.6, 134, 11], [-25.5, 147, 11]]), L(5.6, [[24, 100, 20], [29, 118, 15], [28.6, 134, 11], [25.5, 147, 11]]),
    // poni
    L(9, [[4, 85, 30], [-17, 94, 38], [-26, 112, 33], [-26.5, 128, 26], [-22, 143, 26]]), L(9, [[17, 86, 30], [24, 99, 37], [28, 116, 31], [27, 131, 24], [22, 144, 26]]),
    L(9.4, [[6, 85, 31], [-9, 95, 44], [-17, 110, 44], [-21, 128, 38]]), L(8.4, [[14, 85, 32], [18.5, 97, 43], [21.5, 110, 41], [23, 125, 35]]), L(7, [[9, 85, 32], [-4, 97, 47], [-10.5, 112, 47], [-12.5, 128, 41]]),
    L(9.8, [[11, 84, 33], [3, 96, 49], [-3, 111, 51], [-5.5, 126, 47], [-9.5, 141, 43]]),
  ],
};
// Damien: licin sebahu dagu, belahan di kiri, poni panjang menutup sebelah mata
const sleek: Style = {
  shell: { lift: 4.5, front: 98, side: 128, back: 146 }, ring: 101,
  locks: [
    ...[-24, -14, -4, 6, 16, 25].map((x, i) => L(9.5, [[x * 0.5, 92, -30], [x * 0.9, 116, -39], [x, 138, -36], [x * 1.05, 163 + (i % 2) * 7, -29]], { k: 0.15, f: i % 2 ? 'lancip' : 'tumpul' })),
    L(14, [[6, 77, 6], [-12, 84, -24], [-23, 108, -37], [-26, 152, -31]], { f: 'tumpul' }), L(14, [[10, 77, 6], [18, 86, -26], [26, 108, -37], [28, 152, -29]], { f: 'tumpul' }), L(15, [[8, 75, 10], [2, 78, -20], [0, 98, -40], [1, 150, -38]], { f: 'tumpul' }),
    // sisi kiri gambar: beberapa lapis meruncing sampai kerah
    L(12, [[4, 77, 14], [-22, 86, -4], [-36, 110, -14], [-38, 136, -17], [-37, 166, -17]], { hadap: true, t: 0.7 }), L(10, [[5, 78, 20], [-20, 87, 11], [-35, 110, 0], [-37, 138, -4], [-31, 170, -3]], { k: 0.08, hadap: true, t: 0.7 }), L(4.4, [[-28, 98, 8], [-39, 114, -1], [-42.5, 128, -5], [-43, 141, -8]], { t: 0.6 }),
    L(9.4, [[6, 79, 25], [-16, 88, 23], [-29, 108, 15], [-31, 136, 8], [-24, 169, 10]], { hadap: true, t: 0.6 }), L(6.4, [[2, 82, 29], [-13, 93, 34], [-22, 110, 28], [-24, 132, 20], [-17, 156, 21]], { k: 0.05 }),
    // sisi kanan gambar
    L(12, [[12, 77, 14], [29, 88, -4], [37, 110, -15], [39, 134, -19], [37, 166, -17]], { hadap: true, t: 0.7 }), L(8.4, [[13, 78, 20], [30, 88, 9], [39, 108, -3], [42, 128, -10], [42.5, 145, -14]], { k: 0.06 }), L(8.6, [[12, 79, 25], [26, 89, 21], [33, 108, 11], [33, 136, 4], [33, 168, 5]], { hadap: true, t: 0.6 }),
    L(5.6, [[13, 81, 28], [24, 92, 31], [28, 111, 25], [26.5, 132, 17], [27, 156, 17]], { k: 0.05 }),
    // poni: helai lebar menyilang di antara mata, sisi lain pendek
    L(6.6, [[12, 82, 30], [20, 93, 38], [25, 108, 34], [27, 124, 27]]), L(6, [[6, 82, 31], [-7, 92, 44], [-14.5, 106, 44], [-15.5, 121, 40]]),
    L(9.6, [[9, 82, 32], [1, 92, 47], [-4.5, 108, 50], [-7, 126, 47], [-11.5, 146, 39]]),
  ],
};
/** Warna palet (untuk UI) → warna rambut seperti di gambar: sedikit lebih redup. */
const KAIN_RAMBUT: Record<string, string> = { '#6b231b': '#73362f', '#3b4252': '#3b3c42', '#e8b954': '#e3bb74', '#2e1a47': '#373245', '#1e3a5f': '#323b54', '#dbeafe': '#d4d6e2', '#7c4a2d': '#80503a', '#c68b3e': '#c1966a', '#e2e8f0': '#d8d7d8', '#111827': '#29252d' };
export const hairTone = (h: string) => { if (KAIN_RAMBUT[h]) return KAIN_RAMBUT[h]; const c = new THREE.Color().setStyle(h), q = { h: 0, s: 0, l: 0 }; c.getHSL(q, THREE.SRGBColorSpace); return '#' + c.setHSL(q.h, q.s * 0.62, clamp(q.l * 0.94 + 0.055), THREE.SRGBColorSpace).getHexString(); };
export const STYLES: Record<string, Style> = { ...GAYA, spiky_hero: spiky, sleek_rival: sleek };

export function hair(q: Ctx3, reg: (w: number, h: number, d: number, ox: number, oy: number) => Reg, o: { hat?: boolean } = {}) {
  const st = STYLES[q.look.gayaRambut] ?? spiky, hex = hairTone(q.look.warnaRambut), y1 = st.long ? 460 : 190, R = reg(100, y1 - 56, st.long ? 0.72 : 1.5, 0, 56), ring = (st.ring ?? 99) + (q.d.fem ? 1.5 : 0);
  R.pen(c => paintHair(c, hex, 56, y1, ring, st.ends));
  const terang = new THREE.Color().setStyle(hex).getHSL({ h: 0, s: 0, l: 0 }).l > 0.55, s = q.s, dk = new THREE.Color(terang ? '#8d8494' : dark('#ffffff', 0.62)), W = '#ffffff';
  const bone = (b?: string) => (p: V3): Wt => {
    const y = 700 - p[1];
    if (b === 'ekor') { const a = sstep(120, 200, y), c = sstep(230, 330, y); return [[BN.head, (1 - sstep(100, 120, y))], [BN.hair1, sstep(100, 120, y) * (1 - a)], [BN.hair2, a * (1 - c)], [BN.hair3, a * c]]; }
    if (b === 'dada' || y > 176) { const k = sstep(158, 226, y); return [[BN.head, 1 - k], [BN.chest, k]]; }
    return only(BN.head);
  };
  // tempurung: mengisi sela antarhelai
  const S = st.shell, edge = (a: number) => { const c = Math.cos(a), m = Math.abs(Math.sin(a)); return c > 0 ? lerp(S.front, S.side, Math.pow(m, 2.2)) : lerp(S.back, S.side, Math.pow(m, 3)); };
  s.grid(26, 11, (i, j) => { const a = (i / 26) * Math.PI * 2, v = S.top ? Math.pow(j / 11, 1.35) : j / 11, y = lerp(S.top ?? 78 - S.lift * 0.8, edge(a), v), [w, f, b] = S.top ? kubah(y, S.top, 0) : headAt(Math.max(80, y)), c = Math.cos(a), g = S.lift * Math.sqrt(Math.min(1, v * 5)) * (1 - sstep(0.86, 1, v) * 0.6); return { p: [Math.sin(a) * (w + g), 700 - y, c * ((c > 0 ? f : b) + g)], uv: R.uv(50 + Math.sin(a) * 30, y), c: mix(W, dk, sstep(0.45, 1, v) * (GAYA[q.look.gayaRambut] ? 0.5 : 0.9)) }; }, { w: only(BN.head), soft: HC, softK: 0.8, line: 0.5, lembut: true }, { ext: true });
  st.locks.forEach((l, n) => lock(s, R, S.top && !l.bebas ? berpangkal(l, S.top, S.lift) : l, n, bone(l.b), dk, o.hat));
  st.hias?.(s, R, bone('dada')); void tone;
}
/** Pangkal helai diletakkan tepat di kubah rambut dan disambung ke puncak, supaya ubun-ubun tidak bolong. */
function berpangkal(l: Lock, top: number, lift: number): Lock {
  const [x, y, z] = l.p[0]; if (y > 100 || z === undefined) return l;
  const [W, F, B] = kubah(104, top, lift), tinggi = (x: number, z: number) => { const s = Math.min(0.995, Math.hypot(x / W, z / (z > 0 ? F : B))); return 104 - (104 - top) * Math.sqrt(1 - s * s); };
  return { ...l, p: [[x * 0.34, tinggi(x * 0.34, z * 0.3) + 0.6, z * 0.3], [x, tinggi(x, z) - 0.4, z], ...l.p.slice(1)] };
}
function lock(s: Sculpt, R: Reg, l: Lock, n: number, w: (p: V3) => Wt, dk: THREE.Color, hat?: boolean) {
  const P: V3[] = l.p.map(([x, y, z], i) => [x, 700 - y, z ?? headZ(x, y, l.d !== -1, (l.l ?? 5) * (i === l.p.length - 1 ? 0.75 : 1))]);
  if (hat) for (const p of P) { const y = 700 - p[1]; if (y > 85 - p[2] * 0.25 + p[0] * 0.17) continue; const [a, f, b] = headAt(clamp(y, 84, 160)), r = Math.hypot(p[0] / (a + 1), p[2] / ((p[2] > 0 ? f : b) + 1)); if (r > 1) { p[0] /= r; p[2] /= r; } p[1] = Math.min(p[1], 700 - 76); }
  const N = Math.max(6, (P.length - 1) * 3), th = l.t ?? 0.36, u0 = 12 + ((n * 37) % 76), st: Sty = { soft: HC, softK: 0.55, line: 0.42, lembut: true }, r0 = l.r ?? 0.5;
  const prof = (t: number) => l.f === 'pita' ? Math.min(1, t * 6 + 0.4) * Math.sqrt(1 - Math.pow(Math.max(0, t - 0.9) / 0.1, 2) * 0.98) : l.f === 'tumpul' ? (t < 0.3 ? lerp(Math.max(0.6, r0), 1, Math.sin((t / 0.3) * Math.PI / 2)) : Math.pow(1 - Math.pow((t - 0.3) / 0.7, 3.2), 0.6)) : t < 0.36 ? lerp(r0, 1, Math.sin((t / 0.36) * Math.PI / 2)) : Math.pow(1 - Math.pow((t - 0.36) / 0.64, 1.35), 0.86);
  s.tube(P, 8, t => { const r = l.w * prof(t) + 0.05; return [r, Math.max(0.05, r * th * (l.f === 'pita' ? 1 : lerp(1.15, 0.8, t)))]; }, st, {
    steps: N, n: 1.55, up: l.hadap ? (l.hadap === true ? [0, 0, 1] : l.hadap) : p => { const y = Math.max(p[1], 700 - 158); return [p[0] - HC[0], (p[1] - (y < HC[1] ? lerp(y, HC[1], 0.4) : HC[1])) * 0.8, p[2] - HC[2]]; },
    uv: (a, t) => { const i = (t * N) | 0; void i; const y = 700 - at(P, t)[1]; return R.uv(u0 + Math.sin(a) * l.w * 0.8, y); },
    c: (t, a) => mix('#ffffff', dk, clamp((l.k ?? 0) + (Math.cos(a) < -0.3 ? 0.45 : 0) + (1 - sstep(0, 0.16, t)) * 0.3)), w: (_t, p) => w(p), line: t => (0.4 + 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.1))) * sstep(-0.04, 0.2, t),
  });
}
const at = (P: V3[], t: number): V3 => { const k = clamp(t) * (P.length - 1), i = Math.min(P.length - 2, k | 0), f = k - i; return [0, 1, 2].map(q => lerp(P[i][q], P[i + 1][q], f)) as V3; };
export { M as mirrorLocks, L as mkLock };
