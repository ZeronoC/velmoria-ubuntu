import * as THREE from 'three';
import { torso, torsoAt } from './baju.ts';
import { akademi, akademiHood, JUBAH, rantai, seniJubah, standCollar, vesperyn, vesperynTop, wajik, type CapeSpec } from './jubah.ts';
import { cincin, rok } from './pakaian.ts';
import { dark, light, line, poly, trim, type Ctx } from './paint.ts';
import { bintang, botol, botSeni, bracer, cangkang, gelangBot, kain, kantong, lebar, lenganSeni, lingkar, lipatBot, muka, mukaRok, pita, punggung, punggungBot, sabuk, skala, taliKaki, tempel, vtrim } from './seni.ts';
import { archmage, botAlaric, botGerhana, botHutan, gerhana, hutan, runebound } from './busana2.ts';
import { clamp, lerp, mix, sstep, type V3 } from './sculpt.ts';
import { arm, BN, buckle, hand, leg, legW, legX, only, skirtW, torsoW, type Ctx3 } from './tubuh.ts';

/** Pakaian tiap tokoh. Kain diambil dari lembar konsep (seni.ts), zirah dan pernak-pernik dipahat dari ukuran di lembar yang sama. */
const EMAS = '#b98f4d', PERAK = '#8d9598', PRG = '#a97e52', PI = Math.PI, DADA = only(BN.chest);
const lenganPolos = (q: Ctx3, s: number, c: string, r0: number, r1: number, r2: number, to = 1) => arm(q, s, { c, r: t => { const r = t < 0.06 ? lerp(7, r0, Math.sqrt(clamp((t + 0.05) / 0.11))) : t < 0.5 ? lerp(r0, r1, sstep(0.06, 0.5, t)) : lerp(r1, r2, sstep(0.5, 0.9, t)); return [r, r * 1.05]; }, from: -0.05, to, steps: 20 });

