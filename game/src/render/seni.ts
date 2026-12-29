import * as THREE from 'three';
import { TORSO_F, TORSO_M, type Kain } from './baju.ts';
import { clasp } from './jubah.ts';
import { kolom, stamp } from './karya.ts';
import { dark, light, line, poly, rgba, type Ctx, type Reg } from './paint.ts';
import { KOTAK, LEBAR } from './potongan.ts';
import { clamp, lerp, sstep, table, type Sty, type V3, type Wt } from './sculpt.ts';
import { arm, armP, boot, BN, legW, legX, only, torsoW, type Boot, type Ctx3 } from './tubuh.ts';

/** Alat bersama untuk memasang potongan gambar konsep (public/tex) ke badan 3D, plus zirah, sabuk, dan pernak-pernik berelief. */
const PI = Math.PI;
/** Bidang tekstur berisi potongan gambar, tepat di tempat aslinya di badan. */
export function kain(q: Ctx3, id: string, base: string, d: number, paint?: (c: Ctx) => void, over?: (c: Ctx) => void): Reg {
  const kx = /lengan|bot|pundak|tirai|lutut/.test(id) ? 1 : skala(q, id), K = KOTAK[id], x = K[0] * kx, y = K[1], w = K[2] * kx, h = K[3], R = q.at.reg(w, h, d / Math.sqrt(kx), x, y);
  return R.pen(c => { c.fillStyle = base; c.fillRect(x - 4, y - 4, w + 8, h + 8); paint?.(c); stamp(c, id, x, y, w, h); over?.(c); });
}
const FEM = new Set(['lyra', 'selene', 'aria', 'freya']);
/** Baju tokoh ramping dipakai badan tegap (atau sebaliknya): dilebarkan/dirampingkan mendatar. */
export const skala = (q: Ctx3, id: string) => (FEM.has(id.split('.')[0]) === q.d.fem ? 1 : q.d.fem ? 0.82 : 1.22);
export const lebar = (id: string) => table(LEBAR[id].filter(r => r[0] <= 1));
export const rentang = (id: string): [number, number] => [LEBAR[id].find(r => r[0] === 2)![1], LEBAR[id].find(r => r[0] === 3)![1]];
const bodyT = (q: Ctx3) => (q.d.fem ? TORSO_F : TORSO_M);

/** Lengan dari jalur gambar; tebalnya mengikuti garis luar di gambar. */
export function lenganSeni(q: Ctx3, s: number, S: Kain & Reg, id: string, o: { k?: number; to?: number; from?: number; c?: string; metal?: number } = {}) {
  const L = lebar(id), k = o.k ?? 1, to = o.to ?? 0.995;
  arm(q, s, { reg: S, metal: o.metal, r: t => { let r = L(clamp(t))[0] * k; if (t < 0.07) r = lerp(7, r, Math.sqrt(clamp((t + 0.05) / 0.12))); if (t > to - 0.03) r = lerp(r, 5.4, sstep(to - 0.03, to, t)); return [r, r * 1.05]; }, from: -0.05, to, steps: 24 });
}
/** Ruas badan yang menonjol (sabuk, selempang) dengan tekstur yang sama seperti di bawahnya. */
export function sabuk(q: Ctx3, F: Kain | null, B: Kain | null, y0: number, y1: number, g: number, o: { c?: string; metal?: number; line?: number; miring?: number } = {}) {
  const T = bodyT(q); q.s.hull(4, 28, v => { const y = lerp(y0, y1, v), [w, f, b] = T(y), e = g * Math.pow(Math.sin(PI * clamp(v, 0.02, 0.98)), 0.35); return { y, rx: w + e, f: f + e, b: b + e, n: 2.25, nb: 2.1 }; },
    { c: o.c ?? '#ffffff', w: torsoW(q.d), metal: o.metal, line: o.line ?? 0.8 }, { uv: F && B ? (x, y, a, _r, _v, k) => (k ? B.uv(-x, y) : F.uv(x, y - x * (o.miring ?? 0) * sstep(0, 0.5, Math.cos(a)))) : undefined, push: o.miring ? (p, a) => { p[1] += p[0] * o.miring! * sstep(0, 0.5, Math.cos(a)); } : undefined });
}
export interface Cangkang { R?: Kain; c?: string; w?: Sty['w']; metal?: number; zc?: number; nv?: number; nu?: number; n?: number; trim?: string; tr?: number; dy?: number; line?: number; back?: number; k?: number }
/**
 * Pelat melengkung (zirah pundak, pelindung pinggul). Baris: [y, x terluar, x tepi depan/belakang, jangkauan depan, jangkauan belakang, tepi turun].
 * Siluet depannya = garis luar di tampak depan, siluet sampingnya = garis luar di tampak samping, teksturnya menghadap samping.
 */
