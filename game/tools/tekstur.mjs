/**
 * Mengambil corak pakaian LANGSUNG dari lembar konsep (../karakter/konsep_3_sisi) lalu meluruskannya jadi tekstur model.
 * Jalankan: node tools/tekstur.mjs [nama ...]   → public/tex/<nama>.webp + src/render/potongan.ts
 * Jenis potongan (semua angka = piksel gambar konsep):
*/
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { POTONGAN } from './potongan.mjs';
import { POLA } from '../src/render/pola.ts';
const here = fileURLToPath(new URL('.', import.meta.url)), SRC = here + '../../karakter/konsep_3_sisi/', OUT = here + '../public/tex/', META = here + '../src/render/potongan.ts';
mkdirSync(OUT, { recursive: true });
const S = 2, W = 1344 * S, H = 756 * S;
const load = f => execFileSync('ffmpeg', ['-v', 'error', '-i', `${SRC}${f}.jpg`, '-vf', `scale=${W}:${H}:flags=lanczos,bilateral=sigmaS=2:sigmaR=0.045,cas=0.55`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 });
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const inside = (p, x, y) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a) k = !k; } return k; };
const at = (L, y, k) => { if (y <= L[0][0]) return L[0][k]; for (let i = 1; i < L.length; i++) if (y <= L[i][0]) { const a = L[i - 1], b = L[i], t = (y - a[0]) / (b[0] - a[0]); return a[k] + (b[k] - a[k]) * t; } return L[L.length - 1][k]; };
/** Isi bagian di luar potongan dengan warna tepinya yang dijalarkan bertingkat (pull-push): tidak ada blok rata maupun garis sambungan. */
function jalar(px, A, w, h, dasar) {
  const L = [{ w, h, d: new Float32Array(w * h * 4) }]; /* hanya warna kain (mirip warna dasar) yang boleh melebar; pita tepi emas dan garis hitam ditahan */ for (let o = 0; o < w * h; o++) { const e = A[o] ? (px[o * 4] - dasar[0]) ** 2 + (px[o * 4 + 1] - dasar[1]) ** 2 + (px[o * 4 + 2] - dasar[2]) ** 2 : 0, a = A[o] * (0.0002 + Math.exp(-e / 2600)); for (let k = 0; k < 3; k++) L[0].d[o * 4 + k] = px[o * 4 + k] * a; L[0].d[o * 4 + 3] = a; }
  while (L.at(-1).w > 1 || L.at(-1).h > 1) { const a = L.at(-1), W2 = (a.w + 1) >> 1, H2 = (a.h + 1) >> 1, d = new Float32Array(W2 * H2 * 4); for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) for (let k = 0; k < 4; k++) d[((y >> 1) * W2 + (x >> 1)) * 4 + k] += a.d[(y * a.w + x) * 4 + k]; for (let o = 0; o < W2 * H2; o++) { const s = d[o * 4 + 3]; if (s > 1) for (let k = 0; k < 4; k++) d[o * 4 + k] /= s; } L.push({ w: W2, h: H2, d }); }
  for (let i = L.length - 2; i >= 0; i--) { const a = L[i], b = L[i + 1]; for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const o = (y * a.w + x) * 4, m = 1 - Math.min(1, a.d[o + 3]); if (m <= 0) continue; const X = Math.max(0, Math.min(b.w - 1, (x + 0.5) / 2 - 0.5)), Y = Math.max(0, Math.min(b.h - 1, (y + 0.5) / 2 - 0.5)), x0 = X | 0, y0 = Y | 0, x1 = Math.min(b.w - 1, x0 + 1), y1 = Math.min(b.h - 1, y0 + 1), fx = X - x0, fy = Y - y0; for (let k = 0; k < 4; k++) a.d[o + k] += m * ((b.d[(y0 * b.w + x0) * 4 + k] * (1 - fx) + b.d[(y0 * b.w + x1) * 4 + k] * fx) * (1 - fy) + (b.d[(y1 * b.w + x0) * 4 + k] * (1 - fx) + b.d[(y1 * b.w + x1) * 4 + k] * fx) * fy); } }
  for (let o = 0; o < w * h; o++) if (!A[o]) { const s = L[0].d[o * 4 + 3] || 1; for (let k = 0; k < 3; k++) px[o * 4 + k] = L[0].d[o * 4 + k] / s; }
}
const anak = process.argv[2] === '--satu', args = process.argv.slice(anak ? 3 : 2), names = args.length ? args : Object.keys(POTONGAN), HASIL = {};
let meta = {}, lebar = {}, kotak = {}; if (existsSync(META)) { const t = readFileSync(META, 'utf8'), g = k => JSON.parse(t.match(new RegExp(`${k}: [^=]*=\\s*(\\{[\\s\\S]*?\\n?\\});`))?.[1] ?? '{}'); meta = g('POT'); lebar = g('LEBAR'); kotak = g('KOTAK'); }
// beberapa tokoh dikerjakan bersamaan (3 proses), hasilnya digabung di sini
if (!anak) { const q = [...names]; await Promise.all([0, 1, 2].map(async () => { for (let n; (n = q.shift()); ) { const out = await new Promise((r, j) => execFile(process.execPath, [fileURLToPath(import.meta.url), '--satu', n], { maxBuffer: 1 << 24 }, (e, a, b) => (e ? j(new Error(b || e.message)) : r(a)))); const [log, js] = out.trim().split('\n'); console.log(log); HASIL[n] = JSON.parse(js); } })); for (const n of names) { meta[n] = HASIL[n].meta; Object.assign(lebar, HASIL[n].lebar); Object.assign(kotak, HASIL[n].kotak); } }
else for (const n of names) {
  const D = POTONGAN[n], im = load(D.f);
  const get = (x, y) => { const X = Math.max(0, Math.min(W - 1.001, x * S + 0.5)), Y = Math.max(0, Math.min(H - 1.001, y * S + 0.5)), i = X | 0, j = Y | 0, a = X - i, b = Y - j, o = (j * W + i) * 3, q = []; for (let k = 0; k < 3; k++) q.push((im[o + k] * (1 - a) + im[o + 3 + k] * a) * (1 - b) + (im[o + W * 3 + k] * (1 - a) + im[o + W * 3 + 3 + k] * a) * b); return q; };
  const cut = [];
  for (const [id, p] of Object.entries(D.p)) {
    const d = p.d ?? 1.5, ow = Math.round((p.ow ?? p.w) * d), oh = Math.round((p.oh ?? p.h) * d), px = new Float32Array(ow * oh * 4);
    for (let j = 0; j < oh; j++) for (let i = 0; i < ow; i++) {
      const u = (i + 0.5) / ow, v = (j + 0.5) / oh, o = (j * ow + i) * 4; let x, y, ok = true;
      if (p.t === 'bidang') { const xm = p.x + u * p.w; x = (p.ax ?? (p.blk ? D.cb : D.cx)) + (p.luar ?? 1) * xm / D.k; y = 700 - (700 - p.y - v * p.h) / D.k; }
      else if (p.t === 'jalur') { const L = p.g, len = [0]; for (let k = 1; k < L.length; k++) len.push(len[k - 1] + Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1])); const s = v * len[len.length - 1], uu = p.balik ? 1 - u : u; let k = 1; while (k < L.length - 1 && len[k] < s) k++; const a = L[k - 1], b = L[k], t = (s - len[k - 1]) / (len[k] - len[k - 1]), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), h = (a[2] + (b[2] - a[2]) * t) * (uu * 2 - 1); x = a[0] + dx * t + (dy / l) * h; y = a[1] + dy * t - (dx / l) * h; if (p.tegak) { x = a[0] + dx * t + h; y = a[1] + dy * t; } }
      else {
        // jubah: titik kain (s, v) → tempatnya di gambar; `satu` = kain sebelah pundak saja
        const f = POLA[p.pola], art = q => 700 - q[1] / D.k;
        if (p.satu) { const q = f(1 - u, v); x = p.cq - q[0] / D.k; y = art(q); }
        else { const s = (0.5 - u) * 2, a = Math.abs(s), q = f(s, v); y = art(q);
          if (a <= p.s) { let m = 1; for (let k = 0.4; k <= p.s + 0.001; k += 0.04) m = Math.max(m, f(k, v)[0]); const hw = (at(p.sil, y, 2) - at(p.sil, y, 1)) / 2 - 3, cx = (at(p.sil, y, 2) + at(p.sil, y, 1)) / 2; x = cx - (q[0] / m) * hw; }
          else if (p.dep) { x = p.dep.cx + Math.abs(q[0]) / D.k; ok = p.dep.m.some(P => inside(P, x, y)); const c = get(x, y); px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = ok ? 1 : 0; continue; }
          else { px[o + 3] = 0; continue; } }
      }
      if (p.m) ok = p.m.some(P => inside(P, x, y)); if (ok && p.lubang?.some(P => inside(P, x, y))) ok = false; if (ok && p.kunci) { const c = get(x, y), lo = Math.min(...c); if (lo > p.kunci && Math.max(...c) - lo < 34) ok = false; }
      const c = get(x, y); px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = ok ? 1 : 0;
    }
    let keep = null; if (p.luarHem) { keep = new Uint8Array(ow * oh); for (let i = 0; i < ow; i++) { let low = -1; for (let j = oh - 1; j >= 0; j--) if (px[(j * ow + i) * 4 + 3]) { low = j; break; } const front = Math.abs((0.5 - (i + 0.5) / ow) * 2) > p.s; for (let j = 0; j < oh; j++) keep[j * ow + i] = front || low < 0 || j <= low ? 1 : 0; } }
    // garis tepi hitam dan sisa latar di pinggir potongan dibuang dulu supaya tidak ikut melebar
    if (p.c && p.t === 'bidang') for (let it = Math.round(2.3 * d); it > 0; it--) { const e = []; for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) { const o = y * ow + x; if (px[o * 4 + 3] && ((x > 0 && !px[(o - 1) * 4 + 3]) || (x < ow - 1 && !px[(o + 1) * 4 + 3]) || (y > 0 && !px[(o - ow) * 4 + 3]) || (y < oh - 1 && !px[(o + ow) * 4 + 3]))) e.push(o); } for (const o of e) px[o * 4 + 3] = 0; }
    // luar poligon: warna dasar (dibaurkan sedikit di tepi) atau dijalarkan dari tepi supaya tidak ada garis latar
    const bl = Math.round(3 * d); let front = []; for (let o = 0; o < ow * oh; o++) if (!px[o * 4 + 3]) front.push(o);
    const A = new Float32Array(ow * oh); for (let o = 0; o < ow * oh; o++) A[o] = px[o * 4 + 3];
    for (let it = 0; front.length && it < (p.c ? bl : 400); it++) { const nx = [], set = []; for (const o of front) { const x = o % ow, y = (o / ow) | 0; let r = 0, g = 0, b = 0, k = 0; for (const [a, c] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) { const X = x + a, Y = y + c; if (X < 0 || Y < 0 || X >= ow || Y >= oh) continue; const e = Y * ow + X; if (px[e * 4 + 3]) { r += px[e * 4]; g += px[e * 4 + 1]; b += px[e * 4 + 2]; k++; } } if (k) set.push([o, r / k, g / k, b / k, it + 1]); else nx.push(o); } if (!set.length) break; const B = p.c ? hex(p.c) : null; for (const [o, r, g, b, w] of set) { const q = B ? Math.min(1, w / bl) : 0; px[o * 4] = r + ((B?.[0] ?? 0) - r) * q; px[o * 4 + 1] = g + ((B?.[1] ?? 0) - g) * q; px[o * 4 + 2] = b + ((B?.[2] ?? 0) - b) * q; px[o * 4 + 3] = 1; } front = nx; }
    if (p.c && p.t !== 'jubah') jalar(px, A, ow, oh, hex(p.c));
    else if (p.c) { const B = hex(p.c); for (const o of front) { px[o * 4] = B[0]; px[o * 4 + 1] = B[1]; px[o * 4 + 2] = B[2]; } }
    const buf = Buffer.alloc(ow * oh * 4), g = p.gain ?? 1; for (let o = 0; o < ow * oh; o++) { for (let k = 0; k < 3; k++) buf[o * 4 + k] = Math.max(0, Math.min(255, px[o * 4 + k] * g)); buf[o * 4 + 3] = keep ? keep[o] * 255 : (p.c && p.t !== 'jubah') || p.penuh ? 255 : A[o] * 255; }
    cut.push({ id, w: ow, h: oh, buf });
  }
  // susun rak
  cut.sort((a, b) => b.h - a.h); const AW = Math.max(1024, ...cut.map(c => c.w + 4)); let x = 2, y = 2, sh = 0; for (const c of cut) { if (x + c.w + 2 > AW) { x = 2; y += sh + 4; sh = 0; } c.x = x; c.y = y; x += c.w + 4; sh = Math.max(sh, c.h); } const AH = (y + sh + 3) & ~1;
  const at0 = Buffer.alloc(AW * AH * 4); for (const c of cut) for (let j = 0; j < c.h; j++) c.buf.copy(at0, ((c.y + j) * AW + c.x) * 4, j * c.w * 4, (j + 1) * c.w * 4);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${AW}x${AH}`, '-i', '-', '-c:v', 'libwebp', '-quality', '88', '-compression_level', '6', `${OUT}${n}.webp`], { input: at0, maxBuffer: 1 << 28 });
  meta[n] = Object.fromEntries(cut.map(c => [c.id, [c.x, c.y, c.w, c.h]]));
  for (const [id, p] of Object.entries(D.p)) if (p.t === 'jalur') { const L = p.g, len = [0]; for (let k = 1; k < L.length; k++) len.push(len[k - 1] + (p.tegak ? L[k][1] - L[k - 1][1] : Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1]))); lebar[`${n}.${id}`] = [...L.map((q, k) => [+(len[k] / len.at(-1)).toFixed(3), +(q[2] * D.k).toFixed(1)]), ...(p.tegak ? [[2, +(700 - (700 - L[0][1]) * D.k).toFixed(1)], [3, +(700 - (700 - L.at(-1)[1]) * D.k).toFixed(1)]] : [])]; } console.log(n, AW + 'x' + AH, readFileSync(`${OUT}${n}.webp`).length >> 10, 'KB', cut.map(c => `${c.id} ${c.w}x${c.h}`).join(', '));
}
if (anak) console.log(JSON.stringify({ meta: meta[names[0]], kotak: Object.fromEntries(Object.entries(POTONGAN[names[0]].p).filter(([, p]) => p.t !== 'jubah').map(([id, p]) => { const k = POTONGAN[names[0]].k, Y = y => +(700 - (700 - y) * k).toFixed(1); return [`${names[0]}.${id}`, p.t === 'bidang' ? [p.x, p.y, p.w, p.h] : p.tegak ? [-p.w / 2, Y(p.g[0][1]), p.w, +(Y(p.g.at(-1)[1]) - Y(p.g[0][1])).toFixed(1)] : [-p.w / 2, 0, p.w, p.h]]; })), lebar: Object.fromEntries(Object.entries(lebar).filter(([k]) => k.startsWith(names[0] + '.'))) }));
const rapi = o => JSON.stringify(o, null, 1).replace(/\n\s{3,}/g, ' ').replace(/\[\s+/g, '[').replace(/\s+\]/g, ']');
if (!anak) writeFileSync(META, `// Dibuat oleh tools/tekstur.mjs, jangan disunting. POT: [x, y, lebar, tinggi] di public/tex/<nama>.webp\nexport const POT: Record<string, Record<string, [number, number, number, number]>> = ${rapi(meta)};\n/** Setengah lebar sepanjang jalur: [0..1, piksel model]; untuk jalur tegak ditambah [2, y awal], [3, y akhir]. */\nexport const LEBAR: Record<string, [number, number][]> = ${JSON.stringify(lebar).replace(/\],"/g, '],\n "')};\n/** Letak potongan di badan: [x, y, lebar, tinggi] satuan model dari garis tengah. */\nexport const KOTAK: Record<string, [number, number, number, number]> = ${JSON.stringify(kotak).replace(/\],"/g, '],\n "')};\n`);
