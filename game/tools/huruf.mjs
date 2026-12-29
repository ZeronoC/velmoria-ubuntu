/**
 * Pembuat huruf Velmoria: node tools/huruf.mjs  ->  public/huruf/*.woff + src/logo.ts
 *
 * Velmoria Kapital (judul) dan Velmoria Teks (isi, tipis & tebal), digambar dari nol dengan alat yang sama.
 *
 * Kapital Romawi gaya prasasti, seperti judul di lembar kustomisasi: proporsi klasik (O bundar, E/S sempit),
 * batang tebal-tipis, kait berbentuk baji seperti pahatan. Huruf kecil = kapital kecil (tebal batangnya
 * disetel ulang, bukan sekadar diperkecil). Setiap goresan punya garis tengah, jadi logo bisa dibelah
 * jadi sisi terang dan gelap persis seperti ikon-ikonnya.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

let H = 700, S = 98, T = 45, F = 40, L = 120, K = 1, Z = 1; // tinggi, batang tebal, tipis, panjang kait, lengkung kait, skala lebar, besar baji
const pakai = (p, f) => { const o = [H, S, T, F, L, K, Z]; [H, S, T, F, L, K, Z] = p; try { return f(); } finally { [H, S, T, F, L, K, Z] = o; } };
const kecil = f => pakai([560, 92, 44, 34, 98, .82, 1], f);
const mix = (a, b, t) => a + (b - a) * t, luas = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
/** Titik kontur [x, y, padaKurva]. Kontur isi searah jarum jam, lubang sebaliknya. */
const isi = c => ({ c: luas(c) > 0 ? [...c].reverse() : c }), lubang = c => ({ c: luas(c) < 0 ? [...c].reverse() : c });
const terang = (nx, ny) => -nx * .74 + ny * .67 > 0;

/** Batang (tegak atau miring) dari (x0,y0) ke (x1,y1), dipotong mendatar; kb/ka = panjang kait bawah/atas [kiri, kanan]. */
function batang(x0, y0, x1, y1, w = S, kb = [F, F], ka = [F, F], la = L) {
  const h = y1 - y0, m = y => mix(x0, x1, (y - y0) / h), e = (s, k, y, a, l = Math.min(a ? L : la, h * .45)) => (a ? [[m(y0) + s * (w / 2 + k), y0, 1], [m(y0 + l * .2) + s * w / 2, y0 + l * .2, 0], [m(y0 + l) + s * w / 2, y0 + l, 1]] : [[m(y1 - l) + s * w / 2, y1 - l, 1], [m(y1 - l * .2) + s * w / 2, y1 - l * .2, 0], [m(y1) + s * (w / 2 + k), y1, 1]]);
  const kiri = [...e(-1, kb[0], 0, 1), ...e(-1, ka[0], 0, 0)], kanan = [...e(1, kb[1], 0, 1), ...e(1, ka[1], 0, 0)];
  const lurus = q => { const o = []; for (let i = 0; i < q.length; i++) if (q[i][2]) o.push(q[i]); else for (let j = 1; j < 6; j++) { const t = j / 6, a = q[i - 1], b = q[i], c = q[i + 1]; o.push([(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]]); } return o; };
  return { ...isi([...kiri, ...kanan.reverse()]), g: [[x0, y0], [x1, y1], ...lurus(kanan)] };
}
/** Lengan mendatar dari x0 (menempel) ke x1 (ujung bebas). at/bw = tinggi baji ke atas/bawah di ujung, miring = geser potongan ujungnya. */
function lengan(x0, x1, y0, y1, at, bw, miring = 0, l = L * 1.05) {
  at *= Z; bw *= Z; miring *= Z; const d = Math.sign(x1 - x0), a = x1 - d * l, p = x1 - d * l * .22, q = [[x0, y1, 1], ...(at ? [[a, y1, 1], [p, y1, 0], [x1 + miring, y1 + at, 1]] : [[x1 + miring, y1, 1]]), ...(bw ? [[x1 - miring, y0 - bw, 1], [p, y0, 0], [a, y0, 1]] : [[x1 - miring, y0, 1]]), [x0, y0, 1]], m = (y0 + y1) / 2;
  return { ...isi(q), g: [[x0, m], [x1, m], ...(bw ? [[x1 - miring, y0 - bw], [mix(x1, a, .3), y0 - bw * .34], [mix(x1, a, .6), y0 - bw * .06], [a, y0]] : [[x1 - miring, y0]]), [x0, y0]] };
}
/** Goresan bebas: ruas {f: u→[x,y], a: u→tebal kiri, b: u→tebal kanan, n}. Tepinya dijadikan kurva kuadrat lewat perpotongan garis singgung. */
function gurat(ruas) {
  const E = 1e-3, sisi = s => ruas.map(r => { const at = u => { const p = r.f(u), q0 = r.f(Math.max(0, u - E)), q1 = r.f(Math.min(1, u + E)), dx = q1[0] - q0[0], dy = q1[1] - q0[1], g = Math.hypot(dx, dy) || 1, w = s * (s > 0 ? r.a(u) : r.b(u)); return [p[0] - (dy / g) * w, p[1] + (dx / g) * w]; }, o = []; for (let i = 0; i <= r.n; i++) { const u = i / r.n, p = at(u), a = at(Math.max(0, u - .004)), b = at(Math.min(1, u + .004)); o.push([p, [b[0] - a[0], b[1] - a[1]]]); } return o; });
  const kurva = q => { const o = []; for (const r of q) r.forEach(([p, t], i) => { if (i) { const [a, d] = r[i - 1], c = d[0] * t[1] - d[1] * t[0], n = Math.hypot(...d) * Math.hypot(...t); if (Math.abs(c) > n * .004) { const k = ((p[0] - a[0]) * t[1] - (p[1] - a[1]) * t[0]) / c, x = [a[0] + d[0] * k, a[1] + d[1] * k]; if (k > 0 && Math.hypot(x[0] - a[0], x[1] - a[1]) < Math.hypot(p[0] - a[0], p[1] - a[1]) * 1.6) o.push([...x, 0]); } } const z = o.at(-1); if (!z || !z[2] || Math.hypot(z[0] - p[0], z[1] - p[1]) > .6) o.push([...p, 1]); }); return o; };
  const g = []; let run = null; for (const r of ruas) for (let i = 0; i < r.n * 3; i++) { const u = i / (r.n * 3), v = (i + 1) / (r.n * 3), P = w => { const p = r.f(w), a = r.f(Math.max(0, w - E)), b = r.f(Math.min(1, w + E)), dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1, N = [-dy / q, dx / q], A = [p[0] + N[0] * r.a(w), p[1] + N[1] * r.a(w)], B = [p[0] - N[0] * r.b(w), p[1] - N[1] * r.b(w)]; return { N, A, B, M: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2] }; }, a = P(u), b = P(v), s = terang(...a.N) ? 'B' : 'A'; if (!run || run.s !== s) { run = { s, m: [a.M], e: [a[s]] }; g.push(run); } run.m.push(b.M); run.e.push(b[s]); }
  return { ...isi([...kurva(sisi(1)), ...kurva(sisi(-1)).reverse()]), gs: g.map(r => [...r.m, ...r.e.reverse()]) };
}
const lurus = (x0, y0, x1, y1, a, b = 0, n = 1) => ({ f: u => [mix(x0, x1, u), mix(y0, y1, u)], a: typeof a === 'function' ? a : () => a, b: typeof b === 'function' ? b : () => b, n });
const busur = (cx, cy, rx, ry, d0, d1, a, b = () => 0, n = 0) => ({ f: u => { const g = (mix(d0, d1, u) * Math.PI) / 180; return [cx + Math.cos(g) * rx, cy + Math.sin(g) * ry]; }, a, b, n: n || Math.max(2, Math.ceil(Math.abs(d1 - d0) / 24)) });
const jala = (p, w, n = 3) => p.slice(0, -1).map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], g = u => (i + u) / (p.length - 1); return { f: u => [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3)), a: u => w(g(u)) / 2, b: u => w(g(u)) / 2, n }; });
/** Cincin O: tebal di kiri-kanan, tipis di atas-bawah, sumbunya sedikit miring seperti goresan pena lebar. */
function cincin(cx, cy, rx, ry, tb, tp, miring = 13) {
  const irx = rx - tb, iry = ry - tp, r = (miring * Math.PI) / 180, el = (a, b, m) => { const o = [], n = 10; for (let i = 0; i < n; i++) { const g = (i / n) * 2 * Math.PI, d = Math.PI / n, P = (t, k = 1) => { const x = Math.cos(t) * a * k, y = Math.sin(t) * b * k; return [cx + x * Math.cos(m) - y * Math.sin(m), cy + x * Math.sin(m) + y * Math.cos(m)]; }; o.push([...P(g), 1], [...P(g + d, 1 / Math.cos(d)), 0]); } return o; };
  const g = [], tepi = (a, b, m, t) => { const x = Math.cos(t) * a, y = Math.sin(t) * b; return [cx + x * Math.cos(m) - y * Math.sin(m), cy + x * Math.sin(m) + y * Math.cos(m)]; }; for (const [a0, luar] of [[-43, 1], [137, 0]]) { const m = [], e = []; for (let i = 0; i <= 30; i++) { const t = ((a0 - (luar ? 0 : 0) + (i / 30) * 180) * Math.PI) / 180, A = tepi(rx, ry, 0, t), B = tepi(irx, iry, r, t); m.push([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]); e.push(luar ? A : B); } g.push([...m, ...e.reverse()]); }
  return [{ ...isi(el(rx, ry, 0)), gs: g }, lubang(el(irx, iry, r))];
}
/** Perut D/P/R/B: menempel di batang, dari ya ke yb, sisi kanan di x1. */
const perut = (x0, x1, ya, yb, tb = S, tp = T) => { const ry = (ya - yb) / 2, rx = Math.min(x1 - x0 - 10, ry * 1.04), cx = x1 - rx, w = u => tp + (tb - tp) * Math.sin(u * Math.PI) ** 1.7; return gurat([lurus(x0, ya, cx, ya, 0, tp), busur(cx, (ya + yb) / 2, rx, ry, 90, -90, () => 0, w), lurus(cx, yb, x0, yb, 0, tp)]); };
const wajik = (x, y, r) => ({ ...isi([[x, y - r, 1], [x - r * .86, y, 1], [x, y + r, 1], [x + r * .86, y, 1]]), g: [[x, y + r], [x + r * .86, y], [x, y - r]] });

