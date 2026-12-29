/**
 * Gambar kecil untuk layar kustomisasi, tas, dan toko: dipotong langsung dari lembar konsep
 * (karakter/kustomisasi dan karakter/konsep_3_sisi), latarnya dibuang, lalu dikemas jadi satu atlas.
 *   node tools/mini.mjs            → public/tex/mini.webp + src/mini.ts
 * Pilihan wajah tidak ada gambarnya di lembar, jadi diambil dari model game (tools/mini-wajah/*.png bila ada).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const K = fileURLToPath(new URL('../../karakter/', import.meta.url)), OUT = fileURLToPath(new URL('../', import.meta.url)), S = 112, KOL = 10;
const baca = (f, w = 1344, h = 756, fmt = 'rgb24') => ({ w, h, d: execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', `scale=${w}:${h}`, '-f', 'rawvideo', '-pix_fmt', fmt, '-'], { maxBuffer: 64e6 }) });
const img = {}, buka = n => (img[n] ??= baca(K + (n.startsWith('kustom') ? 'kustomisasi/' : 'konsep_3_sisi/') + n + '.jpg'));
/** Buang latar: menjalar dari tepi potongan selama warnanya dekat dengan latar di baris itu dan tidak melompati garis tepi gambar. */
function potong(n, x0, y0, w, h, o = {}) {
  const I = buka(n), D = I.d, at = (x, y) => (y * I.w + x) * 3, A = new Uint8Array(w * h).fill(255), q = [], beda = (p, r) => Math.abs(D[p] - r[0]) + Math.abs(D[p + 1] - r[1]) + Math.abs(D[p + 2] - r[2]);
  // Warna latar tiap baris: nilai tengah dari piksel di pinggir potongan (atau kolom kosong yang ditunjuk)
  const lat = Array.from({ length: h }, (_, y) => { const c = o.kolom ? Array.from({ length: 18 }, (_, i) => o.kolom + i) : [...Array(5).keys()].flatMap(i => [x0 + i, x0 + w - 1 - i]), v = c.map(x => at(Math.min(I.w - 1, Math.max(0, x)), y0 + y)), m = k => v.map(p => D[p + k]).sort((a, b) => a - b)[v.length >> 1]; return [m(0), m(1), m(2)]; });
  const coba = (x, y, px) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; if (!A[i]) return; const p = at(x0 + x, y0 + y); if (beda(p, lat[y]) > (o.jauh ?? 60)) return; if (px >= 0 && Math.abs(D[p] - D[px]) + Math.abs(D[p + 1] - D[px + 1]) + Math.abs(D[p + 2] - D[px + 2]) > (o.lompat ?? 24)) return; A[i] = 0; q.push(x, y); };
  if (!o.utuh) { for (let x = 0; x < w; x++) { coba(x, 0, -1); if (!o.bawah) coba(x, h - 1, -1); } for (let y = 0; y < h; y++) { coba(0, y, -1); coba(w - 1, y, -1); } for (const [x, y] of o.benih ?? []) coba(x - x0, y - y0, -1); while (q.length) { const y = q.pop(), x = q.pop(), p = at(x0 + x, y0 + y); coba(x + 1, y, p); coba(x - 1, y, p); coba(x, y + 1, p); coba(x, y - 1, p); } }
  for (const [a, b, c, d] of o.buang ?? []) for (let y = Math.max(0, b - y0); y < Math.min(h, d - y0); y++) for (let x = Math.max(0, a - x0); x < Math.min(w, c - x0); x++) A[y * w + x] = 0;
  // Serpihan kecil yang terpisah dari barangnya adalah sisa tulisan atau garis lembar (percikan tongkat dibiarkan)
  if (!o.utuh && !o.percik) { const L = new Int32Array(w * h), luas = [0]; for (let i = 0; i < w * h; i++) { if (!A[i] || L[i]) continue; const n = luas.length, t = [i]; L[i] = n; let c = 0; while (t.length) { const p = t.pop(), x = p % w; c++; for (const k of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (k >= 0 && k < w * h && A[k] && !L[k]) { L[k] = n; t.push(k); } } luas.push(c); } const besar = Math.max(...luas); for (let i = 0; i < w * h; i++) if (L[i] && luas[L[i]] < besar * (o.serpih ?? 0.035)) A[i] = 0; }
  // Kikis satu piksel supaya sisa warna latar di tepi ikut hilang, lalu haluskan
  const E = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, m = 255; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = Math.min(w - 1, Math.max(0, x + i)), Y = Math.min(h - 1, Math.max(0, y + j)), v = A[Y * w + X]; s += v; m = Math.min(m, v); } let e = o.utuh ? 1 : ((m * 0.45 + (s / 9) * 0.55) / 255) * (A[y * w + x] ? 1 : 0.4); if (o.pudar) e *= Math.min(1, (h - y) / o.pudar); if (o.bulat) { const d = Math.hypot((x + 0.5) / w - 0.5, (y + 0.5) / h - 0.5) * 2; e *= Math.max(0, Math.min(1, (1.0 - d) / o.bulat)); } E[y * w + x] = e; }
  return { w, h, rgba: (x, y) => { const p = at(x0 + x, y0 + y); return [D[p], D[p + 1], D[p + 2], E[y * w + x]]; }, cermin: o.cermin };
}
/** Perkecil (rata-rata luas, alfa terkali) ke tengah petak S×S. */
function petak(c) {
  const k = Math.max(c.w, c.h) / S, out = new Uint8ClampedArray(S * S * 4), ox = (S - c.w / k) / 2, oy = (S - c.h / k) / 2;
  for (let Y = 0; Y < S; Y++) for (let X = 0; X < S; X++) { let r = 0, g = 0, b = 0, a = 0, n = 0; const x1 = (X - ox) * k, y1 = (Y - oy) * k; for (let y = Math.floor(y1); y < y1 + k; y++) for (let x = Math.floor(x1); x < x1 + k; x++) { n++; const xx = c.cermin ? c.w - 1 - x : x; if (xx < 0 || y < 0 || xx >= c.w || y >= c.h) continue; const [R, G, B, A] = c.rgba(xx, y); r += R * A; g += G * A; b += B * A; a += A; } const i = (Y * S + X) * 4; if (a > 0) { out[i] = r / a; out[i + 1] = g / a; out[i + 2] = b / a; out[i + 3] = (a / n) * 255; } }
  return out;
}
const RW = 'kustom_rambut_wajah', PJ = 'kustom_pakaian_jubah_sepatu', D = {}, kotak = (cx, cy, s) => [Math.round(cx - s / 2), Math.round(cy - s / 2), s, s];
const rb = (id, cx, y, s = 146, o = {}) => { D['r_' + id] = [RW, Math.round(cx - s / 2), y, s, s, { bawah: 1, pudar: 12, jauh: 74, lompat: 16, ...o }]; }, it = (id, cx, cy, w, h = w, o = {}) => { D[id] = [PJ, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h, { jauh: 96, lompat: 15, ...o }]; }, tk = (id, f, x, y, w, h, o = {}) => { D[id] = [f, x, y, w, h, { jauh: 70, lompat: 20, ...o }]; };
// ---- Lembar 1: rambut ----
rb('spiky_hero', 206, 141); rb('high_ponytail', 532, 141); rb('sleek_rival', 826, 141); rb('wavy_bob', 1137, 141); rb('scholar_tousled', 206, 314); rb('long_flowing', 516, 314); rb('curly_warm', 826, 314); rb('twin_braids', 1137, 314);
// ---- Lembar 2: pakaian, jubah, sepatu, topi, tongkat ----
it('seragam_default', 195, 178, 150); it('forest_mantle', 513, 178, 150); it('aetheris_runebound', 832, 178, 150); it('pyrenguard_plate', 1149, 178, 150);
it('jubah_akademi', 196, 371, 146, 146, { buang: [[120, 290, 272, 307]] }); it('jubah_panjang_vesperyn', 513, 371, 146); it('jubah_bintang', 826, 371, 146, 146, { percik: 1 }); it('jubah_gerhana', 1151, 371, 176, 146, { buang: [[1050, 296, 1092, 330], [1060, 296, 1100, 310]] });
it('sepatu_akademi', 137, 536, 116, 66); it('bot_zirah_api', 331, 533, 98, 78); it('bot_bertali_tinggi', 525, 526, 98, 92); it('bot_obsidian_rune', 717, 526, 104, 92);
it('topi_penyihir_klasik', 922, 526, 140, 88); it('mahkota_rune', 1077, 538, 116, 62); it('mahkota_gerhana', 1228, 526, 106, 88);
it('ashwood_spark', 168, 676, 190, 110, { percik: 1, buang: [[146, 700, 270, 735], [70, 600, 236, 634], [70, 600, 360, 628]] }); it('phoenix_ebony', 420, 674, 204, 112, { percik: 1, buang: [[398, 702, 530, 735], [300, 600, 470, 634], [466, 600, 540, 626]] }); it('serpent_willow', 668, 676, 186, 110, { percik: 1, buang: [[646, 702, 762, 735]] }); it('aether_willow', 925, 672, 200, 112, { percik: 1, buang: [[872, 702, 1030, 735]] }); it('northstar_relic', 1175, 674, 200, 120, { percik: 1, buang: [[1144, 702, 1290, 735]] });
// ---- Lembar tiga sisi: barang yang tidak ada di lembar kustomisasi ----
tk('vesperyn_coat', '03_damien_vex', 178, 150, 190, 230, { bulat: 0.35 }); tk('shadow_alchemist', '04_selene_noctis', 160, 170, 224, 260, { bulat: 0.35 }); tk('starlight_tunic', '06_aria_celestia', 176, 200, 216, 270, { bulat: 0.35 }); tk('eclipse_archmage', '10_lord_malakor', 184, 150, 240, 300, { bulat: 0.35 });
tk('jubah_bahu_api', '02_lyra_solenne', 862, 190, 206, 366, { serpih: 0.2, jauh: 110, lompat: 26, buang: [[1024, 372, 1100, 600], [862, 186, 962, 262], [862, 320, 912, 350]] }); tk('jubah_tudung_hutan', '07_rowan_greymane', 872, 164, 290, 396); tk('bot_ramping_perak', '03_damien_vex', 178, 596, 200, 112, { buang: [[238, 667, 318, 678]] }); tk('bot_petualang_hutan', '07_rowan_greymane', 222, 552, 206, 148, { jauh: 90, buang: [[222, 692, 428, 700]] }); tk('jepit_phoenix', '02_lyra_solenne', 284, 74, 60, 60, { jauh: 90, lompat: 30, bulat: 0.25 });
tk('oak_amber', '07_rowan_greymane', 92, 424, 122, 142, { bulat: 0.18, serpih: 0.2 }); tk('starlight_crescent', '06_aria_celestia', 52, 418, 104, 104, { bulat: 0.14, serpih: 0.2 }); tk('eclipse_staff', '10_lord_malakor', 48, 44, 134, 176);
tk('r_archmage_long', '09_archmage_alaric', 196, 68, 160, 160, { bawah: 1, pudar: 16 }); tk('r_eclipse_wild', '10_lord_malakor', 222, 56, 162, 162, { bawah: 1, pudar: 16 });
// ---- Potret tokoh ----
for (const [id, f, cx, y, s, o] of [['kaelen', '01_kaelen_ashford', 280, 50, 190], ['lyra', '02_lyra_solenne', 290, 78, 190, { jauh: 120, lompat: 30 }], ['damien', '03_damien_vex', 272, 62, 190], ['selene', '04_selene_noctis', 276, 66, 190], ['orion', '05_orion_sterling', 292, 50, 190], ['aria', '06_aria_celestia', 284, 46, 222], ['rowan', '07_rowan_greymane', 320, 50, 190], ['freya', '08_freya_meadow', 301, 68, 190], ['alaric', '09_archmage_alaric', 276, 66, 190], ['malrik', '10_lord_malakor', 303, 54, 196]]) tk('p_' + id, f, Math.round(cx - s / 2), y, s, s, { bawah: 1, pudar: 26, ...o });

