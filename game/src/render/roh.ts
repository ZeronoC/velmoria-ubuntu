import * as THREE from 'three';
import { gfx, halo } from './kit.ts';
import { acak, apiMat, buluApi, daun, helai, lajur, pasang, rakit, rantai, redam, selubung, type Rancang } from './makhluk.ts';
import { ink, line, poly, trim, type Ctx } from './paint.ts';
import { clamp, mix, Sculpt, sstep, type Sty, type V3 } from './sculpt.ts';
import type { Rig } from './wizard.ts';

const W = (i: number, x: Partial<Sty> = {}): Sty => ({ w: [[i, 1]], ...x });
const nyalaDasar = () => (gfx.mode === 'tinggi' ? 2.1 : 1.25);

// ---------- Wisp Kabut: cahaya rawa yang menyesatkan pengelana. Tudung daun, topeng kulit birch, lentera dari kelopak ceplukan ----------
const wispR: Rancang = {
  atlas: 512, kunci: '#8dffd8',
  tulang: [['akar', null, 0, 0, 0], ['apung', 'akar', 0, 380, 0], ['kepala', 'apung', 0, 440, 0], ['lengan', 'apung', 54, 392, 20], ['lampu', 'lengan', 118, 398, 70], ['putar', 'apung', 0, 380, 0]],
  pahat(s, n, at) {
    const D = at.reg(628, 280, 0.5).pen(c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 628, 280); for (let i = -5; i <= 5; i++) { const x = 314 + i * 44; line(c, [314 + i * 5, 0, x, 280], i ? 4 : 9, '#c9e38e'); for (let j = 1; j < 7; j++) for (const k of [1, -1]) ink(c, [314 + i * 5 + (x - 314 - i * 5) * (j / 7), j * 40, 314 + i * 5 + (x - 314 - i * 5) * (j / 7) + k * 17, j * 40 + 22], 2.6, '#a9cf78', 1, 0.2); } });
    const T = lajur([[0, 5, 604, -58], [0.12, 34, 586, -44], [0.34, 74, 534, -16], [0.62, 92, 462, -2], [0.85, 102, 398, 0], [1, 122, 352, -4]]);
    s.hull(14, 26, v => { const [r, y, z] = T(v); return { y: 700 - y, z, rx: r, f: r * 0.86, b: r * 0.96 }; }, W(n.kepala, { c: '#3f8a4a' }), { half: false, from: v => 0.18 + 0.62 * sstep(0.05, 0.5, v) + 0.12 * v, to: v => Math.PI * 2 - (0.18 + 0.62 * sstep(0.05, 0.5, v) + 0.12 * v), back: 4, uv: (_x, _y, a, _r, v) => D.uv(((a + 6.2832) % 6.2832) * 100, v * 280), c: (a, v) => mix(mix('#6fbb58', '#2f7444', v), '#d6e27a', sstep(0.84, 1, v) * 0.7 + 0.3 * sstep(0.9, 1, Math.cos(a) * 0.5 + 0.5) * v), push: (p, a, v) => { const g = sstep(0.8, 1, v); p[1] -= g * (Math.abs(Math.sin(a * 5.5)) * 34 - 10); p[0] *= 1 + g * 0.06; } });
    s.tube([[0, 600, -56], [0, 636, -76], [8, 660, -48], [15, 646, -20], [13, 632, -22]], 7, t => [8 - t * 4.5, 8 - t * 4.5], W(n.kepala, { c: '#8a6a3c' }), { steps: 11 });
    s.ball([0, 468, 6], [70, 84, 60], W(n.kepala, { c: '#0e2723' }), 12, 9);
    const M = at.reg(130, 160, 1.2, -65, -80).pen(c => {
      c.fillStyle = '#efe9d8'; c.fillRect(-65, -80, 130, 160); const q = acak(9); for (let i = 0; i < 30; i++) { const x = -60 + q() * 112, y = -76 + q() * 150; ink(c, [x, y, x + 7 + q() * 15, y + (q() - 0.5) * 2], 1.6 + q() * 2.2, q() < 0.5 ? '#8f8371' : '#c9bda3', 0.4, 0.2); }
      for (const k of [1, -1]) { poly(c, [k * 9, 8, k * 20, -12, k * 45, -22, k * 47, -2, k * 34, 17, k * 18, 20], '#12211f', true); c.fillStyle = '#8dffd8'; c.beginPath(); c.ellipse(k * 29, 1, 7.5, 9.5, k * 0.5, 0, 7); c.fill(); ink(c, [k * 8, -14, k * 24, -36, k * 52, -42], 6, '#4e7f52', 0.6, 0.1); ink(c, [k * 28, 26, k * 25, 42, k * 29, 58], 4, '#4e9f86', 0.9, 0.1); }
      poly(c, [0, -70, 8, -52, 0, -36, -8, -52], '#4e7f52', true); for (const y of [44, 52]) ink(c, [-9, y, 0, y + 2.5, 9, y], 2.4, '#5d5346', 0.2, 0.2);
    });
    const R = lajur([[0, 30], [0.2, 53], [0.45, 58], [0.72, 45], [0.92, 21], [1, 5]]);
    s.grid(12, 12, (i, j) => { const v = j / 12, u = i / 6 - 1, w = R(v)[0], x = u * w, h = 9 * Math.exp(-((x / 9) ** 2)) * sstep(0.34, 0.6, v) * sstep(0.72, 0.62, v); return { p: [x, 546 - v * 152, 38 + 40 * Math.sqrt(Math.max(0, 1 - u * u * 0.9)) + h - (v - 0.4) ** 2 * 50], uv: M.uv(x, (v - 0.5) * 156) }; }, W(n.kepala), { ext: false, back: 6 });
    // kerah daun
    for (let i = 0; i < 7; i++) { const a = -2.5 + i * 0.83, x = Math.sin(a), z = Math.cos(a); daun(s, [x * 52, 398, z * 44], [x, -0.62, z], [x * 0.5, 1, z * 0.5], 104 + (i % 3) * 14, 33, i % 2 ? '#357c48' : '#4c9450', '#bcd66e', W(n.apung, { line: 0.8 }), { lengkung: 0.32 }); }
    // sulur lengan & lentera ceplukan: kelopak bertulang daun, buahnya menyala
    s.tube([[44, 396, 12], [80, 418, 38], [112, 424, 62], [120, 404, 70]], 6, t => [7.5 - t * 3.5, 7.5 - t * 3.5], W(n.lengan, { c: '#6f8f45' }), { steps: 9 }); helai(s, [[82, 420, 40], [92, 446, 34], [112, 458, 40]], 7, 3, '#6f8f45', '#bcd66e', W(n.lengan, { line: 0.6 }), { steps: 4 });
    const L = at.reg(200, 120, 0.7).pen(c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 200, 120); for (let i = 0; i < 10; i++) { const x = i * 20 + 10; line(c, [x, 0, x, 120], 4.4, '#7a3216'); for (let j = 0; j < 6; j++) ink(c, [x, j * 21 + (i % 2) * 9, x + 10, j * 21 + 8, x + 20, j * 21 + (i % 2 ? 0 : 9)], 2.6, '#8f3d1a', 1, 1); } }), rl = lajur([[0, 5], [0.14, 25], [0.42, 42], [0.7, 33], [0.9, 12], [1, 1.5]]);
    s.grid(20, 12, (i, j) => { const a = (i / 20) * Math.PI * 2, v = j / 12, r = rl(v)[0] * (1 + 0.1 * Math.cos(a * 5)); return { p: [120 + Math.sin(a) * r, 400 - v * 108, 70 + Math.cos(a) * r], uv: L.uv((i / 20) * 200, v * 120), c: mix('#ffe08a', '#ff7a2c', sstep(0.05, 0.95, v)) }; }, W(n.lampu, { glow: 0.9, line: 0.7 }), { ext: true }); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; daun(s, [120, 402, 70], [Math.sin(a), 0.2, Math.cos(a)], [0, 1, 0], 32, 9, '#6f8f45', '#bcd66e', W(n.lampu, { line: 0.5 }), { lengkung: 0.7, satu: true }); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1; daun(s, [Math.sin(a) * 142, 330 + i * 46, Math.cos(a) * 142], [Math.cos(a), 0.3, -Math.sin(a)], [Math.sin(a) * 0.4, 1, 0], 40, 13, '#5fa552', '#d6e27a', W(n.putar, { line: 0.6 }), { lengkung: 0.4 }); }
  },
};
export function wisp(): Rig {
  let g = 0;
  return rakit('wisp', wispR, {
    tinggi: 1.95, ujung: ['lampu', 0, -58, 14], bola: [380, 330],
    tempel(b, h) {
      const kabut = apiMat(h, ['#eafff6', '#86e8c8', '#2d9a86'], { sel: 5, panjang: 1.35, laju: 0.85, gerigi: 0.95, batas: [0.3, 0.62], ayun: 38, pilin: 0.5, terang: 0.95 });
      pasang(b.apung, selubung([[56, 26, 0], [82, -34, 0], [78, -108, -8, 6], [50, -186, -30, -8], [22, -258, -66, -20], [3, -312, -104, -14]], 18, 14), kabut);
      const a = halo('#6fe8c0', 520, 0.32); a.position.set(0, 0, -20); b.apung.add(a); const c = halo('#ff9a3c', 300, 0.55); c.position.set(0, -52, 0); b.lampu.add(c);
    },
    gerak(b, dt, t, s, h) {
      g = redam(g, clamp(s.speed / 2.6), 5, dt); const a = s.wind, p = s.swing;
      b.apung.position.y = 380 + Math.sin(t * 2.1) * 20 + a * 18; b.apung.rotation.set(0.2 * g - a * 0.2 + p * 0.3 - s.hurt * 0.5, Math.sin(t * 0.7) * 0.1, Math.sin(t * 1.3) * 0.06); b.kepala.rotation.set(-0.1 * g + Math.sin(t * 2.1 - 0.8) * 0.05 + a * 0.14, Math.sin(t * 0.9) * 0.22 * (1 - a), Math.sin(t * 1.6) * 0.09);
      b.lengan.rotation.set(-a * 0.95 - p * 0.3 + Math.sin(t * 2.1 - 1) * 0.06, -a * 0.35, a * 0.3); b.lampu.rotation.set(Math.sin(t * 2.4) * 0.16 + a * 0.7 + g * 0.3, 0, Math.cos(t * 1.9) * 0.14); b.lampu.scale.setScalar(1 + a * 0.35 + p * 0.2);
      b.putar.rotation.y = t * 0.9; b.putar.position.y = Math.sin(t * 1.4) * 12; h.nyala.value = 1 + 0.2 * Math.sin(t * 3) + a * 1.4; h.u.uGlow.value = nyalaDasar() * (0.92 + 0.08 * Math.sin(t * 7) + a * 0.7);
    },
  });
}