export function cangkang(q: Ctx3, s: number, rows: number[][], o: Cangkang) {
  const T = table(rows), y0 = rows[0][0], y1 = rows[rows.length - 1][0], N = q.s.k(o.nu ?? 14, 8), M = q.s.k(o.nv ?? 8, 3), k = o.k ?? 1, w = o.w ?? bahuW(s);
  const pt = (f: number, v: number, g = 0): V3 => { const y = lerp(y0, y1, v), [xs, xe, zf, zb, de = 0] = T(y), c = Math.cos(f), d = Math.sin(f); return [s * (xe + (xs - xe) * Math.pow(Math.max(0, c), o.n ?? 1) + g * c) * k, 700 - (y + de * (1 - c)), (o.zc ?? 0) + (d > 0 ? zf : zb) * d + g * d]; };
  q.s.grid(N, M, (i, j) => { const f = s * PI * (0.5 - i / N), p = pt(f, j / M); const [, , zf, zb] = T(lerp(y0, y1, j / M)), z = (o.zc ?? 0) + (f > 0 ? zf : zb) * lerp(Math.sin(f), f / (PI / 2), 0.85) * 0.96; return { p, uv: o.R?.uv(z, 700 - p[1] + (o.dy ?? 0)) }; }, { c: o.c ?? '#ffffff', w, metal: o.metal, line: o.line }, { back: o.back ?? 1.6 });
  if (o.trim) { const P: V3[] = []; for (let i = 0; i <= 6; i++) P.push(pt(PI / 2, i / 6, 0.5)); for (let i = 1; i < 12; i++) P.push(pt(PI * (0.5 - i / 12), 1, 0.5)); for (let i = 6; i >= 0; i--) P.push(pt(-PI / 2, i / 6, 0.5)); for (let i = 1; i < 6; i++) P.push(pt(PI * (-0.5 + i / 6), 0, 0.5)); const t = o.tr ?? 1.6; q.s.tube(P, 6, () => [t, t], { c: o.trim, metal: 0.9, w, line: 0.5 }, { steps: P.length * 2, close: true, up: p => [p[0], 0, p[2]] }); }
  return pt;
}
/** Bobot zirah pundak: ikut lengan sebagian, sisanya diam di dada supaya tidak menembus leher. */
export const bahuW = (s: number, k = 0.55): Wt => [[BN.chest, 1 - k], [s > 0 ? BN.armL : BN.armR, k]];
/** Pelat lengan bawah. Baris jalur gambar = tampak samping (kiri jalur = depan). */
export function bracer(q: Ctx3, s: number, R: Reg, t0: number, t1: number, r: (v: number) => number, half: (v: number) => number, o: { trim?: string; metal?: number; c?: string; tr?: number } = {}) {
  const w = only(s > 0 ? BN.foreL : BN.foreR), at = (v: number, f: number, g = 0): V3 => { const p = armP(q.d, s, lerp(t0, t1, v)), rr = r(v) + g, a = f * Math.min(1.5, half(v) / rr * 1.15); return [p[0] + s * Math.cos(a) * rr, p[1] + Math.cos(a) * rr * 0.12, p[2] + Math.sin(a) * rr]; };
  q.s.grid(10, 12, (i, j) => { const v = j / 12, f = s * (1 - (i / 10) * 2); return { p: at(v, f), uv: R.uv(-f * R.w * 0.48, R.oy + v * R.h) }; }, { c: o.c ?? '#ffffff', w, metal: o.metal }, { back: 1.4 });
  if (o.trim) { const P: V3[] = []; for (let j = 0; j <= 10; j++) P.push(at(j / 10, 1, 0.4)); for (let j = 10; j >= 0; j--) P.push(at(j / 10, -1, 0.4)); q.s.tube(P, 6, () => [o.tr ?? 1.5, o.tr ?? 1.5], { c: o.trim, metal: 0.9, w, line: 0.5 }, { steps: 44, close: true, up: p => [p[0] - s * 40, 0, p[2]] }); }
}
export interface Bot { F: Reg; B: Reg; /** titik di permukaan batang: sisi, sudut (0 = depan), tinggi, jarak keluar */ at: (s: number, a: number, y: number, g?: number) => V3; /** titik di permukaan kaki sepatu: letak ke depan, sudut (0 = atas), jarak keluar */ kaki: Record<number, (z: number, a: number, g?: number) => V3> }
/** Batang sepatu dari gambar (muka & belakang) di atas bentuk kaki berdaging, plus kaki sepatunya. */
export function botSeni(q: Ctx3, id: string, base: string, foot: Partial<Boot> & { c: string }, o: { k?: number; dalam?: [number, number]; z?: number; metal?: number; tepi?: string; /** separuh gambar yang bersih dicerminkan (−1 kiri): muka, belakang */ separuh?: [number, number]; /** kolom yang dipakai di samping (0..1) */ sisi?: number; /** batang mulai lebih rendah (tertutup manset) */ atas?: number; /** bagian di bawah gelang memakai warna kaki sepatu: tinggi di tengah, di pinggir */ tutup?: [number, number] } = {}): Bot {
  // sambungan samping: kolom tepi muka dan belakang dicampur sama rata di kedua gambar, jadi garis sambungnya hilang
  const sambung = (a: string, b: string) => (c: Ctx) => { const [, y, , h] = KOTAK[a]; const u = o.sisi ?? 0.2; for (const m of [1, -1]) for (const [e, k] of [[12.9, 0.2], [13.5, 0.35], [14.1, 0.55], [14.7, 1]]) { const X = m > 0 ? e : -22.5; kolom(c, a, u, X, y, 22.5 - e, h, k); kolom(c, b, u, X, y, 22.5 - e, h, k / 2); } if (o.tutup) { const [t, p] = o.tutup; poly(c, [-23, p + 3, -15, p, 0, t, 15, p, 23, p + 3, 23, 690, -23, 690], foot.lidah ?? foot.c); } };
  const ada = `${id}.bot`, blk = KOTAK[`${id}.botB`] ? `${id}.botB` : ada, kb = FEM.has(id) === q.d.fem ? 1 : q.d.fem ? 0.84 : 1.16, F = kain(q, ada, base, 1.5, undefined, sambung(ada, blk)), B = blk === ada ? F : kain(q, blk, base, 1.3, undefined, sambung(blk, ada)), L = lebar(ada), [y0, y1] = rentang(ada), [df, db] = o.dalam ?? [1.06, 1.14], n = Math.max(6, Math.round((y1 - y0) / 9)), low = Math.min(y1, 664), lift = (foot.heel ?? 0) * 0.6, kaki: Bot['kaki'] = {};
  let kk = 1; const z0 = (y: number) => (o.z ?? -3) + sstep(640, 660, y) * 2, R = (y: number) => { const r = L(clamp((y - y0) / (y1 - y0)))[0] * kb * (o.k ?? 1); return lerp(r, Math.min(r, 12.9 * kk), sstep(630, 656, y)); };
  for (const s of [1, -1]) {
    const P = boot(q, s, { top: y0, c2: foot.c, ...foot, shaft: false }), cx = (y: number) => s * legX(q.d, y); kk = P.k; kaki[s] = P.kaki;
    const ya = y0 + (o.atas ?? 0); q.s.hull(n, 18, t => { const y = lerp(ya, low, t), v = (y - y0) / (low - y0), r = R(y); return { y: y - lift * v, x: cx(y), z: z0(y), rx: r, f: r * df, b: r * db }; }, { c: '#ffffff', w: legW(s, q.d), metal: o.metal }, { uv: (x, y, _a, r, _v, side) => { const u = clamp(((x - cx(y)) / r) * s, -1, 1), h = o.separuh?.[side ? 1 : 0] ?? 0; return (side ? B : F).uv(15.3 * Math.sin((h ? h * Math.abs(u) : u) * 1.25) / 0.949, y); } });
    q.s.hull(1, 18, v => { const r = R(ya); return { y: ya + v * 5, x: cx(ya), z: o.z ?? -3, rx: r * lerp(0.99, 0.55, v), f: r * df * lerp(0.99, 0.55, v), b: r * db * lerp(0.99, 0.55, v) }; }, { c: dark(o.tepi ?? base, 0.62), w: legW(s, q.d), line: 0 });
  }
  return { F, B, kaki, at: (s, a, y, g = 0) => { const r = R(y), c = Math.cos(a); return [s * legX(q.d, y) + Math.sin(a) * (r + g), 700 - (y - lift * clamp((y - y0) / (low - y0))), z0(y) + c * (r * (c >= 0 ? df : db) + g)]; } };
}
/** Pita logam melingkari batang sepatu: naik di depan dan belakang, meruncing turun di kedua sisi seperti di lembar konsep. */
export function gelangBot(q: Ctx3, b: Bot, y: number, dy: number, c: string, th = 1.5) {
  for (const s of [1, -1]) { const P: V3[] = Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * PI * 2, t = 1 - Math.abs(Math.abs(a > PI ? a - PI * 2 : a) - PI / 2) / (PI / 2); return b.at(s, a, y + dy * Math.pow(t, 1.2), 0.5); }); q.s.tube(P, 6, () => [th, th], { c, metal: 0.9, w: legW(s, q.d), line: 0.55 }, { steps: 48, close: true, up: [0, 1, 0] }); }
}
/** Pita logam menyilang punggung kaki: puncaknya di depan (z0), kedua ujungnya mundur ke sisi sol (z1). */
export function punggungBot(q: Ctx3, b: Bot, z0: number, z1: number, c: string, th = 1.4) {
  for (const s of [1, -1]) { const P: V3[] = Array.from({ length: 17 }, (_, i) => { const t = i / 8 - 1; return b.kaki[s](lerp(z0, z1, Math.pow(Math.abs(t), 1.15)), t * 1.72, 0.5); }); q.s.tube(P, 6, () => [th, th], { c, metal: 0.9, w: only(s > 0 ? BN.footL : BN.footR), line: 0.55 }, { steps: 32, up: [0, 0.3, 1] }); }
}
/** Tempelan di permukaan: baris [y, x kiri, x kanan]; z(x, y) = permukaan di bawahnya. */
export function tempel(q: Ctx3, R: Kain | null, rows: number[][], z: (x: number, y: number) => number, o: { x0?: number; c?: string; w?: Sty['w']; metal?: number; nu?: number; nv?: number; back?: number; trim?: string; tr?: number; luar?: number; line?: number } = {}) {
  const T = table(rows), y0 = rows[0][0], y1 = rows[rows.length - 1][0], N = o.nu ?? 6, M = o.nv ?? 10, w = o.w ?? torsoW(q.d), pt = (u: number, v: number, g = 0): V3 => { const y = lerp(y0, y1, v), [a, b] = T(y), x = lerp(a, b, u); return [(o.x0 ?? 0) + x, 700 - y, z((o.x0 ?? 0) + x, y) + g]; };
  q.s.grid(N, M, (i, j) => { const p = pt(i / N, j / M); return { p, uv: R?.uv((p[0] - (o.x0 ?? 0)) * (o.luar ?? 1), 700 - p[1]) }; }, { c: o.c ?? '#ffffff', w, metal: o.metal, line: o.line }, { back: o.back ?? 1.2 });
  if (o.trim) { const P: V3[] = []; for (let i = 0; i <= 8; i++) P.push(pt(0, i / 8, 0.4)); for (let i = 8; i >= 0; i--) P.push(pt(1, i / 8, 0.4)); q.s.tube(P, 6, () => [o.tr ?? 1.4, o.tr ?? 1.4], { c: o.trim, metal: 0.9, w, line: 0.5 }, { steps: 36, close: true, up: [0, 0, 1] }); }
}
/** Permukaan depan badan / rok pada (x, y). */
export const muka = (q: Ctx3, g = 0) => { const T = bodyT(q); return (x: number, y: number) => { const [w, f] = T(y), t = Math.min(0.995, Math.abs(x) / (w + g)); return (f + g) * Math.pow(1 - Math.pow(t, 2.3), 1 / 2.3); }; };
export const punggung = (q: Ctx3, g = 0) => { const T = bodyT(q); return (x: number, y: number) => { const [w, , b] = T(y), t = Math.min(0.995, Math.abs(x) / (w + g)); return -(b + g) * Math.pow(1 - Math.pow(t, 2.1), 1 / 2.1); }; };
type RokPt = { pt: (a: number, v: number, g?: number) => V3 };
export const mukaRok = (rk: RokPt, y0: number, y1: number, g = 1.5) => (x: number, y: number) => { const v = clamp((y - y0) / (y1 - y0)); let a = 0, b = PI / 2; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (rk.pt(m, v)[0] < Math.abs(x)) a = m; else b = m; } return rk.pt(a, v, g)[2]; };
/** Pita/tali pipih di permukaan rok atau badan. */
export function pita(q: Ctx3, P: V3[], w: number, c: string, o: { th?: number; metal?: number; w?: Sty['w']; close?: boolean; line?: number } = {}) { q.s.tube(P, 6, () => [w, o.th ?? 1.1], { c, metal: o.metal, w: o.w ?? torsoW(q.d), line: o.line ?? 0.7 }, { up: p => [p[0], 0, p[2] * 1.2], steps: P.length * 4, close: o.close, n: 3.4 }); }
/** Lingkar sabuk miring di pinggul: tinggi y(a) mengelilingi badan. */
export const lingkar = (q: Ctx3, y: (a: number) => number, g: number, n = 28): V3[] => { const T = bodyT(q); return Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2, Y = y(a), [w, f, b] = T(Y), c = Math.cos(a); return [Math.sin(a) * (w + g), 700 - Y, c * ((c > 0 ? f : b) + g)] as V3; }); };
/** Kotak berujung bundar (kantong, tas pinggang), menghadap arah sudut a. */
export function kantong(q: Ctx3, p: V3, a: number, w: number, h: number, d: number, c: string, wt: Sty['w'], o: { kancing?: string; tutup?: string; hias?: string } = {}) {
  q.s.at(new THREE.Matrix4().makeRotationY(a).setPosition(...p), () => {
    q.s.hull(5, 16, v => { const e = Math.pow(Math.sin(PI * clamp(v, 0.03, 0.97)), 0.22); return { y: 700 - lerp(h, -h, v), rx: w * e * lerp(0.94, 1.04, v), f: d * e, b: d * e, n: 5 }; }, { c, w: wt });
    q.s.hull(4, 16, v => { const e = Math.pow(Math.sin(PI * clamp(v * 0.5 + 0.02)), 0.2); return { y: 700 - lerp(h + 1, h * 0.05, v), rx: w * 1.05 * e, f: (d + 1.2) * e, b: d * 0.9 * e, n: 5 }; }, { c: o.tutup ?? dark(c, 0.22), w: wt }, { push: x => { if (x[2] > 0 && x[1] < h * 0.5) x[1] -= Math.max(0, 1 - Math.abs(x[0]) / w) * h * 0.32; } });
    if (o.kancing) q.s.ball([0, -h * 0.22, d + 1.6], [2.6, 3.4, 1.5], { c: o.kancing, metal: 0.95, w: wt, line: 0.6 }, 10, 6);
    if (o.hias) q.s.plate([[0, h * 0.5], [w * 0.3, h * 0.2], [0, -h * 0.1], [-w * 0.3, h * 0.2]], 1.6, [0, 0, d + 0.8], [1, 0, 0], [0, 1, 0], { c: o.hias, metal: 0.95, w: wt, line: 0.5 }, 0.5);
  });
}
/** Botol ramuan bulat bersinar. */
export function botol(q: Ctx3, p: V3, r: number, c: string, wt: Sty['w']) {
  q.s.ball(p, r, { c, glow: 0.42, w: wt, line: 0.8 }, 14, 10); q.s.ball([p[0], p[1] + r * 0.2, p[2] + r * 0.12], [r * 0.93, r * 0.8, r * 0.93], { c: light(c, 0.55), glow: 0.5, w: wt, line: 0 }, 12, 6);
  q.s.tube([[p[0], p[1] + r * 0.86, p[2]], [p[0], p[1] + r * 1.42, p[2]]], 10, () => [r * 0.36, r * 0.36], { c: light(c, 0.6), w: wt, line: 0.6 }, { steps: 1 }); q.s.tube([[p[0], p[1] + r * 1.38, p[2]], [p[0], p[1] + r * 1.42, p[2]], [p[0], p[1] + r * 1.8, p[2]], [p[0], p[1] + r * 1.84, p[2]]], 8, t => { const e = t < 0.05 || t > 0.95 ? 0.1 : 1; return [r * 0.4 * e, r * 0.4 * e]; }, { c: '#a9764a', w: wt, line: 0.6 }, { steps: 6 });
}
/** Pita V di pergelangan/lutut: cincin separuh yang turun di tengah depan. */
export function vtrim(q: Ctx3, s: number, y: number, dy: number, rx: number, rz: number, c: string, o: { th?: number; z?: number; penuh?: boolean } = {}) {
  const x0 = s * legX(q.d, y), N = 16, A = o.penuh ? PI : 1.9, P: V3[] = Array.from({ length: N + 1 }, (_, i) => { const a = lerp(-A, A, i / N), c1 = Math.max(0, Math.cos(a)); return [x0 + Math.sin(a) * rx, 700 - (y + dy * c1 * c1), (o.z ?? -3) + Math.cos(a) * rz]; }); q.s.tube(P, 6, () => [o.th ?? 1.7, o.th ?? 1.7], { c, metal: 0.9, w: legW(s, q.d), line: 0.55 }, { steps: 32, up: [0, 1, 0] });
}
/** Tali sepatu yang berlanjut menyilang di punggung kaki. */
export function taliKaki(q: Ctx3, b: Bot, z0: number, z1: number, n: number, c: string) {
  for (const s of [1, -1]) for (let i = 0; i < n; i++) for (const m of [1, -1]) { const a = lerp(z0, z1, i / n), e = lerp(z0, z1, (i + 1) / n), P: V3[] = Array.from({ length: 5 }, (_, k) => { const t = k / 4; return b.kaki[s](lerp(a, e, t), m * lerp(0.42, -0.42, t), 0.35); }); q.s.tube(P, 4, () => [0.75, 0.75], { c, w: only(s > 0 ? BN.footL : BN.footR), line: 0.3 }, { steps: 5, up: [0, 0.4, 1] }); }
}
/** Manset lipat di puncak sepatu: terbelah di depan, dua ujungnya meruncing turun, pinggirnya dijahit atau berpita logam. buka = setengah sudut belahan di atas, tengah, bawah. */
export function lipatBot(q: Ctx3, y0: number, y1: number, r0: number, r1: number, c: string, tepi?: string, o: { z?: number; buka?: [number, number, number]; hias?: 'sulur' | 'kancing'; ch?: string } = {}) {
  const [b0, b1, b2] = o.buka ?? [0.44, 0.13, 0.27], A = (v: number) => (v < 0.4 ? lerp(b0, b1, sstep(0, 0.4, v)) : lerp(b1, b2, sstep(0.4, 1, v))), X = (a: number) => (a / PI) * 62, em = o.ch ?? tepi ?? '#c79a55';
  const R = q.at.reg(128, 44, 1.15, -64, 0).pen(x => {
    const turun = x.createLinearGradient(0, 0, 0, 44); turun.addColorStop(0, light(c, 0.26)); turun.addColorStop(0.3, c); turun.addColorStop(0.7, c); turun.addColorStop(1, dark(c, 0.2)); x.fillStyle = turun; x.fillRect(-66, -2, 132, 48);
    for (const m of [1, -1]) {
      const g = x.createLinearGradient(m * 34, 0, m * 60, 0); g.addColorStop(0, rgba(dark(c, 0.5), 0)); g.addColorStop(1, rgba(dark(c, 0.5), 0.42)); x.fillStyle = g; x.fillRect(m > 0 ? 34 : -66, -2, 32, 48); poly(x, [m * 25, 9, m * 30, 8, m * 32, 40, m * 24, 41], rgba(light(c, 0.5), 0.16), true);
      if (!tepi) line(x, [...[0.05, 0.3, 0.55, 0.8].flatMap(v => [m * (X(A(v)) + 2.6), v * 44]), m * (X(b2) + 3), 39, m * 30, 38.6, m * 64, 38.6], 0.8, dark(c, 0.42));
      if (o.hias === 'kancing') { poly(x, [m * 13, 20, m * 19, 19, m * 19.6, 29, m * 13.6, 30], dark(em, 0.45)); poly(x, [m * 14, 21, m * 18.2, 20.2, m * 18.7, 28, m * 14.5, 28.8], em); poly(x, [m * 14.8, 22, m * 16.4, 21.6, m * 16.8, 26, m * 15.2, 26.4], light(em, 0.5)); }
      if (o.hias === 'sulur') for (const [w, k] of [[2, dark(em, 0.6)], [1.1, em]] as [number, string][]) { line(x, [m * 8.5, 38, m * 12, 32, m * 13.2, 25, m * 11.6, 21.4, m * 9.6, 23, m * 10.6, 25.4], w, k); line(x, [m * 10.4, 35.4, m * 17, 34.4, m * 21.6, 31, m * 21.4, 28, m * 19, 28.4, m * 19.4, 30.4], w, k); poly(x, [m * 13.6, 31.6, m * 15.6, 26.4, m * 18.2, 25.4, m * 16.8, 29.4], k); }
    }
  });
  for (const s of [1, -1]) {
    const x0 = s * legX(q.d, y0), w = legW(s, q.d), at = (a: number, v: number, g = 0): V3 => { const d = Math.abs(a), k = Math.cos(a), r = lerp(r0, r1, v) + g; return [x0 + Math.sin(a) * r * 1.03, 700 - lerp(y0 + 4.5 * Math.exp(-((d / 0.55) ** 2)), y1 + 5.5 * Math.exp(-(((d - b2) / 0.42) ** 2)), v), (o.z ?? -3) + k * r * (k < 0 ? 1.24 : 1.1)]; };
    for (const m of [1, -1]) q.s.grid(14, 4, (i, j) => { const v = j / 4, t = i / 14, a = m > 0 ? lerp(A(v), PI, t) : lerp(-PI, -A(v), t); return { p: at(a, v), uv: R.uv(X(clamp(a, -PI, PI)), v * 44) }; }, { c: '#ffffff', w }, { ext: true, back: 1.6 });
    if (tepi) { const P: V3[] = []; for (let i = 0; i <= 5; i++) P.push(at(-A(i / 5), i / 5, 0.5)); for (let i = 1; i < 20; i++) P.push(at(-b2 - (i / 20) * (PI * 2 - b2 * 2) + (i > 10 ? PI * 2 : 0), 1, 0.5)); for (let i = 5; i >= 0; i--) P.push(at(A(i / 5), i / 5, 0.5)); q.s.tube(P, 6, () => [1.3, 1.3], { c: tepi, metal: 0.8, w, line: 0.5 }, { steps: 60, up: p => [p[0] - x0, 0, p[2] + 3] }); }
  }
}
/** Bintang bersudut n (hiasan, bros). */
export const bintang = (n: number, r0: number, r1: number, r2 = r0): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * PI * 2, r = i % 2 ? r1 : (i / 2) % 2 ? r2 : r0; return [Math.sin(a) * r, Math.cos(a) * r] as [number, number]; });
export { clasp };