// ----- Gambar tiap huruf: [lebar maju, bentuk...] -----
const X = v => v * K, a0 = () => X(28) + F + S / 2; // pusat batang kiri
const HURUF = {
  A: () => [X(676), batang(X(36), 0, X(334), H * 1.02, T, [F * .95, F * .8], [0, 0]), batang(X(626), 0, X(334) + 8, H * 1.02, S, [F * .8, F * .95], [0, -S * .42], 46), lengan(X(150), X(520), H * .3, H * .3 + T * .95, 0, 0)],
  B: () => { const a = a0(); return [X(536), batang(a, 0, a, H, S, [F, 0], [F, 0]), perut(a, X(436), H, H * .53, S * .92), perut(a, X(496), H * .53 + T, 0)]; },
  C: () => { const cx = X(376), rx = X(346), ry = H / 2 + 11, c = (u0, e, d = u => u) => u => T + (S - T) * Math.abs(Math.cos((mix(48, 316, u) - 8) * Math.PI / 180)) ** 1.7 + e * Math.max(0, 1 - u / .13) ** 2 + Z * H * .075 * Math.max(0, 1 - (1 - u) / .1) ** 2; return [X(676), gurat([busur(cx, H / 2, rx, ry, 48, 316, c(0, Z * H * .14))])]; },
  D: () => { const a = a0(); return [X(740), batang(a, 0, a, H, S, [F, 0], [F, 0]), perut(a, X(704), H, 0)]; },
  E: () => { const a = a0(); return [X(500), batang(a, 0, a, H, S, [F, 0], [F, 0]), lengan(a, X(436), H - T, H, 0, H * .135, X(6)), lengan(a, X(372), H * .52, H * .52 + T * .92, H * .062, H * .062, 0, L * .7), lengan(a, X(466), 0, T, H * .155, 0, X(16))]; },
  F: () => { const a = a0(); return [X(470), batang(a, 0, a, H, S, [F, F], [F, 0]), lengan(a, X(436), H - T, H, 0, H * .15, X(6)), lengan(a, X(376), H * .49, H * .49 + T * .92, H * .062, H * .062, 0, L * .7)]; },
  G: () => { const cx = X(376), rx = X(346), ry = H / 2 + 11, c = u => T + (S - T) * Math.abs(Math.cos((mix(48, 322, u) - 8) * Math.PI / 180)) ** 1.7 + Z * H * .14 * Math.max(0, 1 - u / .13) ** 2, b = X(620); return [X(744), gurat([busur(cx, H / 2, rx, ry, 48, 322, c)]), batang(b, H * .055, b, H * .43, S, [0, -S * .2], [F, F])]; },
  H: () => { const a = a0(), b = X(560) + S / 2; return [b + a, batang(a, 0, a, H), batang(b, 0, b, H), lengan(a, b, H * .505, H * .505 + T, 0, 0)]; },
  I: () => { const a = a0(); return [a * 2, batang(a, 0, a, H)]; },
  J: () => { const a = X(150) + S / 2; return [a + X(28) + F + S / 2, batang(a, H * .1, a, H, S, [0, 0]), gurat(jala([[a, H * .13], [a - S * .06, 0], [a - S * .5, -H * .1], [a - S * 1.25, -H * .165], [a - S * 2, -H * .165]], u => mix(S, T * .5, Math.min(1, u * 1.15))))]; },
  K: () => { const a = a0(); return [X(668), batang(a, 0, a, H), batang(X(196), H * .43, X(520), H, T, [0, 0], [F * .7, F]), batang(X(606), 0, X(270), H * .565, S * 1.12, [F * .5, F * 1.1], [-S * .5, 0])]; },
  L: () => { const a = a0(); return [X(480), batang(a, 0, a, H, S, [F, 0], [F, F]), lengan(a, X(454), 0, T, H * .17, 0, X(18))]; },
  M: () => [X(880), batang(X(74), 0, X(158), H, T, [F * .95, F * .8], [F * .7, 0]), batang(X(434), -H * .016, X(164), H, S, [-S * .4, 0], [F * .4, 0]), batang(X(434), -H * .016, X(704), H, T, [0, 0], [0, 0]), batang(X(800), 0, X(720), H, S, [F * .9, F], [0, F * .7])],
  N: () => [X(734), batang(X(98), 0, X(98), H, T, [F, F], [F, 0]), batang(X(626), -H * .016, X(116), H, S * 1.1, [-S * .55, 0], [F * .75, 0]), batang(X(636), 0, X(636), H, T, [0, 0], [F, F])],
  O: () => [X(756), ...cincin(X(378), H / 2, X(350), H / 2 + 12, S * 1.02, T * .98)],
  P: () => { const a = a0(); return [X(516), batang(a, 0, a, H, S, [F, F], [F, 0]), perut(a, X(482), H, H * .445)]; },
  Q: () => [X(756), ...cincin(X(378), H / 2, X(350), H / 2 + 12, S * 1.02, T * .98), gurat(jala([[X(330), H * .035], [X(470), -H * .02], [X(600), -H * .13], [X(800), -H * .17]], u => mix(T, S * .9, Math.sin(Math.min(1, u * 1.25) * Math.PI) ** .8) * (1 - u * .55)))],
  R: () => { const a = a0(); return [X(600), batang(a, 0, a, H, S, [F, F], [F, 0]), perut(a, X(458), H, H * .485, S * .96), batang(X(566), 0, X(292), H * .52, S * 1.08, [F * .4, F * 1.25], [0, 0])]; },
  S: () => { const p = [[404, 566], [352, 652], [252, 690], [146, 664], [92, 574], [122, 470], [232, 384], [346, 300], [398, 194], [360, 78], [248, 10], [134, 34], [56, 142]].map(([x, y]) => [X(x), (y / 700) * H]); return [X(470), gurat(jala(p, u => T * .95 + (S * 1.14 - T * .95) * Math.exp(-(((u - .5) / .17) ** 2)) + Z * H * .115 * Math.max(0, 1 - u / .11) ** 2 + Z * H * .125 * Math.max(0, 1 - (1 - u) / .11) ** 2, 2))]; },
  T: () => { const a = X(304); return [X(608), batang(a, 0, a, H - T * .5, S, [F, F], [0, 0]), lengan(a, X(574), H - T, H, 0, H * .15, X(8)), lengan(a, X(34), H - T, H, 0, H * .15, -X(8))]; },
  U: () => { const a = a0(), b = X(596), r = (b - a) / 2, y = H * .33; return [b + X(28) + F + T / 2, batang(a, y, a, H, S, [0, 0]), batang(b, y, b, H, T * 1.1, [0, 0]), gurat([busur((a + b) / 2, y, r, y + 12 - T * .5, 180, 360, u => mix(S, T * 1.1, Math.min(1, u * 1.35) ** .9) / 2, u => mix(S, T * 1.1, Math.min(1, u * 1.35) ** .9) / 2)])]; },
  V: () => [X(672), batang(X(340), -H * .018, X(58), H, S, [-S * .46, 0], [F * .95, F * .8]), batang(X(334), -H * .018, X(626), H, T, [0, 0], [F * .8, F * .95])],
  W: () => [X(980), batang(X(300), -H * .018, X(56), H, S, [-S * .46, 0], [F * .95, F * .8]), batang(X(296), -H * .018, X(500), H, T, [0, 0], [0, 0]), batang(X(706), -H * .018, X(490), H, S, [-S * .46, 0], [F * .5, -S * .2]), batang(X(700), -H * .018, X(934), H, T, [0, 0], [F * .8, F * .95])],
  X: () => [X(660), batang(X(588), 0, X(74), H, S * 1.08, [F * .8, F], [F, F * .8]), batang(X(64), 0, X(574), H, T, [F, F * .8], [F * .8, F])],
  Y: () => { const a = X(318); return [X(636), batang(a, 0, a, H * .5, S, [F, F], [0, 0]), batang(a, H * .4, X(58), H, S, [0, 0], [F * .95, F * .8]), batang(a + S * .22, H * .4, X(590), H, T, [0, 0], [F * .8, F * .95])]; },
  Z: () => [X(618), lengan(X(300), X(48), H - T, H, 0, H * .14, -X(6)), lengan(X(200), X(546), H - T, H, 0, 0), batang(X(92), 0, X(510), H, S * 1.12, [0, 0], [0, 0]), lengan(X(60), X(584), 0, T, H * .165, 0, X(16))],
  0: () => [X(520), ...cincin(X(260), H / 2, X(224), H / 2 + 10, S, T, 8)],
  1: () => { const a = X(196); return [X(350), batang(a, 0, a, H, S, [F, F], [0, 0]), gurat(jala([[a - S * .1, H * .985], [a - S * .9, H * .86], [a - S * 1.55, H * .82]], u => mix(S * .5, T * .5, u)))]; },
  2: () => [X(500), gurat(jala([[70, 520], [112, 638], [222, 688], [348, 640], [396, 520], [350, 380], [220, 208], [74, 26]].map(([x, y]) => [X(x), (y / 700) * H]), u => T * .9 + (S - T * .9) * Math.exp(-(((u - .56) / .2) ** 2)) + Z * H * .06 * Math.max(0, 1 - u / .14) ** 2, 2)), lengan(X(52), X(462), 0, T * 1.05, H * .15, 0, X(12))],
  3: () => [X(478), gurat(jala([[74, 590], [152, 672], [250, 688], [352, 630], [362, 508], [292, 408], [176, 372]].map(([x, y]) => [X(x), (y / 700) * H]), u => T * .85 + (S * .95 - T * .85) * Math.exp(-(((u - .6) / .18) ** 2)) + Z * H * .06 * Math.max(0, 1 - u / .14) ** 2, 2)), gurat(jala([[176, 372], [306, 370], [402, 296], [414, 170], [336, 46], [208, 8], [96, 30], [44, 104]].map(([x, y]) => [X(x), (y / 700) * H]), u => T * .85 + (S - T * .85) * Math.exp(-(((u - .4) / .2) ** 2)) + Z * H * .06 * Math.max(0, 1 - (1 - u) / .14) ** 2, 2))],
  4: () => [X(530), batang(X(66), H * .25, X(352), H, T, [0, 0], [0, 0]), batang(X(372), 0, X(372), H, S, [F, F], [S * .1, 0]), lengan(X(34), X(494), H * .235, H * .235 + T * 1.05, H * .05, 0, 0, L * .6)],
  5: () => [X(488), batang(X(98), H * .5, X(128), H - T * .1, T, [0, 0], [0, 0]), lengan(X(128) - T / 2, X(406), H - T * 1.2, H, 0, 0), gurat(jala([[98, 366], [196, 428], [318, 404], [410, 300], [412, 168], [328, 44], [198, 8], [90, 32], [42, 108]].map(([x, y]) => [X(x), (y / 700) * H]), u => T * .85 + (S - T * .85) * Math.exp(-(((u - .44) / .19) ** 2)) + Z * H * .06 * Math.max(0, 1 - (1 - u) / .13) ** 2, 2))],
  6: () => [X(510), gurat(jala([[420, 680], [282, 610], [160, 462], [96, 300], [82, 200]].map(([x, y]) => [X(x), (y / 700) * H]), u => mix(T * .5, S * 1.02, Math.min(1, u * 1.1)))), ...cincin(X(260), H * .29, X(220), H * .305, S, T, 10)],
  7: () => [X(470), lengan(X(300), X(44), H - T * 1.3, H, 0, H * .12, -X(6)), lengan(X(200), X(438), H - T * 1.3, H, 0, 0), batang(X(158), 0, X(396), H, S * 1.04, [0, 0], [-S * .3, 0])],
  8: () => [X(500), ...cincin(X(250), H * .735, X(178), H * .279, S * .88, T, 16), ...cincin(X(250), H * .272, X(212), H * .287, S * .98, T, 16)],
  9: () => [X(510), gurat(jala([[90, 20], [228, 90], [350, 238], [414, 400], [428, 500]].map(([x, y]) => [X(x), (y / 700) * H]), u => mix(T * .5, S * 1.02, Math.min(1, u * 1.1)))), ...cincin(X(250), H * .71, X(220), H * .305, S, T, 10)],
  '.': () => [X(210), wajik(X(105), 50, 62)], ',': () => [X(210), wajik(X(105), 50, 62), gurat(jala([[X(118), 40], [X(112), -50], [X(62), -120]], u => mix(46, 6, u)))], ':': () => [X(230), wajik(X(115), 90, 62), wajik(X(115), H * .62, 62)], ';': () => [X(230), wajik(X(115), H * .62, 62), wajik(X(115), 50, 62), gurat(jala([[X(128), 40], [X(122), -50], [X(72), -120]], u => mix(46, 6, u)))],
  '-': () => [X(330), gurat([lurus(X(46), H * .37, X(284), H * .37, u => 8 + 22 * Math.sin(u * Math.PI), u => 8 + 22 * Math.sin(u * Math.PI), 6)])], '–': () => [X(560), gurat([lurus(X(40), H * .37, X(520), H * .37, u => 6 + 20 * Math.sin(u * Math.PI), u => 6 + 20 * Math.sin(u * Math.PI), 6)])],
  '+': () => [X(520), lengan(X(260), X(460), H * .43, H * .43 + T, 14, 14, 0, L), lengan(X(260), X(60), H * .43, H * .43 + T, 14, 14, 0, L), batang(X(260), H * .43 + T / 2 - X(200), X(260), H * .43 + T / 2 + X(200), T, [14, 14], [14, 14])], '×': () => [X(500), batang(X(70), H * .2, X(430), H * .72, T * 1.4, [8, 8], [8, 8]), batang(X(430), H * .2, X(70), H * .72, T * 1.4, [8, 8], [8, 8])],
  '/': () => [X(400), batang(X(50), -H * .06, X(350), H * 1.06, T, [0, 0], [0, 0])], '%': () => [X(700), batang(X(170), 0, X(530), H, T, [0, 0], [0, 0]), ...cincin(X(160), H * .76, X(120), H * .24, S * .6, T * .8), ...cincin(X(540), H * .24, X(120), H * .24, S * .6, T * .8)],
  "'": () => [X(170), batang(X(85), H * .68, X(85), H, 26, [-10, -10], [22, 22])], '’': () => [X(170), batang(X(76), H * .68, X(92), H, 26, [-10, -10], [22, 22])],
  '!': () => [X(240), batang(X(120), H * .27, X(120), H, S * .6, [-S * .2, -S * .2], [S * .24, S * .24]), wajik(X(120), 56, 64)], '?': () => [X(430), gurat(jala([[60, 552], [112, 654], [220, 690], [334, 636], [362, 514], [296, 396], [214, 306], [206, 196]].map(([x, y]) => [X(x), (y / 700) * H]), u => T * .9 + (S - T * .9) * Math.exp(-(((u - .55) / .2) ** 2)) + Z * H * .06 * Math.max(0, 1 - u / .14) ** 2, 2)), wajik(X(206), 56, 64)],
  '(': () => [X(290), gurat(jala([[232, 770], [120, 610], [80, 350], [120, 90], [232, -70]].map(([x, y]) => [X(x), (y / 700) * H]), u => mix(T * .4, S * .7, Math.sin(u * Math.PI))))], ')': () => [X(290), gurat(jala([[58, 770], [170, 610], [210, 350], [170, 90], [58, -70]].map(([x, y]) => [X(x), (y / 700) * H]), u => mix(T * .4, S * .7, Math.sin(u * Math.PI))))],
};
// ----- Velmoria Teks: sans humanis, ujung batangnya melebar tipis, titik i berupa wajik -----
const TEKS = (tebal) => {
  const s = tebal ? 122 : 84, t = tebal ? 84 : 62, x = 486, asc = 730, des = -212, f = tebal ? 7 : 6, w = tebal ? 1.05 : 1, a = 64 + s / 2, W = v => v * w, st = (cx, y0, y1, kb = [f, f], ka = [f, f]) => batang(cx, y0, cx, y1, s, kb, ka), dot = (cx, y = x + 158) => wajik(cx, y, s * .74);
  const lk = (p, q, top = x) => { const ry = x * .46, cx = (p + q) / 2 + s * .08, rx = q - cx, cy = top + 9 - t / 2 - ry; return [busur(cx, cy, rx, ry, 158, 0, u => mix(t * .56, s, Math.min(1, u * 1.12) ** 1.35) / 2, u => mix(t * .56, s, Math.min(1, u * 1.12) ** 1.35) / 2, 7), lurus(q, cy, q, 0, u => s / 2 + f * u ** 4, u => s / 2 + f * u ** 4, 2)]; };
  const pr = (c, rx, d) => { const th = u => t * .6 + (s - t * .6) * Math.sin(u * Math.PI) ** 1.25; return gurat([busur(c, x / 2, rx, x / 2 + 9 - t / 2, d > 0 ? 146 : 34, d > 0 ? -146 : 326, u => th(u) / 2, u => th(u) / 2, 12)]); };
  const D = W(292), B = W(212) + (tebal ? 10 : 0), jl = (p, th, n = 2) => gurat(jala(p, th, n)), e3 = u => Math.exp(-(u ** 2));
  return {
    a: () => { const b = W(334) + (tebal ? 14 : 0); return [b + s / 2 + 54, jl([[W(74), x * .8], [W(136), x * .945], [W(222), x + 9 - t / 2], [b - s * .34, x * .9], [b, x * .66], [b, x * .4], [b, 0]], u => mix(t * .84, s, Math.min(1, Math.max(0, (u - .12) / .42)))), jl([[b, x * .58], [W(222), x * .565], [W(112) + s * .1, x * .43], [W(78) + s * .12, x * .25], [W(130), x * .062], [W(226), t * .42 - 4], [b, x * .24]], u => t * .78 + (s * .98 - t * .78) * e3((u - .5) / .23))]; },
    b: () => [a + B * 1.82 + s / 2 + 44, st(a, 0, asc, [f, 0]), pr(a + B * .86, B * .96, 1)],
    c: () => { const c = W(246), rx = W(202) - s * .14; return [W(424), gurat([busur(c, x / 2, rx, x / 2 + 9 - t / 2, 44, 316, u => (t * .9 + (s - t * .9) * Math.sin(u * Math.PI) ** 1.5) / 2, u => (t * .9 + (s - t * .9) * Math.sin(u * Math.PI) ** 1.5) / 2, 12)])]; },
    d: () => { const b = 44 + s / 2 + B * 1.82; return [b + a, st(b, 0, asc, [0, f]), pr(b - B * .86, B * .96, -1)]; },
    e: () => { const c = W(246), rx = W(204) - s * .14, th = u => t * .86 + (s - t * .86) * Math.max(Math.sin(Math.min(1, u / .66) * Math.PI * .5) ** 2 * (u < .66 ? 1 : 0), u >= .66 ? Math.cos(((u - .66) / .34) * 1.5) : 0, e3(u / .2) * .8); return [W(474), gurat([busur(c, x / 2, rx, x / 2 + 9 - t / 2, -4, 318, u => th(u) / 2, u => th(u) / 2, 14)]), lengan(c - rx, c + rx, x * .455, x * .455 + t * .86, 0, 0)]; },
    f: () => { const c = W(128) + s * .2; return [W(302), jl([[W(312), asc - t * .5], [W(228), asc + 6 - t / 2], [c + s * .12, asc - s * 1.05], [c, asc - 250], [c, 240], [c, 0]], u => mix(t * .9, s, Math.min(1, u * 3.2))), lengan(W(28), W(276), x - t, x, 0, 0)]; },
    g: () => { const b = 44 + s / 2 + B * 1.82; return [b + a, gurat([lurus(b, x, b, 24, s / 2, s / 2), ...jala([[b, 24], [b - s * .16, -112], [b - W(120), des + t * .4], [W(82), des + t * 1.25]], u => mix(s, t * .9, u))]), pr(b - B * .86, B * .96, -1)]; },
    h: () => { const b = a + D; return [b + a - 3, st(a, 0, asc), gurat(lk(a, b))]; },
    i: () => [a * 2, st(a, 0, x), dot(a)], j: () => { const c = a + 10; return [a * 2 + 6, gurat([lurus(c, x, c, -30, u => s / 2 + f * (1 - u) ** 4, u => s / 2 + f * (1 - u) ** 4, 2), ...jala([[c, -30], [c - s * .3, -146], [c - s * 1.7, des + t * .5]], u => mix(s, t * .8, u))]), dot(c)]; },
    k: () => [W(452), st(a, 0, asc), batang(a + s * .4, x * .36, W(398), x, t * 1.12, [0, 0], [f, f]), batang(W(414), 0, W(238), x * .62, s * 1.1, [f, f], [-s * .42, -s * .12])],
    l: () => [a * 2, st(a, 0, asc)],
    m: () => { const d = W(262), b = a + d, c = b + d; return [c + a - 3, st(a, 0, x, [f, f], [f, 0]), gurat(lk(a, b)), gurat(lk(b, c))]; },
    n: () => { const b = a + D; return [b + a - 3, st(a, 0, x, [f, f], [f, 0]), gurat(lk(a, b))]; },
    o: () => { const rx = W(212) + (tebal ? 8 : 0), c = rx + 40; return [c * 2, ...cincin(c, x / 2, rx, x / 2 + 9, s * 1.02, t, 8)]; },
    p: () => [a + B * 1.82 + s / 2 + 44, st(a, des, x, [f, f], [f, 0]), pr(a + B * .86, B * .96, 1)],
    q: () => { const b = 44 + s / 2 + B * 1.82; return [b + a, st(b, des, x, [f, f], [0, f]), pr(b - B * .86, B * .96, -1)]; },
    r: () => [W(338), st(a, 0, x, [f, f], [f, 0]), jl([[a, x * .56], [a + W(58), x * .84], [a + W(130), x * .985 - t * .32], [W(332), x + 4 - t * .5]], u => mix(t * .6, t * 1.22, u ** .8))],
    s: () => { const p = [[318, 398], [262, 460], [186, 480], [108, 456], [76, 382], [108, 304], [194, 252], [280, 206], [316, 130], [272, 44], [186, 12], [102, 28], [48, 82]].map(([u, v]) => [W(u), v / 486 * x]); return [W(376), jl(p, u => t * .84 + (s * .96 - t * .84) * e3((u - .5) / .18))]; },
    t: () => { const c = W(134) + s * .16; return [W(334), jl([[c, x + 136], [c, x * .7], [c, x * .3], [c + s * .22, x * .08], [c + W(104), t * .42 - 6], [W(312), t * .74]], u => mix(s, t * .86, Math.max(0, (u - .42) / .58))), lengan(W(26), W(304), x - t, x, 0, 0)]; },
    u: () => { const b = a + D, ry = x * .46, cx = (a + b) / 2 - s * .08, cy = ry - 9 + t / 2, th = u => mix(s, t * .56, Math.max(0, (u - .12) / .88) ** .74) / 2; return [b + a, st(b, 0, x, [0, f], [f, f]), gurat([lurus(a, x, a, cy, u => s / 2 + f * (1 - u) ** 4, u => s / 2 + f * (1 - u) ** 4, 2), busur(cx, cy, cx - a, ry, 180, 338, th, th, 7)])]; },
    v: () => { const c = W(222); return [c * 2, batang(c + s * .1, -4, W(56), x, s * 1.04, [-s * .38, 0], [f, f]), batang(c - s * .1, -4, c * 2 - W(52), x, t * 1.12, [0, 0], [f, f])]; },
    w: () => { const c = W(196), d = W(474); return [W(670), batang(c + s * .1, -4, W(56), x, s, [-s * .38, 0], [f, f]), batang(c - s * .1, -4, W(338), x, t * 1.08, [0, 0], [0, 0]), batang(d + s * .1, -4, W(332), x, s, [-s * .38, 0], [0, 0]), batang(d - s * .1, -4, W(618), x, t * 1.08, [0, 0], [f, f])]; },
    x: () => [W(450), batang(W(394), 0, W(56), x, s * 1.08, [f, f], [f, f]), batang(W(52), 0, W(392), x, t * 1.14, [f, f], [f, f])],
    y: () => { const c = W(222); return [c * 2, batang(mix(c + s * .1, W(56), .12), x * .12, W(56), x, s * 1.04, [-s * .42, 0], [f, f]), batang(c - W(94), des, c * 2 - W(52), x, t * 1.12, [f, f], [f, f])]; },
    z: () => [W(404), lengan(W(40), W(356), x - t, x, 0, 0), batang(W(70), 0, W(330), x, s * 1.02, [0, 0], [0, 0]), lengan(W(36), W(370), 0, t, 0, 0)],
    '&': () => [W(664), jl([[W(604), x * .74], [W(540), x * .36], [W(400), 40], [W(240), t * .4 - 8], [W(96), 92], [W(92), 236], [W(222), 352], [W(344), 462], [W(352), 590], [W(256), 648 - t * .4], [W(164), 582], [W(204), 440], [W(390), 206], [W(612), 0]], u => t * .84 + (s - t * .84) * Math.max(e3((u - .38) / .1), e3((u - .9) / .13)))],
    '“': () => [W(370), batang(W(118), 470, W(146), 690, s * .8, [f, f], [-s * .22, -s * .22]), batang(W(262), 470, W(290), 690, s * .8, [f, f], [-s * .22, -s * .22])].map((q, i) => q), '”': () => [W(370), batang(W(80), 470, W(108), 690, s * .8, [-s * .22, -s * .22], [f, f]), batang(W(224), 470, W(252), 690, s * .8, [-s * .22, -s * .22], [f, f])],
    '"': () => [W(330), batang(W(100), 470, W(100), 690, s * .7, [-s * .16, -s * .16], [f, f]), batang(W(230), 470, W(230), 690, s * .7, [-s * .16, -s * .16], [f, f])],
    '_': () => [W(480), lengan(0, W(480), -110, -110 + t * .8, 0, 0)], '@': () => [W(860), gurat([busur(W(430), 236, W(370), 390, -40, -330, () => t * .4, () => t * .4, 14)]), ...cincin(W(420), 236, W(170), 180, s * .9, t, 8), batang(W(590), 60, W(590), 410, s * .8, [0, 0], [0, 0])], '•': () => [W(330), wajik(W(165), 250, s * .9)], '=': () => [W(520), lengan(W(60), W(460), 330, 330 + t, 0, 0), lengan(W(60), W(460), 150, 150 + t, 0, 0)],
  };
};
const KERN = { AV: -92, VA: -92, AT: -76, TA: -76, AY: -84, YA: -84, AW: -70, WA: -70, LT: -78, LV: -86, LY: -84, LO: -26, LU: -22, RV: -30, RT: -22, RY: -26, TO: -26, OT: -20, OV: -30, VO: -34, OA: -30, AO: -30, OY: -30, YO: -40, PA: -86, FA: -72, AC: -28, AG: -28, CA: -10, DA: -26, AD: -8, KO: -34, OX: -22, XO: -30, TR: -8, VE: -12, AU: -14, UA: -18, AS: -8, SA: -8, MA: -14, AM: -14, KA: -8, EA: -6, RA: -4, HA: -4, 10: -8, 11: -10 };