// ---------- Roh Bara: jin api kecil yang menghuni tungku dupa Arab (mabkhara) bertembus pola bintang ----------
const KUNING = '#c99a45';
const rohR: Rancang = {
  atlas: 512, kunci: '#ff9a2e',
  tulang: [['akar', null, 0, 0, 0], ['apung', 'akar', 0, 250, 0], ['kepala', 'apung', 0, 440, 0], ['tanganL', 'apung', 96, 372, 20], ['tanganR', 'apung', -96, 372, 20], ...[0, 1, 2, 3].map(i => [`rantai${i}`, 'apung', Math.sin(i * 1.571 + 0.785) * 118, 296, Math.cos(i * 1.571 + 0.785) * 118] as [string, string, number, number, number])],
  pahat(s, n, at) {
    // pola bintang delapan berselang-seling silang: lubangnya memperlihatkan bara
    const bintang = (c: Ctx, x: number, y: number, r: number) => { const P: number[] = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, k = i % 2 ? r * 0.72 : r; P.push(x + Math.cos(a) * k, y + Math.sin(a) * k); } poly(c, P, '#4a2c14'); poly(c, P.map((v, i) => (i % 2 ? y : x) + (v - (i % 2 ? y : x)) * 0.7), '#ff9a2e'); };
    const P = at.reg(400, 260, 0.95).pen(c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 400, 260); for (const y of [4, 60, 92, 168, 250]) { line(c, [0, y, 400, y], 7, '#8d6426'); line(c, [0, y - 2.5, 400, y - 2.5], 2, '#fff2c4'); } for (let i = 0; i < 8; i++) { bintang(c, 25 + i * 50, 209, 19); bintang(c, 25 + i * 50, 32, 12); const x = i * 50; poly(c, [x, 196, x + 5, 209, x, 222, x - 5, 209], '#6d4518'); poly(c, [x + 25, 112, x + 38, 130, x + 25, 148, x + 12, 130], '#6d4518'); poly(c, [x + 25, 119, x + 32, 130, x + 25, 141, x + 18, 130], '#ff9a2e'); } for (let i = 0; i < 16; i++) { c.fillStyle = '#8d6426'; c.beginPath(); c.arc(12.5 + i * 25, 76, 5, 0, 7); c.fill(); } });
    const r = lajur([[0, 74], [0.07, 80], [0.16, 66], [0.3, 38], [0.42, 36], [0.56, 62], [0.76, 92], [0.94, 108], [1, 112]]);
    s.tube([[0, 118, 0], [0, 208, 0], [0, 300, 0]], 24, t => { const q = r(t)[0]; return [q, q]; }, W(n.apung, { c: KUNING, metal: 1 }), { up: [0, 0, 1], n: 4.2, steps: 20, uv: (a, t) => P.uv(((a / 6.28318) * 400) % 400, t * 260) });
    s.tube([[0, 300, 0], [0, 268, 0]], 20, t => [104 - t * 40, 104 - t * 40], W(n.apung, { c: '#5a2410', glow: 0.7, line: 0 }), { up: [0, 0, 1], n: 4.2, steps: 2 }); s.ball([0, 118, 0], [66, 10, 66], W(n.apung, { c: '#6d4518' }), 12, 4);
    // tepi bergerigi & empat tanduk sudut, ciri mabkhara
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785, x = Math.sin(a), z = Math.cos(a); helai(s, [[x * 126, 290, z * 126], [x * 140, 326, z * 140], [x * 128, 372, z * 128]], 17, 13, KUNING, '#ffe2a0', W(n.apung, { metal: 1 }), { steps: 5, puncak: 0.12, pangkal: 0.9, up: [x, 0, z] }); s.ball([x * 127, 374, z * 127], 8, W(n.apung, { c: '#ffe2a0', metal: 1, line: 0.6 }), 7, 5); for (const u of [-52, -18, 18, 52]) { const b = i * 1.571, X = Math.cos(b), Z = -Math.sin(b), ox = Math.sin(b) * 111, oz = Math.cos(b) * 111; helai(s, [[ox + X * u, 292, oz + Z * u], [ox * 1.03 + X * u, 312, oz * 1.03 + Z * u], [ox * 1.03 + X * u, 332, oz * 1.03 + Z * u]], 15, 7, KUNING, '#e8c070', W(n.apung, { metal: 1, line: 0.7 }), { steps: 3, puncak: 0.4, pangkal: 0.95, up: [ox, 0, oz], seg: 5 }); }
      const L: V3[] = Array.from({ length: 6 }, (_, j) => [x * (124 + Math.sin(j) * 2), 286 - j * 25, z * 124]); rantai(s, L, 9, 3, '#a88f7a', () => [[n[`rantai${i}`], 1]]); s.ball([x * 124, 148, z * 124], [11, 14, 11], W(n[`rantai${i}`], { c: KUNING, metal: 1 }), 8, 6); }
    // muka: rongga hangus dengan bara putih
    for (const k of [1, -1]) { const X: V3 = [1, 0, -k * 0.42]; s.plate(([[k * 6, -5], [k * 20, 13], [k * 50, 26], [k * 46, 3], [k * 24, -14]] as [number, number][]), 7, [0, 446, 80], X, [0, 1, 0], W(n.kepala, { c: '#3a0d08', line: 0 })); s.plate(([[k * 14, -3], [k * 24, 9], [k * 43, 17], [k * 38, 2], [k * 24, -6]] as [number, number][]), 7, [0, 446, 85], X, [0, 1, 0], W(n.kepala, { c: '#fff6c8', glow: 1, line: 0 })); }
    s.plate([[-30, 8], [-17, -2], [-8, 6], [0, -3], [8, 6], [17, -2], [30, 8], [20, -17], [8, -9], [0, -18], [-8, -9], [-20, -17]], 7, [0, 402, 90], [1, 0, 0], [0, 1, 0], W(n.kepala, { c: '#3a0d08', line: 0 }));
  },
};
export function rohBara(): Rig {
  let g = 0;
  return rakit('roh_bara', rohR, {
    tinggi: 2, ujung: ['kepala', 0, -30, 100], bola: [340, 340],
    tempel(b, h) {
      const api = apiMat(h, ['#fff0a0', '#ff9a24', '#e0380e'], { sel: 6, panjang: 1.6, laju: 1.8, gerigi: 0.82, batas: [0.3, 0.62], ayun: 30 }), inti = apiMat(h, ['#fff8d0', '#ffd24a', '#ff9a24'], { sel: 5, panjang: 1.4, laju: 2.2, gerigi: 0.9, batas: [0.34, 0.66], ayun: 24 });
      pasang(b.apung, selubung([[72, 26, 0], [94, 92, 4], [92, 172, 0], [66, 262, -14], [34, 348, -34], [2, 432, -52]], 20, 14), api); pasang(b.apung, selubung([[92, 40, 0], [66, 70, 0], [40, 110, 0], [14, 150, 0]], 12, 6), inti);
      for (const [N, k] of [['tanganL', 1], ['tanganR', -1]] as const) pasang(b[N], buluApi([[0.5, 1, 78, 17], [0.95, 0.72, 66, 14], [0.05, 1, 70, 15], [1, 0.2, 44, 12]].map(([x, y, l, w]) => ({ p: [0, -14, 0] as V3, d: [k * x, y, 0.25] as V3, s: [y, -k * x, 0] as V3, l, w, k: [k * 0.1, 0.25, 0] as V3 }))), api);
      const a = halo('#ff7a1c', 620, 0.42); a.position.set(0, 170, -20); b.apung.add(a);
    },
    gerak(b, dt, t, s, h) {
      g = redam(g, clamp(s.speed / 3), 5, dt); const a = s.wind, p = s.swing; b.apung.position.y = 250 + Math.sin(t * 2.4) * 15 + a * 22; b.apung.rotation.set(0.2 * g - a * 0.18 + p * 0.34 - s.hurt * 0.4, Math.sin(t * 0.8) * 0.12, Math.sin(t * 1.7) * 0.06);
      b.kepala.position.y = 190 + Math.sin(t * 2.4 - 0.6) * 5; b.kepala.scale.set(1 + a * 0.12, 1 - Math.max(0, Math.sin(t * 1.3) - 0.985) * 40 + a * 0.2, 1); for (const [N, k] of [['tanganL', 1], ['tanganR', -1]] as const) { b[N].position.set(k * (96 + a * 14), 122 + Math.sin(t * 2.4 + k) * 9 + a * 74 - p * 40, 20 + p * 60); b[N].rotation.set(p * 0.9 - a * 0.3, 0, -k * (0.15 + a * 0.3)); }
      for (let i = 0; i < 4; i++) b[`rantai${i}`].rotation.set(-b.apung.rotation.x * 0.7 + Math.sin(t * 2.6 + i) * 0.12 + g * 0.3, 0, Math.cos(t * 2.2 + i * 2) * 0.1); h.nyala.value = 1 + 0.3 * Math.sin(t * 4) + a * 1.6; h.u.uGlow.value = nyalaDasar() * (1 + a * 0.6);
    },
  });
}

