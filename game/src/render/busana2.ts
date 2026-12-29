import * as THREE from 'three';
import { collar, necktie, torsoAt } from './baju.ts';
import { torso } from './baju.ts';
import { rantai, standCollar, wajik } from './jubah.ts';
import { manset, rok } from './pakaian.ts';
import { dark, fold, light, line, poly, rgba, tone, trim, trousers, uniBack, type Ctx, type Reg } from './paint.ts';
import { bintang, botSeni, cangkang, gelangBot, kain, kantong, lenganSeni, lingkar, lipatBot, muka, mukaRok, pita, punggungBot, sabuk, skala, taliKaki, tempel } from './seni.ts';
import { clamp, lerp, sstep, table, type V3 } from './sculpt.ts';
import { arm, BN, buckle, hand, leg, legW, legX, only, skirtW, torsoW, type Ctx3 } from './tubuh.ts';

/** Pakaian Orion, Rowan, Archmage Alaric, dan Lord Malrik. */
const EMAS = '#b98f4d', PRG = '#a97b50', PI = Math.PI, DADA = only(BN.chest);
const celana = (q: Ctx3, c: string): Reg => q.at.reg(50, 280, 1.05, -25, 384).pen(x => { trousers(x, c); x.fillStyle = c; x.fillRect(-34, 596, 68, 80); });
/** Syal tebal: kain dililit dua kali di leher, plus ujung yang menjuntai (corak dilukis). */
function syal(q: Ctx3, cor: (c: Ctx) => void, rows: number[][], o: { ujung?: { rows: number[][]; F: Reg; rumbai: string }; k?: number } = {}) {
  const T = table(rows), y0 = rows[0][0], y1 = rows[rows.length - 1][0], R = q.at.reg(200, 60, 1.5, -100, 0).pen(cor), k = o.k ?? (q.d.fem ? 0.8 : 1), w = (p: V3) => { const t = sstep(178, 160, 700 - p[1]) * 0.5; return [[BN.chest, 1 - t], [BN.neck, t]] as [number, number][]; };
  q.s.grid(40, 9, (i, j) => { const a = (i / 40) * PI * 2 - PI, v = j / 9, [rx, f, b, dy = 0] = T(lerp(y0, y1, v)), c = Math.cos(a), g = 1 + 0.05 * Math.sin(v * 12.5 + a * 1.0) + 0.02 * Math.sin(a * 5 + v * 4); return { p: [Math.sin(a) * rx * g * k, 700 - lerp(y0, y1, v) - dy * (1 + c) * 0.5, c * (c > 0 ? f : b) * g * (q.d.fem ? 0.88 : 1)], uv: R.uv((a / PI) * 98, v * 58 + 1) }; }, { w, c: '#ffffff' }, { ext: true });
  if (o.ujung) { const { rows: U, F, rumbai } = o.ujung, z = muka(q, 5); tempel(q, F, U.map(r => [r[0], r[1] * k, r[2] * k]), (x, y) => z(x, Math.max(212, y)) + 4.5, { back: 3, nv: 9, nu: 4 }); const [y, a, b] = U[U.length - 1]; for (let i = 0; i < 6; i++) { const x = lerp(a + 2, b - 2, i / 5) * k; q.s.tube([[x, 700 - y + 1, z(x, y) + 5.5], [x + 0.6, 700 - y - 7, z(x, y) + 5], [x, 700 - y - 13, z(x, y) + 4]], 5, t => [1.8 - t * 0.7, 1.4 - t * 0.6], { c: rumbai, w: torsoW(q.d), line: 0.5 }, { steps: 3 }); } }
}