// ----- Rakit berkas TrueType, dibungkus WOFF -----
function bangun(berkas, NM, daftar, KN) {
daftar.unshift({ u: [], adv: 500, c: [[[60, 0, 1], [60, 700, 1], [440, 700, 1], [440, 0, 1]]] }, { u: [32, 160], adv: 246, c: [] });
const idx = new Map(); daftar.forEach((g, i) => g.u.forEach(u => idx.set(u, i)));
const Tulis = globalThis.Tulis ??= class { b = []; u8(...v) { for (const x of v) this.b.push(x & 255); return this; } u16(...v) { for (const x of v) this.b.push((x >> 8) & 255, x & 255); return this; } u32(...v) { for (const x of v) this.b.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255); return this; } str(s) { for (const c of s) this.b.push(c.charCodeAt(0)); return this; } get buf() { return Buffer.from(this.b); } };
const glyf = new Tulis(), loca = new Tulis(), hmtx = new Tulis(); let mP = 0, mC = 0; const kotak = [9999, 9999, -9999, -9999];
for (const g of daftar) {
  loca.u32(glyf.b.length); const pts = g.c.flat(); g.kotak = pts.length ? [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))] : [0, 0, 0, 0]; hmtx.u16(g.adv, g.kotak[0]); if (!pts.length) continue;
  mP = Math.max(mP, pts.length); mC = Math.max(mC, g.c.length); g.kotak.forEach((v, i) => { kotak[i] = i < 2 ? Math.min(kotak[i], v) : Math.max(kotak[i], v); });
  glyf.u16(g.c.length, ...g.kotak); let n = -1; for (const c of g.c) glyf.u16((n += c.length)); glyf.u16(0); pts.forEach((p, i) => glyf.u8((p[2] ? 1 : 0) | (i ? 0 : 64))); let q = 0; for (const p of pts) { glyf.u16(p[0] - q); q = p[0]; } q = 0; for (const p of pts) { glyf.u16(p[1] - q); q = p[1]; } while (glyf.b.length % 4) glyf.u8(0);
}
loca.u32(glyf.b.length);
const kode = [...idx.keys()].sort((a, b) => a - b), seg = []; for (const u of kode) { const z = seg.at(-1); if (z && z[1] === u - 1 && idx.get(u) - u === z[2]) z[1] = u; else seg.push([u, u, idx.get(u) - u]); } seg.push([65535, 65535, 1]);
const sc = seg.length, e2 = Math.floor(Math.log2(sc)), cm = new Tulis().u16(0, 1, 3, 1).u32(12).u16(4, 16 + sc * 8, 0, sc * 2, 2 ** (e2 + 1), e2, sc * 2 - 2 ** (e2 + 1)).u16(...seg.map(s => s[1])).u16(0).u16(...seg.map(s => s[0])).u16(...seg.map(s => s[2])).u16(...seg.map(() => 0));
const pasang = []; for (const [a, b, v] of KN) { const k = 1; const i = idx.get(a.charCodeAt(0)), j = idx.get(b.charCodeAt(0)); if (i && j && !pasang.some(q => q[0] === i && q[1] === j)) pasang.push([i, j, Math.round(v * k)]); } pasang.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const e3 = Math.floor(Math.log2(pasang.length)), kern = new Tulis().u16(0, 1, 0, 14 + pasang.length * 6, 1, pasang.length, 6 * 2 ** e3, e3, pasang.length * 6 - 6 * 2 ** e3); for (const p of pasang) kern.u16(...p);
const NAMA = [[0, 'Digambar untuk Akademi Sihir Velmoria'], [1, NM], [2, 'Regular'], [3, NM + ' 1.0'], [4, NM], [5, 'Version 1.0'], [6, NM.replace(/ /g, '')]], nm = new Tulis(), nd = new Tulis(); nm.u16(0, NAMA.length, 6 + NAMA.length * 12); for (const [i, s] of NAMA) { nm.u16(3, 1, 0x409, i, s.length * 2, nd.b.length); for (const c of s) nd.u16(c.charCodeAt(0)); } nm.b.push(...nd.b);
const maju = Math.max(...daftar.map(g => g.adv)), atas = 800, bawah = 200, TB = {
  'OS/2': new Tulis().u16(4, 560, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0).u8(2, 0, 5, 3, 0, 0, 0, 0, 0, 0).u32(3, 0, 0, 0).str('VLMR').u16(0x40, 32, 0x2019, atas, -bawah, 0, atas, bawah).u32(1, 0).u16(560, 700, 0, 32, 2).buf,
  cmap: cm.buf, glyf: glyf.buf, head: new Tulis().u32(0x10000, 0x10000, 0, 0x5f0f3cf5).u16(3, 1000).u32(0, 0, 0, 0).u16(...kotak, 0, 8, 2, 1, 0).buf, hhea: new Tulis().u32(0x10000).u16(atas, -bawah, 0, maju, kotak[0], 0, kotak[2], 1, 0, 0, 0, 0, 0, 0, 0, daftar.length).buf, hmtx: hmtx.buf, kern: kern.buf, loca: loca.buf,
  maxp: new Tulis().u32(0x10000).u16(daftar.length, mP, mC, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0).buf, name: nm.buf, post: new Tulis().u32(0x30000, 0).u16(-75, 50).u32(0, 0, 0, 0, 0).buf,
};
const jumlah = b => { let s = 0; const p = Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]); for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0; return s; }, tag = Object.keys(TB).sort(), nT = tag.length, eT = Math.floor(Math.log2(nT));
{ let o = 12 + nT * 16; const h = new Tulis().u32(0x10000).u16(nT, 16 * 2 ** eT, eT, nT * 16 - 16 * 2 ** eT), isi2 = []; for (const t of tag) { h.str(t).u32(jumlah(TB[t]), o, TB[t].length); const p = Buffer.concat([TB[t], Buffer.alloc((4 - (TB[t].length % 4)) % 4)]); isi2.push(p); o += p.length; } TB.head.writeUInt32BE((0xb1b0afba - jumlah(Buffer.concat([h.buf, ...isi2]))) >>> 0, 8); }
const pak = tag.map(t => { const z = deflateSync(TB[t], { level: 9 }), k = z.length < TB[t].length ? z : TB[t], h = Buffer.from(TB[t]); if (t === 'head') h.writeUInt32BE(0, 8); return { t, k, n: TB[t].length, s: jumlah(h) }; }); let off = 44 + nT * 20; const dir = new Tulis(), isian = []; for (const p of pak) { dir.str(p.t).u32(off, p.k.length, p.n, p.s); const b = Buffer.concat([p.k, Buffer.alloc((4 - (p.k.length % 4)) % 4)]); isian.push(b); off += b.length; }
const woff = Buffer.concat([new Tulis().str('wOFF').u32(0x10000, off).u16(nT, 0).u32(12 + nT * 16 + pak.reduce((s, p) => s + Math.ceil(p.n / 4) * 4, 0)).u16(1, 0).u32(0, 0, 0, 0, 0).buf, dir.buf, ...isian]);
writeFileSync(dari('public/huruf/' + berkas), woff); console.log(berkas, daftar.length, 'glif', (woff.length / 1024).toFixed(1), 'KB');
}
const dari = p => fileURLToPath(new URL('../' + p, import.meta.url)); mkdirSync(dari('public/huruf'), { recursive: true });
const bikin = (ch, f, maju = 0) => { let [adv, ...b] = f(); const g = maju ? (maju - adv) / 2 : 0; return { u: [ch.codePointAt(0)], adv: Math.round(maju || adv), c: b.map(q => q.c.map(([x, y, o]) => [Math.round(x + g), Math.round(y), o])) }; }, besar = /[A-Z]/;
bangun('velmoria.woff', 'Velmoria Kapital', Object.entries(HURUF).flatMap(([ch, f]) => (besar.test(ch) ? [bikin(ch, f), kecil(() => bikin(ch.toLowerCase(), f))] : [bikin(ch, f)])), Object.entries(KERN).flatMap(([p, v]) => [[p[0], p[1], v], [p[0], p[1].toLowerCase(), v * .8], [p[0].toLowerCase(), p[1].toLowerCase(), v * .8]]));
const KT = [...Object.entries(KERN).map(([p, v]) => [p[0], p[1], v * .8]), ...['Ta', 'Te', 'To', 'Tu', 'Tr'].map(p => [p[0], p[1], -62]), ...['Va', 'Ve', 'Vo', 'Wa', 'Ya', 'Yo', 'Ye'].map(p => [p[0], p[1], -44]), ...['Pa', 'Fa', 'Ke', 'Ko'].map(p => [p[0], p[1], -26]), ...['r.', 'r,', 'v.', 'v,', 'w.', 'w,', 'y.', 'y,'].map(p => [p[0], p[1], -56]), ...['P.', 'P,', 'F.', 'F,', 'T.', 'T,', 'V.', 'V,', 'Y.', 'Y,'].map(p => [p[0], p[1], -80]), ...['av', 'ay', 'va', 'ya', 'ka', 'ke', 'ko', 'wa', 'ew', 'ov', 'vo', 'yo', 'oy', 'ow', 'wo'].map(p => [p[0], p[1], -12]), ['f', 'f', -14], ['r', 'a', -10], ['r', 'o', -8], ['r', 'e', -8], ['r', 'd', -8], ['r', 'g', -8]];
for (const tb of [0, 1]) { const P = [650, tb ? 124 : 88, tb ? 84 : 64, 7, 120, tb ? .93 : .87, .22], lc = TEKS(tb), angka = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 }; bangun(tb ? 'teks-tebal.woff' : 'teks.woff', tb ? 'Velmoria Teks Tebal' : 'Velmoria Teks', [...Object.entries(HURUF).map(([ch, f]) => pakai(P, () => bikin(ch, f, angka[ch] ? (tb ? 528 : 506) : 0))), ...Object.entries(lc).map(([ch, f]) => pakai([486, tb ? 122 : 84, tb ? 84 : 62, 6, 110, 1, .2], () => bikin(ch, f)))], KT); }

