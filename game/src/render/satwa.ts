import * as THREE from 'three';
import { gfx, halo } from './kit.ts';
import { apiMat, bobot, helai, lajur, lembar, moncong, pasang, rakit, rantai, redam, type Rancang, type Sendi, type Tulang } from './makhluk.ts';
import { dark, ink, light, poly, tone } from './paint.ts';
import { clamp, mix, Sculpt, sstep, type Sty, type V3 } from './sculpt.ts';
import type { Rig } from './wizard.ts';

/** Bentuk datar di sisi kiri/kanan badan; x menunjuk dari tengah ke luar. */
export function sisi(s: Sculpt, sg: number, pts: [number, number][], tebal: number, o: V3, x: V3, y: V3, q: Sty, bevel = 0) {
  return sg > 0 ? s.plate(pts, tebal, o, x, y, q, bevel) : s.plate(pts.map(([a, b]) => [-a, b] as [number, number]), tebal, [-o[0], o[1], o[2]], [x[0], -x[1], -x[2]], [-y[0], y[1], y[2]], q, bevel);
}
interface Ras { anjing: boolean; badan: string; gelap: string; terang: string; nyala: string; ujung: string }
const TULANG: Tulang[] = [['akar', null, 0, 0, 0], ['pinggul', 'akar', 0, 300, -150], ['perut', 'pinggul', 0, 306, -30], ['dada', 'perut', 0, 312, 100], ['leher', 'dada', 0, 362, 178], ['kepala', 'leher', 0, 428, 236], ['rahang', 'kepala', 0, 414, 252],
  ['ekor1', 'pinggul', 0, 312, -222], ['ekor2', 'ekor1', 0, 272, -300], ['ekor3', 'ekor2', 0, 218, -366], ['tengkuk', 'dada', 0, 380, 90], ['kalung', 'leher', 0, 334, 258],
  ...([1, -1] as const).flatMap(k => { const n = k > 0 ? 'L' : 'R'; return [['bahu' + n, 'dada', 50 * k, 300, 118], ['siku' + n, 'bahu' + n, 55 * k, 190, 90], ['pergel' + n, 'siku' + n, 55 * k, 82, 106], ['paha' + n, 'pinggul', 46 * k, 292, -160], ['lutut' + n, 'paha' + n, 58 * k, 204, -112], ['tumit' + n, 'lutut' + n, 56 * k, 122, -206]] as Tulang[]; })];