// ---------- Grimoire Hidup: buku yang lepas dari perpustakaan berantai; matanya iluminasi naskah, melebar seperti bintik mata ngengat ----------
const grimR: Rancang = {
  atlas: 1024, kunci: '#59e0ff',
  tulang: [['akar', null, 0, 0, 0], ['apung', 'akar', 0, 420, 0], ['kiri', 'apung', 0, 420, -12], ['kanan', 'apung', 0, 420, -12], ['lbrL', 'apung', 0, 420, 14], ['lbrR', 'apung', 0, 420, 14], ['pita1', 'apung', 0, 288, 4], ['pita2', 'pita1', 0, 206, 8], ['rantai1', 'kiri', 176, 556, -16], ['rantai2', 'rantai1', 182, 486, -14], ['putar', 'apung', 0, 420, 0]],
  pahat(s, n, at) {
    const KL = '#5a2338', EM = '#d8a74a', H = 262, L = 196, perkamen = '#f0e2bf';
    const hal = at.reg(190, 250, 1.75).pen(c => { // x = 0 di punggung buku
      c.fillStyle = perkamen; c.fillRect(0, 0, 190, 250); const G = c.createLinearGradient(0, 0, 190, 0); G.addColorStop(0, 'rgba(110,70,40,.55)'); G.addColorStop(0.16, 'rgba(110,70,40,0)'); G.addColorStop(0.86, 'rgba(150,100,50,0)'); G.addColorStop(1, 'rgba(120,70,30,.4)'); c.fillStyle = G; c.fillRect(0, 0, 190, 250);
      // bingkai sulur
      line(c, [24, 14, 176, 14], 3, '#8d2f3a'); line(c, [176, 14, 176, 236], 3, '#8d2f3a'); for (let i = 0; i < 9; i++) { const y = 28 + i * 24; ink(c, [176, y, 163, y + 4, 160, y + 13, 168, y + 17], 3.4, i % 2 ? '#2f5d9a' : '#3f7a45', 0.9, 0.2); c.fillStyle = i % 2 ? EM : '#b8323a'; c.beginPath(); c.arc(164, y + 12, 3.6, 0, 7); c.fill(); } for (let i = 0; i < 6; i++) { const x = 36 + i * 24; ink(c, [x, 14, x + 5, 25, x + 14, 26, x + 18, 19], 3.2, i % 2 ? '#3f7a45' : '#2f5d9a', 0.9, 0.2); }
      // mata besar beriluminasi
      const x = 92, y = 98; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r0 = 50, r1 = i % 2 ? 62 : 70; ink(c, [x + Math.cos(a) * r0, y + Math.sin(a) * r0 * 0.84, x + Math.cos(a) * r1, y + Math.sin(a) * r1 * 0.84], 4.2, i % 2 ? '#2b1a22' : EM, 1, 0.15); }
      poly(c, [x - 62, y + 9, x - 28, y - 27, x + 20, y - 34, x + 62, y - 22, x + 38, y + 20, x - 4, y + 34], '#2b1a22', true); poly(c, [x - 52, y + 7, x - 24, y - 20, x + 18, y - 26, x + 52, y - 17, x + 32, y + 14, x - 4, y + 26], '#fff8e2', true);
      for (const [r, k] of [[27, '#2b1a22'], [24.5, '#2f5d9a'], [19, EM], [15.5, '#59e0ff']] as const) { c.fillStyle = k; c.beginPath(); c.arc(x + 1, y - 2, r, 0, 7); c.fill(); } c.fillStyle = '#12121e'; c.beginPath(); c.ellipse(x + 1, y - 2, 5, 13, 0, 0, 7); c.fill(); ink(c, [x - 60, y - 16, x - 20, y - 50, x + 26, y - 56, x + 66, y - 38], 9, '#2b1a22', 0.2, 0.3);
      // huruf pembuka & baris tulisan
      c.fillStyle = '#b8323a'; c.fillRect(30, 178, 26, 26); trim(c, [30, 178, 56, 178, 56, 204, 30, 204, 30, 178], 2.4, EM); ink(c, [36, 199, 43, 183, 50, 199], 4, '#fff2cf', 0.8, 0.8); const q = acak(31); for (let i = 0; i < 6; i++) for (let u = i < 3 ? 62 : 30; u < 148;) { const l = 6 + q() * 14, Y = 182 + i * 10; line(c, [u, Y, u + l * 0.3, Y - 2, u + l * 0.6, Y + 1, u + l, Y - 0.5], 2.6, i === 0 ? '#8d2f3a' : '#4b3626'); u += l + 5; }
    });
    const kulit = at.reg(200, 262, 0.8).pen(c => { c.fillStyle = KL; c.fillRect(0, 0, 200, 262); const q = acak(3); for (let i = 0; i < 50; i++) { c.fillStyle = q() < 0.5 ? 'rgba(20,6,16,.25)' : 'rgba(190,110,110,.14)'; c.beginPath(); c.ellipse(q() * 200, q() * 262, 4 + q() * 10, 2 + q() * 5, q() * 3, 0, 7); c.fill(); } trim(c, [16, 16, 184, 16, 184, 246, 16, 246, 16, 16], 4, EM); trim(c, [100, 40, 168, 131, 100, 222, 32, 131, 100, 40], 3.4, EM); for (const [x, y] of [[100, 131], [40, 44], [160, 44], [40, 218], [160, 218]]) { c.fillStyle = '#3a1424'; c.beginPath(); c.arc(x, y, x === 100 ? 26 : 14, 0, 7); c.fill(); trim(c, Array.from({ length: 34 }, (_, i) => (i % 2 ? y + Math.sin((i >> 1) / 16 * 6.2832) * (x === 100 ? 22 : 11) : x + Math.cos((i >> 1) / 16 * 6.2832) * (x === 100 ? 22 : 11))), 3, EM); } });
    for (const [k, N, LB] of [[1, 'kiri', 'lbrL'], [-1, 'kanan', 'lbrR']] as const) {
      const b = n[N], Z = (u: number) => 2 + 25 * Math.pow(Math.sin(Math.PI * clamp(u * 0.93 + 0.05)), 0.62) * (1 - u * 0.2);
      // papan sampul berlapis kulit
      const bd = new THREE.BoxGeometry(L + 12, H + 16, 11, 1, 1, 1), M = new THREE.Matrix4().makeTranslation(k * (L + 12) / 2, 420, -18); s.geo(bd, M, W(b), { c: (_p, m) => (m[2] < -0.5 ? mix('#ffffff', '#ffffff', 0) : mix(KL, '#2a0f1c', 0.25)), uv: (p, m) => (m[2] < -0.5 ? kulit.uv((Math.abs(p[0]) / (L + 12)) * 200, ((420 + H / 2 + 8 - p[1]) / (H + 16)) * 262) : undefined) });
      // blok halaman: muka melengkung, tepinya berlapis
      s.grid(12, 10, (i, j) => { const u = (k > 0 ? i : 12 - i) / 12, v = j / 10; return { p: [k * (3 + u * (L - 8)), 420 + H / 2 - 3 - v * (H - 6), Z(u)], uv: hal.uv(u * 190, v * 250) }; }, W(b, { line: 0.6 }), { ext: false });
      for (const y of [1, -1]) s.grid(12, 2, (i, j) => { const u = (k * y > 0 ? 12 - i : i) / 12; return { p: [k * (3 + u * (L - 8)), 420 + y * (H / 2 - 3), Z(u) - (j / 2) * (Z(u) + 13)], c: mix('#e6d3a4', '#b8986a', (j % 2) * 0.6) }; }, W(b, { line: 0.4 }), { ext: false }); s.grid(8, 3, (i, j) => { const y = i / 8; return { p: [k * (L - 5), 420 + (H / 2 - 3) * (k > 0 ? 1 - 2 * y : -1 + 2 * y), Z(1) - (j / 3) * (Z(1) + 13)], c: mix('#e6d3a4', '#b8986a', (j % 2) * 0.7) }; }, W(b, { line: 0.4 }), { ext: false });
      // sudut kuningan, paku, dan kait yang jadi rahang
      for (const y of [1, -1]) { const o: V3 = [k * (L + 13), 420 + y * (H / 2 + 9), -24]; s.plate([[2, 2], [-58, 2], [-46, -12], [-30, -14], [-22, -30], [-12, -46], [2, -58]].map(([a, c]) => [k * a, y * c] as [number, number]), 19, o, [1, 0, 0], [0, 1, 0], W(b, { c: EM, metal: 1 }), 1.5); s.ball([k * (L - 4), 420 + y * (H / 2 - 8), -2], [8, 8, 6], W(b, { c: '#fff0c0', metal: 1, line: 0.5 }), 8, 5); s.ball([k * (L - 4), 420 + y * (H / 2 - 8), -27], [9, 9, 7], W(b, { c: EM, metal: 1, line: 0.5 }), 8, 5);
        s.tube([[k * (L + 8), 420 + y * 62, -14], [k * (L + 34), 420 + y * 66, 10], [k * (L + 34), 420 + y * 62, 52], [k * (L + 6), 420 + y * 52, 84]], 7, t => { const r = 11 * (1 - t) ** 0.6 + 0.5; return [r, r * 0.8]; }, W(b, { c: EM, metal: 1 }), { steps: 11 }); }
      s.ball([k * 104, 420, -26], [20, 20, 9], W(b, { c: EM, metal: 1 }), 12, 6);
      // sobekan halaman bawah yang tampak seperti gigi
      for (let i = 0; i < 7; i++) { const u = 0.1 + i * 0.128, x = k * (3 + u * (L - 8)), l = 40 + ((i * 7) % 4) * 11; helai(s, [[x, 420 - H / 2 + 14, Z(u) + 1], [x + k * 2, 420 - H / 2 - l * 0.4, Z(u) + 13], [x + k * 5, 420 - H / 2 - l, Z(u) + 6]], 14, 2.4, '#f6ebcd', '#d9b98a', W(b, { line: 0.8 }), { steps: 3, seg: 4, puncak: 0.12, pangkal: 0.95, up: [0, 0, 1] }); }
      // lembar yang berkibar
      s.grid(8, 5, (i, j) => { const u = (k > 0 ? i : 8 - i) / 8, v = j / 5; return { p: [k * (4 + u * (L * 0.5)), 420 + H / 2 - 16 - v * (H - 34), 14 + 20 * Math.sin(u * 2.3) * (0.7 + v * 0.4)], c: mix(perkamen, '#d8bd8a', u * 0.5) }; }, { line: 0.7, w: p => { const u = clamp(Math.abs(p[0]) / (L * 0.5)); return [[n[LB], sstep(0, 0.7, u)], [n.apung, 1 - sstep(0, 0.7, u)]]; } }, { ext: false, back: 1 });
    }
    // punggung buku berusuk
    s.tube([[0, 420 + H / 2 + 8, -20], [0, 420 - H / 2 - 8, -20]], 10, () => [17, 14], W(n.apung, { c: KL }), { up: [0, 0, -1], steps: 2 }); for (const y of [-92, -46, 0, 46, 92]) s.tube([[0, 426 + y, -21], [0, 415 + y, -21]], 10, () => [20, 17], W(n.apung, { c: y ? '#6f2f46' : EM, metal: y ? 0 : 1, line: 0.6 }), { up: [0, 0, -1], steps: 1 });
    // pita pembatas
    helai(s, [[0, 300, 8], [6, 250, 12], [-4, 206, 8], [8, 150, 14], [0, 104, 6]], 15, 2.4, '#b8323a', '#7a1a28', { line: 0.8, w: p => { const k = sstep(240, 170, p[1]); return [[n.pita1, 1 - k], [n.pita2, k]]; } }, { steps: 10, seg: 4, puncak: 0.1, pangkal: 0.95, up: [0, 0, 1] });
    // rantai perpustakaan yang putus
    rantai(s, Array.from({ length: 9 }, (_, i) => [178 + i * 1.2 + (i % 2), 552 - i * 25, -34] as V3), 11, 3.6, '#8a8490', i => [[i < 3 ? n.rantai1 : n.rantai2, 1]]); s.geo(new THREE.TorusGeometry(21, 4.6, 6, 18, 4.9), new THREE.Matrix4().compose(new THREE.Vector3(190, 306, -34), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.3, 1.9)), new THREE.Vector3(1, 1, 1)), W(n.rantai2, { c: '#a59ca8', metal: 1 }));
    // halaman lepas yang mengitari buku
    for (let i = 0; i < 4; i++) { const a = i * 1.6, x = Math.sin(a) * 236, z = Math.cos(a) * 210, y = 214 + (i % 2) * 38; s.grid(3, 4, (u, v) => ({ p: [x + Math.cos(a) * (u / 3 - 0.5) * 62, y - (v / 4 - 0.5) * 80 + Math.sin(u) * 5, z - Math.sin(a) * (u / 3 - 0.5) * 62 + Math.sin(v * 1.3) * 11], c: mix(perkamen, '#cfae78', v * 0.14) }), W(n.putar, { line: 0.7 }), { ext: false, back: 1.2 }); }
  },
};
export function grimoire(): Rig {
  return rakit('grimoire', grimR, {
    tinggi: 2, ujung: ['apung', 0, 0, 70], bola: [400, 380],
    tempel(b) { const g = halo('#59c8ff', 560, 0.3); g.position.set(0, 10, -60); b.apung.add(g); },
    gerak(b, _dt, t, s, h) {
      const a = s.wind, p = s.swing, f = Math.sin(t * 5.2), g = Math.min(1, s.speed / 3); b.apung.position.y = 420 + Math.sin(t * 5.2 - 1.3) * 13 + Math.sin(t * 1.3) * 12 + a * 16; b.apung.rotation.set(0.1 + 0.16 * g - a * 0.26 + p * 0.5 - s.hurt * 0.5, Math.sin(t * 0.8) * 0.12, Math.sin(t * 1.6) * 0.07);
      const k = 0.24 + f * 0.2 * (1 - a) + a * 0.72 - p * 0.55; b.kiri.rotation.y = -k; b.kanan.rotation.y = k; b.lbrL.rotation.y = -Math.min(1.5, k + 0.92 + Math.sin(t * 7.1) * 0.24); b.lbrR.rotation.y = Math.min(1.5, k + 0.98 + Math.cos(t * 6.3) * 0.24);
      b.pita1.rotation.set(0.1 + Math.sin(t * 2.7) * 0.2 + g * 0.4, 0, Math.sin(t * 1.9) * 0.2); b.pita2.rotation.set(Math.sin(t * 2.7 - 1) * 0.34 + g * 0.3, 0, Math.sin(t * 1.9 - 1) * 0.3); b.rantai1.rotation.set(Math.sin(t * 2.2) * 0.16 + g * 0.3, k, Math.sin(t * 1.7) * 0.16); b.rantai2.rotation.set(Math.sin(t * 2.2 - 0.9) * 0.24, 0, Math.sin(t * 1.7 - 0.9) * 0.24); b.putar.rotation.y = t * (0.8 + a * 0.2); b.putar.position.y = Math.sin(t * 1.1) * 14;
      h.nyala.value = 1.05 + 0.25 * Math.sin(t * 2.6) + a * 1.9; h.u.uGlow.value = nyalaDasar();
    },
  });
}