// ---------- Aetheris Runebound (Orion) ----------
export function runebound(q: Ctx3) {
  const k = skala(q, 'orion'), f = q.d.fem, N = '#34507f', F = kain(q, 'orion.depan', N, 2.1), B = kain(q, 'orion.belakang', N, 1.1), L = kain(q, 'orion.lengan', N, 1.6), P = celana(q, '#33343f'), K = kain(q, 'orion.ekor', N, 1.2), KB = kain(q, 'orion.ekorB', N, 1.0), wt = skirtW(q.d, 350, 520, 0.62);
  torso(q, F, B);
  const y1 = (a: number) => a < 0.95 ? 556 : a < 1.5 ? lerp(556, 522, sstep(0.95, 1.5, a)) : a < 2.8 ? lerp(522, 537, (a - 1.5) / 1.3) : lerp(537, 428, (a - 2.8) / (PI - 2.8));
  const rk = rok(q, { kf: f ? 0.82 : 1, nu: 2, y0: 316, y1, w: [[316, 1.5, 1.5], [345, 6, 4], [400, 21, 13], [460, 41, 27], [520, 54, 40], [556, 57, 45]], open: [[316, 35], [340, 40], [380, 50], [450, 71], [500, 80], [556, 80]].map(r => [r[0], r[1] * k]), F: K, B: KB, trim: PRG, tr: 1.4, wt, folds: [7, 0.03] });
  sabuk(q, F, B, 324, 342, 2.6, { miring: 0.3 }); buckle(q, [-9 * k, 700 - 335, muka(q)(-9, 335) + 4.4], 9, 7.5, EMAS, torsoW(q.d), [1, 0.3, 0], [-0.3, 1, 0]); for (const [x, y] of [[-9, 256], [-9, 278], [-9, 299]]) q.s.ball([x * k, 700 - y, muka(q)(x, y) + 0.8], [3, 3, 1.6], { c: '#a08a68', metal: 0.6, w: torsoW(q.d), line: 0.5 }, 8, 6);
  buku(q, [-68 * k, 700 - 366, -4], -1.75, wt);
  for (const s of [1, -1]) {
    lenganSeni(q, s, L, 'orion.lengan', { k: f ? 0.82 : 1 }); hand(q, s, s < 0, undefined, '#e4ded6'); leg(q, s, { reg: P });
    q.s.plate([[-7, -2], [0, -4], [7, -2], [7, 2], [0, 4], [-7, 2]], 2, [(s > 0 ? 40 : -44) * k, 700 - (s > 0 ? 356 : 300), mukaRok(rk, 316, 540, 2)((s > 0 ? 40 : 44) * k, s > 0 ? 356 : 320)], [1, s > 0 ? 0.3 : 0, 0], [0, 1, 0], { c: EMAS, metal: 0.9, w: wt, line: 0.5 }, 0.5);
  }
  collar(q, '#eae5df'); necktie(q, '#34456f', '#93a6c4', 232);
  // kerah lebar bertepi perunggu
  standCollar(q, { out: N, inn: '#2b4169', trim: PRG, r: 1.3, top: [[0, 0, 160, -37], [0.35, 26, 161, -30], [0.68, 37, 167, -4], [1, 54, 199, 24]], low: [[0, 0, 186, -41], [0.35, 32, 187, -33], [0.68, 47, 193, -4], [1, 41, 214, 34]] });
  syal(q, c => { c.fillStyle = '#31507f'; c.fillRect(-102, -2, 204, 66); for (let i = -9; i < 10; i++) for (const d of [0, 5]) line(c, [i * 21 + d, -4, i * 21 + d + 9, 30, i * 21 + d + 3, 66], 1.9, '#a98a62'); for (const y of [20, 41]) fold(c, [-102, y, -40, y + 3, 30, y - 2, 102, y + 2, 102, y + 7, 20, y + 5, -102, y + 6], '#1b2c4e', 0.75); fold(c, [-102, 50, 102, 52, 102, 66, -102, 66], '#1b2c4e', 0.5); },
    [[160, 19, 13, 25], [165, 27, 21, 31], [174, 31, 29, 35], [184, 33.5, 35, 37], [194, 34.5, 40, 38], [204, 33, 42, 37], [213, 25, 38, 30]], { ujung: { rows: [[205, 6, 27], [235, 8, 29], [272, 7, 29]], F, rumbai: '#2b4672' } });
}
/** Buku mantra bersampul kulit di pinggul. */
function buku(q: Ctx3, p: V3, a: number, wt: ReturnType<typeof skirtW>) {
  q.s.at(new THREE.Matrix4().makeRotationY(a).setPosition(...p), () => {
    const kotak = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, m = 0) => q.s.geo(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeTranslation(x, y, z), { c, w: wt, metal: m, line: 0.8 });
    kotak(0, 0, 0, 30, 46, 10, '#d9cba8'); kotak(-1.5, 0, 6, 37, 53, 2.6, '#4d3126'); kotak(-1.5, 0, -6, 37, 53, 2.6, '#4d3126'); kotak(-19, 0, 0, 3.4, 53, 14, '#432a21'); kotak(2, 17, 7.4, 34, 3, 1.2, '#6b4634'); for (const [x, y] of [[14, 23], [14, -23], [-15, 23], [-15, -23]]) q.s.ball([x, y, 7.2], [3, 3, 1.3], { c: EMAS, metal: 0.9, w: wt, line: 0.4 }, 8, 5); q.s.plate([[0, 9], [7, 0], [0, -9], [-7, 0]], 1.6, [0, -2, 7], [1, 0, 0], [0, 1, 0], { c: EMAS, metal: 0.9, w: wt, line: 0.5 }, 0.5);
  });
  pita(q, [[p[0] + 18, p[1] + 34, p[2] + 14], [p[0] + 4, p[1] + 28, p[2] + 12], [p[0] - 3, p[1] + 4, p[2] + 9]], 2.6, '#5c3b2a', { w: wt });
}
export function botRunebound(q: Ctx3) {
  const r = q.d.fem ? 0.84 : 1; botSeni(q, 'orion', '#4a3229', { c: '#2c3b62', ujung: '#553a2d', sol: '#33221b', heel: 4 }, { dalam: [1.0, 1.1], tepi: '#2c3b62', atas: 6 }); lipatBot(q, 549, 584, 23 * r, 25 * r, '#28345a', PRG, { hias: 'sulur' }); tali(q, '#5b3e30', 1);
}
/** Tali melintang di punggung kaki + gesper sisi luar. */
function tali(q: Ctx3, c: string, k = 1) { for (const s of [1, -1]) { const x0 = s * (q.d.leg + 2), e = (q.d.fem ? 0.8 : 1) * k, w = only(s > 0 ? BN.footL : BN.footR); q.s.tube([[x0 - 14.4 * e, 20, 2], [x0 - 12.6 * e, 38, 13], [x0, 47, 20], [x0 + 12.6 * e, 38, 13], [x0 + 14.4 * e, 20, 2]], 6, () => [3.6, 1.2], { c, w, line: 0.7 }, { up: p => [p[0] - x0, 20, p[2] - 4], steps: 14, n: 3 }); buckle(q, [x0 + s * 15 * e, 31, 9], 4, 3.4, EMAS, w, [-0.1 * s, 0.75, 0.75], [0.1 * s, 0.75, -0.75]); } }