/** Serigala Bayangan & Anjing Neraka: kerangka serigala sungguhan (pundak tinggi, dada dalam, perut menyusut, tumit bersudut), dua ras. */
function rancang(R: Ras): Rancang {
  const A = R.anjing, K = A ? 1.2 : 1, KL = A ? 1.34 : 1.06;
  return {
    tulang: TULANG, atlas: gfx.mode === 'ringan' ? 512 : 1024, kunci: A ? '#ff8a1a' : undefined,
    pahat(s, n, at) {
      const bulu: Sty = { lembut: true }, W = (i: number): Sty => ({ w: [[i, 1]], lembut: true });
      // ----- cat badan: punggung gelap bergerigi, perut terang, helai searah kepala → ekor -----
      const B = at.reg(628, 640, 0.44).pen(c => {
        c.fillStyle = R.badan; c.fillRect(0, 0, 628, 640); let r = 7; const q = () => (r = (r * 9301 + 49297) % 233280) / 233280;
        for (let y = -10; y < 660; y += 30) for (const k of [0, 1]) { const w = (A ? 78 : 104) + q() * 34; poly(c, k ? [628, y - 8, 628 - w, y + 16, 628, y + 40] : [0, y - 8, w, y + 16, 0, y + 40], R.gelap); }
        c.fillStyle = R.gelap; c.fillRect(0, 0, 70, 640); c.fillRect(558, 0, 70, 640);
        for (let y = -10; y < 660; y += 26) { const w = (A ? 70 : 108) + q() * 26; poly(c, [314, y - 14, 314 + w, y + 16, 314, y + 42], R.terang); poly(c, [314, y - 14, 314 - w, y + 16, 314, y + 42], R.terang); }
        for (let i = 0; i < (A ? 60 : 150); i++) { const x = q() * 628, y = q() * 640, m = Math.min(x, 628 - x), t = m < 95 ? R.gelap : Math.abs(x - 314) < 95 ? R.terang : R.badan; ink(c, [x, y + 17, x + 3 - q() * 6, y, x + 7 - q() * 14, y - 20], 6.5, q() < 0.5 ? dark(t, 0.24) : light(t, 0.13), 0.9, 0.05, 0.2); }
        if (A) for (let i = 0; i < 17; i++) { // kulit retak seperti lava yang mendingin
          let x = 60 + q() * 508, y = q() * 640, a = q() * 6.28; const P = [x, y]; for (let k = 0; k < 5; k++) { a += (q() - 0.5) * 1.7; x += Math.cos(a) * 24; y += Math.sin(a) * 24; P.push(x, y); } ink(c, P, 12, dark(R.gelap, 0.6), 0.4, 0.2); ink(c, P, 5.5, '#ff8a1a', 0.3, 0.2); if (i % 2) { const j = 4; ink(c, [P[j], P[j + 1], P[j] + (q() - 0.5) * 60, P[j + 1] + (q() - 0.5) * 60], 5, '#ff8a1a', 0.9, 0.1); }
        }
      });
      const uvB = (a: number, t: number) => B.uv(a * 100, t * 640);
      const jalur: V3[] = [[0, 306, -238], [0, 311, -196], [0, 305, -116], [0, 314, -26], [0, 300, 62], [0, 308, 132], [0, 358, 186], [0, 414, 226], [0, 434, 256]];
      const badan = lajur([[0, 7, 9], [0.125, 42, 54], [0.25, 50 * K, 62], [0.375, 44 * K, 55], [0.5, 59 * K, 87 * K], [0.625, 58 * K, 89 * K], [0.75, 47 * K, 66 * K], [0.875, 38 * K, 47], [1, 24, 26]]);
      s.tube(jalur, 18, t => badan(t) as [number, number], { ...bulu }, { steps: 26, uv: uvB, w: bobot([0.08, n.pinggul], [0.38, n.perut], [0.56, n.dada], [0.72, n.dada], [0.86, n.leher], [1, n.kepala]) });

      // ----- kepala: tengkorak lebar, alis menonjol, moncong panjang -----
      const o: V3 = [0, 428, 236], L = A ? 0.8 : 0.9, H = at.reg(377, 210, 0.62).pen(c => {
        c.fillStyle = R.badan; c.fillRect(0, 0, 377, 210);
        for (const k of [0, 1]) { const f = (x: number) => (k ? 377 - x : x); poly(c, [f(0), 0, f(70), 0, f(58), 60, f(44), 92, f(30), 118, f(22), 210, f(0), 210], R.gelap, false); poly(c, [f(188), 20, f(120), 30, f(96), 66, f(104), 104, f(88), 132, f(70), 160, f(66), 210, f(188), 210], R.terang, false); poly(c, [f(38), 74, f(62), 70, f(80), 84, f(64), 104, f(44), 98], dark(R.gelap, 0.45), true); ink(c, [f(84), 210, f(96), 150, f(112), 112], 5, dark(R.gelap, 0.6), 1, 0.2); for (let i = 0; i < 7; i++) ink(c, [f(92 + i * 9), 96 - i * 9, f(104 + i * 9), 70 - i * 9, f(110 + i * 8), 44 - i * 7], 6, i % 2 ? dark(R.terang, 0.25) : light(R.terang, 0.15), 0.9, 0.05, 0.2); }
        if (A) for (const f of [(x: number) => x, (x: number) => 377 - x]) { ink(c, [f(30), 20, f(44), 46, f(34), 70, f(52), 96], 5, '#ff8a1a', 0.2, 0.2); ink(c, [f(100), 60, f(120), 84, f(112), 110], 4.5, '#ff8a1a', 0.2, 0.2); }
      });
      const uvH = (a: number, z: number) => H.uv(a * 60, z + 52);
      moncong(s, o, [[-46, 6, 24, 24, 26, 2], [-20, 13, 50 * K, 44, 41, 2.1], [12, 15, 53 * K, 42, 43, 2.2], [40, 11, 43 * K, 35, 36, 2.3], [58 * L, 3, 29 * K, 23, 25, 2.5], [84 * L, -3, 24 * K, 19, 17, 2.8], [114 * L, -6, 20.5 * K, 17, 13, 2.8], [136 * L, -6, 16 * K, 14, 9, 2.4], [146 * L, -6, 5, 5, 4, 2]], 18, { ...W(n.kepala) }, { uv: uvH, steps: 17 });
      s.ball([0, o[1] + 4, o[2] + 142 * L], [13.5, 10.5, 10], { c: '#14101a', ...W(n.kepala), lembut: false }, 9, 6);
      moncong(s, [0, 409, 236], [[4, 0, 24 * K, 9, 17, 2.2], [40, -2, 23 * K, 8, 18, 2.4], [80 * L, -4, 18 * K, 6, 15, 2.5], [118 * L, -5, 14 * K, 5, 11, 2.4], [131 * L, -4, 4, 3, 4, 2]], 10, { c: R.terang, ...W(n.rahang) }, { steps: 8, c: a => mix(Math.cos(a) > 0.35 ? '#5a1420' : R.terang, R.gelap, Math.cos(a) > 0.35 ? 0 : 0.18) });
      for (const k of [1, -1]) {
        for (const [z, l, b] of [[126, 17, n.kepala], [112, 9, n.kepala], [97, 8, n.kepala], [82, 10, n.kepala]] as const) s.tube([[k * 13.5 * K, 415, 236 + z * L], [k * 13 * K, 415 - l * (A ? 1.35 : 1), 237 + z * L]], 5, t => [3.6 * (1 - t * 0.9), 3.6 * (1 - t * 0.9)], { c: '#f3ead6', w: [[b, 1]], line: 0.5 }, { steps: 2 });
        s.tube([[k * 10 * K, 412, 236 + 119 * L], [k * 10 * K, 427, 237 + 120 * L]], 5, t => [3.2 * (1 - t * 0.9), 3.2 * (1 - t * 0.9)], { c: '#f3ead6', w: [[n.rahang, 1]], line: 0.5 }, { steps: 2 });
        // mata menyala, sudut luar naik; serigala meninggalkan jejak cahaya
        sisi(s, k, [[-2, -2], [9, 9], [31, 17], [27, 4], [12, -5]], 7, [A ? 31.5 : 27.5, 441, 236 + 53 - (A ? 6 : 4)], [0.66, 0.06, -0.75], [-0.1, 1, -0.32], { c: R.nyala, glow: 1, line: 0, w: [[n.kepala, 1]] });
        if (!A) helai(s, [[k * 44, 456, 270], [k * 57, 463, 243], [k * 62, 478, 196]], 5, 2.2, R.nyala, R.badan, { glow: 0.9, line: 0, w: [[n.kepala, 1]] }, { steps: 4, seg: 4 });
        // telinga
        const eh = A ? 62 : 74, ex = A ? 40 : 34; helai(s, [[k * 25, 458, 226], [k * (ex - 1), 458 + eh * 0.55, 219], [k * (ex + (A ? 13 : 4)), 458 + eh, 206]], 19, 7, R.badan, R.gelap, W(n.kepala), { up: [0, 0.2, 1], puncak: 0.22, pangkal: 0.8, steps: 5 });
        helai(s, [[k * 26, 462, 233], [k * (ex - 1), 458 + eh * 0.5, 226.5], [k * (ex + (A ? 10 : 3)), 458 + eh * 0.84, 213]], 11, 3, dark(R.terang, A ? 0.6 : 0.3), R.gelap, { w: [[n.kepala, 1]], line: 0 }, { up: [0, 0.2, 1], puncak: 0.25, pangkal: 0.7, steps: 4 });
        // bulu pipi
        if (!A) for (let i = 0; i < 4; i++) helai(s, [[k * 41, 432 - i * 13, 246 - i * 5], [k * (59 + i), 418 - i * 16, 226 - i * 8], [k * (61 - i * 4), 396 - i * 17, 202 - i * 5]], 15, 6, R.terang, i % 2 ? R.badan : light(R.terang, 0.1), W(n.kepala), { steps: 4, up: [k, 0.2, 0.4] });
      }

      // ----- kaki -----
      const kulitKaki = mix(R.badan, R.gelap, 0.35), telapak = R.gelap;
      for (const k of [1, -1]) {
        const N = k > 0 ? 'L' : 'R', cw = (y: number) => mix(y > 150 ? R.badan : kulitKaki, telapak, sstep(170, 40, y));
        const dep: V3[] = [[k * 40, 322, 112], [k * 52, 262, 108], [k * 55, 190, 88], [k * 55, 132, 96], [k * 55, 82, 106], [k * 55, 26, 118]], fd = lajur([[0, 25, 50], [0.2, 30 * K, 46 * K], [0.4, 20 * KL, 28 * KL], [0.6, 15 * KL, 19 * KL], [0.8, 14 * KL, 16 * KL], [1, 14 * KL, 16 * KL]]);
        s.tube(dep, 10, t => fd(t) as [number, number], bulu, { up: [0, 0, 1], steps: 12, w: bobot([0, n.dada], [0.2, n['bahu' + N]], [0.33, n['bahu' + N]], [0.45, n['siku' + N]], [0.72, n['siku' + N]], [0.84, n['pergel' + N]]), c: t => mix(cw(322 - t * 296), R.badan, 0) });
        const bel: V3[] = [[k * 36, 300, -170], [k * 52, 254, -142], [k * 58, 200, -116], [k * 57, 158, -160], [k * 56, 122, -204], [k * 56, 74, -200], [k * 56, 26, -188]], fb = lajur([[0, 26, 56], [0.17, 34 * K, 62 * K], [0.34, 24 * KL, 40 * K], [0.5, 15 * KL, 25 * KL], [0.66, 12.5 * KL, 18 * KL], [0.82, 12.5 * KL, 15 * KL], [1, 13.5 * KL, 16 * KL]]);
        s.tube(bel, 10, t => fb(t) as [number, number], bulu, { up: [0, 0, 1], steps: 15, w: bobot([0, n.pinggul], [0.14, n['paha' + N]], [0.26, n['paha' + N]], [0.4, n['lutut' + N]], [0.6, n['lutut' + N]], [0.7, n['tumit' + N]]), c: t => cw(300 - t * 274) });
        for (const [x, z, b] of [[55, 126, n['pergel' + N]], [56, -178, n['tumit' + N]]] as const) {
          s.ball([k * x, 15, z], [18 * KL, 14, 24 * KL], { c: telapak, ...W(b) }, 10, 6);
          for (let i = 0; i < 4; i++) { const dx = (i - 1.5) * 9 * KL, dz = (i === 1 || i === 2 ? 22 : 16) * KL; s.ball([k * x + dx, 10, z + dz], [6.4 * KL, 9.5, 11], { c: telapak, ...W(b) }, 6, 4); s.tube([[k * x + dx, 9, z + dz + 7], [k * x + dx, 3, z + dz + (A ? 21 : 16)]], 4, t => [2.6 * (1 - t * 0.85), 2.6 * (1 - t * 0.85)], { c: A ? '#ffb45a' : '#cfd6e6', glow: A ? 0.8 : 0, w: [[b, 1]], line: 0.4 }, { steps: 2 }); }
        }
        if (!A) for (const [x, y, z, b] of [[50, 176, 66, n['siku' + N]], [54, 128, -222, n['tumit' + N]], [58, 214, -178, n['paha' + N]], [54, 240, -204, n['paha' + N]]] as const) helai(s, [[k * x, y + 18, z + 14], [k * (x + 5), y - 4, z - 6], [k * x, y - 34, z - 26]], 12, 6, R.badan, R.gelap, W(b), { steps: 4 });
      }

      // ----- ekor: menggantung rendah seperti serigala -----
      if (A) { s.tube([[0, 312, -226], [0, 292, -290], [0, 232, -346], [0, 188, -396]], 8, t => [15 * (1 - t * 0.75), 15 * (1 - t * 0.75)], { c: R.badan, lembut: true }, { steps: 9, w: bobot([0.1, n.pinggul], [0.25, n.ekor1], [0.55, n.ekor2], [0.85, n.ekor3]), c: t => mix(R.badan, R.gelap, t) }); }
      else { const fe = lajur([[0, 15, 15], [0.3, 27, 26], [0.62, 35, 32], [0.85, 21, 20], [1, 2, 2]]); s.tube([[0, 312, -222], [0, 284, -296], [0, 224, -362], [0, 150, -402], [0, 98, -428]], 10, t => fe(t) as [number, number], bulu, { steps: 13, w: bobot([0.05, n.pinggul], [0.2, n.ekor1], [0.48, n.ekor2], [0.8, n.ekor3]), c: (t, a) => mix(Math.cos(a) > 0 ? R.gelap : R.badan, t > 0.72 ? R.gelap : R.badan, 0.4) });
        for (let i = 0; i < 8; i++) { const t = 0.34 + i * 0.075, y = 300 - t * 190, z = -232 - t * 200, k = i % 2 ? 1 : -1; helai(s, [[k * 18, y, z], [k * 36, y - 32, z - 10], [k * 24, y - 82, z - 28]], 15, 7, R.badan, R.gelap, { lembut: true, w: [[t < 0.5 ? n.ekor2 : n.ekor3, 1]] }, { steps: 4 }); } }

      if (!A) { // ----- surai leher & tengkuk yang berdiri, ujungnya larut jadi bayangan bercahaya -----
        for (const [T, J, y, z, rx, ry, len, b] of [[0, 9, 392, 200, 41, 50, 74, n.leher], [0.35, 10, 352, 168, 51, 70, 88, n.leher], [0, 9, 306, 142, 56, 84, 80, n.dada]] as const) for (let i = 0; i < J; i++) {
          const a = -2.5 + ((i + T) / (J - 1 + T)) * 5, sx = Math.sin(a), cy = Math.cos(a), p: V3 = [sx * rx, y - cy * ry * 0.62, z + Math.max(0, cy) * 30 + 4]; // a = 0 di tenggorokan
          helai(s, [p, [p[0] + sx * 24, p[1] - 20 + (cy < 0 ? 22 : 0), p[2] - 22 + Math.max(0, cy) * 26], [p[0] + sx * 20, p[1] - len * (cy < -0.3 ? -0.1 : 0.82), p[2] - 52]], 20, 8, cy > 0.35 ? R.terang : R.badan, cy > 0.35 ? light(R.terang, 0.12) : R.gelap, W(b), { steps: 4, up: [sx, -cy * 0.4, 0.5] });
        }
        for (let i = 0; i < 17; i++) { const t = i / 16, z = 190 - t * 330, y = 416 - t * 60 - (t > 0.5 ? (t - 0.5) * 34 : 0), l = 66 - Math.abs(t - 0.3) * 40, k = (i % 3) - 1, b = t < 0.7 ? n.tengkuk : n.perut; helai(s, [[k * 15, y - 18 - Math.abs(k) * 6, z + 12], [k * 24, y + l * 0.2, z - l * 0.4], [k * 20, y + l * 0.36, z - l * 1.35]], 19, 8, R.gelap, mix(R.gelap, R.ujung, 0.45).getStyle(), W(b), { steps: 4, up: [k * 0.6, 0.8, 0.2], puncak: 0.34 }); }
      } else { // ----- lempeng basal di pundak dan punggung, kalung besi dengan rantai putus -----
        for (let i = 0; i < 9; i++) { const t = i / 8, z = 158 - t * 330, y = 402 - t * 38 - (t > 0.4 ? (t - 0.4) * 24 : 0), l = 62 - Math.abs(t - 0.28) * 44; helai(s, [[0, y - 24, z + 12], [0, y + l * 0.4, z - 4], [0, y + l * 0.85, z - l * 0.62]], 12, 21, R.gelap, dark(R.gelap, 0.3), { w: [[t < 0.62 ? n.tengkuk : t < 0.85 ? n.perut : n.pinggul, 1]] }, { steps: 3, seg: 4, up: [0, 0.3, 1], puncak: 0.2, pangkal: 0.9 }); }
        for (const k of [1, -1]) for (let i = 0; i < 4; i++) helai(s, [[k * 48, 372 - i * 30, 140 - i * 4], [k * 74, 366 - i * 34, 112 - i * 4], [k * 80, 362 - i * 38, 74 - i * 4]], 20, 9, R.gelap, dark(R.gelap, 0.25), { w: [[n.dada, 1]] }, { steps: 3, seg: 5, puncak: 0.3, pangkal: 0.85, up: [k, 0.4, 0] });
        const kal = new THREE.Matrix4().compose(new THREE.Vector3(0, 376, 196), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.64, 0, 0)), new THREE.Vector3(1.02, 1, 1.24));
        s.geo(new THREE.CylinderGeometry(59, 63, 23, 20, 1, true), kal, { c: '#6d6672', metal: 1, w: [[n.leher, 1]] }); s.geo(new THREE.TorusGeometry(60, 5, 5, 20).rotateX(Math.PI / 2).translate(0, 12, 0), kal, { c: '#8a828e', metal: 1, w: [[n.leher, 1]] }); s.geo(new THREE.TorusGeometry(64, 5, 5, 20).rotateX(Math.PI / 2).translate(0, -12, 0), kal, { c: '#8a828e', metal: 1, w: [[n.leher, 1]] });
        for (let i = 0; i < 9; i++) { const a = Math.PI - 2 + i * 0.5; s.geo(new THREE.ConeGeometry(6, 24, 5).rotateX(Math.PI / 2).translate(0, 0, 73).rotateY(a), kal, { c: '#b9b0b4', metal: 1, w: [[n.leher, 1]], line: 0.6 }); }
        rantai(s, [[0, 326, 262], [0, 300, 268], [2, 274, 270], [5, 249, 269], [9, 226, 266]], 9, 3, '#8a828e', () => [[n.kalung, 1]]);
      }
    },
  };
}