// ---------- Boneka latihan: boneka jerami lapangan tombak, bersyal akademi ----------
const bonekaR: Rancang = {
  atlas: 512, tulang: [['akar', null, 0, 0, 0], ['tiang', 'akar', 0, 60, 0], ['kepala', 'tiang', 0, 520, 0], ['syal', 'tiang', 44, 494, 46]],
  pahat(s, n, at) {
    const q = acak(5), JR = '#dcb264', KY = '#7a5434', J = at.reg(300, 300, 0.7).pen(c => { c.fillStyle = JR; c.fillRect(0, 0, 300, 300); for (let i = 0; i < 230; i++) { const x = q() * 300, y = q() * 300; ink(c, [x, y, x + (q() - 0.5) * 14, y + 26 + q() * 44], 3 + q() * 2.6, ['#b98a3f', '#f1d38b', '#c99a4b', '#e8c274'][i % 4], 0.5, 0.2); } });
    const uv = (a: number, t: number) => J.uv(((a / 6.28318) * 300) % 300, t * 300), T = W(n.tiang);
    for (const r of [0, 1]) s.geo(new THREE.BoxGeometry(280, 26, 44), new THREE.Matrix4().makeRotationY(r * Math.PI / 2 + 0.4).setPosition(0, 15, 0), W(n.akar, { c: r ? '#6a4628' : KY }), { c: (_p, m) => mix(r ? '#6a4628' : KY, '#ffe2b0', m[1] > 0.5 ? 0.16 : 0) }); s.tube([[0, 24, 0], [0, 70, 0]], 10, t => [40 - t * 12, 40 - t * 12], W(n.akar, { c: '#5a3a22' }), { up: [0, 0, 1], steps: 2 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; s.ball([Math.sin(a) * 104, 30, Math.cos(a) * 104], [9, 5, 9], W(n.akar, { c: '#9a939c', metal: 1, line: 0.5 }), 7, 4); }
    s.tube([[0, 60, 0], [0, 300, 0]], 9, () => [19, 19], { ...T, c: KY }, { up: [0, 0, 1], steps: 3 }); s.tube([[-196, 440, 0], [196, 440, 0]], 8, () => [15, 15], { ...T, c: KY }, { steps: 4 });
    const b = lajur([[0, 40, 36], [0.08, 74, 62], [0.3, 88, 74], [0.6, 96, 80], [0.85, 84, 66], [1, 42, 36]]); s.tube([[0, 236, 0], [0, 370, 0], [0, 505, 0]], 16, t => b(t) as [number, number], T, { up: [0, 0, 1], steps: 13, uv });
    for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.28, x = Math.sin(a), z = Math.cos(a); helai(s, [[x * 50, 262, z * 44], [x * 70, 222, z * 62], [x * 76, 178 + (i % 3) * 12, z * 68]], 13, 5, JR, i % 2 ? '#f1d38b' : '#b98a3f', { ...T, line: 0.8 }, { steps: 3, seg: 5 }); }
    for (const k of [1, -1]) { const L = lajur([[0, 34], [0.35, 45], [0.75, 37], [1, 25]]); s.tube([[k * 74, 440, 0], [k * 120, 440, 0], [k * 172, 436, 0]], 11, t => [L(t)[0], L(t)[0]], T, { steps: 7, uv }); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28, y = Math.cos(a), z = Math.sin(a); helai(s, [[k * 164, 437 + y * 16, z * 16], [k * 200, 437 + y * 28, z * 28], [k * 238, 434 + y * 34 - 8, z * 34]], 10, 4.5, JR, i % 2 ? '#f1d38b' : '#b98a3f', { ...T, line: 0.7 }, { steps: 3, seg: 5 }); } for (const x of [98, 158]) s.geo(new THREE.TorusGeometry(x === 98 ? 45 : 33, 6, 6, 18).rotateY(Math.PI / 2), new THREE.Matrix4().makeTranslation(k * x, 439, 0), { ...T, c: '#8a5f38' }); }
    for (const [y, r] of [[282, 82], [474, 86]] as const) s.geo(new THREE.TorusGeometry(r, 7, 6, 26).rotateX(Math.PI / 2).scale(1, 1, 0.84), new THREE.Matrix4().makeTranslation(0, y, 0), { ...T, c: '#8a5f38' });
    // papan sasaran
    const S = at.reg(180, 180, 1.05, -90, -90).pen(c => { for (const [r, k] of [[90, '#6a4628'], [82, '#f2e8d0'], [62, '#33467a'], [44, '#f2e8d0'], [28, '#b8323a'], [11, '#f2c14e']] as const) { c.fillStyle = k; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); } for (const L of [[-60, -20, -34, 6, -40, 30], [20, 50, 44, 30, 70, 34], [10, -70, 22, -44, 14, -26]]) ink(c, L, 4, '#5a3a28', 0.7, 0.1); for (const [x, y] of [[-26, 30], [34, -18], [8, 14]]) { c.fillStyle = '#2f2320'; c.beginPath(); c.ellipse(x, y, 7, 5, 0.4, 0, 7); c.fill(); } });
    s.geo(new THREE.CylinderGeometry(74, 74, 13, 26), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 378, 88), T, { c: (_p, m) => mix(m[2] > 0.5 ? '#ffffff' : '#6a4628', '#ffffff', 0), uv: (p, m) => (m[2] > 0.5 ? S.uv((p[0] / 74) * 90, ((378 - p[1]) / 74) * 90) : undefined) });
    // kepala karung goni, kancing beda warna, jahitan
    const G = at.reg(200, 200, 0.85).pen(c => { c.fillStyle = '#d8bd8c'; c.fillRect(0, 0, 200, 200); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(120,84,48,.22)'; c.fillRect(i * 5, 0, 1.6, 200); c.fillRect(0, i * 5, 200, 1.6); } for (const [x, k] of [[78, '#33467a'], [124, '#b8323a']] as const) { c.fillStyle = '#4a3222'; c.beginPath(); c.arc(x, 96, 13, 0, 7); c.fill(); c.fillStyle = k; c.beginPath(); c.arc(x, 95, 10.5, 0, 7); c.fill(); line(c, [x - 4, 91, x + 4, 99], 2.4, '#f4e6c4'); line(c, [x + 4, 91, x - 4, 99], 2.4, '#f4e6c4'); } ink(c, [68, 126, 84, 136, 101, 139, 118, 136, 134, 124], 3.6, '#4a3222', 1, 1); for (let i = 0; i < 6; i++) line(c, [74 + i * 11, 126 + Math.sin(i * 0.63) * 8, 75 + i * 11, 140 + Math.sin(i * 0.63) * 5], 2.8, '#4a3222'); });
    s.tube([[0, 498, 0], [0, 526, 2], [0, 578, 4], [0, 628, 2], [0, 652, 0]], 16, t => { const m = lajur([[0, 34], [0.18, 38], [0.5, 66], [0.8, 58], [1, 14]])(t)[0]; return [m, m * 0.94]; }, W(n.kepala), { up: [0, 0, 1], steps: 13, uv: (a, t) => G.uv(((((-a / 6.28318) * 200 + 100) % 200) + 200) % 200, 200 - t * 200) });
    // topi penyihir bertambal & syal akademi
    s.grid(20, 3, (i, j) => { const a = (i / 20) * Math.PI * 2, v = j / 3, r = 50 + v * 74; return { p: [Math.sin(a) * r, 634 - v * 10 + Math.sin(a * 2 + 0.6) * 9 * v + Math.cos(a * 3) * 5 * v, Math.cos(a) * r * 0.94], c: mix('#2d3a66', '#41528c', v) }; }, W(n.kepala), { ext: true, back: 4 }); s.tube([[0, 628, 0], [0, 676, -2], [6, 722, -10], [24, 762, -22], [52, 778, -30]], 14, t => [54 * (1 - t) ** 0.86 + 3, 51 * (1 - t) ** 0.86 + 3], W(n.kepala, { c: '#33447a' }), { up: [0, 0, 1], steps: 13 }); s.geo(new THREE.TorusGeometry(52, 7, 6, 22).rotateX(Math.PI / 2).scale(1, 1, 0.94), new THREE.Matrix4().makeTranslation(0, 640, 0), W(n.kepala, { c: '#d8a74a' })); s.plate([[-15, -13], [16, -15], [18, 14], [-13, 16]], 5, [20, 690, 40], [1, 0, -0.3], [0.05, 1, -0.3], W(n.kepala, { c: '#a85a3c' }), 1);
    s.geo(new THREE.TorusGeometry(48, 17, 8, 22).rotateX(Math.PI / 2 + 0.1).scale(1.05, 0.9, 1), new THREE.Matrix4().makeTranslation(0, 506, 4), T, { c: p => ((Math.atan2(p[0], p[2]) * 3.2 + 20) % 2 < 1 ? mix('#33467a', '#33467a', 0) : mix('#d8a74a', '#d8a74a', 0)) }); s.tube([[42, 500, 48], [54, 440, 82], [56, 376, 94], [58, 330, 90]], 8, () => [21, 6], W(n.syal), { up: [0, 0, 1], n: 4, steps: 10, c: t => mix(Math.floor(t * 7) % 2 ? '#d8a74a' : '#33467a', '#000000', 0) });
  },
};
export function boneka(): Rig {
  let v = 0, x = 0, vz = 0, z = 0, k = 0;
  return rakit('boneka', bonekaR, {
    tinggi: 2.35, ujung: ['kepala', 0, 0, 0], bola: [400, 460],
    gerak(b, dt, t, s) { if (s.hurt > 0.9) { if (k <= 0) { v = -4.6; vz = (Math.random() - 0.5) * 4; k = 0.2; } } k -= dt; v += (-x * 95 - v * 4.2) * dt; x += v * dt; vz += (-z * 95 - vz * 4.2) * dt; z += vz * dt; b.tiang.rotation.set(x, 0, z); b.kepala.rotation.set(-x * 1.4, 0, z * 1.3 + Math.sin(t * 0.8) * 0.02); b.syal.rotation.set(-x * 2 + Math.sin(t * 1.6) * 0.05, 0, Math.sin(t * 1.1) * 0.06); },
  });
}
