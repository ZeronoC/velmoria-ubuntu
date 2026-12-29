import * as THREE from 'three';
import { dark, fold, light, line, poly, rgba, sleeve, tie, tone, trim, trousers, uniBack, uniFront, type Reg } from './paint.ts';
import { clamp, lerp, mix, sstep, table, type V3 } from './sculpt.ts';
import { arm, armP, boot, BN, buckle, hand, leg, legW, only, skirtW, torsoW, type Ctx3 } from './tubuh.ts';

export const GOLD = '#b08d5c';
/** Badan berkemeja/jas pria dan wanita: [y, setengah lebar, depan, belakang]. */
export const TORSO_M = table([[174, 15.5, 16.5, 20], [184, 24, 19, 26], [192, 37, 21, 32], [199, 48, 24, 36], [208, 55, 28, 38.5], [222, 57, 34, 40], [245, 55.5, 38, 39.5], [265, 53.5, 38.4, 38], [285, 50.5, 36.6, 35.5], [303, 48.6, 34.6, 33.5], [320, 48.4, 33.6, 33.5], [340, 49, 33, 36], [362, 49.6, 32, 39.5], [382, 49, 31, 40], [398, 45, 28, 36], [412, 34, 20, 25], [420, 20, 10, 12]]);
export const TORSO_F = table([[176, 11.5, 13, 16], [186, 17, 15, 21], [194, 27, 17, 25], [202, 36, 20, 28.5], [212, 42, 24.5, 30.5], [226, 44, 31, 31], [242, 44.5, 37, 30.5], [256, 43.5, 37.6, 29], [270, 41, 33, 27.5], [288, 37.5, 28.5, 26], [304, 36.2, 26.6, 25.4], [318, 37.2, 26.4, 26.6], [336, 41, 27.4, 31], [356, 44.6, 28, 36], [378, 46, 28, 38.5], [396, 42, 25, 35], [410, 32, 18, 24], [418, 18, 9, 11]]);
const TN = table([[170, 2], [200, 2.15], [230, 2.35], [270, 2.3], [330, 2.2], [420, 2]]);

export interface Kain { uv(x: number, y: number): [number, number] }
export function torso(q: Ctx3, F: Kain, B: Kain, o: { y0?: number; y1?: number; grow?: number; prof?: (y: number) => number[]; line?: number; push?: (p: V3, y: number) => void } = {}) {
  const T = q.d.fem ? TORSO_F : TORSO_M, y0 = o.y0 ?? 174, y1 = o.y1 ?? 420, g = o.grow ?? 0;
  q.s.hull(22, 28, v => { const y = lerp(y0, y1, v), [w, f, b] = T(y), [n] = TN(y), [e, h] = o.prof?.(y) ?? [0, 0]; return { y, rx: w + g + e, f: f + g + (h ?? 0), b: b + g + (h ?? 0), n, nb: 2.1 }; }, { c: '#ffffff', line: o.line }, { w: torsoW(q.d), uv: (x, y, _a, _r, _v, k) => (k ? B.uv(-x, y) : F.uv(x, y)), push: p => o.push?.(p, 700 - p[1]) });
}
export const torsoAt = (q: Ctx3, x: number, y: number, front = true, g = 0): V3 => { const [w, f, b] = (q.d.fem ? TORSO_F : TORSO_M)(y), [n] = front ? TN(y) : [2.1], t = Math.min(0.999, Math.abs(x) / (w + g)), z = Math.pow(1 - Math.pow(t, n), 1 / n); return [x, 700 - y, front ? (f + g) * z : -(b + g) * z]; };