const kemas = () => {
  const foto = OUT + 'tools/mini-model/', E = Object.entries(D).map(([id, a]) => [id, petak(potong(...a))]);
  if (existsSync(foto)) for (const f of readdirSync(foto).filter(f => f.endsWith('.png')).sort()) { const r = baca(foto + f, S, S, 'rgba'); E.push([f.slice(0, -4), new Uint8ClampedArray(r.d)]); }
  const bar = Math.ceil(E.length / KOL), W = S * KOL, H = S * bar, buf = Buffer.alloc(W * H * 4); E.forEach(([, d], i) => { const X = (i % KOL) * S, Y = Math.floor(i / KOL) * S; for (let y = 0; y < S; y++) Buffer.from(d.buffer, y * S * 4, S * 4).copy(buf, ((Y + y) * W + X) * 4); });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-quality', '86', '-compression_level', '6', OUT + 'public/tex/mini.webp'], { input: buf });
  writeFileSync(OUT + 'src/mini.ts', `/** Dibuat oleh tools/mini.mjs, jangan disunting langsung. Atlas ${KOL}×${bar} petak. */\nconst A = '${E.map(e => e[0]).join(' ')}'.split(' ');\n/** Gambar kecil dari lembar konsep. Kosong bila barangnya memang tidak punya gambar. */\nexport const mini = (id: string, cls = '') => { const i = A.indexOf(id); return i < 0 ? '' : \`<i class="mini \${cls}" style="background-position:\${((i % ${KOL}) / ${KOL - 1}) * 100}% \${(Math.floor(i / ${KOL}) / ${Math.max(1, bar - 1)}) * 100}%"></i>\`; };\nexport const adaMini = (id: string) => A.includes(id);\nexport const MINI_BARIS = ${bar};\n`); console.log(E.length, 'gambar', W, H);
};
kemas();
