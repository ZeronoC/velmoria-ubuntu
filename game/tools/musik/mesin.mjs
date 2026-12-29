/**
 * Mesin suara untuk musik Velmoria. Semua bunyi dihitung di sini: tidak ada rekaman atau sampel dari luar.
 * Dawai petik: Karplus-Strong. Lonceng, celesta, genderang: sintesis modal. Gesek, tiup, paduan suara, organ:
 * tabel gelombang berspektrum formant dengan banyak pemain yang sedikit berbeda nada dan waktunya.
 * Semua ditulis melingkar, jadi ekor nada dan gema di akhir lagu menyambung ke awalnya.
 */
export const SR = 44100, TAU = Math.PI * 2;
export const acak = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sandi = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const hz = m => 440 * 2 ** ((m - 69) / 12), db = x => 10 ** (x / 20), jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// ---------- Tabel gelombang ----------
const TL = 2048, simpanan = new Map();
/** bukit(f, pusat, lebar oktaf, dB) = lengkung resonansi badan alat musik. */
const bukit = (f, c, w, g) => 10 ** ((g * Math.exp(-((Math.log2(f / c) / w) ** 2))) / 20), formant = (f, c, bw, g) => g / (1 + ((f - c) / bw) ** 2);
function tabel(kunci, f, amp, acakFase = true) {
  let t = simpanan.get(kunci); if (t) return t; t = new Float32Array(TL + 1); const R = acak(sandi(kunci)), H = Math.min(TL / 2 - 1, Math.floor(14500 / f)); let e = 0;
  for (let n = 1; n <= H; n++) { const a = amp(n, n * f); if (a < 2e-5) continue; e += a * a; const p = acakFase ? R() * TAU : 0, w = (TAU * n) / TL, c = 2 * Math.cos(w); let y0 = Math.sin(p - w), y1 = Math.sin(p); for (let i = 0; i < TL; i++) { t[i] += a * y1; const y = c * y1 - y0; y0 = y1; y1 = y; } }
  const k = 0.3 / Math.sqrt(e / 2 || 1); for (let i = 0; i < TL; i++) t[i] *= k; t[TL] = t[0]; simpanan.set(kunci, t); return t;
}
const VOKAL = { ah: [[700, 130, 1], [1150, 150, 0.5], [2850, 260, 0.2], [3600, 300, 0.12]], oh: [[460, 110, 1], [820, 130, 0.42], [2750, 260, 0.08], [3400, 300, 0.05]], uh: [[330, 90, 1], [720, 120, 0.2], [2500, 260, 0.03]] };
/** Spektrum tiap alat: amplitudo harmonik ke-n pada frekuensi f; v = keras lembutnya permainan. */
const SPEK = {
  biola: v => (n, f) => (1 / n) * bukit(f, 290, 0.5, 3) * bukit(f, 520, 0.4, 2) * bukit(f, 1500, 0.5, -3) * bukit(f, 2900, 0.6, 5) * Math.exp(-f / (1700 + 4200 * v)),
  selo: v => (n, f) => (1 / n) * bukit(f, 120, 0.5, 3) * bukit(f, 240, 0.5, 3) * bukit(f, 700, 0.6, -2) * bukit(f, 2000, 0.6, 3) * Math.exp(-f / (900 + 2300 * v)),
  bas: v => (n, f) => (1 / n) * bukit(f, 90, 0.6, 3) * Math.exp(-f / (420 + 900 * v)),
  horn: v => (n, f) => bukit(f, 380, 0.9, 6) * Math.exp(-f / (260 + 950 * v * v)) * n ** -0.35,
  trompet: v => (n, f) => bukit(f, 1300, 0.9, 8) * Math.exp(-f / (520 + 2500 * v * v)) * n ** -0.25,
  trombon: v => (n, f) => bukit(f, 560, 0.9, 6) * Math.exp(-f / (300 + 1900 * v * v)) * n ** -0.3,
  suling: v => n => [0, 1, 0.3 + 0.25 * v, 0.11 + 0.08 * v, 0.045, 0.02, 0.01][n] ?? 0,
  klarinet: v => (n, f) => (n % 2 ? 1 : 0.07 + 0.05 * n * 0.3) * n ** -1.05 * Math.exp(-f / (1300 + 2100 * v)),
  duduk: v => (n, f) => n ** -0.7 * bukit(f, 480, 0.6, 7) * bukit(f, 1250, 0.4, 4) * Math.exp(-f / (700 + 1200 * v)),
  organ: v => (n, f) => { let a = 0; for (const [kaki, g] of [[1, 0.55], [2, 1], [4, 0.62], [6, 0.2 + 0.2 * v], [8, 0.4 * v + 0.12], [12, 0.16 * v], [16, 0.16 * v]]) if (n % kaki === 0) { const q = n / kaki; a += g * [0, 1, 0.42, 0.22, 0.11, 0.07, 0.04][q > 6 ? 6 : q] * (q > 6 ? 0.4 : 1); } return a * Math.exp(-f / 5200); },
  kaca: () => n => [0, 1, 0.05, 0.028, 0, 0.008][n] ?? 0,
};
for (const v of ['ah', 'oh', 'uh']) SPEK['koor_' + v] = vel => (n, f) => n ** -0.55 * (VOKAL[v].reduce((s, [c, b, g]) => s + formant(f, c, b, g), 0) + 0.004) * Math.exp(-f / (2600 + 2800 * vel));

