import * as THREE from 'three';
import { gfx, halo } from './kit.ts';
import { acak, batu, daun, helai, kristal, rakit, redam, type Rancang, type Sendi, type Tulang } from './makhluk.ts';
import { ink, line, type Ctx } from './paint.ts';
import { clamp, mix, Sculpt, type Sty, type V3 } from './sculpt.ts';
import type { Rig, RigState } from './wizard.ts';

const kiriKanan = (f: (k: 1 | -1, N: 'L' | 'R') => Tulang[]): Tulang[] => [...f(1, 'L'), ...f(-1, 'R')];
/** Pilin batu Newgrange: satu garis yang menggulung ke dalam. */
const pilin = (x: number, y: number, r: number, putar: number, arah: 1 | -1, n = 2.6) => { const P: number[] = []; for (let i = 0; i <= 44; i++) { const t = i / 44, a = putar + arah * t * n * Math.PI * 2; P.push(x + Math.cos(a) * r * (1 - t * 0.93), y + Math.sin(a) * r * (1 - t * 0.93)); } return P; };
function pahatan(c: Ctx, P: number[], w: number, kunci: string) { line(c, P.map((v, i) => v + (i % 2 ? w * 0.34 : w * 0.2)), w, '#ffffff'); line(c, P, w, '#4d4f4a'); line(c, P, w * 0.42, kunci); }
const retak = (c: Ctx, W: number, H: number, n: number, seed: number) => { const q = acak(seed * 991 + 5); for (let i = 0; i < n; i++) { let x = q() * W, y = q() * H, a = q() * 6.28; const P = [x, y]; for (let k = 0; k < 4; k++) { a += (q() - 0.5) * 1.5; x += Math.cos(a) * W * 0.07; y += Math.sin(a) * W * 0.07; P.push(x, y); } ink(c, P, W * 0.013, '#5f5d5c', 0.9, 0.1, 0.2); } };

/** Langkah berat bersama: ancang mengangkat kedua lengan, pukulan menghantam tanah. */
function langkah(b: Sendi, dt: number, t: number, s: RigState, m: { ph: number; j: number }, y0: number, lenganR = 1) {
  m.j = redam(m.j, clamp(s.speed / 1.4), 7, dt); m.ph += dt * (2 + s.speed * 1.55); const w = Math.sin(m.ph), r = m.j, d = 1 - r, a = s.wind, p = s.swing, nap = Math.sin(t * 1.5);
  b.pinggul.position.y = y0 + Math.abs(Math.cos(m.ph)) * 12 * r - p * 46 - a * 8 + nap * 2 * d; b.pinggul.rotation.set(0, w * 0.1 * r, w * 0.06 * r);
  b.dada.rotation.set(0.05 + 0.07 * r - a * 0.3 + p * 0.55 - s.hurt * 0.14 + nap * 0.014 * d, -w * 0.14 * r, -w * 0.05 * r);
  b.kepala.rotation.set(-a * 0.22 - p * 0.3 + s.hurt * 0.2, Math.sin(t * 0.7) * 0.2 * d * (1 - a), Math.sin(t * 0.5) * 0.05);
  for (const [N, k] of [['L', 1], ['R', -1]] as const) {
    const q = w * k, x = k < 0 ? lenganR : 1; b['paha' + N].rotation.set(-q * 0.42 * r - p * 0.28, 0, 0); b['telapak' + N].rotation.x = Math.max(0, -q) * 0.2 * r + p * 0.28;
    b['bahu' + N].rotation.set((q * 0.34 * r - a * 2.55 - p * 0.95) * x, 0, k * (0.05 + a * 0.14 + nap * 0.012)); b['siku' + N].rotation.set(-0.14 - a * 0.5 + p * 0.1 - Math.max(0, q) * 0.16 * r, 0, -k * a * 0.16); b['tinju' + N].rotation.set(a * 0.3 - p * 0.3, 0, 0);
  }
}