export function anjing(R: Ras, id: string, tinggi: number, skala: number): Rig {
  let ph = 0, lari = 0, ay = 0; const A = R.anjing;
  return rakit(id, rancang(R), {
    tinggi, skala, ujung: ['rahang', 0, -4, 110], bola: [290, 470],
    tempel(b, h) {
      if (A) {
        const m = apiMat(h, ['#fff0a8', '#ff9a22', '#d8330e'], { sel: 5, panjang: 1.5, laju: 1.9, gerigi: 0.95, ayun: 26, batas: [0.24, 0.56] });
        for (const [x, l] of [[0, 1], [-16, 0.78], [16, 0.78]]) pasang(b.tengkuk, lembar((u, v) => { const z = 116 - u * 250, y = 24 - u * 40, t = (92 - Math.abs(u - 0.3) * 60) * l; return [x + (x / 16) * v * 26 + Math.sin(u * 9) * 5, y - 22 + v * t, z - v * v * 70]; }, 12, 7), m);
        pasang(b.ekor3, lembar((u, v) => { const a = u * Math.PI * 2, r = 20 * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.2)); return [Math.sin(a) * r, -16 - v * 34 + Math.cos(a) * r * 0.6 + v * v * 92, -12 - v * 96 + Math.cos(a) * r * 0.5]; }, 10, 8), m);
        const g = halo('#ff6a12', 340, 0.32); g.position.set(0, 60, -20); b.tengkuk.add(g);
      } else {
        const m = apiMat(h, ['#141a30', '#33356e', '#8fdcff'], { sel: 6, panjang: 1.3, laju: 1.15, gerigi: 0.95, ayun: 22, batas: [0.36, 0.7] });
        for (const [x, l] of [[0, 1], [-15, 0.76], [15, 0.76]]) pasang(b.tengkuk, lembar((u, v) => { const z = 108 - u * 300, y = 30 - u * 52, t = (86 - Math.abs(u - 0.3) * 62) * l; return [x + (x / 15) * v * 22 + Math.sin(u * 11) * 4, y - 20 + v * t, z - v * v * 96]; }, 14, 7), m);
        const g = halo('#5fb8ff', 170, 0.3); g.position.set(0, 16, 54); b.kepala.add(g);
      }
    },
    gerak(b, dt, t, s, h) {
      lari = redam(lari, clamp(s.speed / 3.6), 9, dt); ph += dt * (3.4 + s.speed * 1.95); const w = s.wind, a = s.swing, d = 1 - lari, S = Math.sin(ph), nap = Math.sin(t * 2.1), g = lari;
      // berpacu: sepasang kaki depan lalu sepasang kaki belakang, punggung melengkung dan memanjang
      const lentur = S * 0.17 * g; b.pinggul.position.y = 300 + (Math.cos(ph * 1 + 0.6) * 20 - 6) * g - w * 58 + a * 46 + nap * 1.6 * d; b.pinggul.rotation.x = lentur - w * 0.08 - a * 0.16 + s.hurt * 0.1; b.perut.rotation.x = -lentur * 0.9 + w * 0.1; b.dada.rotation.x = -lentur * 0.7 + w * 0.12 - a * 0.1 + nap * 0.012 * d;
      for (const [N, k] of [['L', 1], ['R', -1]] as const) {
        const f = ph + k * 0.26, q = ph + Math.PI * 0.94 + k * 0.2, sf = Math.max(0, Math.cos(f)), sb = Math.max(0, Math.cos(q));
        b['bahu' + N].rotation.x = (Math.sin(f) * -0.82 - 0.05) * g + w * 0.42 - a * 1.15 + d * nap * 0.006; b['siku' + N].rotation.x = -(sf * 1.15) * g - w * 0.86 + a * 0.35; b['pergel' + N].rotation.x = sf * 1.25 * g + w * 0.45 + a * 0.3;
        b['paha' + N].rotation.x = (Math.sin(q) * -0.78 + 0.05) * g - w * 0.52 + a * 0.95; b['lutut' + N].rotation.x = sb * 0.95 * g + w * 0.95 - a * 0.45; b['tumit' + N].rotation.x = -sb * 0.95 * g - w * 0.46 + a * 0.4;
      }
      const toleh = Math.sin(t * 0.7) * 0.2 * d * (1 - w); b.leher.rotation.set(0.28 * g + w * 0.5 - a * 0.42 - lentur * 0.4, toleh * 0.5, 0); b.kepala.rotation.set(-0.2 * g - w * 0.42 + a * 0.18 - s.hurt * 0.45 + nap * 0.02, toleh, Math.sin(t * 0.53) * 0.06 * d); b.rahang.rotation.x = 0.06 + w * 0.34 + a * 0.62 + s.hurt * 0.4 + g * 0.1;
      const kib = Math.sin(t * 2.6); b.ekor1.rotation.set(0.5 * g + a * 0.5 + w * 0.2 + S * 0.12 * g, kib * 0.14 * d, 0); b.ekor2.rotation.set(0.25 * g + Math.sin(ph - 0.7) * 0.18 * g, kib * 0.16 * d + Math.sin(t * 2.6 - 0.7) * 0.06, 0); b.ekor3.rotation.set(0.12 * g + Math.sin(ph - 1.4) * 0.24 * g, Math.sin(t * 2.6 - 1.4) * 0.2 * d, 0);
      b.tengkuk.rotation.x = w * 0.22 + Math.sin(t * 5.3) * 0.014; b.tengkuk.scale.set(1, 1 + w * 0.34 + Math.sin(t * 4.1) * 0.02, 1); ay += (-b.leher.rotation.x * 0.9 + S * 0.35 * g - ay) * Math.min(1, dt * 7); b.kalung.rotation.x = ay - b.leher.rotation.x * 0.2 + Math.sin(t * 2.2) * 0.05;
      h.nyala.value = 0.9 + 0.2 * Math.sin(t * 3) + w * 1.7; h.u.uGlow.value = (gfx.mode === 'tinggi' ? 2.2 : 1.3) * (1 + w * 0.5);
    },
  });
}
export const serigala = (): Rig => anjing({ anjing: false, badan: '#46526f', gelap: '#1f2438', terang: '#97a5c2', nyala: '#86e4ff', ujung: '#5a4aa0' }, 'serigala', 1.6, 1);
export const anjingNeraka = (): Rig => anjing({ anjing: true, badan: '#4a2d2c', gelap: '#241618', terang: '#6e4238', nyala: '#ffd24a', ujung: '#ff6a12' }, 'anjing_neraka', 1.7, 1.06);
export type { Sendi };
export { tone };