// ---------- Forest Mantle (Rowan) ----------
export function hutan(q: Ctx3) {
  const k = skala(q, 'rowan'), f = q.d.fem, V = '#7a4a2e', KL = '#5f3c28', F = kain(q, 'rowan.depan', V, 2.1), P = kain(q, 'rowan.pundak', '#8a6238', 1.8), L = kain(q, 'rowan.lengan', '#ddd4c2', 1.5), C = celana(q, '#403a36'), wt = skirtW(q.d, 350, 520, 0.55);
  const B = q.at.reg(124, 252, 0.8, -62, 168).pen(c => { uniBack(c, { skin: '', coat: V, pipe: V, shirt: V, pri: V, acc: V, pants: '#403a36', belt: KL }); poly(c, [-70, 316, 70, 316, 70, 346, -70, 346], '#dcd3c2'); poly(c, [-70, 346, 70, 346, 70, 430, -70, 430], '#403a36'); });
  torso(q, F, B); sabuk(q, F, B, 327, 346, 3); buckle(q, [-15 * k, 700 - 337, muka(q)(-15, 337) + 5], 9.4, 8, EMAS, torsoW(q.d)); buckle(q, [-17 * k, 700 - 241, muka(q)(-17, 241) + 2.4], 7, 6.4, EMAS, torsoW(q.d), [0.62, -0.78, 0], [0.78, 0.62, 0]);
  pita(q, lingkar(q, a => 352 - 9 * Math.sin(a + 0.4), 4), 5, KL, { close: true }); buckle(q, [-33 * k, 700 - 356, muka(q, 4)(-33, 356) + 4], 5.4, 6, EMAS, torsoW(q.d));
  kantong(q, [-55 * k, 700 - 369, 14], -0.85, 15, 23, 9, '#74452b', wt, { kancing: EMAS }); kantong(q, [54 * k, 700 - 372, 15], 0.75, 19, 25, 10, '#74452b', wt, { kancing: EMAS });
  for (const [x, y0, y1] of [[-37, 356, 424], [25, 352, 418]]) { const z = muka(q, 3); pita(q, [[x * k, 700 - y0, z(x, 350) + 3], [x * k, 700 - (y0 + y1) / 2, z(x, 385) + 3], [x * 1.05 * k, 700 - y1, z(x, 392) + 4]], 4, KL, { w: wt }); q.s.plate([[-3.4, 0], [3.4, 0], [0, -9]], 1.8, [x * 1.05 * k, 700 - y1, z(x, 392) + 3.4], [1, 0, 0], [0, 1, 0], { c: EMAS, metal: 0.9, w: wt, line: 0.5 }, 0.4); }
  { const s = 1, x0 = legX(q.d, 446), w = legW(s, q.d); for (const y of [441, 452]) q.s.tube(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * PI * 2; return [x0 + Math.sin(a) * 27 * (f ? 0.82 : 1), 700 - y, -2 + Math.cos(a) * (Math.cos(a) > 0 ? 26 : 29)] as V3; }), 6, () => [2.8, 1.1], { c: KL, w }, { close: true, steps: 26, up: p => [p[0] - x0, 0, p[2]], n: 3 }); kantong(q, [x0 + 28 * (f ? 0.82 : 1), 700 - 444, 3], 1.35, 11, 22, 7, '#6b4029', w, { kancing: EMAS }); }
  for (const s of [1, -1]) {
    cangkang(q, s, [[234, 88, 64, 16, 27, -3], [258, 91, 66, 12, 25, -10]], { R: P, trim: '#a8803f', tr: 1.4, nv: 3, k }); cangkang(q, s, [[190, 61, 56, 5, 7, 1], [197, 74, 55, 14, 16, 3], [206, 83, 54, 23, 23, 3], [216, 87.5, 53, 30, 28, 2], [227, 90, 56, 29, 30, -1], [239, 92, 62, 19, 28, -10]], { R: P, trim: '#a8803f', tr: 1.7, k });
    lenganSeni(q, s, L, 'rowan.lengan', { k: f ? 0.82 : 1, to: 0.7 }); arm(q, s, { from: 0.62, to: 1, c: q.look.warnaKulit, r: t => { const r = lerp(11.4, 8.6, sstep(0.62, 0.95, t)) * (f ? 0.8 : 1); return [r, r * 1.08]; }, steps: 8 }); manset(q, s, 0.83, 0.985, 12.2, 12.8, { c: '#6b432c' }, '#4a2d1d', true); hand(q, s, s < 0); leg(q, s, { reg: C });
  }
  collar(q, '#e9e1d2');
  syal(q, c => { const A = '#c98a35', H = '#3b3431'; c.fillStyle = A; c.fillRect(-102, -2, 204, 66); for (let i = -6; i < 7; i++) poly(c, [i * 32 - 8, -4, i * 32 + 8, -4, i * 32 + 14, 30, i * 32 + 10, 66, i * 32 - 6, 66, i * 32 - 2, 30], H); for (const y of [21, 42]) fold(c, [-102, y, -40, y + 3, 30, y - 2, 102, y + 2, 102, y + 7, 20, y + 5, -102, y + 6], '#4a2a14', 0.75); fold(c, [-102, 50, 102, 52, 102, 66, -102, 66], '#4a2a14', 0.5); },
    [[168, 22, 14, 30], [173, 32, 23, 37], [183, 38, 33, 42], [194, 40.5, 40, 44], [205, 40, 44, 44], [216, 36, 45, 40], [226, 26, 41, 32]], { ujung: { rows: [[214, 6, 33], [250, 7, 35], [283, 6, 34]], F, rumbai: '#c98a35' } });
}
export function botHutan(q: Ctx3) { const r = q.d.fem ? 0.84 : 1, c = '#5d3f2c'; const b = botSeni(q, 'rowan', c, { c, ujung: '#a07b40', sol: '#2c1d14', heel: 4 }, { dalam: [1.0, 1.08], atas: 6 }); taliKaki(q, b, 9, 27, 3, '#38231a'); lipatBot(q, 558, 594, 24.6 * r, 28 * r, '#583b2a', undefined, { hias: 'sulur', ch: '#a98243' }); }

