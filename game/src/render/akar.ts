import * as THREE from 'three';
import { gfx, halo } from './kit.ts';
import { acak, bobot, daun, helai, lajur, rakit, redam, type Rancang, type Tulang } from './makhluk.ts';
import { ink, line } from './paint.ts';
import { clamp, lerp, mix, Sculpt, sstep, type Sty, type V3, type Wt } from './sculpt.ts';
import type { Rig } from './wizard.ts';

/**
 * Penjaga Akar Kuno. Badannya jalinan akar tanpa kaki (berjalan di atas rok akar), tangannya panjang, kepalanya bertanduk dahan seperti leshy,
 * dan mukanya topeng daun "Green Man" yang biasa dipahat di gereja abad pertengahan. Ukuran model separuh; skala 2,1.
 */
const KULIT = '#6a4c31', TUA = '#38271b', TERANG = '#a27c4f', NYALA = '#c6ff7a', DAUN = ['#3c6b2e', '#5c8f38', '#8bb445', '#c58a34'];
const T: Tulang[] = [['akar', null, 0, 0, 0], ['pinggul', 'akar', 0, 250, 0], ['dada', 'pinggul', 0, 395, 0], ['kepala', 'dada', 0, 566, 38], ['tanduk', 'kepala', 0, 640, 40], ['jubah', 'dada', 0, 500, -40],
  ...([1, -1] as const).flatMap(k => { const n = k > 0 ? 'L' : 'R'; return [['bahu' + n, 'dada', 92 * k, 522, 4], ['siku' + n, 'bahu' + n, 170 * k, 392, 22], ['tangan' + n, 'siku' + n, 178 * k, 238, 66], ['cakar' + n, 'tangan' + n, 178 * k, 186, 84], ['kakiD' + n, 'akar', 105 * k, 170, 80], ['kakiB' + n, 'akar', 105 * k, 170, -80]] as Tulang[]; })];
