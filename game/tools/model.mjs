/**
 * Menyiapkan model karakter .glb (rangka Mixamo) untuk game: node tools/model.mjs
 * Asli di karakter/model_3d/ tidak diubah; hasilnya ditulis ke public/model/.
 *
 * Rangka otomatis mengikat jubah ke tulang lengan karena keduanya berdekatan, jadi jubah ikut terayun bersama lengan.
 * Di sini jubah dipisahkan dari lengan lewat jarak di sepanjang permukaan (lengan dicapai langsung dari tangan, jubah harus lewat bahu),
 * lalu diikat ke tiga tulang baru: velmoria:Jubah1-3, yang digerakkan oleh src/render/model.ts.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const AKAR = path.join(import.meta.dirname, '..', '..'), KELUAR = path.join(import.meta.dirname, '..', 'public', 'model');
const DAFTAR = [['01_kaelen_ashford_tanpa_tongkat.glb', 'kaelen_kosong.glb'], ['01_kaelen_ashford_dengan_tongkat.glb', 'kaelen_tongkat.glb']];
const T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, C = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), halus = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const kurang = (a, b) => a.map((v, i) => v - b[i]), jarak = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Titik terdekat pada garis patah: [jarak ke garis, panjang yang sudah ditempuh]. */
function garis(p, G) {
  let r = 1e9, s = 0, S = 0;
  for (let i = 0; i < G.length - 1; i++) { const d = kurang(G[i + 1], G[i]), L = Math.hypot(...d), t = clamp(kurang(p, G[i]).reduce((a, v, k) => a + v * d[k], 0) / (L * L)), q = jarak(p, G[i].map((v, k) => v + d[k] * t)); if (q < r) { r = q; s = S + L * t; } S += L; }
  return [r, s];
}

