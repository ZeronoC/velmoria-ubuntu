/**
 * Membuat musik game dari partitur di tools/musik/lagu.mjs -> public/musik/*.mp3 + src/musik.ts
 *   node tools/musik.mjs                semua lagu
 *   node tools/musik.mjs hutan,menara   lagu tertentu
 *   node tools/musik.mjs --lapor hutan  tampilkan imbangan keras tiap alat
 * Perlu ffmpeg di PATH untuk mengubah hasilnya menjadi MP3. Berkas diberi sambungan 0,25 detik di depan dan belakang
 * (isi lagu yang berulang), jadi pengulangan tetap mulus walau pembaca MP3 di tiap browser menambah jeda awal berbeda.
 */
import { spawnSync } from 'node:child_process'; import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { LAGU } from './musik/lagu.mjs'; import { petaWaktu } from './musik/nada.mjs'; import { SR, kuasai, lufs, mainkan, ruang } from './musik/mesin.mjs';
const arg = process.argv.slice(2), lapor = arg.includes('--lapor'), pilih = arg.find(a => !a.startsWith('--'))?.split(',') ?? Object.keys(LAGU), OUT = new URL('../public/musik/', import.meta.url), SAMBUNG = 0.25; mkdirSync(OUT, { recursive: true });
const waktuLagu = L => petaWaktu(L.K.nb * L.K.bar, L.tpd, L.K.bar, L.lambat, L.ayun);
for (const id of arg.includes('--daftar') ? [] : pilih) {
  const L = LAGU[id](), W = waktuLagu(L), ir = ruang(L.ruang);
  for (const lp of ['a', 'b']) { if (!L[lp]) continue; const t0 = performance.now(), catat = [];
    const M = mainkan(L[lp], { tpd: L.tpd, P: W.P, ir, benih: id.length * 7 + (lp === 'b' ? 100 : 0), waktu: W.waktu }, lapor ? (j, a, b, g) => catat.push([j.alat, lufs(a, b) + 20 * Math.log10(g), j.g ?? 0]) : undefined), hasil = kuasai(M, L.lufs + (lp === 'b' ? 2.5 : 0)), [A, B] = M, n = Math.round(SAMBUNG * SR), ex = L.sekali ? 0 : n, tot = A.length + 2 * ex, buf = new Float32Array(tot * 2); for (let i = 0; i < tot; i++) { const p = (i - ex + A.length * 2) % A.length, f = L.sekali ? Math.min(1, (A.length - i) / (0.6 * SR)) : 1; buf[2 * i] = A[p] * f; buf[2 * i + 1] = B[p] * f; }
    const nama = id + (lp === 'b' ? '_b' : '') + '.mp3', out = new URL(nama, OUT).pathname.replace(/^\/([A-Z]:)/i, '$1'), q = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', '-joint_stereo', '1', '-map_metadata', '-1', '-id3v2_version', '0', decodeURIComponent(out)], { input: Buffer.from(buf.buffer), maxBuffer: 1 << 26 }); if (q.status !== 0) { console.error(String(q.stderr)); process.exit(1); }
    console.log(nama.padEnd(18), W.detik.toFixed(1) + ' dtk', 'LUFS', lufs(A, B).toFixed(1), 'puncak', hasil.puncak.toFixed(2), Math.round(statSync(new URL(nama, OUT)).size / 1024) + ' KB', ((performance.now() - t0) / 1000).toFixed(1) + ' dtk hitung');
    if (lapor) { const k = 20 * Math.log10(hasil.gain); for (const [a, l, g] of catat.sort((x, y) => y[1] - x[1])) console.log('   ', a.padEnd(13), (l + k).toFixed(1).padStart(6), 'g', g); } } }
const daftar = Object.entries(LAGU).map(([id, f]) => { const L = f(), W = waktuLagu(L); return `  ${id}: { detik: ${(W.P / SR).toFixed(5)}${L.b ? ', tarung: true' : ''}${L.sekali ? ', sekali: true' : ''} },`; }).join('\n');
writeFileSync(new URL('../src/musik.ts', import.meta.url), `/** Dibuat oleh tools/musik.mjs. detik = panjang satu putaran; tarung = punya lapis pertarungan "<nama>_b". */\nexport const SAMBUNG = ${SAMBUNG};\nexport const MUSIK: Record<string, { detik: number; tarung?: boolean; sekali?: boolean }> = {\n${daftar}\n};\n`);