// ---------- Kerah kemeja & dasi ----------
export function collar(q: Ctx3, c: string) {
  const k = q.d.neckR / 14.5, st = { c, w: [[BN.neck, 0.6], [BN.chest, 0.4]] as [number, number][], line: 0.62 }, sh = tone(c, '#7d6d88', 0.5);
  const top = table([[0, 8.6, 178, 18.6], [0.25, 14.8, 172.5, 13], [0.5, 18.6, 168, -1], [0.75, 14.8, 166, -15], [1, 0, 165.5, -21]]), low = table([[0, 18.6, 200, 33], [0.1, 23.6, 191.5, 26], [0.25, 25.6, 185.5, 16], [0.5, 27.4, 181, 0], [0.75, 20, 178.5, -19], [1, 0, 177.5, -27.5]]);
  q.s.grid(32, 4, (i, j) => { const u = 1 - (i / 32) * 2, g = u < 0 ? -1 : 1, e = 1 - Math.abs(u), a = top(e), b = low(e), v = j / 4, o = Math.sin(v * Math.PI) * 1.6; return { p: [g * (lerp(a[0], b[0], v) + o * 0.5) * k, 700 - lerp(a[1], b[1], v), (lerp(a[2], b[2], v) + o * (a[2] > 0 ? 0.6 : -0.6)) * lerp(1, k, 0.7)], c: mix(c, sh, clamp((0.3 - v) * 1.6)) }; }, st, { flip: true, back: 1 });
  q.s.grid(24, 2, (i, j) => { const u = 1 - (i / 24) * 2, g = u < 0 ? -1 : 1, e = 1 - Math.abs(u), a = top(e), v = j / 2; return { p: [g * lerp(a[0] - 0.4, a[0] * 0.92, v) * k, 700 - a[1] - lerp(0.4, 13, v) * (0.4 + 0.6 * e), (a[2] - v * Math.sign(a[2])) * lerp(1, k, 0.7)], c: sh }; }, { ...st, line: 0 }, { back: 0.01 });
}
export function necktie(q: Ctx3, pri: string, acc: string, len = 332) {
  const R = q.at.reg(20, 160, 1.7, -10, 182); R.pen(c => tie(c, pri, acc)); const y0 = 189, w = (y: number) => y < 210 ? lerp(8.2, 4.9, sstep(194, 210, y)) : y < 214 ? 5 : y < len - 14 ? lerp(6, 9.4, (y - 214) / (len - 28 - 200)) : 9.4 * Math.max(0.02, 1 - (y - len + 14) / 14);
  q.s.grid(6, 18, (i, j) => { const y = lerp(y0, len, j / 18), u = i / 3 - 1, x = u * w(y), k = y < 212 ? 3.4 : 1.5, b = torsoAt(q, x * 0.6, Math.max(200, y)); return { p: [x, 700 - y, b[2] + k + (1 - u * u) * (y < 212 ? 3.6 : 1.7) - (y < 200 ? (200 - y) * 0.95 : 0)], uv: R.uv(x, y) }; }, { w: torsoW(q.d), line: 0.75 });
}

// ---------- Seragam akademi ----------
export function uniform(q: Ctx3, crest: string) {
  const f = q.d.fem, t = { coat: '#34302f', pipe: GOLD, shirt: '#efe8e4', skin: q.look.warnaKulit, pri: q.pri, acc: q.acc, pants: '#302b2b', belt: '#5c4030' }, W = f ? 104 : 124;
  const F = q.at.reg(W, 246, 2.35, -W / 2, 174), B = q.at.reg(W, 246, 1.15, -W / 2, 174), S = q.at.reg(40, 180, 1.5, -20, 0), P = q.at.reg(50, 206, 1.35, -25, 384), J = q.at.reg(400, 108, 1.15, -200, 296);
  F.pen(c => uniFront(c, t, crest, f)); B.pen(c => uniBack(c, t)); S.pen(c => sleeve(c, t.coat, t.pipe, t.shirt)); P.pen(c => trousers(c, t.pants));
  torso(q, F, B);
  // bagian bawah blazer: melebar, terbuka di depan, ujung depan lebih panjang
  const T = f ? TORSO_F : TORSO_M, wide = table([[296, 1.4, 0], [320, 3.4, 1], [345, 8, 4], [370, 13.5, 8], [398, 19.5, 11]]), open = table([[296, 23], [320, 24.6], [340, 27.4], [360, 31.4], [380, 36], [390, 41], [398, 50]]), kf = f ? 0.84 : 1;
  const hem = (a: number) => lerp(397, 378, sstep(0.5, 2.6, Math.abs(a))), pt = (a: number, v: number, g = 0): V3 => { const y = lerp(296, hem(a), v), [w, fr, b] = T(Math.min(y, 372)), [g1, g2] = wide(y), c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(Math.pow(Math.abs(s), 2.2) + Math.pow(Math.abs(c), 2.2), 1 / 2.2), r = 1 + Math.sin(a * 7) * 0.018 * v; return [s * k * (w + g1 * (f ? 0.9 : 1) + g) * r, 700 - y, c * k * ((c > 0 ? fr : b) + g2 + 1 + g) * r]; };
  const edge = (v: number) => { let a = 0, b = 1.4; for (let i = 0; i < 18; i++) { const m = (a + b) / 2, p = pt(m, v); if (p[0] < open(700 - p[1])[0] * kf) a = m; else b = m; } return a; };
  J.pen(c => { c.fillStyle = t.coat; c.fillRect(-210, 290, 420, 130); for (const s of [1, -1]) { fold(c, [s * 60, 296, s * 78, 296, s * 104, 404, s * 72, 404], dark(t.coat, 0.5), 0.55); fold(c, [s * 122, 296, s * 134, 296, s * 158, 404, s * 128, 404], dark(t.coat, 0.5), 0.5); poly(c, [s * 44, 332, s * 67, 327, s * 68, 338, s * 47, 344], tone(t.coat, '#ffffff', 0.04)); trim(c, [s * 44, 332, s * 47, 344, s * 68, 338], 1.9, t.pipe); line(c, [s * 43.6, 331.4, s * 67, 326.6], 1, dark(t.coat, 0.8)); } line(c, [0, 296, 0, 404], 1, dark(t.coat, 0.8)); });
  const wt = skirtW(q.d, 330, 440, 0.55);
  q.s.grid(34, 9, (i, j) => { const v = j / 9, e = edge(v), a = lerp(e, Math.PI * 2 - e, i / 34), a2 = a > Math.PI ? a - Math.PI * 2 : a, p = pt(a2, v); return { p, uv: J.uv(a > Math.PI ? -(Math.PI * 2 - a) * 57 : a * 57, 700 - p[1]) }; }, { w: wt }, { back: 1.4 });
  const P1: V3[] = []; for (let i = 0; i <= 10; i++) P1.push(pt(edge(i / 10), i / 10, 1)); const e1 = edge(1); for (let i = 1; i <= 26; i++) P1.push(pt(e1 + ((Math.PI * 2 - 2 * e1) * i) / 27 - (e1 + ((Math.PI * 2 - 2 * e1) * i) / 27 > Math.PI ? Math.PI * 2 : 0), 1, 1)); for (let i = 10; i >= 0; i--) P1.push(pt(-edge(i / 10), i / 10, 1));
  q.s.tube(P1, 6, () => [1.25, 1.25], { c: t.pipe, metal: 0.75, w: wt, line: 0.55 }, { steps: 70, up: p => [p[0], 0, p[2]] });
  for (const v of [0.035, 0.37]) { const p = pt(-edge(v) - 0.1, v, 1.2); q.s.ball(p, [2.4, 3.4, 1.6], { c: t.pipe, metal: 0.9, w: wt, line: 0.6 }, 8, 6); }
  buckle(q, [0, 700 - 344.6, torsoAt(q, 0, 344)[2] + 1.6], 9.5, 7, GOLD, torsoW(q.d));
  for (const s of [1, -1]) {
    const k = f ? 0.8 : 1; arm(q, s, { reg: S, r: tt => { const r = tt < 0.06 ? lerp(8, 18.6, Math.sqrt(clamp((tt + 0.05) / 0.11))) : tt < 0.5 ? lerp(18.6, 15.6, sstep(0.06, 0.5, tt)) : tt < 0.8 ? lerp(15.6, 14.8, sstep(0.5, 0.8, tt)) : tt < 0.97 ? 16.2 : 12.4; return [r * k, r * k * 1.06]; }, from: -0.05, to: 1.005, steps: 24 });
    hand(q, s, s < 0); leg(q, s, { reg: P });
  }
  collar(q, t.shirt); necktie(q, t.pri, light(t.acc, 0.05), f ? 326 : 332);
}