// ---------- Jubah kebesaran Archmage Alaric ----------
export function archmage(q: Ctx3) {
  const k = skala(q, 'alaric'), N = '#2b3a63', KR = '#d8d2c6', F = kain(q, 'alaric.depan', N, 2.1), L = kain(q, 'alaric.lengan', N, 1.6), P = kain(q, 'alaric.pundak', '#b08d4c', 1.7), K = kain(q, 'alaric.ekor', N, 1.1), T = kain(q, 'alaric.tunik', KR, 1.4), S = kain(q, 'alaric.stola', '#2f4275', 1.5), wt = skirtW(q.d, 350, 560, 0.6), C = celana(q, '#2a2f45');
  const B = q.at.reg(124, 252, 0.6, -62, 168).pen(c => uniBack(c, { skin: '', coat: N, pipe: EMAS, shirt: N, pri: N, acc: N, pants: N, belt: N }));
  const BH = q.at.reg(120, 100, 0.9, -60, 214).pen(c => { c.fillStyle = KR; c.fillRect(-60, 210, 120, 110); fold(c, [-60, 226, -30, 250, 0, 292, -14, 296, -40, 262, -60, 244], '#a39a92', 0.7); fold(c, [60, 226, 34, 246, 10, 296, 26, 298, 44, 262, 60, 244], '#a39a92', 0.7); fold(c, [-22, 222, -6, 246, 6, 270, -4, 268, -18, 244], '#b5aca2', 0.7); fold(c, [20, 220, 12, 240, 8, 262, 16, 246, 26, 226], '#b5aca2', 0.6); }) as Reg & { skala: number };
  torso(q, F, B);
  rok(q, { y0: 330, y1: a => a < 0.38 ? lerp(402, 473, a / 0.38) : lerp(473, 440, sstep(0.38, 1.1, a)), w: [[330, 0, 0], [370, 1, 1], [420, 4, 5], [475, 8, 9]], F: T, B: T, c: '#ffffff', trim: EMAS, tr: 1.2, wt, folds: [4, 0.02], nv: 8, nu: 2 });
  const rk = rok(q, { y0: 320, y1: a => a < 0.8 ? 617 : a < 1.5 ? lerp(617, 580, sstep(0.8, 1.5, a)) : lerp(580, 620, sstep(1.5, 2.6, a)), w: [[320, 2, 2], [345, 7, 5], [400, 18, 13], [500, 38, 31], [620, 56, 47]], open: [[320, 28], [345, 30], [450, 46], [560, 62], [617, 70]].map(r => [r[0], r[1] * k]), F: K, B: q.at.reg(280, 300, 0.45, -140, 324).pen(c => { c.fillStyle = N; c.fillRect(-150, 320, 300, 310); for (const x of [-90, -45, 0, 45, 90]) fold(c, [x * 0.5, 330, x + 6, 480, x + 14, 630, x - 10, 630, x * 0.7, 480], '#1a2442', 0.6); trim(c, [-150, 606, 150, 606], 2, EMAS); }), trim: EMAS, tr: 1.7, wt, folds: [7, 0.035], nu: 2 });
  for (const s of [1, -1]) {
    tempel(q, S, [[326, 32, 56], [395, 40, 68], [440, 48, 76], [473, 64, 66]].map(([y, a, b]) => (s > 0 ? [y, a * k, b * k] : [y, -b * k, -a * k])), (x, y) => mukaRok(rk, 320, 600, 3.5)(x, y), { luar: s, w: wt, trim: EMAS, tr: 1.1, nu: 4 });
    cangkang(q, s, [[177, 46, 42, 9, 8, 0], [183, 70, 46, 25, 26, 3], [192, 84, 46, 33, 38, 5], [204, 90, 48, 34, 41, 4], [216, 93, 54, 22, 41, 1], [229, 95, 62, 12, 41, -1], [243, 98, 74, 5, 34, -6]], { R: P, trim: light(EMAS, 0.12), tr: 1.9, metal: 0.65, k });
    cangkang(q, s, [[222, 90, 46, 32, 40, 0], [244, 97, 44, 34, 44, -7], [268, 103, 45, 33, 48, -22], [292, 107, 50, 27, 52, -44]], { R: BH, trim: EMAS, tr: 1.4, nv: 7, k });
    lenganSeni(q, s, L, 'alaric.lengan', { k: q.d.fem ? 0.82 : 1 }); hand(q, s, s < 0, undefined, '#dcd6cc'); leg(q, s, { reg: C });
    wajik(q, [(s > 0 ? 41 : -38) * k, 700 - 211, 40], 8.4, EMAS, DADA);
  }
  sabuk(q, F, B, 317, 338, 3); q.s.plate([[0, 15], [15, 0], [0, -15], [-15, 0]], 4, [-6 * k, 700 - 328, muka(q)(-6, 328) + 3], [1, 0, 0], [0, 1, 0], { c: EMAS, metal: 0.95, w: torsoW(q.d) }, 1.2); q.s.plate([[0, 8], [8, 0], [0, -8], [-8, 0]], 2, [-6 * k, 700 - 328, muka(q)(-6, 328) + 7], [1, 0, 0], [0, 1, 0], { c: light(EMAS, 0.35), metal: 0.95, w: torsoW(q.d), line: 0.5 }, 0.6);
  for (const y of [8, 20]) rantai(q, [[-36 * k, 700 - 216, 42], [-18 * k, 700 - 222 - y * 0.7, 43], [0, 700 - 224 - y, 44], [20 * k, 700 - 222 - y * 0.7, 43], [39 * k, 700 - 216, 42]], EMAS, DADA, 1.2);
  standCollar(q, { out: '#dcd6cc', inn: '#b9b2a6', trim: EMAS, r: 0.8, top: [[0, 0, 166, -21], [0.5, 19, 167, -1], [0.85, 14, 172, 16], [1, 6, 176, 20]], low: [[0, 0, 190, -28], [0.5, 27, 190, -1], [0.85, 21, 199, 20], [1, 4, 205, 28]] });
  standCollar(q, { out: N, inn: '#3d5288', trim: EMAS, r: 1.6, top: [[0, 0, 153, -36], [0.35, 26, 153, -29], [0.7, 44, 156, 3], [1, 58, 165, 34]], low: [[0, 0, 188, -36], [0.35, 27, 187, -29], [0.7, 38, 192, 0], [1, 27, 210, 33]] });
  for (const [x, y, g] of [[-9, 204, '#3fa568'], [1, 196, '#57b57a'], [11, 204, '#4fa79c'], [1, 213, '#c8433a']] as [number, number, string][]) wajik(q, [x * k, 700 - y, muka(q)(x, y) + 5 + (y < 200 ? 1 : 0)], 6, EMAS, DADA, g);
}
export function botAlaric(q: Ctx3) { const r = q.d.fem ? 0.84 : 1, N = '#262e4b'; const b = botSeni(q, 'alaric', N, { c: N, sol: '#8a714c', heel: 4 }, { dalam: [1.06, 1.12], k: 1.08, separuh: [-1, -1], atas: 6, tutup: [643, 655] }); lipatBot(q, 551, 584, 22 * r, 24 * r, '#2a3150', EMAS, { hias: 'sulur' }); gelangBot(q, b, 645, 11, EMAS); punggungBot(q, b, 29, 5, EMAS); for (const s of [1, -1]) { const p = b.kaki[s](13, s * 1.15, 1.4); q.s.plate(bintang(4, 4.2, 1.6), 1.4, p, [0, 0.25, -s], [0, 1, 0.25], { c: EMAS, metal: 0.9, w: only(s > 0 ? BN.footL : BN.footR), line: 0.5 }, 0.5); } }