// ---------- Alat musik. Semua mengembalikan [kiri, kanan] ----------
const BL = 32;
/** Pemain bersama atau tunggal di atas tabel gelombang. dari = nada sebelumnya (geseran legato). */
function nyanyi(m, d, v, o, R, dari) {
  const f = hz(m), lepas = o.lepas ?? 0.3, n = Math.ceil((d + lepas * 2.4 + 0.06) * SR), L = new Float32Array(n), K = new Float32Array(n), N = o.n ?? 1, naik = (o.naik ?? 0.08) * (1.25 - 0.5 * v), tekan = o.tekan ?? 1;
  const env = t => t <= 0 ? 0 : (t < naik ? (1 - Math.cos((Math.PI * t) / naik)) / 2 : 1) * (tekan < 1 ? tekan + (1 - tekan) * Math.exp(-t / (o.surut ?? 0.25)) : 1) * (o.kembang ? 1 + o.kembang * Math.sin(Math.PI * jepit(t / d)) : 1) * (t > d ? Math.exp(-(t - d) / (lepas * 0.42)) : 1) * jepit((n / SR - t) / 0.02);
  const lv = Math.round(v * 5) / 5, T = tabel(`${o.spek}${m}|${lv}`, o.spek === 'organ' ? f / 2 : f, SPEK[o.spek](lv), o.spek !== 'duduk'), G = o.redup ? tabel(`${o.spek}${m}|r`, f, SPEK[o.spek](0.05)) : null, ff = o.spek === 'organ' ? f / 2 : f;
  for (let k = 0; k < N; k++) {
    const det = (R() * 2 - 1) * (o.det ?? 0), pan = N > 1 ? ((k / (N - 1)) * 2 - 1) * (o.lebar ?? 0.7) : 0, gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4), vr = (o.vr ?? 5.3) * (0.9 + 0.2 * R()), vp = R() * TAU, on = R() * (o.telat ?? 0), dr = R() * TAU, geser = dari ? (dari - m) * 100 : (o.cungkil ?? 0);
    let ph = R() * TL, a0 = env(-on), g0 = 0;
    for (let b = 0; b < n; b += BL) {
      const t = b / SR, a1 = env(t + BL / SR - on), vib = (o.vib ?? 0) * jepit((t - 0.12) / 0.45) * Math.sin(vp + TAU * vr * t) + Math.sin(dr + t * 2.1) * (o.hanyut ?? 1.5) + geser * Math.exp(-t / 0.022), inc = ((ff * 2 ** ((det + vib) / 1200)) / SR) * TL, trem = o.trem ? 1 + o.trem * Math.sin(vp + TAU * vr * t) : 1, da = (a1 - a0) / BL, g1 = G ? jepit(1 - a1 ** 1.4) : 0, e = Math.min(n, b + BL);
      let a = a0; for (let i = b; i < e; i++) { const j = ph | 0, q = ph - j; let y = T[j] + (T[j + 1] - T[j]) * q; if (G) y += (G[j] + (G[j + 1] - G[j]) * q - y) * g0; y *= a * trem; L[i] += y * gl; K[i] += y * gr; a += da; ph += inc; if (ph >= TL) ph -= TL; } a0 = a1; g0 = g1;
    }
  }
  const s = v ** 1.25 / Math.sqrt(N); for (let i = 0; i < n; i++) { L[i] *= s; K[i] *= s; }
  if (o.napas) { let x = (R() * 4e9) | 1, l1 = 0, l2 = 0, h = 0; const c = jepit((TAU * (o.fn ?? Math.max(900, f * 2.2))) / SR, 0.02, 0.8), g = o.napas * v; for (let i = 0; i < n; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; const w = x / 2147483648; l1 += (w - l1) * c; l2 += (l1 - l2) * c; h += (l2 - h) * c * 0.35; const y = (l2 - h) * g * env(i / SR) * (1 + 2.5 * Math.exp(-i / (0.03 * SR))); L[i] += y; K[i] += y; } }
  return [L, K];
}
/** Dawai petik Karplus-Strong dengan letak petikan dan penalaan halus. */
function petik(m, d, v, o, R) {
  const f = hz(m), T = o.t60 * (220 / f) ** (o.susut ?? 0.45), n = Math.ceil(Math.min(T * 0.9 + 0.05, o.maks ?? 7) * SR), b = jepit(o.redup * (f / 330) ** 0.12, 0.02, 0.5), per = SR / f, N = Math.max(4, Math.floor(per - b - 0.25)), fr = per - b - N, ap = (1 - fr) / (1 + fr), g = 10 ** (-3 / (f * T)), gl = 10 ** (-3 / (f * (o.lepas ?? T))), B = new Float32Array(N), x = new Float32Array(n), P = Math.max(1, Math.round(N * (o.posisi ?? 0.18)));
  let lp = 0, rata = 0; const k = jepit(o.keras * (0.45 + 0.75 * v)), E = new Float32Array(N); for (let i = 0; i < N; i++) { const u = i / N; lp += ((R() * 2 - 1) * (o.desis ?? 0.55) + (u < 0.5 ? 1 - 4 * Math.abs(u - 0.25) : 4 * Math.abs(u - 0.75) - 1) * (1 - (o.desis ?? 0.55)) - lp) * k; E[i] = lp; }
  for (let i = 0; i < N; i++) { B[i] = E[i] - E[(i - P + N) % N]; rata += B[i]; } rata /= N; let e = 0; for (let i = 0; i < N; i++) { B[i] -= rata; e += B[i] * B[i]; } const sk = 0.34 / Math.sqrt(e / N || 1); for (let i = 0; i < N; i++) B[i] *= sk;
  let p = 0, y1 = 0, x1 = 0, z1 = 0; const nd = d * SR; for (let i = 0; i < n; i++) { const y = B[p]; x[i] = y; const q = (i > nd ? gl : g) * ((1 - b) * y + b * y1); y1 = y; const z = ap * q + x1 - ap * z1; x1 = q; z1 = z; B[p] = z; if (++p === N) p = 0; }
  const s = v ** 1.2, na = Math.round((o.naik ?? 0.0012) * SR), ne = Math.min(n, 900); for (let i = 0; i < n; i++) x[i] *= s * (i < na ? i / na : 1) * (i > n - ne ? (n - i) / ne : 1); return [x, x];
}
/** Benda padat bergetar: tiap ragam getar punya nada, keras, dan lama sendiri. */
function modal(f, v, M, o, R) {
  const n = Math.ceil(Math.min(o.maks ?? 9, Math.max(...M.map(q => q[2])) * 6.2) * SR), x = new Float32Array(n), kr = (0.55 + 0.45 * v) * (o.keras ?? 1);
  M.forEach(([r, a, tau], i) => { const F = f * r; if (F > 15500) return; const w = (TAU * F) / SR, rr = Math.exp(-1 / (tau * SR)), c = 2 * Math.cos(w) * rr, dd = rr * rr, A = a * (i ? kr : 1), p = o.fase ? R() * TAU : 0, nn = Math.min(n, Math.ceil(tau * 6.9 * SR)); let y0 = A * Math.sin(p - w) / rr, y1 = A * Math.sin(p); for (let j = 0; j < nn; j++) { x[j] += y1; const y = c * y1 - dd * y0; y0 = y1; y1 = y; } });
  const h = 1 - Math.exp(-1 / ((o.empuk ?? 0.0006) * SR)); let g = 0; const s = v ** 1.2 * (o.kuat ?? 0.32), ne = Math.min(n, 1200); for (let i = 0; i < n; i++) { g += (1 - g) * h; x[i] *= g * s * (i > n - ne ? (n - i) / ne : 1); }
  if (o.ketuk) derau(x, 0, o.ketuk * v, o.kt ?? 0.012, o.kl ?? 500, o.kh ?? 3500, R); return [x, x];
}
/** Tambahkan derau tersaring yang meluruh. */
function derau(x, i0, a, tau, lo, hi, R, naik = 0.0005) { let s = (R() * 4e9) | 1, l1 = 0, l2 = 0, h1 = 0; const cl = 1 - Math.exp((-TAU * hi) / SR), ch = 1 - Math.exp((-TAU * lo) / SR), n = Math.min(x.length - i0, Math.ceil((tau * 7 + naik * 3) * SR)); let e = 1; const r = Math.exp(-1 / (tau * SR)); for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; const w = s / 2147483648; l1 += (w - l1) * cl; l2 += (l1 - l2) * cl; h1 += (l2 - h1) * ch; x[i0 + i] += (l2 - h1) * a * e * Math.min(1, i / (naik * SR + 1)); e *= r; } }
const kosong = t => new Float32Array(Math.ceil(t * SR)), LONCENG = [[0.5, 0.45, 5], [1, 0.6, 3.4], [1.183, 0.5, 2.8], [1.506, 0.2, 2], [2, 0.8, 2.4], [2.514, 0.25, 1.3], [2.662, 0.2, 1.2], [3.011, 0.25, 1.1], [4.166, 0.2, 0.7], [5.433, 0.12, 0.45], [6.796, 0.07, 0.3]];
const dua = x => [x, x];
/** Daftar alat: fungsi (nada, lama detik, keras 0..1, R acak, nada sebelumnya). */
export const ALAT = {
  // Gesek
  biola: (m, d, v, R) => nyanyi(m, d, v, { spek: 'biola', n: 7, det: 9, vib: 11, lebar: 0.75, naik: 0.16, lepas: 0.32, telat: 0.03, kembang: 0.12, napas: 0.012, fn: 4200 }, R),
  biolaPelan: (m, d, v, R) => nyanyi(m, d, v, { spek: 'biola', n: 6, det: 10, vib: 9, lebar: 0.9, naik: 0.6, lepas: 0.8, telat: 0.08, kembang: 0.2, napas: 0.01, fn: 3600 }, R),
  biolaPendek: (m, d, v, R) => nyanyi(m, Math.min(d, 0.11), v, { spek: 'biola', n: 5, det: 8, lebar: 0.7, naik: 0.014, lepas: 0.09, telat: 0.012, tekan: 0.45, surut: 0.05, napas: 0.05, fn: 3800 }, R),
  tremolo: (m, d, v, R) => nyanyi(m, d, v, { spek: 'biola', n: 7, det: 11, lebar: 0.9, naik: 0.3, lepas: 0.25, trem: 0.42, vr: 11.5, napas: 0.03, fn: 3400 }, R),
  selo: (m, d, v, R, p) => nyanyi(m, d, v, { spek: 'selo', n: 4, det: 6, vib: 11, lebar: 0.5, naik: 0.13, lepas: 0.3, telat: 0.02, kembang: 0.15, napas: 0.012, fn: 2400 }, R, p),
  seloPendek: (m, d, v, R) => nyanyi(m, Math.min(d, 0.13), v, { spek: 'selo', n: 4, det: 6, lebar: 0.5, naik: 0.012, lepas: 0.1, telat: 0.01, tekan: 0.4, surut: 0.06, napas: 0.05, fn: 2200 }, R),
  bas: (m, d, v, R) => nyanyi(m, d, v, { spek: 'bas', n: 3, det: 5, vib: 5, lebar: 0.25, naik: 0.14, lepas: 0.3 }, R),
  // Tiup
  horn: (m, d, v, R, p) => nyanyi(m, d, v, { spek: 'horn', n: 3, det: 6, vib: 4, lebar: 0.35, naik: 0.085, lepas: 0.22, telat: 0.014, cungkil: -28, redup: 1, kembang: 0.1, napas: 0.008, fn: 900 }, R, p),
  trompet: (m, d, v, R) => nyanyi(m, d, v, { spek: 'trompet', n: 3, det: 7, vib: 6, lebar: 0.45, naik: 0.035, lepas: 0.13, telat: 0.01, tekan: 0.8, cungkil: -22, redup: 1 }, R),
  trombon: (m, d, v, R) => nyanyi(m, d, v, { spek: 'trombon', n: 3, det: 7, vib: 3, lebar: 0.5, naik: 0.05, lepas: 0.17, telat: 0.012, tekan: 0.82, cungkil: -26, redup: 1 }, R),
  suling: (m, d, v, R, p) => nyanyi(m, d, v, { spek: 'suling', vib: 13, vr: 4.9, trem: 0.07, naik: 0.055, lepas: 0.14, napas: 0.13, kembang: 0.12 }, R, p),
  seruling: (m, d, v, R, p) => nyanyi(m, d, v, { spek: 'suling', vib: 7, vr: 5.4, naik: 0.03, lepas: 0.09, napas: 0.09, tekan: 0.85 }, R, p),
  klarinet: (m, d, v, R, p) => nyanyi(m, d, v, { spek: 'klarinet', vib: 4, naik: 0.06, lepas: 0.13, napas: 0.02, kembang: 0.18 }, R, p),
  duduk: (m, d, v, R, p) => nyanyi(m, d, v, { spek: 'duduk', n: 2, det: 5, lebar: 0.15, vib: 19, vr: 5, naik: 0.12, lepas: 0.24, napas: 0.03, kembang: 0.22, fn: 1500 }, R, p),
  // Suara manusia, organ, gelas
  koor: (m, d, v, R) => nyanyi(m, d, v, { spek: 'koor_ah', n: 8, det: 15, vib: 19, lebar: 0.95, naik: 0.24, lepas: 0.45, telat: 0.05, napas: 0.02, fn: 1900 }, R),
  koorLembut: (m, d, v, R) => nyanyi(m, d, v, { spek: 'koor_uh', n: 7, det: 13, vib: 15, lebar: 0.95, naik: 0.5, lepas: 0.7, telat: 0.08, napas: 0.035, fn: 1300, kembang: 0.2 }, R),
  koorTeriak: (m, d, v, R) => nyanyi(m, Math.min(d, 0.3), v, { spek: 'koor_oh', n: 8, det: 20, vib: 8, lebar: 0.9, naik: 0.03, lepas: 0.16, telat: 0.02, tekan: 0.7, surut: 0.12, napas: 0.12, fn: 1500, cungkil: -40 }, R),
  organ: (m, d, v, R) => nyanyi(m, d, v, { spek: 'organ', n: 3, det: 3.5, lebar: 0.6, naik: 0.03, lepas: 0.1, hanyut: 0.4, napas: 0.014, fn: 2600 }, R),
  kaca: (m, d, v, R) => nyanyi(m, d, v, { spek: 'kaca', n: 3, det: 4, lebar: 0.8, naik: 0.35, lepas: 0.9, trem: 0.1, vr: 3.4, napas: 0.012, fn: 5200 }, R),
  // Petik
  harpa: (m, d, v, R) => petik(m, 9, v, { t60: 5, redup: 0.2, keras: 0.55, posisi: 0.32, desis: 0.3 }, R),
  gitar: (m, d, v, R) => petik(m, d + 0.6, v, { t60: 3.8, redup: 0.32, keras: 0.5, posisi: 0.2, desis: 0.4, lepas: 0.5 }, R),
  pizz: (m, d, v, R) => petik(m, 0.2, v, { t60: 0.75, redup: 0.42, keras: 0.42, posisi: 0.24, desis: 0.35, susut: 0.3 }, R),
  basPetik: (m, d, v, R) => petik(m, 0.7, v, { t60: 1.6, redup: 0.46, keras: 0.3, posisi: 0.25, desis: 0.2, susut: 0.2, naik: 0.003 }, R),
  sembalo: (m, d, v, R) => petik(m, d, v, { t60: 3.4, redup: 0.05, keras: 0.95, posisi: 0.11, desis: 0.75, lepas: 0.16 }, R),
  // Logam, kayu, gelas yang dipukul
  celesta: (m, d, v, R) => modal(hz(m), v, [[1, 1, 0.95], [2, 0.07, 0.5], [3.02, 0.1, 0.32], [5.43, 0.07, 0.14], [8.9, 0.035, 0.06]], { ketuk: 0.05, kt: 0.008, kl: 900, kh: 5000, empuk: 0.0012 }, R),
  glokenspil: (m, d, v, R) => modal(hz(m), v, [[1, 1, 1.5], [2.756, 0.32, 0.7], [5.404, 0.16, 0.32], [8.933, 0.07, 0.14]], { kuat: 0.22 }, R),
  kotakMusik: (m, d, v, R) => modal(hz(m), v, [[1, 1, 0.9], [2.005, 0.13, 0.6], [6.27, 0.2, 0.16], [9.7, 0.05, 0.06], [17.55, 0.03, 0.03]], { ketuk: 0.07, kt: 0.004, kl: 2500, kh: 9000 }, R),
  vibrafon: (m, d, v, R) => { const [x] = modal(hz(m), v, [[1, 1, 2], [3.98, 0.1, 0.6], [9.6, 0.03, 0.15]], { empuk: 0.003 }, R), L = new Float32Array(x.length), K = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const t = Math.sin((TAU * 4.6 * i) / SR) * 0.24; L[i] = x[i] * (0.76 + t); K[i] = x[i] * (0.76 - t); } return [L, K]; },
  marimba: (m, d, v, R) => modal(hz(m), v, [[1, 1, 0.24 * (330 / hz(m)) ** 0.5], [3.93, 0.2, 0.07], [9.24, 0.06, 0.025]], { ketuk: 0.12, kt: 0.01, kl: 200, kh: 1600, empuk: 0.0018, kuat: 0.42 }, R),
  lonceng: (m, d, v, R) => modal(hz(m), v, LONCENG, { fase: 1, maks: 14, kuat: 0.2 }, R),
  timpani: (m, d, v, R) => modal(hz(m), v, [[1, 1, 0.5], [1.504, 0.62, 0.42], [1.742, 0.25, 0.2], [2, 0.36, 0.3], [2.245, 0.2, 0.2], [2.494, 0.16, 0.18]], { ketuk: 0.5, kt: 0.03, kl: 60, kh: 700, empuk: 0.003, kuat: 0.5 }, R),
  // Tanpa nada
  taiko: (m, d, v, R) => { const x = kosong(1.3), f = 52 + m; let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; p += (TAU * f * (1 + 0.75 * Math.exp(-t / 0.028))) / SR; x[i] = Math.sin(p) * Math.exp(-t / 0.3) * 0.62 * Math.min(1, t / 0.002); } const [y] = modal(f, 1, [[1.59, 0.3, 0.14], [2.14, 0.22, 0.1], [2.65, 0.14, 0.07], [3.5, 0.1, 0.05]], { kuat: 0.6 }, R); for (let i = 0; i < y.length && i < x.length; i++) x[i] += y[i]; derau(x, 0, 0.55 * v, 0.018, 120, 1800, R); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 1.4 * v ** 1.1) * 0.72; return dua(x); },
  rebana: (m, d, v, R) => { const [x] = modal(96 + m, v, [[1, 1, 0.13], [1.6, 0.45, 0.08], [2.3, 0.25, 0.05]], { empuk: 0.0014, kuat: 0.5, maks: 1 }, R); derau(x, 0, 0.32 * v, 0.022, 300, 3200, R); return dua(x); },
  senar: (m, d, v, R) => { const x = kosong(0.5); const [y] = modal(186, v, [[1, 1, 0.05], [1.78, 0.6, 0.035]], { kuat: 0.4, maks: 0.3 }, R); for (let i = 0; i < y.length && i < x.length; i++) x[i] += y[i]; derau(x, 0, 0.95 * v ** 1.2, 0.05 + 0.03 * v, 1400, 7800, R); return dua(x); },
  kerincing: (m, d, v, R) => { const x = kosong(0.25); derau(x, 0, 0.5 * v, 0.022, 5200, 13000, R, 0.006); return dua(x); },
  balok: (m, d, v, R) => modal(620 + m * 40, v, [[1, 1, 0.022], [1.51, 0.5, 0.016], [2.6, 0.3, 0.01]], { ketuk: 0.2, kt: 0.003, kl: 800, kh: 5000, maks: 0.4 }, R),
  detak: (m, d, v, R) => modal(1450 + m * 90, v, [[1, 1, 0.012], [1.83, 0.6, 0.009], [3.1, 0.35, 0.006]], { ketuk: 0.3, kt: 0.002, kl: 2000, kh: 9000, maks: 0.3 }, R),
  landasan: (m, d, v, R) => modal(740 + m * 50, v, [[1, 0.8, 0.7], [1.47, 1, 0.9], [2.09, 0.7, 0.6], [2.56, 0.6, 0.5], [3.43, 0.5, 0.35], [4.1, 0.4, 0.3], [5.2, 0.3, 0.2], [6.1, 0.2, 0.15]], { fase: 1, ketuk: 0.4, kt: 0.004, kl: 1500, kh: 9000, kuat: 0.13, maks: 4 }, R),
  rantai: (m, d, v, R) => { const x = kosong(1.2), n = 9 + Math.floor(R() * 7); for (let k = 0; k < n; k++) { const i0 = Math.floor(R() ** 1.4 * 0.7 * SR), [y] = modal(1900 + R() * 2600, v * (0.3 + 0.7 * R()), [[1, 1, 0.05], [1.62, 0.7, 0.04], [2.71, 0.5, 0.025]], { fase: 1, kuat: 0.12, maks: 0.35 }, R); for (let i = 0; i < y.length && i0 + i < x.length; i++) x[i0 + i] += y[i]; } return dua(x); },
  simbal: (m, d, v, R) => { const f = () => { const x = kosong(3.6); derau(x, 0, 0.5 * v, 0.6, 3200, 12000, R); derau(x, 0, 0.45 * v, 0.12, 900, 6000, R); derau(x, 0, 0.2 * v, 0.95, 5000, 9000, R); return x; }; return [f(), f()]; },
  desir: (m, d, v, R) => { const f = () => { const n = Math.ceil((d + 0.7) * SR), x = new Float32Array(n); let s = (R() * 4e9) | 1, l = 0, h = 0; for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; const t = i / SR, u = t / d, w = s / 2147483648, e = u < 1 ? u ** 3 : Math.exp(-(t - d) / 0.14); l += (w - l) * (0.25 + 0.5 * Math.min(1, u)); h += (l - h) * 0.32; x[i] = (l - h) * e * v * 0.55; } return x; }; return [f(), f()]; },
  gong: (m, d, v, R) => { const M = Array.from({ length: 34 }, (_, i) => [1 + i * 0.31 + R() * 0.2, 1 / (1 + i * 0.16), 2.6 / (1 + i * 0.1)]), a = modal(62 + m, v, M, { fase: 1, empuk: 0.02, kuat: 0.1, maks: 9 }, R)[0], b = modal(62.4 + m, v, M, { fase: 1, empuk: 0.02, kuat: 0.1, maks: 9 }, R)[0]; return [a, b]; },
  tepuk: (m, d, v, R) => { const f = () => { const x = kosong(0.4); for (let k = 0; k < 9; k++) derau(x, Math.floor(R() * 0.026 * SR), 0.3 * v * (0.5 + 0.5 * R()), 0.012 + 0.012 * R(), 700 + 300 * R(), 2600 + 1500 * R(), R); return x; }; return [f(), f()]; },
  // Suasana
  angin: (m, d, v, R) => { const f = () => { const n = Math.ceil(d * SR), x = new Float32Array(n), a = R() * 9, b = R() * 9; let s = (R() * 4e9) | 1, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; const t = i / SR, c = 380 + 170 * Math.sin(a + t * 0.42) + 120 * Math.sin(b + t * 0.93), w = (TAU * c) / SR, r = 0.985; const y = 2 * r * Math.cos(w) * y1 - r * r * y2 + (s / 2147483648) * 0.03; y2 = y1; y1 = y; x[i] = Math.tanh(y * 0.8) * v * 0.34 * (0.6 + 0.4 * Math.sin(b + t * 0.31)) * Math.min(1, t / 1.5, (d - t) / 1.5); } return x; }; return [f(), f()]; },
  bara: (m, d, v, R) => { const f = () => { const n = Math.ceil(d * SR), x = new Float32Array(n); let t = 0; while (t < d) { t += -Math.log(1 - R()) * 0.11; derau(x, Math.min(n - 1, Math.floor(t * SR)), v * 0.75 * R() ** 2.2, 0.0016 + 0.004 * R(), 900 + 1600 * R(), 5000 + 4000 * R(), R); } let s = (R() * 4e9) | 1, l = 0, l2 = 0; for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; l += (s / 2147483648 - l) * 0.02; l2 += (l - l2) * 0.02; x[i] += l2 * v * 1.1 * (0.7 + 0.3 * Math.sin((i / SR) * 1.7)); } return x; }; return [f(), f()]; },
  tetes: (m, d, v, R) => { const x = kosong(0.35), f = 700 + R() * 1100; let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; p += (TAU * f * (1 + 0.55 * jepit(t / 0.05))) / SR; x[i] = Math.sin(p) * Math.exp(-t / 0.045) * Math.min(1, t / 0.002) * v * 0.4; } return dua(x); },
  sorak: (m, d, v, R) => { const n = Math.ceil(d * SR), L = new Float32Array(n), K = new Float32Array(n), T = [3, 5, 7, 9, 12].map(q => tabel('sorak' + q, 160 * 2 ** (q / 12), SPEK[q % 2 ? 'koor_ah' : 'koor_oh'](0.6))); let t = 0; while (t < d - 1.4) { t += -Math.log(1 - R()) * 0.028; const p = 0.35 + 0.9 * R(), f0 = 150 + 260 * R() ** 1.6, g = (R() - 0.35) * 0.5, X = T[Math.floor(R() * 5)], i0 = Math.floor(t * SR), nn = Math.floor(p * SR), pan = R(), a = v * 0.05 * R() ** 1.5 * (0.7 + 0.3 * Math.sin(t * 0.5)); let ph = R() * TL; for (let i = 0; i < nn && i0 + i < n; i++) { const u = i / nn, y = X[ph | 0] * a * Math.sin(Math.PI * u) ** 1.5; L[i0 + i] += y * (1 - pan); K[i0 + i] += y * pan; ph += ((f0 * (1 + g * u)) / SR) * TL; if (ph >= TL) ph -= TL; } } derau(L, 0, v * 0.03, 1e3, 300, 1500, R, 1); derau(K, 0, v * 0.03, 1e3, 300, 1500, R, 1); return [L, K]; },
  kicau: (m, d, v, R) => { const x = kosong(0.9), n = 2 + Math.floor(R() * 4), f = 2700 + R() * 1500; for (let k = 0; k < n; k++) { const i0 = Math.floor((k * 0.13 + R() * 0.03) * SR), nn = Math.floor((0.05 + 0.04 * R()) * SR), g = (R() - 0.4) * 0.5; let p = 0; for (let i = 0; i < nn; i++) { const u = i / nn; p += (TAU * f * (1 + g * u + 0.05 * Math.sin(u * 19))) / SR; if (i0 + i < x.length) x[i0 + i] += Math.sin(p) * Math.sin(Math.PI * u) ** 2 * v * 0.2; } } return dua(x); },
  jangkrik: (m, d, v, R) => { const x = kosong(0.8), f = 3900 + R() * 500; for (let k = 0; k < 9; k++) { const i0 = Math.floor(k * 0.052 * SR), nn = Math.floor(0.03 * SR); for (let i = 0; i < nn; i++) x[i0 + i] += Math.sin((TAU * f * i) / SR) * Math.sin((Math.PI * i) / nn) ** 2 * v * 0.09 * Math.sin((Math.PI * (k + 1)) / 10); } return dua(x); },
};