// ---------- Pyrenguard Plate (Lyra) ----------
export function pyrenguard(q: Ctx3) {
  const k = skala(q, 'lyra'), f = q.d.fem, R = '#702a2e', HT = '#39312f', F = kain(q, 'lyra.depan', R, 2.1), B = kain(q, 'lyra.belakang', R, 1.25), P = kain(q, 'lyra.pundak', '#a9814a', 1.9), V = kain(q, 'lyra.lengan', '#7e2c30', 1.6);
  const gelap = (c: Ctx) => { for (const x of [-52, -30, 0, 30, 52]) poly(c, [x - 3, 380, x + 3, 380, x + 6, 460, x - 6, 460], '#241d1e'); }, K = kain(q, 'lyra.rok', HT, 1.5, gelap), KB = kain(q, 'lyra.rokB', HT, 1, gelap);
  const T = q.at.reg(76, 150, 1.4, -38, 314).pen(c => {
    c.fillStyle = '#7b2a2f'; c.fillRect(-40, 310, 80, 160); poly(c, [-38, 314, 4, 330, 10, 372, -4, 392, -38, 380], '#9c3a3c', true); poly(c, [-38, 392, 2, 396, 6, 430, -10, 452, -38, 440], '#933438', true); poly(c, [-6, 326, 10, 324, 3, 342], EMAS);
    for (const [x, y, e] of [[17, 356, 1], [-22, 352, -1], [6, 414, 1], [-28, 412, -1]]) trim(c, [x, y - 16, x - e * 5, y - 3, x - e * 12, y + 1, x - e * 15, y - 7, x - e * 9, y - 10, x - e * 7, y - 5], 2.2, EMAS); trim(c, [-10, 408, -14, 428, -10, 450], 1.8, EMAS); trim(c, [3, 342, -3, 360, 2, 384], 1.7, EMAS); for (const e of [1, -1]) { poly(c, [e * 40, 314, e * 24, 330, e * 24, 392, e * 40, 400], 'rgba(60,16,22,.35)'); line(c, [e * 22, 336, e * 24, 356, e * 21, 376, 0, 386], 1.2, 'rgba(214,160,90,.55)'); }
  });
  torso(q, F, B); const wt = skirtW(q.d, 340, 470, 0.62);
  if (f) { // rok lipit hitam bergaris emas
    const r1 = rok(q, { kf: 1, nu: 2, y0: 330, y1: 438, w: [[330, -1, -1], [356, 4, 4], [382, 12, 9], [410, 19, 14], [438, 25, 18]], F: K, B: KB, folds: [14, 0.045], wt, nv: 10 });
    tempel(q, K, [[320, 14, 28], [345, 19, 34], [381, 22.3, 38.3], [407, 23.4, 39.4], [421, 31, 33]], mukaRok(r1, 330, 438, 5), { w: wt, trim: EMAS, tr: 0.9, nu: 3 });
  }
  const ujung = (a: number) => { const b = Math.min(a, PI - a); return b < 0.32 ? lerp(332, 367, b / 0.32) : lerp(367, 352, sstep(0.32, 1.1, b)); };
  rok(q, { kf: 1, nu: 2, y0: 318, y1: ujung, w: [[318, 1, 1], [342, 5, 5], [368, 11, 9]], F: K, B: KB, trim: EMAS, tr: 1.3, folds: [3, 0], wt: skirtW(q.d, 330, 470, 0.4), nv: 6 });
  sabuk(q, F, B, 297, 321, 3.4); q.s.ball([13 * k, 700 - 311, muka(q)(13, 311) + 6], [8.5, 9, 4.6], { c: '#b08a45', metal: 0.4, w: torsoW(q.d) }, 12, 8); for (const [x, y, r] of [[4, 306, 0.5], [22, 304, -0.6]]) q.s.at(new THREE.Matrix4().makeRotationZ(r).setPosition(x * k, 700 - y, muka(q)(x, y) + 5), () => q.s.ball([0, 0, 0], [8, 4.6, 3.2], { c: '#a9833f', metal: 0.4, w: torsoW(q.d) }, 10, 6));
  for (const s of [1, -1]) {
    // pelat pinggul dua lapis
    cangkang(q, s, [[380, 82, 54, 25, 24, 0], [413, 88, 59, 29, 30, 0], [430, 90, 63, 23, 24, -2], [452, 93, 68, 20, 20, -26]], { R: T, w: wt, zc: -9, trim: EMAS, metal: 0.25, k: f ? 1 : 1.06 });
    cangkang(q, s, [[319, 52, 40, 6, 6, 2], [325, 57, 36, 16, 13, 2], [340, 66, 38, 28, 24, 0], [357, 75, 41, 29, 27, 0], [374, 83, 46, 26, 25, -3], [390, 89, 52, 22, 22, -14]], { R: T, w: skirtW(q.d, 340, 470, 0.5), zc: -1, trim: EMAS, metal: 0.25, k: f ? 1 : 1.06 });
    // zirah pundak berapi: pelat utama + dua ruas
    cangkang(q, s, [[250, 85, 60, 13, 26, -4], [269, 88, 62, 9, 24, -9]], { R: P, dy: -18, trim: EMAS, tr: 1.5, metal: 0.3, nv: 3, k }); cangkang(q, s, [[228, 82, 55, 20, 29, -4], [252, 88, 58, 13, 28, -9]], { R: P, trim: EMAS, tr: 1.5, metal: 0.3, nv: 3, k });
    cangkang(q, s, [[171, 45, 42, 7, 6, 1], [178, 55, 45, 18, 17, 3], [190, 69, 46, 26, 27, 4], [202, 77.5, 46, 30.5, 29.5, 4], [214, 82, 47, 31, 31, 1], [224, 86.5, 51, 26, 33.5, -5], [235, 90, 56, 19, 35.5, -11]], { R: P, trim: EMAS, tr: 1.9, metal: 0.3, k });
    lenganPolos(q, s, HT, f ? 15.4 : 18.6, f ? 13 : 15.6, f ? 9.6 : 12); cincin(q, s, 0.38, 18.2, '#6e4230', 2); cincin(q, s, 0.43, 17.6, '#5c3626', 1.8);
    bracer(q, s, V, 0.5, 1.0, v => lerp(16, 12, v) * (f ? 1 : 1.2) + (v < 0.14 ? (0.14 - v) * 40 : 0), v => lebar('lyra.lengan')(v)[0], { trim: EMAS, metal: 0.25 }); cincin(q, s, 0.66, 14.8, '#5c3626', 1.7); cincin(q, s, 0.985, 12.6, EMAS, 1.2);
    hand(q, s, s < 0, undefined, '#3a2f2e');
    if (f) leg(q, s, { bare: true, c: q.look.warnaKulit, to: 560 }); else leg(q, s, { c: HT });
  }
  standCollar(q, { out: '#7e2c30', inn: '#3a2326', trim: EMAS, r: 1.3, top: [[0, 0, 165, -19], [0.35, 15, 166, -15], [0.65, 20, 168, 0], [0.86, 19.5, 170, 13], [1, 9, 181, 20]], low: [[0, 0, 185, -25], [0.35, 22, 186, -20], [0.65, 28, 189, 0], [0.86, 21, 195, 16], [1, 3, 199, 23]] });
  wajik(q, [0, 700 - 195, 25], 6.4, EMAS, DADA, '#e8562a');
}
function botApi(q: Ctx3) {
  const b = botSeni(q, 'lyra', '#702a2e', { c: '#3a2c2c', ujung: '#772a2d', lidah: '#772a2d', tumit: '#6e272a', sol: '#2c2324' }, { dalam: [1.02, 1.12], tepi: '#3a2c2c', tutup: [642, 656] }), LT = kain(q, 'lyra.lutut', '#a9814a', 1.6), kb = q.d.fem ? 1 : 1.16;
  for (const s of [1, -1]) {
    const x0 = s * legX(q.d, 530), rows = [[495, -2, 2], [508, -11, 11], [521, -20, 22], [533, -22, 20], [545, -13, 12], [558, 2, 7]].map(([y, a, b]) => (s > 0 ? [y, a * kb, b * kb] : [y, -b * kb, -a * kb]));
    tempel(q, LT, rows, (x, y) => { const d = (x - x0) / (27 * kb); return -3 + 25 * kb * Math.sqrt(Math.max(0, 1 - d * d)) + sstep(528, 495, y) * 7 + 1; }, { x0, luar: s, w: legW(s, q.d), trim: EMAS, tr: 1.6, metal: 0.3, back: 2 });
  }
  gelangBot(q, b, 643, 13, EMAS); punggungBot(q, b, 28, 7, EMAS); lipatBot(q, 531, 553, 25.8 * kb, 27.4 * kb, '#3a2c2c', EMAS, { buka: [1.05, 0.98, 1.15] });
}