// ---------- Eclipse Archmage (Lord Malrik) ----------
export function gerhana(q: Ctx3) {
  const k = skala(q, 'malrik'), f = q.d.fem, H = '#2b2730', U = '#40305a', E = '#a07a4a', GM = '#c040d8', F = kain(q, 'malrik.depan', H, 2.1), L = kain(q, 'malrik.lengan', '#2e2738', 1.6), P = kain(q, 'malrik.pundak', '#8d7350', 1.8), K = kain(q, 'malrik.ekor', '#332742', 1.0), T = kain(q, 'malrik.tabar', U, 1.3), S = kain(q, 'malrik.taset', '#2b2830', 1.5), Q = kain(q, 'malrik.pita', U, 1.2), wt = skirtW(q.d, 350, 560, 0.6);
  const B = q.at.reg(124, 252, 0.6, -62, 168).pen(c => uniBack(c, { skin: '', coat: H, pipe: E, shirt: H, pri: H, acc: H, pants: H, belt: H }));
  torso(q, F, B); const koyak = (a: number) => 612 + 26 * Math.sin(a * 11 + 1) * Math.sin(a * 5 + 2) + 10 * Math.sin(a * 23);
  const rk = rok(q, { y0: 322, y1: a => (a < 0.85 ? 648 : lerp(648, koyak(a), sstep(0.85, 1.2, a))), w: [[322, 2, 2], [345, 7, 5], [400, 20, 14], [500, 46, 34], [600, 66, 52], [650, 74, 58]], open: [[322, 28], [345, 32], [395, 45], [490, 72], [580, 92], [648, 98]].map(r => [r[0], r[1] * k]), F: K, B: K, trim: E, tr: 1.7, hem: false, wt, folds: [9, 0.05], nu: 2, nv: 14 });
  tempel(q, T, [[340, -27, 26], [400, -26, 26], [470, -26, 28], [535, -24, 30], [580, 2, 5]].map(r => [r[0], r[1] * k, r[2] * k]), (x, y) => lerp(muka(q)(x, Math.min(y, 372)) + 3, 45 - (x * x) / 160, sstep(350, 420, y)), { w: wt, trim: E, tr: 1.4, nv: 14 });
  sabuk(q, F, B, 306, 330, 3.2); for (const m of [1, -1]) pita(q, lingkar(q, a => 352 - 24 * Math.max(0, Math.cos(a)) + 14 * Math.sin(a) * m * 0, 6 + m), 5, '#56392b', { close: true });
  { const z = muka(q)(0, 330) + 5, w = torsoW(q.d), x = -4 * k; q.s.plate([[0, 28], [5, 7], [21, 0], [7, -8], [0, -33], [-7, -8], [-21, 0], [-5, 7]], 5, [x, 700 - 330, z], [1, 0, 0], [0, 1, 0], { c: E, metal: 0.95, w }, 1.4); q.s.plate([[0, 11], [7.5, 0], [0, -12], [-7.5, 0]], 3, [x, 700 - 330, z + 5], [1, 0, 0], [0, 1, 0], { c: GM, glow: 0.55, w, line: 0.5 }, 1); }
  { const z = muka(q)(0, 215) + 1.5, x = 3 * k; q.s.plate([[0, 15], [7, 8], [16, 12], [9, 0], [5, -14], [0, -24], [-5, -14], [-9, 0], [-16, 12], [-7, 8]], 3, [x, 700 - 208, z], [1, 0, 0], [0, 1, 0], { c: E, metal: 0.9, w: DADA }, 1.1); q.s.plate([[0, 10], [5.6, 0], [0, -11], [-5.6, 0]], 2.4, [x, 700 - 207, z + 3], [1, 0, 0], [0, 1, 0], { c: GM, glow: 0.55, w: DADA, line: 0.5 }, 0.9); }
  for (const s of [1, -1]) {
    tempel(q, S, [[318, 58, 62], [338, 33, 68], [362, 42, 76], [384, 47, 81], [402, 60, 86], [431, 89, 92]].map(([y, a, b]) => (s > 0 ? [y, a * k, b * k] : [y, -b * k, -a * k])), (x, y) => mukaRok(rk, 322, 620, 6)(x, y), { luar: s, w: wt, trim: E, tr: 1.5, metal: 0.3, back: 2 });
    tempel(q, Q, [[222, 46, 66], [262, 46, 69], [292, 48, 71], [306, 50, 60]].map(([y, a, b]) => (s > 0 ? [y, a * k, b * k] : [y, -b * k, -a * k])), (x, y) => muka(q, 6)(Math.min(50, Math.abs(x)), y) + 8 - sstep(50, 70, Math.abs(x)) * 5, { luar: s, w: DADA, nv: 6, line: 0.6 });
    cangkang(q, s, [[243, 107, 66, 17, 25, -4], [266, 115, 70, 13, 25, -11]], { R: P, trim: E, tr: 1.5, metal: 0.3, nv: 3, k }); cangkang(q, s, [[225, 109, 64, 21, 25, -4], [248, 115, 68, 17, 26, -10]], { R: P, trim: E, tr: 1.5, metal: 0.3, nv: 3, k });
    cangkang(q, s, [[154, 62, 58, 6, 4, 0], [165, 82, 56, 17, 11, 2], [176, 105, 56, 28, 17, 4], [185, 117, 56, 34, 23, 3], [198, 113, 54, 37, 28, 0], [212, 113, 56, 33, 30, -4], [230, 118, 62, 23, 28, -12]], { R: P, trim: E, tr: 2, metal: 0.3, k });
    wajik(q, [s * 58 * k, 700 - 212, 41], 9.5, E, DADA, GM);
    lenganSeni(q, s, L, 'malrik.lengan', { k: f ? 0.82 : 1 }); hand(q, s, s < 0, '#4c4243', E); leg(q, s, { c: '#28242c' });
    for (const t of [0.64, 0.97]) cakar(q, s, t, E);
  }
  standCollar(q, { out: '#29252d', inn: '#1b1820', trim: E, r: 1.1, top: [[0, 0, 161, -21], [0.5, 19.5, 162, -1], [0.85, 15, 167, 15], [1, 4, 172, 20]], low: [[0, 0, 188, -29], [0.5, 29, 189, -1], [0.85, 21, 198, 20], [1, 3, 206, 27]] });
}
/** Pelat runcing di siku dan punggung tangan sarung zirah. */
function cakar(q: Ctx3, s: number, t: number, c: string) {
  const k = q.d.fem ? 0.82 : 1, E = q.d.el, W = q.d.wr, u = (t - 0.5) * 2, p: V3 = [s * (lerp(E[0], W[0], u) + 15 * k), 700 - lerp(E[1], W[1], u), lerp(E[2], W[2], u) - 1], w = only(s > 0 ? BN.foreL : BN.foreR), up = t < 0.8;
  q.s.plate((up ? [[0, 26], [9, 8], [8, -10], [0, -22], [-8, -10], [-9, 8]] : [[0, -16], [8, 0], [6, 9], [0, 5], [-6, 9], [-8, 0]]) as [number, number][], 3.2, p, [0, 0, -s], [0, 1, 0], { c: up ? '#332c3a' : c, metal: up ? 0.35 : 0.9, w }, 1); if (up) { q.s.tube([[p[0] + s * 3.4, p[1] + 27, p[2]], [p[0] + s * 3.4, p[1] + 8, p[2] + 9.6], [p[0] + s * 3.4, p[1] - 10, p[2] + 8.4], [p[0] + s * 3.4, p[1] - 23, p[2]], [p[0] + s * 3.4, p[1] - 10, p[2] - 8.4], [p[0] + s * 3.4, p[1] + 8, p[2] - 9.6]], 5, () => [1.4, 1.4], { c, metal: 0.9, w, line: 0.5 }, { close: true, steps: 24 }); q.s.plate([[0, 9], [4, 0], [0, -9], [-4, 0]], 2, [p[0] + s * 3.6, p[1] + 1, p[2]], [0, 0, -s], [0, 1, 0], { c: '#d050e0', glow: 0.55, w, line: 0.4 }, 0.6); }
}
export function botGerhana(q: Ctx3) {
  const r = q.d.fem ? 0.84 : 1, H = '#26232a', E = '#a07a4a', b = botSeni(q, 'malrik', H, { c: H, sol: '#15131a', heel: 3, toe: 1, slim: 0.96 }, { dalam: [1.04, 1.06], k: 1.02, metal: 0.18, tutup: [633, 646] }); gelangBot(q, b, 634, 12, E);
  // pelat lutut berpunggung tajam; gambarnya dari lembar konsep, bentuknya menonjol dari batang sepatu
  for (const s of [1, -1]) { const x0 = s * legX(q.d, 515), R = 24.5 * r, rows = [[479, -0.5, 0.5], [487, -8, 8], [494, -16, 16], [500, -22, 21.5], [512, -19.5, 19], [527, -21.5, 21.5], [538, -18.5, 19.5], [549, -10.5, 11], [561, -0.5, 0.5]].map(([y, a, c]) => (s > 0 ? [y, a * r, c * r] : [y, -c * r, -a * r]));
    tempel(q, b.F, rows, (x, y) => { const d = Math.min(1, Math.abs(x - x0) / (R + 1.5)); return -3 + (R + 3) * Math.sqrt(1 - d * d) * 1.02 + 4 * (1 - d) + sstep(502, 479, y) * 3; }, { x0, luar: s * 0.82, w: legW(s, q.d), trim: E, tr: 1.6, metal: 0.35, back: 2, nu: 8, nv: 12 }); }
}