// ---------- Saringan ----------
/** Saringan orde dua yang dijalankan melingkar (dua putaran) supaya sambungan lagu tetap mulus. */
export function saring(x, jenis, f, q = 0.707, g = 0) {
  const w = (TAU * f) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = 10 ** (g / 40); let b0, b1, b2, a0, a1, a2;
  if (jenis === 'rendah') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (jenis === 'tinggi') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (jenis === 'puncak') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  else { const k = 2 * Math.sqrt(A) * al, t = jenis === 'rakTinggi' ? 1 : -1; b0 = A * (A + 1 + t * (A - 1) * c + k); b1 = -2 * t * A * (A - 1 + t * (A + 1) * c); b2 = A * (A + 1 + t * (A - 1) * c - k); a0 = A + 1 - t * (A - 1) * c + k; a1 = 2 * t * (A - 1 - t * (A + 1) * c); a2 = A + 1 - t * (A - 1) * c - k; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const n = x.length, m = Math.min(n, SR); for (let i = n - m; i < n; i++) { const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; } for (let i = 0; i < n; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } return x;
}

// ---------- Gema ruangan ----------
function fft(re, im, balik) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  let W = fft.w; if (!W || W.n !== n) { W = fft.w = { n, c: new Float64Array(n / 2), s: new Float64Array(n / 2) }; for (let i = 0; i < n / 2; i++) { W.c[i] = Math.cos((TAU * i) / n); W.s[i] = Math.sin((TAU * i) / n); } }
  for (let l = 2; l <= n; l <<= 1) { const h = l >> 1, st = n / l; for (let k = 0, t = 0; k < h; k++, t += st) { const c = W.c[t], s = balik ? W.s[t] : -W.s[t]; for (let i = k; i < n; i += l) { const j = i + h, xr = re[j] * c - im[j] * s, xi = re[j] * s + im[j] * c; re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi; } } }
}
/** Tanggapan ruang: pantulan awal lalu ekor yang tiap pita nadanya meluruh dengan kecepatan sendiri. */
export function ruang({ lama = 2.5, gelap = 0.5, jeda = 0.018, awal = 0.5, benih = 7 }) {
  const n = Math.ceil((lama * 1.05 + jeda) * SR), out = [0, 1].map(k => { const R = acak(benih * 31 + k * 977), x = new Float32Array(n), c = f => 1 - Math.exp((-TAU * f) / SR), c1 = c(260), c2 = c(1300), c3 = c(4600), T = [lama * 1.05, lama, lama * (0.35 + 0.6 * gelap), lama * (0.12 + 0.45 * gelap)].map(t => Math.exp(-6.91 / (t * SR))); let a = 0, b = 0, d = 0; const e = [1, 1, 0.85, 0.45 + 0.4 * gelap], j0 = Math.floor(jeda * SR); for (let i = j0; i < n; i++) { const w = R() * 2 - 1; a += (w - a) * c1; b += (w - b) * c2; d += (w - d) * c3; const p = Math.min(1, (i - j0) / (0.045 * SR)); x[i] = (a * 1.5 * e[0] + (b - a) * e[1] + (d - b) * e[2] + (w - d) * e[3]) * p; for (let q = 0; q < 4; q++) e[q] *= T[q]; } let en = 0; for (const v of x) en += v * v; en = 1 / Math.sqrt(en); for (let i = 0; i < n; i++) x[i] *= en; for (let q = 0; q < 14; q++) { const t = jeda * 0.5 + 0.07 * R() ** 1.3, i = Math.floor(t * SR); if (i < n) x[i] += (R() < 0.5 ? -1 : 1) * awal * 0.3 * Math.exp(-t / 0.035); } return x; }); return out;
}
/** Konvolusi cepat stereo, hasilnya dilipat melingkar sepanjang lagu. */
export function gema(L, K, ir) {
  const P = L.length, m = ir[0].length; let N = 1 << 17; while (N < m * 3.5) N <<= 1; const H = N - m, hr = new Float64Array(N), hi = new Float64Array(N); hr.set(ir[0]); hi.set(ir[1]); fft(hr, hi, false); const oL = new Float32Array(P), oK = new Float32Array(P), re = new Float64Array(N), im = new Float64Array(N), yr = new Float64Array(N), yi = new Float64Array(N);
  for (let s = 0; s < P; s += H) { re.fill(0); im.fill(0); const e = Math.min(H, P - s); for (let i = 0; i < e; i++) { re[i] = L[s + i]; im[i] = K[s + i]; } fft(re, im, false);
    for (let k = 0; k < N; k++) { const j = (N - k) & (N - 1), ar = (re[k] + re[j]) / 2, ai = (im[k] - im[j]) / 2, br = (im[k] + im[j]) / 2, bi = (re[j] - re[k]) / 2, cr = (hr[k] + hr[j]) / 2, ci = (hi[k] - hi[j]) / 2, dr = (hi[k] + hi[j]) / 2, di = (hr[j] - hr[k]) / 2, pr = ar * cr - ai * ci, pi = ar * ci + ai * cr, qr = br * dr - bi * di, qi = br * di + bi * dr; yr[k] = pr - qi; yi[k] = pi + qr; } fft(yr, yi, true); for (let i = 0; i < N; i++) { const p = (s + i) % P; oL[p] += yr[i] / N; oK[p] += yi[i] / N; } } return [oL, oK];
}