// ----- Logo: huruf yang sama, dibelah sisi terang dan gelap -----
const j1 = v => (Math.round(v * 10) / 10).toString(), alur = c => { let d = ''; const n = c.length, s = c.findIndex(p => p[2]); for (let i = 0; i <= n; i++) { const p = c[(s + i) % n]; if (!i) d += `M${j1(p[0])} ${j1(-p[1])}`; else if (p[2]) d += `L${j1(p[0])} ${j1(-p[1])}`; else { const q = c[(s + i + 1) % n]; d += `Q${j1(p[0])} ${j1(-p[1])} ${j1(q[0])} ${j1(-q[1])}`; i++; } } return d + 'z'; };
function kata(t, jarak, k) { let x = 0; const A = [], B = []; [...t].forEach((ch, i) => { if (ch === ' ') { x += 300; return; } const [adv, ...b] = HURUF[ch](), g = p => p.map(([a, c, o]) => [(a + x) * k, c * k, o]); for (const q of b) { A.push(alur(g(q.c))); for (const r of q.gs ?? (q.g ? [q.g] : [])) B.push(alur(g(r).map(([a, c]) => [a, c, 1]))); } x += adv + (KERN[ch + t[i + 1]] ?? 0) + jarak; }); return { w: (x - jarak) * k, a: A.join(''), b: B.join('') }; }
const V = kata('VELMORIA', 34, .2), M = kata('AKADEMI SIHIR', 210, .062);
writeFileSync(dari('src/logo.ts'), `// Dibuat oleh tools/huruf.mjs, jangan disunting langsung.\nexport const LOGO = ${JSON.stringify({ besar: { w: +V.w.toFixed(1), a: V.a, b: V.b }, kecil: { w: +M.w.toFixed(1), a: M.a } })};\n`);
console.log('logo', ((V.a.length + V.b.length + M.a.length) / 1024).toFixed(1), 'KB');