const akarKuno: Rancang = {
  atlas: gfx.mode === 'ringan' ? 512 : 1024, kunci: NYALA, tulang: T,
  pahat(s, n, at) {
    const q = acak(19), W = (i: number): Sty => ({ w: [[i, 1]] }), rendah = gfx.mode === 'ringan';
    // serat kayu yang dipakai semua akar: u keliling, v sepanjang
    const K = at.reg(120, 400, 0.8).pen(c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 120, 400); for (let i = 0; i < 34; i++) { const x = q() * 120, y = q() * 400, l = 60 + q() * 130; ink(c, [x, y, x + (q() - 0.5) * 12, y + l * 0.5, x + (q() - 0.5) * 16, y + l], 3 + q() * 4, i % 3 ? '#6d5a4c' : '#4a3a31', 0.1, 0.1); } for (let i = 0; i < 5; i++) { const x = 14 + q() * 92, y = 40 + i * 78; for (const r of [12, 7.5, 3]) { c.strokeStyle = '#54443a'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(x, y, r * 0.75, r * 1.4, 0, 0, 7); c.stroke(); } } });
    const uv = (g = 1) => (a: number, t: number) => K.uv(((a / 6.2832) * 120 * 1) % 120, (t * 400 * g) % 400);
    const akar = (p: V3[], r0: number, r1: number, w: (t: number, p: V3) => Wt, c0 = KULIT, c1 = TUA, seg = 7, steps?: number, ln = 1) => { const f = q() * 6; s.tube(p, seg, t => { const r = lerp(r0, r1, Math.pow(t, 0.8)) * (1 + 0.13 * Math.sin(t * 17 + f) * (1 - t * 0.5)) * (r1 < 6 ? 1 - 0.9 * sstep(0.84, 1, t) : 1); return [r, r * 0.92]; }, { line: ln }, { steps: steps ?? (p.length - 1) * 3, uv: uv(0.9), c: t => mix(c0, c1, t), w }); };

    // ----- teras & jalinan badan -----
    const teras = lajur([[0, 50], [0.28, 36], [0.62, 58], [0.88, 60], [1, 34]]); s.tube([[0, 236, 0], [0, 320, 0], [0, 420, 2], [0, 505, 0], [0, 556, 8]], 12, t => [teras(t)[0], teras(t)[0] * 0.82], { c: '#20150f', ...{ w: undefined } }, { up: [0, 0, 1], steps: 9, w: bobot([0.1, n.pinggul], [0.5, n.dada]) });
    const R = lajur([[0, 70], [0.25, 47], [0.6, 84], [0.84, 98], [1, 62]]);
    for (let k = 0; k < 11; k++) { const f0 = (k / 11) * Math.PI * 2 + 0.28, m0 = Math.atan2(Math.sin(f0 + 0.87), Math.cos(f0 + 0.87)), sibak = Math.abs(m0) < 1 ? Math.sign(m0 || 1) * (1 - Math.abs(m0)) : 0, P: V3[] = []; for (let i = 0; i <= 7; i++) { const t = i / 7, a = f0 + t * 1.4 + sibak * Math.exp(-(((t - 0.6) / 0.24) ** 2)); const r = R(t)[0]; P.push([Math.sin(a) * r, 232 + t * 312, Math.cos(a) * r * 0.82]); } akar(P, 23, 19, bobot([0.08, n.pinggul], [0.52, n.dada]), k % 3 ? KULIT : '#7d5c3b', k % 2 ? '#5a4029' : KULIT, 6, 12); }
    s.ball([0, 426, 47], [27, 33, 24], { c: NYALA, glow: 1, line: 0, ...W(n.dada) }, 10, 8, { c: (_a, v) => mix('#f4ffd0', '#8fe34a', v) }); for (const k of [1, -1]) akar([[k * 40, 474, 58], [k * 25, 440, 78], [k * 30, 398, 72], [k * 12, 366, 66]], 8, 5, () => [[n.dada, 1]], '#7d5c3b', KULIT, 5, 7, 0.7);

    // ----- rok akar: kaki-kaki yang merayap -----
    const kaki = (a: number): Wt => { const x = Math.sin(a), z = Math.cos(a), L = clamp(x * 1.6 + 0.5), D = clamp(z * 1.6 + 0.5); return [[n.kakiDL, L * D], [n.kakiDR, (1 - L) * D], [n.kakiBL, L * (1 - D)], [n.kakiBR, (1 - L) * (1 - D)]].filter(v => v[1] > 0.02) as Wt; };
    for (let k = 0; k < 13; k++) { const a = (k / 13) * Math.PI * 2 + (q() - 0.5) * 0.16, L = 0.88 + q() * 0.42, x = Math.sin(a), z = Math.cos(a), w = kaki(a), b = 0.22 + q() * 0.3, g = (r: number, y: number, d = 0): V3 => [Math.sin(a + d) * r * L, y, Math.cos(a + d) * r * L]; akar([[x * 48, 292, z * 40], g(92, 244), g(134, 150, b * 0.4), g(158, 58, b * 0.7), g(206, 13, b), g(276, 5, b * 1.5)], 27, 4, t => { const m = sstep(0.12, 0.5, t); return m < 0.02 ? [[n.pinggul, 1]] : m > 0.98 ? w : [[n.pinggul, 1 - m], ...w.map(([i, v]) => [i, v * m] as [number, number])]; }, k % 3 ? KULIT : '#7d5c3b', TUA, 6, 12); if (k % 2) akar([g(150, 78, b * 0.6), g(186, 36, b - 0.25), g(236, 6, b - 0.5)], 11, 2.5, () => w, KULIT, TUA, 5, 6, 0.8); }

    // ----- lengan: tiga akar terpilin, cakar panjang -----
    for (const [k, N] of [[1, 'L'], [-1, 'R']] as const) {
      const b = n['bahu' + N], e = n['siku' + N], h = n['tangan' + N], c = n['cakar' + N], jalur: V3[] = [[k * 58, 520, 0], [k * 106, 530, 4], [k * 150, 466, 12], [k * 171, 392, 22], [k * 180, 312, 40], [k * 178, 236, 66]], w = bobot([0.02, n.dada], [0.18, b], [0.5, b], [0.68, e], [0.93, e], [1, h]);
      for (let j = 0; j < 4; j++) akar(jalur.map((p, i) => { const f = j * 1.571 + i * 0.95 * k, r = j ? [17, 20, 15, 13, 12, 8][i] : 0; return [p[0] + Math.cos(f) * r, p[1] + Math.sin(f) * r * 0.5, p[2] + Math.sin(f) * r]; }), j ? 15 : 23, j ? 10 : 15, w, j % 2 ? '#7d5c3b' : KULIT, j ? '#5a4029' : TUA, 6, 12);
      s.ball([k * 178, 214, 74], [21, 24, 19], { c: KULIT, ...W(h) }, 9, 6); for (const [x, z, l, d] of [[-17, 8, 104, -0.2], [0, 18, 122, 0], [17, 10, 108, 0.22], [k * -24, -10, 78, k * -0.5]] as const) akar([[k * 178 + x * 0.6, 212, 76 + z * 0.4], [k * 178 + x * 1.3 + d * 16, 176, 92 + z], [k * 178 + x * 1.5 + d * 34, 212 - l * 0.72, 98 + z], [k * 178 + x * 1.3 + d * 30, 212 - l, 80 + z]], 9.5, 1.2, bobot([0.1, h], [0.4, c]), KULIT, '#1f1510', 6, 8, 0.9);
      for (let i = 0; i < 5; i++) { const y = 470 - i * 34, x = k * (166 + Math.min(i, 2) * 9); akar([[x, y, 14 + i * 9], [x + k * 18, y + 6, 6 + i * 9], [x + k * 34, y + 26 - i * 3, -4 + i * 7]], 6.5, 1, () => [[i < 2 ? b : e, 1]], '#5a4029', TUA, 5, 4, 0.7); }
    }

    // ----- topeng Green Man: kayu tua yang dipahat, alis dan kumisnya daun ek -----
    const M = at.reg(120, 150, 1.5, -60, -10).pen(c => {
      c.fillStyle = TERANG; c.fillRect(-60, -10, 120, 150); for (let i = 0; i < 26; i++) { const x = -58 + i * 4.6; ink(c, [x, -8, x * 0.93 + Math.sin(i) * 3, 60, x * 0.7, 138], 1.5 + (i % 3) * 0.7, i % 2 ? '#7d5a37' : '#c39c68', 0.3, 0.3); }
      for (const k of [1, -1]) { c.fillStyle = '#21150d'; c.beginPath(); c.moveTo(k * 8, 48); c.quadraticCurveTo(k * 22, 34, k * 42, 36); c.quadraticCurveTo(k * 38, 57, k * 21, 60); c.quadraticCurveTo(k * 12, 58, k * 8, 48); c.fill(); c.fillStyle = NYALA; c.beginPath(); c.moveTo(k * 14, 49); c.quadraticCurveTo(k * 24, 41, k * 36, 41.5); c.quadraticCurveTo(k * 31, 52, k * 22, 53.5); c.closePath(); c.fill(); ink(c, [k * 5, 40, k * 22, 27, k * 46, 26], 6, '#53361f', 0.6, 0.2); ink(c, [k * 10, 78, k * 24, 70, k * 34, 82], 3.4, '#53361f', 0.2, 0.2); ink(c, [k * 26, 66, k * 38, 76, k * 34, 96], 3, '#6b482b', 0.2, 0.2); }
      line(c, [0, 14, 0, 34], 2.6, '#53361f'); ink(c, [-17, 101, -8, 96, 0, 99, 8, 96, 17, 101], 5.5, '#2a1a10', 0.2, 0.2); ink(c, [-8, 82, 0, 86, 8, 82], 3.4, '#53361f', 0.3, 0.3); pilinDahi(c);
    });
    const lebar = lajur([[0, 28], [0.14, 43], [0.36, 50], [0.6, 42], [0.82, 27], [1, 7]]);
    s.grid(14, 16, (i, j) => { const v = j / 16, u = i / 7 - 1, w = lebar(v)[0], x = u * w, dalam = 34 * Math.sqrt(Math.max(0, 1 - u * u * 0.92)), hid = 17 * Math.exp(-((x / 7.5) ** 2)) * sstep(0.26, 0.56, v) * sstep(0.66, 0.6, v), alis = 9 * Math.exp(-(((v - 0.235) / 0.05) ** 2)) * (1 - Math.abs(u) * 0.4), mata = -11 * Math.exp(-(((v - 0.37) / 0.06) ** 2)) * Math.exp(-(((Math.abs(x) - 25) / 12) ** 2)), bibir = 5 * Math.exp(-(((v - 0.76) / 0.05) ** 2)) * Math.exp(-((x / 16) ** 2)); return { p: [x, 650 - v * 138, 48 + dalam + hid + alis + mata + bibir - v * v * 10], uv: M.uv(x, v * 130) }; }, { ...W(n.kepala) }, { ext: false, back: 5 });
    s.ball([0, 592, 40], [40, 58, 36], { c: TUA, ...W(n.kepala) }, 10, 8);
    const ek = (p: V3, d: V3, up: V3, L: number, Wd: number, c: number, i: number, ln = 0.8, satu = false) => daun(s, p, d, up, L, Wd, DAUN[c], mix(DAUN[c], c === 3 ? '#f2cf6a' : '#d8ea84', 0.55).getStyle(), { w: [[i, 1]], line: ln }, { lobus: 3, lengkung: 0.3, lipat: 0.28, satu });
    for (const k of [1, -1]) {
      for (const [x, y, z, dx, dy, dz, L, c] of [[10, 632, 90, 0.5, 0.75, 0.32, 58, 1], [26, 628, 84, 0.95, 0.5, 0.16, 66, 2], [42, 616, 68, 1.1, 0.16, -0.1, 62, 1], [46, 596, 60, 1.1, -0.3, -0.12, 56, 0], [40, 572, 62, 0.95, -0.66, 0, 54, 1], [9, 562, 88, 0.95, -0.5, 0.35, 46, 2], [15, 552, 84, 0.72, -0.85, 0.3, 48, 1]] as const) ek([k * x, y, z], [k * dx, dy, dz], [k * 0.25, 0.2, 1], L, L * 0.34, c, n.kepala);
      ek([k * 5, 526, 74], [k * 0.3, -1, 0.12], [0, 0, 1], 62, 17, 1, n.kepala);
      // tanduk dahan
      const w = () => [[n.tanduk, 1]] as Wt, c1 = '#8a6a48'; akar([[k * 20, 634, 40], [k * 50, 676, 26], [k * 104, 700, 12], [k * 146, 742, 16], [k * 152, 800, 36]], 13.5, 3, w, KULIT, c1, 7, 13); for (const [p, r] of [[[[k * 48, 674, 27], [k * 46, 722, 40], [k * 62, 766, 50]], 8], [[[k * 88, 695, 16], [k * 92, 748, 14], [k * 78, 800, 22]], 8], [[[k * 122, 718, 13], [k * 168, 730, 0], [k * 196, 768, -4]], 7], [[[k * 66, 686, 20], [k * 84, 660, -10], [k * 118, 652, -34]], 6.5], [[[k * 149, 770, 26], [k * 128, 796, 44], [k * 122, 826, 50]], 4.5]] as [V3[], number][]) akar(p, r, 1.4, w, KULIT, c1, 6, 7, 0.9);
      for (const [x, y, z, dx, dy, dz, c] of [[62, 766, 50, -0.4, 1, 0.3, 2], [78, 800, 22, 0.3, 1, 0.2, 1], [152, 800, 36, 0.2, 1, 0.4, 3], [152, 798, 36, 0.9, 0.5, 0.2, 2], [196, 768, -4, 0.9, 0.7, 0, 1], [196, 766, -4, 0.7, -0.4, 0.4, 3], [118, 652, -34, 0.9, -0.5, -0.2, 0], [122, 826, 50, -0.4, 1, 0, 2], [110, 706, 12, 0.3, -0.9, 0.5, 1]] as const) ek([k * x, y, z], [k * dx, dy, dz], [0, 0.4, 1], 38, 13, c, n.tanduk, 0.6);
      for (const [x, y, z, l] of [[96, 700, 14, 66], [140, 734, 14, 88], [178, 744, -2, 58]] as const) helai(s, [[k * x, y, z], [k * (x + 3), y - l * 0.5, z + 5], [k * x, y - l, z + 1]], 6.5, 3.5, '#7c9a55', '#b9cf82', { w: w(), lembut: true, line: 0.6 }, { steps: 3, seg: 5 });
    }
    for (const [y, r, J, L] of [[634, 30, 5, 66], [606, 40, 6, 70], [574, 42, 6, 64]] as const) for (let i = 0; i < J; i++) { const a = Math.PI + (i / (J - 1) - 0.5) * 2.7, x = Math.sin(a), z = Math.cos(a); ek([x * r, y, 42 + z * r * 0.9], [x * 0.6, -0.8, z * 0.6], [x, 0.6, z], L, 22, (i + J) % 3, n.kepala, 0.8, true); }
    // ----- mantel daun dan lumut di bahu, menjurai di punggung -----
    for (const [r, y, rx, rz, buka, J] of [[0, 552, 70, 50, 0.62, 11], [1, 532, 106, 70, 0.72, 14], [2, 496, 112, 76, 1.45, 11], [3, 452, 102, 76, 1.95, 9], [4, 404, 86, 70, 2.2, 7]] as const) { const N = rendah ? Math.ceil(J * 0.7) : J; for (let i = 0; i < N; i++) { const a = buka + ((i + (r % 2) * 0.5) / (N - 0.5)) * (Math.PI * 2 - buka * 2), x = Math.sin(a), z = Math.cos(a), c = (i * 5 + r * 3) % 7; ek([x * rx, y + (q() - 0.5) * 10, z * rz - 4], [x * 0.75, -0.75, z * 0.75], [x, 0.7, z], 70 + q() * 22, 23, c === 0 ? 3 : c % 3, r < 2 ? n.dada : n.jubah, 0.8, true); } }
    for (let i = 0; i < 8; i++) { const x = -78 + i * 22; helai(s, [[x, 420 + (i % 2) * 30, -78], [x * 1.1, 350, -94], [x * 1.04, 262 - (i % 3) * 26, -88]], 17, 6, '#4c7a36', '#9dbb58', { w: [[n.jubah, 1]], lembut: true, line: 0.8 }, { steps: 5, up: [0, 0, -1] }); }
    for (const [k, N] of [[1, 'L'], [-1, 'R']] as const) for (let i = 0; i < 7; i++) { const a = i * 0.9; ek([k * 104 + Math.sin(a) * 15, 544, Math.cos(a) * 17], [Math.sin(a) * 0.9 + k * 0.6, -0.42, Math.cos(a) * 0.9], [k * 0.3, 1, 0.1], 62, 21, (i + 1) % 4, n['bahu' + N]); }
    // jamur kuping bertingkat di pinggang
    for (const [a, y, r] of [[0.7, 342, 25], [0.95, 312, 31], [0.6, 284, 22], [-1.5, 330, 28], [-1.25, 300, 22]] as const) { const x = Math.sin(a), z = Math.cos(a), o: V3 = [x * 50, y, z * 42]; s.grid(8, 4, (i, j) => { const u = (i / 8 - 0.5) * 2.7 + a, v = j / 4, R0 = r * Math.sin(v * 1.6); return { p: [o[0] + Math.sin(u) * R0, y + r * 0.32 * Math.cos(v * 1.57), o[2] + Math.cos(u) * R0], c: mix('#d98f45', '#f7dfae', sstep(0.55, 1, v)) }; }, { ...W(n.pinggul), line: 0.7 }, { ext: false, back: 5 }); }
  },
};
function pilinDahi(c: CanvasRenderingContext2D) { const P: number[] = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = -1.57 + t * 9.4; P.push(Math.cos(a) * 9 * (1 - t * 0.9), 5 + Math.sin(a) * 9 * (1 - t * 0.9)); } line(c, P, 3, '#53361f'); line(c, P, 1.5, NYALA); }