// ---------- Sepatu ----------
export function boots(q: Ctx3, id: string) {
  for (const s of [1, -1]) {
    const c = '#503a2f', { x0, k } = boot(q, s, { top: 584, c, c2: '#735643' }), w = legW(s, q.d), ft = only(s > 0 ? BN.footL : BN.footR);
    // manset lipat dengan belahan di sisi luar
    q.s.grid(28, 4, (i, j) => { const a = (i / 28) * Math.PI * 2, v = j / 4, o = Math.sin(a) * s, notch = Math.exp(-(((a - (s > 0 ? 0.55 : Math.PI * 2 - 0.55)) / 0.16) ** 2)), y = lerp(577, 601 + 3.5 * Math.cos(a * 2) - notch * 17, v), r = lerp(21, 23.6 + o * 0.8, v) * k; return { p: [x0 - s * 1.2 + Math.sin(a) * r, 700 - y, -2.5 + Math.cos(a) * r * 1.08], c: mix(c, v > 0.8 ? '#a5835f' : '#4c352a', v > 0.8 ? 0.5 : 0.35 * (1 - v)) }; }, { c, w }, { ext: true, back: 1.6 });
    q.s.tube([[x0 - 14.4 * k, 20, 2], [x0 - 12.4 * k, 38, 13], [x0, 46.5, 20], [x0 + 12.4 * k, 38, 13], [x0 + 14.4 * k, 20, 2]], 6, () => [3.3, 1.2], { c: '#7b5a45', w: ft, line: 0.7 }, { up: p => [p[0] - x0, 20, p[2] - 4], steps: 14, n: 3 });
    buckle(q, [x0 + s * 15 * k, 31, 9], 4, 3.4, GOLD, ft, [-0.1 * s, 0.75, 0.75], [0.1 * s, 0.75, -0.75]); buckle(q, [x0 + s * 22.6 * k, 700 - 592, -5], 4.4, 4.6, GOLD, w, [0, 0, 1], [0, 1, 0]);
  }
  void id; void rgba; void armP; void THREE;
}