// ---------- Penjaga Lumut: batu tegak berukir pilin Newgrange, bermantel lumut seperti bulu para raksasa Shadow of the Colossus ----------
const L_KUNCI = '#a8ff5e';
const lumut: Rancang = {
  atlas: 1024, kunci: L_KUNCI,
  tulang: [['akar', null, 0, 0, 0], ['pinggul', 'akar', 0, 330, 0], ['dada', 'pinggul', 0, 430, 0], ['kepala', 'dada', 0, 690, 70], ...kiriKanan((k, N) => [['bahu' + N, 'dada', 168 * k, 610, 5], ['siku' + N, 'bahu' + N, 210 * k, 420, 20], ['tinju' + N, 'siku' + N, 214 * k, 206, 50], ['paha' + N, 'pinggul', 80 * k, 300, 0], ['telapak' + N, 'paha' + N, 86 * k, 92, 8]])],
  pahat(s, n, at) {
    const B = '#99998a', G = '#7d8078', W = (i: number): Sty => ({ w: [[i, 1]] }), rendah = gfx.mode === 'ringan', q = acak(41);
    // ----- ukiran -----
    const D = at.reg(330, 300, 1.05, -165, -150).pen(c => { c.fillStyle = '#ffffff'; c.fillRect(-165, -150, 330, 300); c.save(); c.translate(-165, -150); retak(c, 330, 300, 12, 3); c.restore(); pahatan(c, pilin(-50, -26, 52, 0.7, 1), 13, L_KUNCI); pahatan(c, pilin(52, -26, 52, Math.PI - 0.7, -1), 13, L_KUNCI); pahatan(c, pilin(0, 62, 50, -Math.PI / 2, 1), 13, L_KUNCI); });
    const F = at.reg(220, 260, 0.9, -110, -130).pen(c => { c.fillStyle = '#ffffff'; c.fillRect(-110, -130, 220, 260); c.save(); c.translate(-110, -130); retak(c, 220, 260, 9, 8); c.restore(); for (const y of [-62, -30, 40]) { const P: number[] = []; for (let i = 0; i <= 8; i++) P.push(-112 + i * 28, y + (i % 2 ? 17 : -17)); pahatan(c, P, 9, L_KUNCI); } });
    const T = at.reg(200, 200, 0.7).pen(c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 200, 200); retak(c, 200, 200, 13, 5); });
    const muka = (o: V3, R: typeof D) => (p: V3, m: V3) => (m[2] > 0.25 ? R.uv(p[0] - o[0], o[1] - p[1]) : T.uv(((p[0] + p[2]) * 0.6 + 900) % 200, (p[1] * 0.6 + 900) % 200));
    const sisi = (o: V3, R: typeof D, k: number) => (p: V3, m: V3) => (m[2] > 0.4 || m[0] * k > 0.4 ? R.uv(m[2] > Math.abs(m[0]) ? p[0] - o[0] : p[2] - o[2], o[1] - p[1]) : T.uv((p[0] + p[2] + 900) % 200, (p[1] + 900) % 200));
    const polos = (p: V3) => T.uv(((p[0] * 0.8 + p[2] * 0.6) + 900) % 200, (p[1] * 0.8 + 900) % 200);
    // ----- batu badan -----
    batu(s, [0, 338, -6], [120, 80, 94], G, W(n.pinggul), { seed: 2, uv: polos }); batu(s, [0, 520, -8], [186, 170, 140], B, W(n.dada), { seed: 5, n: 46, kotak: 2.8, uv: muka([0, 520, 0], D) });
    // kepala: lempeng tegak dengan alis dan hidung berbentuk T seperti kepala batu Kelt
    batu(s, [0, 706, 66], [80, 98, 60], B, W(n.kepala), { seed: 9, n: 40, kotak: 4, uv: polos }); batu(s, [0, 748, 118], [82, 20, 26], '#a9a897', W(n.kepala), { seed: 4, kotak: 5, n: 26, uv: polos }); batu(s, [0, 700, 124], [17, 46, 22], '#a9a897', W(n.kepala), { seed: 6, kotak: 4, n: 22, uv: polos }); batu(s, [0, 634, 104], [48, 17, 24], G, W(n.kepala), { seed: 3, kotak: 5, n: 22, uv: polos });
    for (const k of [1, -1]) { const M = (z: number, r: number) => new THREE.Matrix4().compose(new THREE.Vector3(k * 42, 708, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), new THREE.Vector3(r, 9, r)); s.geo(new THREE.CylinderGeometry(1, 1, 1, 14), M(123, 26), { c: '#3a3d38', ...W(n.kepala) }); s.geo(new THREE.TorusGeometry(25, 4.5, 5, 16), new THREE.Matrix4().makeTranslation(k * 42, 708, 128), { c: '#b7b6a4', ...W(n.kepala), line: 0.4 }); s.geo(new THREE.CylinderGeometry(1, 1, 1, 14), M(127, 12.5), { c: L_KUNCI, glow: 1, line: 0, ...W(n.kepala) }); }
    for (const [k, N] of [[1, 'L'], [-1, 'R']] as const) {
      const b = n['bahu' + N], e = n['siku' + N], t = n['tinju' + N], h = n['paha' + N], f = n['telapak' + N];
      batu(s, [k * 178, 632, -2], [92, 84, 92], B, W(b), { seed: 11 + k, uv: polos }); batu(s, [k * 206, 512, 12], [60, 92, 62], G, W(b), { seed: 13 + k, uv: polos });
      batu(s, [k * 214, 322, 34], [80, 126, 86], B, W(e), { seed: 17 + k, n: 42, kotak: 4.4, uv: sisi([k * 214, 322, 34], F, k) }); batu(s, [k * 214, 160, 58], [80, 62, 84], G, W(t), { seed: 19 + k, kotak: 3.6, uv: polos });
      for (let i = 0; i < 3; i++) batu(s, [k * 214 + (i - 1) * 46, 112, 116], [23, 42, 31], B, W(t), { seed: 23 + i, kotak: 4, n: 20, uv: polos }); batu(s, [k * 150, 134, 88], [24, 38, 34], G, W(t), { seed: 29, kotak: 3.6, n: 20, uv: polos });
      batu(s, [k * 82, 198, 0], [68, 106, 68], G, W(h), { seed: 31 + k, uv: polos }); batu(s, [k * 88, 56, 24], [82, 60, 100], B, W(f), { seed: 37 + k, kotak: 4.2, uv: polos });
    }
    // ----- mantel lumut: rumbai berlapis dari bahu ke punggung, terbuka di dada -----
    const HJ = ['#3f6b31', '#5b8b3a', '#7dac45', '#4a7a34'], bulu = (w: Sty['w'], ln = 0.8): Sty => ({ lembut: true, w, line: ln });
    const rumbai = (p: V3, l: V3, L: number, W0: number, w: number, c: number) => { const m = Math.hypot(...l) || 1, u: V3 = [l[0] / m, l[1] / m, l[2] / m]; helai(s, [p, [p[0] + u[0] * L * 0.3, p[1] - L * 0.26, p[2] + u[2] * L * 0.3], [p[0] + u[0] * L * 0.22, p[1] - L, p[2] + u[2] * L * 0.22]], W0, 13, HJ[c % 4], mix(HJ[(c + 1) % 4], '#c4dd72', 0.3).getStyle(), bulu([[w, 1]]), { steps: 4, up: u, puncak: 0.34, pangkal: 0.7 }); };
    [[700, 100, 104, 0.95, 86], [660, 152, 128, 1.05, 92], [604, 184, 140, 1.25, 100], [540, 192, 144, 1.55, 104], [470, 180, 136, 1.95, 104], [404, 146, 112, 2.2, 96]].forEach(([y, rx, rz, buka, L], r) => { const J = rendah ? 9 : 13; for (let i = 0; i < J; i++) { const a = buka + ((i + (r % 2) * 0.5) / (J - 0.5)) * (Math.PI * 2 - buka * 2), sx = Math.sin(a), cz = Math.cos(a); rumbai([sx * rx, y + (q() - 0.5) * 14, cz * rz - 10], [sx, 0, cz], L * (0.85 + q() * 0.4), 38, n.dada, (i * 3 + r) % 4); } });
    for (const [k, N] of [[1, 'L'], [-1, 'R']] as const) {
      const b = n['bahu' + N]; s.ball([k * 180, 690, -4], [92, 44, 88], { c: HJ[1], lembut: true, soft: [k * 180, 640, -4], softK: 0.4, ...W(b) }, 12, 7, { c: (_a, v) => mix(HJ[2], HJ[0], clamp(v * 1.7)) });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2, sx = Math.sin(a), cz = Math.cos(a); rumbai([k * 180 + sx * 84, 676 + (q() - 0.5) * 12, -4 + cz * 80], [sx, 0, cz], 66 + q() * 44, 34, b, i); }
      for (let i = 0; i < 4; i++) rumbai([k * (182 + i * 18), 432 - (i % 2) * 10, 40 - i * 34], [k * 0.7, 0, 0.6 - i * 0.4], 58, 28, n['siku' + N], i + 1);
    }
    s.ball([0, 796, 56], [74, 26, 56], { c: HJ[1], lembut: true, ...W(n.kepala) }, 12, 6, { c: (_a, v) => mix(HJ[2], HJ[0], clamp(v * 1.7)) }); for (let i = 0; i < 9; i++) { const a = 0.95 + (i / 8) * (Math.PI * 2 - 1.9), sx = Math.sin(a), cz = Math.cos(a); rumbai([sx * 70, 794, 56 + cz * 50], [sx, 0, cz], 50 + (i % 3) * 26, 27, n.kepala, i); }
    // ----- hidup di atas batu: jamur di bahu kiri, tunas ek di bahu kanan -----
    for (const [x, y, z, h, r] of [[206, 722, 26, 40, 27], [168, 728, 48, 26, 19], [232, 712, -14, 24, 17]] as const) { s.tube([[x, y - 10, z], [x + 3, y + h, z + 3]], 7, t => [r * (0.34 - t * 0.08), r * (0.34 - t * 0.08)], { c: '#f0e6cf', ...W(n.bahuL), line: 0.6 }, { steps: 2 }); s.grid(12, 5, (i, j) => { const a = (i / 12) * Math.PI * 2, v = j / 5, R = r * Math.sin(v * 1.62); return { p: [x + 3 + Math.sin(a) * R, y + h + r * 0.62 * Math.cos(v * 1.62), z + 3 + Math.cos(a) * R], c: mix('#e7a45a', '#a8542a', v) }; }, { ...W(n.bahuL) }, { ext: true, back: 3 }); }
    s.tube([[-182, 716, 6], [-188, 770, 0], [-176, 812, 12], [-184, 846, 10]], 6, t => [7 * (1 - t * 0.7), 7 * (1 - t * 0.7)], { c: '#6d4c2f', ...W(n.bahuR) }, { steps: 6 });
    for (const [x, y, z, dx, dy, dz, L] of [[-184, 846, 10, 0.1, 1, 0.2, 48], [-180, 824, 11, 0.9, 0.5, 0.4, 44], [-180, 806, 10, -0.9, 0.45, 0.3, 46], [-186, 784, 4, 0.5, 0.3, 0.9, 40], [-188, 770, 0, -0.7, 0.3, -0.7, 38]] as const) daun(s, [x, y, z], [dx, dy, dz], [0, 0.6, 1], L, 17, '#5f9a3a', '#b5d95a', { ...W(n.bahuR), line: 0.6 }, { lobus: 3 });
    for (let i = 0; i < 9; i++) { const k = i % 2 ? 1 : -1, x = k * (142 + (i * 23) % 84), z = 26 + ((i * 37) % 60); s.ball([x, 728 - Math.abs(Math.abs(x) - 180) * 0.16, z], [6, 5, 6], { c: '#fff7dc', line: 0.4, w: [[k > 0 ? n.bahuL : n.bahuR, 1]] }, 6, 4); }
  },
};
export function penjagaLumut(): Rig {
  const m = { ph: 0, j: 0 };
  return rakit('penjaga_lumut', lumut, { tinggi: 2.6, ujung: ['tinjuR', 0, -40, 60], bola: [430, 560], tempel: b => { const g = halo(L_KUNCI, 230, 0.22); g.position.set(0, 20, 80); b.kepala.add(g); }, gerak: (b, dt, t, s, h) => { langkah(b, dt, t, s, m, 330); h.nyala.value = 0.55 + 0.18 * Math.sin(t * 1.7) + s.wind * 2.2 + s.swing; h.u.uGlow.value = (gfx.mode === 'tinggi' ? 2 : 1.25) * (1 + s.wind * 0.5); } });
}