export function penjagaAkar(): Rig {
  let ph = 0, j = 0;
  return rakit('akar_kuno', akarKuno, {
    tinggi: 5, skala: 2.1, ujung: ['tanganR', 0, -60, 30], bola: [420, 520],
    tempel(b) { const g = halo('#a6f25a', 420, 0.4); g.position.set(0, 32, 70); b.dada.add(g); const m = halo('#a6f25a', 200, 0.3); m.position.set(0, 40, 62); b.kepala.add(m); },
    gerak(b, dt, t, s, h) {
      j = redam(j, clamp(s.speed / 1.3), 5, dt); ph += dt * (1.3 + s.speed * 1.5); const w = Math.sin(ph), a = s.wind, p = s.swing, d = Math.sin(t * 1.1), g = j;
      b.pinggul.position.y = 250 + Math.abs(Math.cos(ph)) * 7 * g + d * 2 - p * 34 + a * 10; b.pinggul.rotation.set(0.05 * g, w * 0.07 * g, w * 0.055 * g);
      b.dada.rotation.set(0.08 + 0.05 * g - a * 0.3 + p * 0.5 - s.hurt * 0.08 + d * 0.012, -w * 0.09 * g, -w * 0.05 * g + Math.sin(t * 0.8) * 0.012); b.kepala.rotation.set(0.06 - a * 0.16 - p * 0.24 + s.hurt * 0.12, Math.sin(t * 0.55) * 0.2 * (1 - a), Math.sin(t * 0.43) * 0.06); b.tanduk.rotation.z = Math.sin(t * 0.9 + 1) * 0.012;
      b.jubah.rotation.x = 0.08 * g + a * 0.14 + Math.sin(t * 1.3) * 0.03;
      // akar-akar bergiliran merayap: angkat, julur, tapak
      for (const [N, f] of [['DL', 0], ['BR', 0.25], ['DR', Math.PI], ['BL', Math.PI + 0.25]] as const) { const q = b['kaki' + N], o = q.userData.p as THREE.Vector3; q.position.set(o.x, o.y + Math.max(0, Math.cos(ph + f)) * 34 * g + Math.sin(t * 0.9 + f) * 1.5, o.z + Math.sin(ph + f) * 40 * g); q.rotation.x = -Math.max(0, Math.cos(ph + f)) * 0.14 * g; }
      for (const [N, k] of [['L', 1], ['R', -1]] as const) { const q = w * k; b['bahu' + N].rotation.set(-q * 0.24 * g - a * 2.3 - p * 0.85 + d * 0.03, 0, k * (0.05 + a * 0.22 + d * 0.014)); b['siku' + N].rotation.set(-0.12 - a * 0.42 + p * 0.1 + Math.sin(t * 1.1 - 0.6) * 0.03, 0, -k * a * 0.1); b['tangan' + N].rotation.set(0.1 + a * 0.5 - p * 0.3, 0, 0); b['cakar' + N].rotation.x = 0.1 + Math.sin(t * 1.4 + k) * 0.09 - a * 0.65 + p * 0.5; }
      h.nyala.value = 1.1 + 0.25 * Math.sin(t * 2.1) + a * 1.6; h.u.uGlow.value = (gfx.mode === 'tinggi' ? 2 : 1.2) * (1 + 0.12 * Math.sin(t * 2.1) + a * 0.8);
    },
  });
}