// ---------- Meja campur ----------
/** Penyama keras tiap alat (dB), hasil ukur: g = 0 berarti sama keras di telinga. */
export const KAL = { biola: -6.6, biolaPelan: -4.5, biolaPendek: 5, tremolo: -4.8, selo: -5.4, seloPendek: 3.9, bas: -1.9, horn: -5.6, trompet: -3.4, trombon: -2.6, suling: -6.1, seruling: -4.9, klarinet: -5.9, duduk: -6.4, koor: -4.9, koorLembut: -4.2, koorTeriak: -1.4, organ: -5.2, kaca: -5.4, harpa: -6.8, gitar: -5.5, pizz: 1.2, basPetik: -2.2, sembalo: -3.5, celesta: -6.3, glokenspil: -1.5, kotakMusik: -6, vibrafon: -2.5, marimba: -1.5, lonceng: 3, timpani: -1, taiko: -0.5, rebana: 4, senar: 7, kerincing: 16, balok: 13, detak: 13, landasan: 10, rantai: 6, simbal: 5, desir: 2, gong: 8, tepuk: 12, tetes: 3, jangkrik: 8, bara: 9, angin: 2, kicau: 4, sorak: 4 };
/** Kekerasan suara (LUFS terpadu, bobot K) untuk menyamakan volume antar lagu. */
export function lufs(L, K) { const e = [L, K].map(x => { const y = Float32Array.from(x); saring(y, 'rakTinggi', 1682, 0.707, 4); saring(y, 'tinggi', 38, 0.5); return y; }), n = L.length, h = Math.floor(0.1 * SR), w = 4, B = []; for (let i = 0; i + h <= n; i += h) { let s = 0; for (let j = i; j < i + h; j++) s += e[0][j] ** 2 + e[1][j] ** 2; B.push(s / h); } const J = B.map((_, i) => { let s = 0; for (let j = 0; j < w; j++) s += B[(i + j) % B.length]; return s / w; }), rata = a => a.reduce((p, q) => p + q, 0) / a.length, k = z => -0.691 + 10 * Math.log10(z + 1e-12), a = J.filter(z => k(z) > -70), g = k(rata(a)) - 10; return k(rata(a.filter(z => k(z) > g))); }
/**
 * Mainkan daftar jalur jadi satu lapis stereo. jalur = { alat, nada: [{t, d, m, v}], g (dB), pan, gema (dB), eq, legato }.
 * tpd = detik per ketuk, P = panjang lagu dalam sampel.
 */