// ---------- Golem Kristal: geode yang terbelah. Kulit batu kasar, pita akik, rongga penuh kristal ----------
const kristalR: Rancang = {
  atlas: 512,
  tulang: [['akar', null, 0, 0, 0], ['pinggul', 'akar', 0, 372, 0], ['dada', 'pinggul', 0, 470, 0], ['kepala', 'dada', 0, 776, 34], ...kiriKanan((k, N) => [['bahu' + N, 'dada', 176 * k, 716, 0], ['siku' + N, 'bahu' + N, 226 * k, 520, 14], ['tinju' + N, 'siku' + N, 236 * k, 300, 40], ['paha' + N, 'pinggul', 78 * k, 340, 0], ['telapak' + N, 'paha' + N, 92 * k, 96, 6]])],
  pahat(s, n, at) {
    const K = '#525d86', G = '#363f63', P1 = '#c3bfe6', P2 = '#8c79d6', C0 = '#3467d6', C1 = '#e2faff', W = (i: number): Sty => ({ w: [[i, 1]] }), X = (i: number, glow = 0.52): Sty => ({ w: [[i, 1]], glow, line: 0.7 }), q = acak(77);
    const T = at.reg(200, 200, 1).pen(c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 200, 200); retak(c, 200, 200, 14, 2); for (let i = 0; i < 46; i++) { c.fillStyle = i % 2 ? 'rgba(20,20,50,.2)' : 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(q() * 200, q() * 200, 2 + q() * 5, 1.5 + q() * 3, q() * 3, 0, 7); c.fill(); } }), uv = (p: V3) => T.uv(((p[0] * 0.8 + p[2] * 0.6) + 900) % 200, (p[1] * 0.8 + 900) % 200);
    batu(s, [0, 372, -4], [104, 70, 84], G, W(n.pinggul), { seed: 3, uv }); batu(s, [0, 452, -8], [78, 66, 70], G, W(n.dada), { seed: 8, uv });
    // dada: dua belahan geode; di celahnya pita akik lalu kristal
    batu(s, [-106, 634, -14], [120, 166, 130], K, W(n.dada), { seed: 12, n: 42, rot: [0, 0, 0.16], uv }); batu(s, [106, 624, -14], [120, 160, 130], K, W(n.dada), { seed: 15, n: 42, rot: [0, 0, -0.16], uv });
    batu(s, [0, 634, 26], [84, 150, 96], P1, W(n.dada), { seed: 2, n: 40, kotak: 2.2, gelap: 0.2, kasar: 0.03 }); batu(s, [0, 634, 40], [68, 130, 92], P2, W(n.dada), { seed: 5, n: 40, kotak: 2.2, gelap: 0.3, kasar: 0.03 }); batu(s, [0, 634, 52], [54, 110, 86], '#241c52', W(n.dada), { seed: 6, n: 36, kotak: 2.2, gelap: 0.2, kasar: 0.03 });
    for (let i = 0; i < 13; i++) { const y = 556 + (i / 12) * 136, x = Math.sin(i * 2.4) * 36 * Math.sin(((y - 520) / 230) * Math.PI), e = (y - 634) / 110; kristal(s, [x * 0.7, y, 92 - Math.abs(e) * 30], [x / 30 + (q() - 0.5) * 0.7, e * 1.25 + 0.1 + (q() - 0.5) * 0.5, 1], 78 + q() * 62, 12 + q() * 9, i % 4 === 1 ? '#6a4fd8' : C0, i % 4 === 1 ? '#efe2ff' : C1, X(n.dada, 0.66), i + 3); }
    // kepala: topeng batu kecil di pangkal mahkota kristal
    batu(s, [0, 804, 54], [58, 58, 50], K, W(n.kepala), { seed: 21, kotak: 3.6, uv }); batu(s, [0, 836, 90], [58, 15, 22], G, W(n.kepala), { seed: 22, kotak: 5, n: 22 }); batu(s, [0, 768, 86], [36, 22, 24], G, W(n.kepala), { seed: 24, kotak: 4, n: 22 });
    for (const k of [1, -1]) s.plate(k > 0 ? [[7, -5], [38, 4], [34, 15], [9, 7]] : [[-7, -5], [-38, 4], [-34, 15], [-9, 7]], 9, [0, 805, 99], [1, 0, 0], [0, 1, 0], { c: '#c8f8ff', glow: 1, line: 0, ...W(n.kepala) });
    for (const [x, z, dx, dz, L, r] of [[0, 34, 0, -0.18, 168, 30], [-36, 30, -0.42, -0.2, 118, 21], [36, 30, 0.42, -0.2, 126, 22], [-60, 26, -0.9, -0.2, 78, 15], [60, 26, 0.9, -0.2, 70, 15], [14, 2, 0.12, -0.7, 116, 22]] as const) kristal(s, [x, 836, z], [dx, 1, dz], L, r, C0, C1, X(n.kepala), Math.round(L));
    // lengan kiri batu, lengan kanan satu tandan kristal raksasa
    batu(s, [188, 726, -4], [92, 82, 92], K, W(n.bahuL), { seed: 27, uv }); batu(s, [214, 606, 6], [58, 90, 60], G, W(n.bahuL), { seed: 28, uv }); batu(s, [232, 414, 28], [80, 122, 84], K, W(n.sikuL), { seed: 32, kotak: 3.8, n: 38, uv }); batu(s, [236, 352, 32], [82, 9, 86], P1, W(n.sikuL), { seed: 33, kotak: 3.4, gelap: 0.2, n: 40, kasar: 0.02 }); batu(s, [238, 254, 48], [78, 62, 82], G, W(n.tinjuL), { seed: 35, kotak: 3.6, uv }); for (let i = 0; i < 3; i++) batu(s, [238 + (i - 1) * 45, 208, 104], [22, 40, 30], K, W(n.tinjuL), { seed: 36 + i, kotak: 4, n: 20, uv });
    for (const [x, y, z, dx, dy, dz, L, r] of [[196, 776, -8, 0.3, 1, -0.2, 158, 28], [236, 758, -22, 0.85, 0.9, -0.2, 122, 23], [168, 772, -44, -0.1, 1, -0.7, 116, 22], [240, 740, 30, 1, 0.55, 0.4, 84, 18]] as const) kristal(s, [x, y, z], [dx, dy, dz], L, r, C0, C1, X(n.bahuL), Math.round(L + x));
    batu(s, [-184, 722, -4], [84, 76, 86], K, W(n.bahuR), { seed: 41, uv }); batu(s, [-212, 606, 6], [54, 88, 56], G, W(n.bahuR), { seed: 42, uv }); batu(s, [-228, 500, 14], [74, 58, 74], K, W(n.sikuR), { seed: 43, uv }); batu(s, [-230, 458, 18], [66, 10, 66], P1, W(n.sikuR), { seed: 44, kotak: 2.6, gelap: 0.2, n: 40, kasar: 0.02 });
    for (const [x, z, dx, dz, L, r, b] of [[-232, 22, 0, 0.12, 356, 62, 0], [-280, 14, -0.26, 0.06, 246, 38, 1], [-190, 30, 0.2, 0.16, 236, 36, 1], [-236, 66, -0.02, 0.36, 224, 36, 0], [-236, -28, -0.06, -0.26, 214, 36, 0], [-290, 44, -0.42, 0.3, 140, 24, 1], [-186, -14, 0.38, -0.2, 130, 24, 0]] as const) kristal(s, [x, 460, z], [dx, -1, dz], L, r, b ? '#5a48c8' : C0, b ? '#ead9ff' : C1, X(n.sikuR, 0.46), Math.round(L));
    // punggung dan kaki
    for (const [y, L, r, dy] of [[748, 178, 32, 1], [690, 198, 35, 0.62], [620, 158, 29, 0.34], [556, 112, 23, 0.12]] as const) for (const k of [-1, 1]) kristal(s, [k * (26 + (L % 7) * 3), y, -108], [k * 0.34, dy, -1], L * (k > 0 ? 0.78 : 1), r * (k > 0 ? 0.8 : 1), C0, C1, X(n.dada, 0.4), Math.round(L * 3 + k));
    for (const [k, N] of [[1, 'L'], [-1, 'R']] as const) { batu(s, [k * 80, 236, 0], [66, 114, 66], G, W(n['paha' + N]), { seed: 51 + k, uv }); batu(s, [k * 86, 186, 4], [69, 9, 69], P1, W(n['paha' + N]), { seed: 53, kotak: 3, gelap: 0.2, n: 40, kasar: 0.02 }); batu(s, [k * 94, 62, 22], [84, 68, 102], K, W(n['telapak' + N]), { seed: 55 + k, kotak: 4, uv }); kristal(s, [k * 124, 96, 40], [k * 0.7, 0.8, 0.5], 74, 17, C0, C1, X(n['telapak' + N]), 60 + k); }
  },
};
export function golemKristal(): Rig {
  const m = { ph: 0, j: 0 };
  return rakit('golem_kristal', kristalR, { tinggi: 2.95, ujung: ['tinjuR', 0, -160, 40], bola: [500, 640], tempel: b => { const g = halo('#5fb4ff', 420, 0.3); g.position.set(0, 164, 150); b.dada.add(g); }, gerak: (b, dt, t, s, h) => { langkah(b, dt, t, s, m, 372); h.u.uGlow.value = (gfx.mode === 'tinggi' ? 2 : 1.2) * (1 + 0.08 * Math.sin(t * 2.4) + s.wind * 0.75 + s.swing * 0.4); } });
}