function siapkan(asal, tujuan) {
  const b = readFileSync(path.join(AKAR, 'karakter', 'model_3d', asal)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = Buffer.from(b.subarray(28 + n, 28 + n + b.readUInt32LE(20 + n)));
  const lihat = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], A = T[a.componentType], c = C[a.type], o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), st = v.byteStride ?? A.BYTES_PER_ELEMENT * c; return { c, n: a.count, A, at: k => o + k * st }; };
  const baca = i => { const L = lihat(i), out = []; for (let k = 0; k < L.n; k++) { const s = bin.subarray(L.at(k), L.at(k) + L.A.BYTES_PER_ELEMENT * L.c); out.push([...new L.A(s.buffer.slice(s.byteOffset, s.byteOffset + s.byteLength))]); } return out; };
  const pr = j.meshes[0].primitives[0], at = pr.attributes, skin = j.skins[0], P = baca(at.POSITION), J = baca(at.JOINTS_0), W = baca(at.WEIGHTS_0), I = baca(pr.indices).map(x => x[0]), IB = baca(skin.inverseBindMatrices);
  const nama = skin.joints.map(i => j.nodes[i].name.replace(/^mixamorig:/, '')), id = s => nama.indexOf(s);
  const sendi = IB.map(m => [0, 4, 8].map(k => -(m[k] * m[12] + m[k + 1] * m[13] + m[k + 2] * m[14]))), S = s => sendi[id(s)];

  // ----- Titik yang berimpit dianggap satu, lalu dibuat jaring tetangganya -----
  const kunci = new Map(), satu = P.map((p, i) => { const k = p.map(v => Math.round(v * 5000)).join(); if (!kunci.has(k)) kunci.set(k, i); return kunci.get(k); }), tetangga = new Map();
  const sambung = (a, c) => { if (a === c) return; if (!tetangga.has(a)) tetangga.set(a, new Set()); tetangga.get(a).add(c); };
  for (let i = 0; i < I.length; i += 3) for (const [a, c] of [[0, 1], [1, 2], [2, 0]]) { const u = satu[I[i + a]], v = satu[I[i + c]]; sambung(u, v); sambung(v, u); }
  const wakil = [...new Set(satu)];
  /** Jarak di sepanjang permukaan dari sekumpulan titik (Dijkstra dengan ember). */
  const rambat = benih => { const d = new Map(benih.map(i => [i, 0])), E = 0.004, ember = [[...benih]]; for (let k = 0; k < ember.length; k++) for (const i of ember[k] ?? []) { if (d.get(i) < k * E - 1e-9) continue; for (const q of tetangga.get(i) ?? []) { const v = d.get(i) + jarak(P[i], P[q]); if (v < (d.get(q) ?? 1e9) - 1e-9) { d.set(q, v); (ember[Math.floor(v / E)] ??= []).push(q); } } } return d; };

  // ----- Mana yang lengan? -----
  const LENGAN = nama.map((s, i) => [s, i]).filter(([s]) => /^(Left|Right)(Shoulder|Arm|ForeArm|Hand)/.test(s)).map(([, i]) => i), TUNGKAI = nama.map((s, i) => [s, i]).filter(([s]) => /^(Left|Right)(UpLeg|Leg|Foot|Toe)/.test(s)).map(([, i]) => i);
  const lengan = new Map(wakil.map(i => [i, 0]));
  for (const k of ['Left', 'Right']) {
    const G = [S(k + 'Hand'), S(k + 'ForeArm'), S(k + 'Arm')], tangan = nama.map((s, i) => [s, i]).filter(([s]) => s.startsWith(k + 'Hand')).map(([, i]) => i), D = kurang(G[0], G[1]), L = Math.hypot(...D), depan = p => kurang(p, G[0]).reduce((a, v, q) => a + v * D[q], 0) / L;
    const benih = wakil.filter(i => jarak(P[i], G[0]) < 0.075 && tangan.some(t => J[i].some((q, w) => q === t && W[i][w] > 0.45))), geo = rambat(benih);
    for (const i of wakil) { const [r, s] = garis(P[i], G), g = geo.get(i) ?? 9, dp = depan(P[i]);
      // jari dan tongkat: di depan pergelangan dan dekat tangan lewat permukaan. lengan baju: jarak permukaan hampir sama dengan jarak lurus sepanjang tulang.
      const m = dp > 0 && s < 0.002 ? (g < jarak(P[i], G[0]) * 1.35 + 0.05 ? 1 : 0) : r < 0.135 ? 1 - halus(0.13, 0.2, g - s * 1.06) : 0; if (m > lengan.get(i)) lengan.set(i, m); }
  }
  /** Ratakan nilai ke tetangga supaya batas lengan dan jubah tidak robek. */
  const ratakan = (M, kali) => { for (let q = 0; q < kali; q++) { const B = new Map(); for (const i of wakil) { let a = M.get(i) * 2, c = 2; for (const t of tetangga.get(i) ?? []) { a += M.get(t); c++; } B.set(i, a / c); } for (const [i, v] of B) M.set(i, v); } };
  ratakan(lengan, 3);

  // ----- Mana yang jubah? Di belakang atau di luar badan, dan bukan lengan maupun kaki. Model menghadap +X, kirinya -Z. -----
  const hip = S('Hips'), dada = S('Spine2'), jubah = new Map(), KAKI = ['Left', 'Right'].map(k => [S(k + 'UpLeg'), S(k + 'Leg'), S(k + 'Foot'), S(k + 'ToeBase')]);
  for (const i of wakil) { const p = P[i], t = clamp((p[1] - hip[1]) / (dada[1] - hip[1])), cx = hip[0] + (dada[0] - hip[0]) * t, cz = hip[2] + (dada[2] - hip[2]) * t, kaki = Math.min(...KAKI.map(G => garis(p, G)[0])), bawah = p[1] < hip[1] - 0.05;
    const luar = Math.max(halus(0.1, 0.15, cx - p[0]), halus(0.185, 0.23, Math.abs(p[2] - cz))); jubah.set(i, p[1] > dada[1] + 0.12 ? 0 : halus(0.325, 0.35, p[1]) * /* di bawah ini lipatan sepatu */ (bawah ? halus(0.085, 0.115, kaki) * (luar > 0.02 || kaki > 0.13 ? 1 : 0) : luar) * (1 - lengan.get(i))); }
  ratakan(jubah, 2);

  // ----- Tulang jubah: menggantung dari Spine2 -----
  const y1 = dada[1] + 0.02, y2 = hip[1] - 0.02, y3 = hip[1] * 0.62, xb = hip[0] - 0.11, baru = [[xb, y1, hip[2]], [xb, y2, hip[2]], [xb, y3, hip[2]]], i0 = nama.length, akar = skin.joints[id('Spine2')];
  // letak tulang pertama dalam ruang Spine2 = matriks kebalikan bind Spine2 x titiknya; orientasinya disamakan dengan ruang model
  const m = IB[id('Spine2')], [X, Y, Z] = baru[0], lokal = [0, 1, 2].map(k => m[k] * X + m[k + 4] * Y + m[k + 8] * Z + m[k + 12]), R = [[m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]], w4 = Math.sqrt(Math.max(1e-9, 1 + R[0][0] + R[1][1] + R[2][2])) / 2, q4 = [(R[2][1] - R[1][2]) / (4 * w4), (R[0][2] - R[2][0]) / (4 * w4), (R[1][0] - R[0][1]) / (4 * w4), w4];
  baru.forEach((p, k) => { j.nodes.push(k ? { name: `velmoria:Jubah${k + 1}`, translation: kurang(p, baru[k - 1]) } : { name: 'velmoria:Jubah1', translation: lokal, rotation: q4 }); const ni = j.nodes.length - 1; skin.joints.push(ni); const ind = k ? j.nodes[ni - 1] : j.nodes[akar]; (ind.children ??= []).push(ni); });

  // ----- Bobot baru -----
  const punggung = y => { const sp = [['Hips', hip[1]], ['Spine', S('Spine')[1]], ['Spine1', S('Spine1')[1] + 0.03], ['Spine2', dada[1] + 0.05]]; if (y <= sp[0][1]) return [[id('Hips'), 1]]; for (let k = 0; k < 3; k++) if (y < sp[k + 1][1]) { const t = halus(sp[k][1], sp[k + 1][1], y); return [[id(sp[k][0]), 1 - t], [id(sp[k + 1][0]), t]]; } return [[id('Spine2'), 1]]; };
  const kain = y => { if (y >= y1) return [[id('Spine2'), 1]]; const a = halus(y1, y1 - 0.1, y), c = halus(y2 + 0.09, y2 - 0.09, y), e = halus(y3 + 0.09, y3 - 0.09, y); return [[id('Spine2'), 1 - a], [i0, a * (1 - c)], [i0 + 1, a * c * (1 - e)], [i0 + 2, a * c * e]]; };
  let ubah = 0; const LJ = lihat(at.JOINTS_0), LW = lihat(at.WEIGHTS_0), bobot = new Map();
  for (const i of wakil) {
    const B = new Map(), tambah = (q, v) => { if (v > 1e-4) B.set(q, (B.get(q) ?? 0) + v); }, a = lengan.get(i), c = jubah.get(i), y = P[i][1]; let pindah = 0;
    J[i].forEach((q, k) => { const v = W[i][k]; if (!v) return; if (LENGAN.includes(q)) { tambah(q, v * a); pindah += v * (1 - a); } else if (TUNGKAI.includes(q)) { tambah(q, v * (1 - c)); pindah += v * c; } else { tambah(q, v * (1 - c)); pindah += v * c; } });
    // lengan yang bobotnya terlanjur ke badan tidak diubah; sisanya dibagi antara kain dan punggung
    const k = clamp(c * 1.6); for (const [q, v] of kain(y)) tambah(q, pindah * k * v); for (const [q, v] of punggung(y)) tambah(q, pindah * (1 - k) * v); if (pindah > 0.05) ubah++; bobot.set(i, B);
  }
  // ratakan bobot sekali di daerah yang berubah
  const akhir = new Map(); for (const i of wakil) { const l = lengan.get(i), c = jubah.get(i); if ((l < 0.02 || l > 0.98) && (c < 0.02 || c > 0.98)) { akhir.set(i, bobot.get(i)); continue; } const B = new Map(), N = [...(tetangga.get(i) ?? [])], f = (M, v) => { for (const [q, w] of M) B.set(q, (B.get(q) ?? 0) + w * v); }; f(bobot.get(i), 0.5); for (const t of N) f(bobot.get(t), 0.5 / N.length); akhir.set(i, B); }
  P.forEach((_, i) => { const L = [...akhir.get(satu[i])].sort((a, c) => c[1] - a[1]).slice(0, 4), s = L.reduce((a, c) => a + c[1], 0); for (let k = 0; k < 4; k++) { const [q, v] = L[k] ?? [0, 0]; if (LJ.A === Uint8Array) bin.writeUInt8(q, LJ.at(i) + k); else bin.writeUInt16LE(q, LJ.at(i) + k * 2); const w = v / s; if (LW.A === Float32Array) bin.writeFloatLE(w, LW.at(i) + k * 4); else if (LW.A === Uint8Array) bin.writeUInt8(Math.round(w * 255), LW.at(i) + k); else bin.writeUInt16LE(Math.round(w * 65535), LW.at(i) + k * 2); } });

  // ----- Matriks bind untuk 68 tulang, lalu tulis berkasnya -----
  const ib = Buffer.alloc((IB.length + 3) * 64); [...IB, ...baru.map(p => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p[0], -p[1], -p[2], 1])].forEach((M, k) => M.forEach((v, q) => ib.writeFloatLE(v, k * 64 + q * 4)));
  const pad = Buffer.alloc((4 - (bin.length % 4)) % 4), isi = Buffer.concat([bin, pad, ib]); j.bufferViews.push({ buffer: 0, byteOffset: bin.length + pad.length, byteLength: ib.length }); j.accessors.push({ bufferView: j.bufferViews.length - 1, componentType: 5126, count: IB.length + 3, type: 'MAT4' }); skin.inverseBindMatrices = j.accessors.length - 1; j.buffers[0].byteLength = isi.length;
  let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]); const kep = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8); kep.write('glTF'); kep.writeUInt32LE(2, 4); kep.writeUInt32LE(28 + js.length + isi.length, 8); h1.writeUInt32LE(js.length); h1.write('JSON', 4); h2.writeUInt32LE(isi.length); h2.write('BIN\0', 4);
  mkdirSync(KELUAR, { recursive: true }); writeFileSync(path.join(KELUAR, tujuan), Buffer.concat([kep, h1, js, h2, isi]));
  const hit = M => [...M.values()].filter(v => v > 0.5).length; console.log(`${tujuan}: ${wakil.length} titik, lengan ${hit(lengan)}, jubah ${hit(jubah)}, bobot diperbaiki ${ubah}`);
}
for (const [a, t] of DAFTAR) siapkan(a, t);