// ---------- Shadow Alchemist (Selene) ----------
export function alkemis(q: Ctx3) {
  const k = skala(q, 'selene'), f = q.d.fem, HT = '#2c2a2b', F = kain(q, 'selene.depan', HT, 2.1), B = kain(q, 'selene.belakang', HT, 1.3), L = kain(q, 'selene.lengan', '#2b292c', 1.5), P = kain(q, 'selene.pundak', '#7a7d84', 1.8), D = kain(q, 'selene.tirai', '#1c3a30', 1.4), K = kain(q, 'selene.rok', '#20403a', 1.5), M = kain(q, 'selene.mantel', '#2e2b2e', 1.25), MB = kain(q, 'selene.mantelB', '#2e2b2e', 1.15);
  torso(q, F, B); const wt = skirtW(q.d, 350, 500, 0.6);
  if (f) rok(q, { kf: 1, y0: 330, y1: 444, w: [[330, 0, 0], [360, 1, 3], [400, 3, 8], [444, 6, 13]], F: K, B: K, folds: [9, 0.03], wt });
  const tepi = (a: number) => a < 1.5 ? lerp(489, 450, sstep(0.75, 1.5, a)) : a < 2.75 ? lerp(450, 586, Math.pow((a - 1.5) / 1.25, 0.8)) : lerp(586, 446, (a - 2.75) / (PI - 2.75));
  rok(q, { kf: 1, nu: 2, y0: 336, y1: tepi, w: [[336, 1.5, 1.5], [360, 8, 5], [376, 25, 12], [420, 38, 18], [450, 51, 24], [500, 48, 32], [590, 40, 48]], open: [[336, 26], [356, 34], [400, 41], [450, 52], [490, 60]].map(r => [r[0], r[1] * k]), F: M, B: MB, trim: PERAK, tr: 1.3, wt, folds: [5, 0.03], side: 1.5 });
  sabuk(q, F, B, 307, 324, 2.4); sabuk(q, F, B, 323, 342, 3); buckle(q, [0, 700 - 331, muka(q)(0, 331) + 4.4], 9, 7.5, PERAK, torsoW(q.d));
  { const c = '#3a322f', w = torsoW(q.d), z = muka(q, 4), y1 = 341, y2 = 357; // kait dan botol ramuan
    for (const [x, y, r, col] of [[-62, 354, 12, '#46d23a'], [-43, 360, 13, '#a04bea']] as [number, number, number, string][]) { const zz = z(x * k * 0.68, 350) + 9; botol(q, [x * k, 700 - y, zz], r, col, skirtW(q.d, 330, 480, 0.4)); pita(q, [[x * k * 0.92, 700 - 326, zz - 7], [x * k * 0.97, 700 - 334, zz - 1], [x * k, 700 - y + r * 1.8, zz]], 1.8, c, { w }); }
    kantong(q, [55 * k, 700 - 351, 20], 1.0, 17, 22, 8.5, '#3b3330', skirtW(q.d, 330, 480, 0.35), { hias: PERAK, tutup: '#443b37' }); void y1; void y2; }
  for (const s of [1, -1]) {
    cangkang(q, s, [[212, 66, 40, 30, 27, 0], [235, 82, 44, 30, 31, 0], [255, 88, 50, 26, 32, -4], [274, 92, 62, 15, 32, -13]], { R: D, w: undefined, k, nv: 7, line: 0.8 });
    cangkang(q, s, [[228, 80, 58, 13, 25, 0], [248, 86, 60, 10, 27, -9]], { R: P, metal: 0.5, k, nv: 3, trim: PERAK, tr: 1.2 });
    cangkang(q, s, [[178, 42, 39, 5, 4, 1], [186, 50, 40, 15, 11, 3], [197, 67, 42, 25, 18, 3], [208, 73, 43, 29, 24, 2], [217, 77, 45, 22, 26, -2], [226, 80.5, 50, 15, 27, -4], [237, 85, 56, 10, 29, -9]], { R: P, metal: 0.5, k, trim: PERAK, tr: 1.5 });
    lenganSeni(q, s, L, 'selene.lengan', { k: f ? 1 : 1.16 }); hand(q, s, s < 0); leg(q, s, f ? { bare: true, c: '#4a3c3d', to: 580 } : { c: '#2f2b2e' });
  }
  standCollar(q, { out: '#262426', inn: '#1d3a31', trim: PERAK, r: 1.1, top: [[0, 0, 170, -18], [0.35, 14.5, 170.5, -14], [0.65, 18, 172, 1], [0.86, 15, 174.5, 14], [1, 5.5, 177, 18.5]], low: [[0, 0, 190, -25], [0.35, 23, 190.5, -19], [0.65, 27, 193, 1], [0.86, 19, 198, 17], [1, 3, 201, 23]] });
  wajik(q, [0, 700 - 203, 27.5], 7, PERAK, DADA, '#3fae7c');
}
function botTali(q: Ctx3) {
  botSeni(q, 'selene', '#2b2829', { c: '#303136', heel: 9, sol: '#1d1c1f', slim: 0.94 }, { dalam: [1.06, 1.1], separuh: [0, -1], sisi: 0.155 });
  for (const s of [1, -1]) { const w = legW(s, q.d), r = 20 * (q.d.fem ? 1 : 1.16); vtrim(q, s, 566, 0, r * 1.1, r * 1.16, '#3a3536', { th: 2.6, penuh: true }); buckle(q, [s * (legX(q.d, 566) + r * 1.12), 700 - 566, 2], 4.4, 4.2, PERAK, w, [0, 0, 1], [0, 1, 0]); vtrim(q, s, 650, 0, 14.6, 16.4, '#3a3536', { th: 2, penuh: true }); buckle(q, [s * (legX(q.d, 650) + 14.6), 700 - 650, 5], 3.4, 3.2, PERAK, w, [0, 0, 1], [0, 1, 0]); }
}

