import { arm, armP, BN, buckle, hand, leg, legW, only, skirtW, torsoW, type Ctx3 } from './tubuh.ts';
import { collar, necktie, torso, torsoAt, TORSO_F, TORSO_M } from './baju.ts';
import { rantai } from './jubah.ts';
import { stamp } from './karya.ts';
import { dark, fold, light, line, poly, sleeve, tone, trim, trousers, uniBack, type Ctx, type Reg } from './paint.ts';
import { clamp, lerp, mix, sstep, table, type Sty, type V3 } from './sculpt.ts';

const PERAK = '#8d9598', PI = Math.PI;
/** Kain bawah: rok, ekor jas, tunik. Tabel `w` = [y, tambah samping, tambah depan-belakang]; `open` = [y, setengah bukaan depan]. */
export interface Rok { y0: number; y1: number | ((a: number) => number); w: number[][]; open?: number[][]; F?: Reg; B?: Reg; c?: string; cv?: (a: number, v: number) => ReturnType<typeof mix>; trim?: string; tr?: number; hem?: boolean; wt?: Sty['w']; folds?: [number, number]; back?: number; nv?: number; base?: number; metal?: number; side?: number; line?: number; /** pengali lebar (bawaan: 0,82 untuk postur ramping) */ kf?: number; nu?: number }
export function rok(q: Ctx3, o: Rok) {
  const f = q.d.fem, T = f ? TORSO_F : TORSO_M, W = table(o.w), O = o.open ? table(o.open) : null, base = o.base ?? 372, kf = o.kf ?? (f ? 0.82 : 1), nu = o.nu ?? 1, y1 = (a: number) => (typeof o.y1 === 'number' ? o.y1 : o.y1(Math.abs(a) > PI ? PI * 2 - Math.abs(a) : Math.abs(a))), [fn, fa] = o.folds ?? [7, 0.02], nv = q.s.k(o.nv ?? 12, 6);
  const pt = (a: number, v: number, g = 0): V3 => { const y = lerp(o.y0, y1(a), v), [w, fr, b] = T(Math.min(y, base)), [g1, g2] = W(y), c = Math.cos(a), s = Math.sin(a), n = lerp(2.25, 2, v), k = 1 / Math.pow(Math.pow(Math.abs(s), n) + Math.pow(Math.abs(c), n), 1 / n), r = 1 + Math.sin(a * fn + 0.6) * fa * v; return [s * k * (w + g1 * kf + g) * r, 700 - y, c * k * ((c > 0 ? fr : b) + g2 + g) * r]; };
  const edge = (v: number) => { if (!O) return 0; let a = 0, b = o.side ?? 1.5; for (let i = 0; i < 16; i++) { const m = (a + b) / 2, p = pt(m, v); if (p[0] < O(700 - p[1])[0] * kf) a = m; else b = m; } return a; }, wt = o.wt ?? skirtW(q.d, o.y0 + 10, o.y0 + 150, 0.6);
  const st: Sty = { c: o.c ?? '#ffffff', w: wt, metal: o.metal, line: o.line }, part = (n0: number, A: (v: number) => number, B: (v: number) => number, back: boolean, n = q.s.k(n0, 6)) => q.s.grid(n, nv, (i, j) => { const v = j / nv, a = lerp(A(v), B(v), i / n), p = pt(a, v), R = back ? o.B ?? o.F : o.F; return { p, uv: R ? R.uv(back && o.B ? -p[0] : p[0], 700 - p[1]) : undefined, c: o.cv?.(a, v) ?? st.c }; }, st, { back: o.back ?? 1 });
  part(10 * nu, v => edge(v), () => PI / 2, false); part(18 * nu, () => PI / 2, () => PI * 1.5, true); part(10 * nu, () => -PI / 2, v => -edge(v), false);
  if (o.trim) { const P: V3[] = [], e1 = edge(1), N = 10; if (O) for (let i = 0; i <= N; i++) P.push(pt(edge(i / N), i / N, 0.8)); if (o.hem !== false || !O) { const M = 30; for (let i = O ? 1 : 0; i < M; i++) { const a = e1 + ((PI * 2 - 2 * e1) * i) / M; P.push(pt(a > PI ? a - PI * 2 : a, 1, 0.8)); } } const t = o.tr ?? 1.3, go = (Q: V3[], close = false) => q.s.tube(Q, 6, () => [t, t], { c: o.trim, metal: 0.8, w: wt, line: 0.5 }, { steps: Q.length * 2, up: p => [p[0], 0, p[2]], close }); if (O && o.hem !== false) for (let i = N; i >= 0; i--) P.push(pt(-edge(i / N), i / N, 0.8)); go(P, !O); if (O && o.hem === false) { const Q: V3[] = []; for (let i = 0; i <= N; i++) Q.push(pt(-edge(i / N), i / N, 0.8)); go(Q); } }
  return { pt, edge };
}
/** Manset: tabung pendek di sepanjang lengan bawah, dari t0 ke t1. */
export function manset(q: Ctx3, s: number, t0: number, t1: number, r0: number, r1: number, st: Sty, tr?: string, both = false) {
  const k = q.d.fem ? 0.8 : 1, w = only(s > 0 ? BN.foreL : BN.foreR), P = (t: number) => armP(q.d, s, t), N = 4, up = (): V3 => [0, 0, 1];
  q.s.tube(Array.from({ length: N + 1 }, (_, i) => P(lerp(t0, t1, i / N))), 14, t => { const r = lerp(r0, r1, t) * k; return [r, r * 1.05]; }, { ...st, w }, { steps: N, up });
  q.s.tube([P(t1), P(t1 - 0.02)], 14, t => { const r = r1 * k * (t > 0.5 ? 0.7 : 1); return [r, r * 1.05]; }, { ...st, c: dark(String(st.c ?? '#222222'), 0.5), w, line: 0 }, { steps: 1, up });
  if (tr) for (const [t, r] of both ? [[t0, r0], [t1, r1]] : [[t0, r0]]) cincin(q, s, t, r + 0.4, tr, 1.3);
}
export function cincin(q: Ctx3, s: number, t: number, r: number, c: string, th = 1.3, w?: Sty['w']) {
  const k = q.d.fem ? 0.8 : 1, a = armP(q.d, s, t), b = armP(q.d, s, t + 0.02), T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...T), U = [0, 0, 1] as V3, X = [T[1] / l, -T[0] / l, 0] as V3; q.s.tube(Array.from({ length: 12 }, (_, i) => { const g = (i / 12) * PI * 2; return [a[0] + X[0] * Math.sin(g) * r * k, a[1] + X[1] * Math.sin(g) * r * k, a[2] + U[2] * Math.cos(g) * r * k * 1.05] as V3; }), 6, () => [th, th], { c, metal: 0.8, w: w ?? only(t < 0.5 ? (s > 0 ? BN.armL : BN.armR) : s > 0 ? BN.foreL : BN.foreR), line: 0.5 }, { steps: 24, close: true });
}
const lengan = (q: Ctx3, s: number, S: Reg, r: (t: number) => number, o: { from?: number; to?: number } = {}) => { const k = q.d.fem ? 0.8 : 1; arm(q, s, { reg: S, r: t => [r(t) * k, r(t) * k * 1.06], from: o.from ?? -0.05, to: o.to ?? 1.005, steps: 22 }); };
const bahu = (t: number, a: number) => lerp(8, a, Math.sqrt(clamp((t + 0.05) / 0.11)));