export function mainkan(jalur, { tpd, P, ir, benih = 1, kering = 0, waktu = t => t * tpd }, lapor) {
  const ML = new Float32Array(P), MK = new Float32Array(P), SL = new Float32Array(P), SK = new Float32Array(P);
  jalur.forEach((j, ji) => {
    const R = acak(benih * 1009 + ji * 97), BL_ = new Float32Array(P), BK = new Float32Array(P), f = ALAT[j.alat]; if (!f) throw new Error('alat? ' + j.alat); const goyang = j.goyang ?? 0.007; let lalu = null;
    for (const q of [...j.nada].sort((a, b) => a.t - b.t)) {
      const sambung = j.legato && lalu && Math.abs(lalu.t + lalu.d - q.t) < 0.02 && Math.abs(lalu.m - q.m) < 13 && lalu.m !== q.m, [a, b] = f(q.m, (waktu(q.t + q.d) - waktu(q.t)) * (j.pendek ?? 1), jepit(q.v * (1 + (R() - 0.5) * 0.1), 0.04, 1), R, sambung ? lalu.m : null); lalu = q;
      const i0 = Math.round((waktu(q.t) + (R() - 0.5) * 2 * goyang) * SR), pan = jepit((j.pan ?? 0) + (j.sebar ? (R() * 2 - 1) * j.sebar : 0) + (j.lebarNada ? ((q.m - 66) / 30) * j.lebarNada : 0), -1, 1), gl = Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2, gr = Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
      for (let i = 0, p = ((i0 % P) + P) % P; i < a.length; i++) { BL_[p] += a[i] * gl; BK[p] += b[i] * gr; if (++p === P) p = 0; }
    }
    for (const [t, fr, qq, g] of j.eq ?? []) { saring(BL_, t, fr, qq, g); saring(BK, t, fr, qq, g); }
    const g = db((j.g ?? 0) + (KAL[j.alat] ?? 0)), s = db(j.gema ?? -12) * g; lapor?.(j, BL_, BK, g); for (let i = 0; i < P; i++) { ML[i] += BL_[i] * g; MK[i] += BK[i] * g; SL[i] += BL_[i] * s; SK[i] += BK[i] * s; }
  });
  saring(SL, 'tinggi', 140); saring(SK, 'tinggi', 140); const [a, b] = gema(SL, SK, ir), k = db(kering); for (let i = 0; i < P; i++) { ML[i] = ML[i] * k + a[i]; MK[i] = MK[i] * k + b[i]; } saring(ML, 'tinggi', 32); saring(MK, 'tinggi', 32); return [ML, MK];
}
/** Setel ke kekerasan sasaran lalu tahan puncaknya dengan lengkung halus. */
export function kuasai([L, K], sasaran, batas = 0.89) { const g = db(sasaran - lufs(L, K)); let mx = 0; const lunak = x => { const a = Math.abs(x), t = batas * 0.72; if (a <= t) return x; const s = batas - t; return Math.sign(x) * (t + s * Math.tanh((a - t) / s)); }; for (let i = 0; i < L.length; i++) { mx = Math.max(mx, Math.abs(L[i] * g), Math.abs(K[i] * g)); L[i] = lunak(L[i] * g); K[i] = lunak(K[i] * g); } return { gain: g, puncak: mx }; }