// ---------- Starlight Tunic (Aria) dan gaun Alderhart (Freya) ----------
export function bintangTunik(q: Ctx3) {
  const k = skala(q, 'aria'), f = q.d.fem, N = '#2f4a88', F = kain(q, 'aria.depan', N, 2.1), L = kain(q, 'aria.lengan', '#e4e1e9', 1.5), P = kain(q, 'aria.pundak', PRG, 1.7), G = kain(q, 'aria.gaun', '#dfdce6', 1.6), K = kain(q, 'aria.rok', '#30488a', 1.4), KB = kain(q, 'aria.rokB', '#30488a', 0.85);
  const B = q.at.reg(100, 190, 0.8, -50, 176).pen(c => { c.fillStyle = N; c.fillRect(-52, 170, 104, 200); line(c, [0, 176, 0, 370], 1, dark(N, 0.6)); for (const s of [1, -1]) trim(c, [s * 24, 200, s * 20, 300, s * 26, 370], 1.4, PRG); });
  torso(q, F, B); const wt = skirtW(q.d, 350, 500, 0.6);
  if (f) rok(q, { kf: 1, nu: 2, y0: 326, y1: a => 452 + Math.sin(a * 21) * 2, w: [[326, 0, 0], [350, 3, 3], [390, 11, 12], [434, 18, 20], [440, 24, 25], [454, 26, 28]], F: G, B: G, folds: [15, 0.04], wt });
  const tepi = (a: number) => a < 0.9 ? lerp(438, 452, a / 0.9) : a < 1.6 ? lerp(452, 494, (a - 0.9) / 0.7) : lerp(494, 562, sstep(1.6, 2.7, a));
  const r2 = rok(q, { kf: 1, nu: 2, y0: 322, y1: tepi, w: [[322, 1.5, 1.5], [345, 9, 6], [380, 28, 16], [421, 48, 28], [450, 64, 36], [494, 74, 48], [562, 76, 62]], open: [[322, 6], [346, 28], [380, 34], [437, 47], [494, 52]].map(r => [r[0], r[1] * k]), F: K, B: KB, trim: PRG, tr: 1.4, wt, folds: [9, 0.06] });
  for (const s of [1, -1]) { // selempang perunggu menyilang di pinggul
    const at = (a: number, y: number): V3 => { const p = r2.pt(a, clamp((y - 322) / (tepi(Math.abs(a)) - 322)), 2.2); return [p[0] * s, p[1], p[2]]; }; pita(q, [at(1.7, 318), at(1.35, 326), at(1.0, 340), at(0.7, 354), at(0.5, 364)], 4.6, PRG, { metal: 0.45, w: wt }); pita(q, [at(1.0, 338), at(1.3, 348), at(1.7, 356), at(2.2, 362), at(2.6, 364)], 4.6, PRG, { metal: 0.45, w: wt });
    cangkang(q, s, [[197, 56, 46, 7, 7, 1], [204, 67, 46, 17, 13, 2], [213, 73, 46, 25, 17, 0], [224, 76.5, 50, 19, 17, -2], [237, 78, 55, 15, 14, -13]], { R: P, metal: 0.55, trim: PRG, tr: 1.3, k, zc: 0 });
    lenganSeni(q, s, L, 'aria.lengan', { k: f ? 1 : 1.16 }); hand(q, s, s < 0); leg(q, s, f ? { bare: true, c: q.look.warnaKulit, to: 640 } : { c: '#2b3460' });
  }
  standCollar(q, { out: '#eceaf1', inn: '#c9c4d6', trim: PRG, r: 0.9, top: [[0, 0, 168, -17], [0.4, 14, 168.5, -12], [0.7, 17, 171, 5], [1, 6, 175, 15]], low: [[0, 0, 189, -24], [0.4, 22, 190, -16], [0.7, 24, 193, 6], [1, 4, 198, 21]] });
}
export function gaunEmas(q: Ctx3) {
  const f = q.d.fem, k = skala(q, 'freya'), A = '#c08238', GL = '#3d3230', E = '#c39a45', F = kain(q, 'freya.depan', A, 2.1), B = kain(q, 'freya.belakang', A, 1.1), L = kain(q, 'freya.lengan', '#e6dac4', 1.5);
  const celah = (c: Ctx) => { for (const s of [1, -1]) poly(c, [s * 35, 346, s * 41, 346, s * 66, 452, s * 42, 452].map((v, i) => (i % 2 ? v : v * k)), GL); }, K = kain(q, 'freya.rok', '#cf9444', 1.6, celah), KB = kain(q, 'freya.rokB', '#cf9444', 1.2, celah);
  torso(q, F, B); const wt = skirtW(q.d, 340, 480, 0.6);
  if (f) rok(q, { kf: 1, nu: 2, y0: 380, y1: a => 453.5 + Math.sin(a * 25) * 1.6, w: [[380, 9, 9], [440, 36, 30], [450, 41, 34], [456, 44, 37]], c: GL, folds: [21, 0.035], wt, nv: 5 });
  const rk = rok(q, { kf: 1, nu: 2, y0: 316, y1: a => { const b = Math.min(a, PI - a); return b < 0.62 ? 442 : 436 - 8 * sstep(0.62, 1.2, b); }, w: [[316, 0.5, 0.5], [345, 7, 6], [378, 20, 16], [410, 33, 26], [442, 47, 38]], F: K, B: KB, trim: E, tr: 1.1, wt, folds: [6, 0.03] });
  sabuk(q, F, B, 299, 314, 2.6); buckle(q, [0, 700 - 306.5, muka(q)(0, 306) + 4.2], 9.5, 7.4, E, torsoW(q.d));
  pita(q, lingkar(q, a => 326 + 15 * Math.sin(a), 5.5), 4.4, '#6b4530', { close: true, w: torsoW(q.d) }); buckle(q, [22 * k, 700 - 332, mukaRok(rk, 316, 442, 5)(22 * k, 332)], 4.6, 5, E, torsoW(q.d), [1, -0.35, 0], [0.35, 1, 0]);
  kantong(q, [-53 * k, 700 - 342, 14], -1.0, 18, 23, 8.5, '#7a4a30', wt, { hias: E }); { const p: V3 = [57 * k, 700 - 350, 22]; q.s.ball(p, [13, 17, 10], { c: '#f0d45c', glow: 0.35, w: wt }, 14, 10); q.s.ball([p[0], p[1] - 3, p[2] + 2.4], [9, 11, 8.6], { c: '#fff3a0', glow: 0.7, w: wt, line: 0 }, 10, 8); q.s.tube([[p[0], p[1] + 12, p[2]], [p[0], p[1] + 18, p[2]], [p[0], p[1] + 23, p[2]]], 10, t => { const r = lerp(4, 8, Math.abs(t - 0.4) * 1.6); return [r, r]; }, { c: '#e4d8bf', w: wt }, { steps: 5 }); }
  for (const s of [1, -1]) { lenganSeni(q, s, L, 'freya.lengan', { k: f ? 1 : 1.16 }); hand(q, s, s < 0); leg(q, s, f ? { bare: true, c: q.look.warnaKulit, to: 600 } : { c: '#5a4636' }); if (f) kausKaki(q, s, 553, 604); }
  standCollar(q, { out: '#e6dac4', inn: '#c4b69e', trim: E, r: 1.1, top: [[0, 0, 168, -17], [0.4, 15, 168.5, -12], [0.7, 18, 171, 5], [1, 5, 176, 16]], low: [[0, 0, 190, -24], [0.4, 23, 191, -16], [0.7, 25, 194, 6], [1, 3, 199, 21]] });
  // pita leher kuning
  const P = '#d79a3f', z = (x: number, y: number) => torsoAt(q, x, y)[2] + 3; for (const s of [1, -1]) { q.s.tube([[s * 2, 700 - 201, 30], [s * 11, 700 - 193, 31], [s * 22, 700 - 196, 28], [s * 21, 700 - 208, 29], [s * 11, 700 - 207, 32], [s * 2, 700 - 203, 31]], 6, () => [4.2, 1.2], { c: P, w: DADA }, { steps: 18, up: [0, 0, 1], n: 3 }); pita(q, [[s * 2, 700 - 204, 33], [s * 7, 700 - 222, z(s * 7, 222)], [s * 11, 700 - 240, z(s * 11, 240)], [s * 15, 700 - 254, z(s * 15, 254)]], 4.2, P, { w: DADA }); } q.s.ball([0, 700 - 202, 34], [5, 5.4, 3.4], { c: E, metal: 0.8, w: DADA }, 10, 8);
}
function botBintang(q: Ctx3) {
  const N = '#2a315f'; const b = botSeni(q, 'aria', N, { c: N, heel: 13, sol: '#8a6a4a', slim: 0.98 }, { dalam: [1.06, 1.12], sisi: 0.155, atas: 5 }), r = q.d.fem ? 1 : 1.16; taliKaki(q, b, 9, 27, 3, PRG); lipatBot(q, 600, 625, 19.5 * r, 22.5 * r, N, PRG, { hias: 'sulur' });
  for (const s of [1, -1]) q.s.plate(bintang(4, 6.5, 2), 1.6, [s * (legX(q.d, 640) + 15 * r), 700 - 648, 2], [0, 0, -s], [0, 1, 0], { c: '#e3b355', metal: 0.8, w: legW(s, q.d), line: 0.5 }, 0.5);
}
/** Kaus kaki rajut: pita rusuk di atas, lipatan halus di bawahnya. */
function kausKaki(q: Ctx3, s: number, y0: number, y1: number) {
  const R = q.at.reg(32, y1 - y0 + 2, 1.5, -16, y0 - 1).pen(c => { c.fillStyle = '#f4ecd9'; c.fillRect(-18, y0 - 3, 36, y1 - y0 + 6); for (let x = -16.5; x < 17; x += 3) line(c, [x, y0 + 1.5, x, y0 + 12], 0.9, '#c9ba98'); line(c, [-18, y0 + 13, 18, y0 + 13], 1.3, '#ac9b78'); line(c, [-18, y0, 18, y0], 1, '#fffaf0'); for (const x of [-10.5, -2, 7, 13]) line(c, [x, y0 + 19, x + 1, y1], 0.9, '#ddd0b5'); });
  q.s.hull(6, 18, v => { const y = lerp(y0, y1, v); return { y, x: s * legX(q.d, y), z: -2, rx: 15.4 - v * 1.4, f: 15 - v * 2, b: 19 - v * 3 }; }, { c: '#ffffff', w: legW(s, q.d), line: 0.7 }, { uv: (_x, y, a, _r, _v, k) => R.uv(((k ? a - PI : a) / (PI / 2)) * 15, y), c: a => mix('#ffffff', '#cbbd9f', 0.7 * sstep(0.2, -0.9, Math.cos(a - s * 0.4))) });
}
function botKebun(q: Ctx3) { const c = '#7d573a', r = q.d.fem ? 1 : 1.16; botSeni(q, 'freya', c, { c, sol: '#4a3324', heel: 5 }, { dalam: [1.06, 1.12], atas: 5 }); lipatBot(q, 574, 604, 20 * r, 23.4 * r, '#a5815f', undefined, { hias: 'kancing', ch: '#d9a441' }); }