// ---------- Mantel Vesperyn (lembar Damien) ----------
export function vesperynCoat(q: Ctx3) {
  const f = q.d.fem, kx = f ? 0.8 : 1, K = '#2d2c31', PK = '#28272c', F = q.at.reg(124, 252, 2.3, -62, 168), B = q.at.reg(124, 252, 0.9, -62, 168), S = q.at.reg(40, 180, 1.2, -20, 0), P = q.at.reg(50, 280, 1.1, -25, 384), E = q.at.reg(204, 224, 1.0, -102, 324);
  F.pen(c => { c.fillStyle = K; c.fillRect(-70, 160, 140, 270); stamp(c, 'damien.depan', -62 * kx, 168, 124 * kx, 252); });
  B.pen(c => { uniBack(c, { skin: '', coat: K, pipe: PERAK, shirt: K, pri: K, acc: K, pants: PK, belt: K }); });
  S.pen(c => sleeve(c, K, null, null)); P.pen(c => { trousers(c, PK); c.fillStyle = PK; c.fillRect(-34, 596, 68, 80); fold(c, [-24, 606, 4, 622, 18, 612, 8, 632, -14, 636], dark(PK, 0.5), 0.6); fold(c, [-20, 636, 6, 650, 20, 640, 14, 660, -20, 660], dark(PK, 0.5), 0.6); });
  E.pen(c => { c.fillStyle = K; c.fillRect(-110, 320, 220, 240); for (const s of [1, -1]) { fold(c, [s * 60, 330, s * 78, 420, s * 98, 540, s * 82, 540, s * 66, 430], '#1c1b20', 0.6); line(c, [s * 46, 332, s * 66, 420, s * 90, 520], 0.9, '#17161a'); } line(c, [0, 330, 0, 560], 1, '#17161a'); stamp(c, 'damien.ekor', -102 * kx, 324, 204 * kx, 224); });
  torso(q, F, B); rok(q, { y0: 322, y1: a => lerp(541, 512, sstep(0.7, 2.4, a)), w: [[322, 1.5, 1], [345, 6, 3], [400, 20, 9], [450, 34, 16], [500, 46, 22], [545, 54, 28]], open: [[322, 34], [345, 40], [400, 56], [450, 66], [500, 74], [545, 80]], F: E, B: E, trim: PERAK, tr: 1.35, wt: skirtW(q.d, 350, 520, 0.62), folds: [8, 0.03] });
  for (const s of [1, -1]) {
    lengan(q, s, S, t => (t < 0.06 ? bahu(t, 18.6) : t < 0.5 ? lerp(18.6, 15.4, sstep(0.06, 0.5, t)) : lerp(15.4, 14, sstep(0.5, 0.85, t))), { to: 0.93 });
    manset(q, s, 0.785, 0.975, 17, 18.4, { c: '#34333a', line: 0.9 }, PERAK); const c0 = armP(q.d, s, 0.86); for (const g of [-1, 1]) rantai(q, [[c0[0] + s * 15 * kx, c0[1] + 8, c0[2] + g * 2], [c0[0] + s * 17.5 * kx, c0[1], c0[2] + g * 7], [c0[0] + s * 18 * kx, c0[1] - 8, c0[2] + g * 1]], PERAK, only(s > 0 ? BN.foreL : BN.foreR), 0.9);
    hand(q, s, s < 0, undefined, '#1f1e23'); leg(q, s, { reg: P, long: true });
  }
  collar(q, '#55545d'); necktie(q, '#1f5442', '#9fb3ad', 224);
}
export { buckle, light, poly, tone, trim, torsoAt, legW, mix, type Ctx };