// ---------- Jubah ----------
export function jubahnya(q: Ctx3): CapeSpec | null {
  const j = q.equip.jubah, p = q.equip.pakaian, f = q.d.fem, G = '#c39a45';
  if (j === 'jubah_bahu_api') { const k = f ? 1 : 1.2; wajik(q, [31 * k, 700 - 214, 36], 7, EMAS, DADA); wajik(q, [27 * k, 700 - 208, punggung(q)(27, 208) - 7], 7, EMAS, DADA); pita(q, [[31 * k, 700 - 208, 35], [44 * k, 700 - 190, 22], [47 * k, 700 - 184, -4], [40 * k, 700 - 190, -24], [28 * k, 700 - 202, -33]], 3, EMAS, { metal: 0.8, w: DADA }); return seniJubah(q, JUBAH.bahu_api); }
  if (j === 'jubah_panjang_vesperyn') { if (f && p === 'shadow_alchemist') return seniJubah(q, JUBAH.selene); const c = vesperyn(q); vesperynTop(q); return c; }
  if (j === 'jubah_bintang') {
    if (p === 'aetheris_runebound' && q.house === 'akademi') { akademiHood(q, '#b9b2a6', { K: '#dcd6cc', trim: '#dcd6cc', clasp: false, r: 0.8 }); return seniJubah(q, JUBAH.alaric); }
    if (p === 'aetheris_runebound') return seniJubah(q, JUBAH.orion);
    akademiHood(q, '#2c3872', { K: '#27325f', trim: PRG, clasp: false, r: 1.3 }); const z = f ? 40 : 44; q.s.plate(bintang(4, 13, 3.6), 3, [0, 700 - 203, z - 8], [1, 0, 0], [0, 1, 0], { c: '#d9a84e', metal: 0.9, w: DADA }, 1); q.s.ball([0, 700 - 203, z - 3.6], 2.6, { c: '#fff0b8', glow: 0.7, w: DADA, line: 0 }, 8, 6);
    for (const s of [1, -1]) rantai(q, [[s * 4, 700 - 204, z - 4], [s * 14 * (f ? 0.84 : 1), 700 - 212, z - 3], [s * 26 * (f ? 0.84 : 1), 700 - 214, z - 5]], PRG, DADA); return seniJubah(q, JUBAH.bintang);
  }
  if (j === 'jubah_tudung_hutan') {
    if (p === 'starlight_tunic' && q.house === 'alderhart') { const T = kain(q, 'freya.tudung', '#ded3c0', 1.5); akademiHood(q, '#c4b69e', { K: '#ded3c0', trim: G, reg: T, clasp: false, r: 1.2 }); return seniJubah(q, JUBAH.freya); }
    const T = kain(q, 'rowan.tudung', '#4f4d30', 1.4); akademiHood(q, '#5f5740', { K: '#4f4d30', trim: '#a8823c', reg: T, r: 1.5, clasp: p !== 'forest_mantle' }); return seniJubah(q, JUBAH.hutan);
  }
  if (j === 'jubah_gerhana') { const T = kain(q, 'malrik.tudung', '#2a2530', 1.2); akademiHood(q, '#3a2033', { K: '#2a2530', trim: '#3a3040', reg: T, clasp: false, r: 1 }); return seniJubah(q, JUBAH.gerhana); }
  if (j === 'tanpa_jubah') return null; const c = akademi(q, q.pri); akademiHood(q, q.pri); return c;
}
export const SEPATU: Record<string, (q: Ctx3) => void> = { bot_zirah_api: q => (q.house === 'akademi' && q.equip.pakaian === 'aetheris_runebound' ? botAlaric(q) : botApi(q)), bot_bertali_tinggi: botTali, bot_petualang_hutan: botHutan, bot_obsidian_rune: botGerhana };
export const BAJU: Record<string, (q: Ctx3) => void> = { pyrenguard_plate: pyrenguard, shadow_alchemist: alkemis, starlight_tunic: q => (q.house === 'alderhart' ? gaunEmas(q) : bintangTunik(q)), aetheris_runebound: q => (q.house === 'akademi' ? archmage(q) : runebound(q)), forest_mantle: hutan, eclipse_archmage: gerhana };
export { botBintang, botKebun, light };
