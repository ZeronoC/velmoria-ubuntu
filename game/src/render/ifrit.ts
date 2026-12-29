import * as THREE from 'three';
import { gfx, halo } from './kit.ts';
import { apiMat, bobot, buluApi, helai, lajur, pasang, rakit, rantai, redam, selubung, type Rancang, type Tulang } from './makhluk.ts';
import { ink, line, poly } from './paint.ts';
import { clamp, mix, Sculpt, type Sty, type V3 } from './sculpt.ts';
import type { Rig } from './wizard.ts';

/**
 * Ifrit Penjaga Gerbang. Jin berbadan api dan asap, bersayap, tanpa kaki; perhiasan emas (kalung lebar, gelang lengan) seperti div di miniatur Persia Shahnameh.
 * Di sabuknya muka perunggu penggigit cincin, dari ketukan pintu suaka Katedral Durham yang rongga matanya kosong. Rantai gerbang di pergelangannya sudah putus. Ukuran model separuh; skala 2.
 */
const KULIT = '#4a2626', GELAP = '#241115', EMAS = '#d9a03c', PERUNGGU = '#a8703a', KUNCI = '#ffb23e', TANDUK = '#2a1d22', GADING = '#efdcae';
const T: Tulang[] = [['akar', null, 0, 0, 0], ['pusar', 'akar', 0, 300, 0], ['dada', 'pusar', 0, 410, 0], ['kepala', 'dada', 0, 578, 18], ['rahang', 'kepala', 0, 588, 34], ['cincin', 'pusar', 0, 272, 108], ['sayapL', 'dada', 52, 500, -52], ['sayapR', 'dada', -52, 500, -52],
  ...([1, -1] as const).flatMap(k => { const n = k > 0 ? 'L' : 'R'; return [['bahu' + n, 'dada', 122 * k, 530, -2], ['siku' + n, 'bahu' + n, 176 * k, 416, 4], ['tangan' + n, 'siku' + n, 190 * k, 296, 48], ['jari' + n, 'tangan' + n, 192 * k, 254, 60], ['rantai' + n, 'tangan' + n, 206 * k, 300, 40]] as Tulang[]; })];
const ifritR: Rancang = {
  atlas: gfx.mode === 'ringan' ? 512 : 1024, kunci: KUNCI, tulang: T,
  pahat(s, n, at) {
    const W = (i: number, x: Partial<Sty> = {}): Sty => ({ w: [[i, 1]], ...x });
    // ----- badan: otot digambar dengan garis cel, retakannya menyala. x = 0 di depan -----
    const D = at.reg(400, 330, 1).pen(c => {
      c.fillStyle = KULIT; c.fillRect(0, 0, 400, 330); const G = '#33191b', H = '#6b3a32';
      for (const f of [(x: number) => 200 + x, (x: number) => 200 - x]) { // y = 0 di pinggang, naik ke bahu
        const P = (L: number[], w: number, col: string, a = 0.2, b = 0.2) => ink(c, L.map((v, i) => (i % 2 ? 330 - v : f(v))), w, col, a, b);
        poly(c, [0, 214, 26, 196, 62, 200, 82, 226, 78, 262, 40, 276, 0, 262].map((v, i) => (i % 2 ? 330 - v : f(v))), H, true); P([2, 212, 30, 194, 66, 200, 86, 232], 9, G, 0.3, 0.1); P([84, 236, 92, 200, 82, 160], 6, G, 0.2, 0.1);
        for (const y of [172, 134, 96]) { poly(c, [4, y + 16, 30, y + 16, 34, y - 10, 6, y - 14].map((v, i) => (i % 2 ? 330 - v : f(v))), H, true); P([4, y - 15, 20, y - 19, 36, y - 10], 6, G); } P([42, 190, 46, 140, 36, 76], 6, G); for (const y of [186, 164, 142]) P([56, y, 72, y + 6, 88, y + 22], 6, G);
        P([120, 300, 140, 240, 128, 170, 140, 90], 8, G); P([196, 290, 180, 220, 192, 130, 186, 60], 8, G);
      } line(c, [200, 330 - 262, 200, 330 - 60], 5, G);
      for (const L of [[150, 60, 168, 86, 158, 110, 176, 130], [252, 40, 238, 72, 250, 98, 236, 118], [212, 150, 224, 176, 214, 200, 230, 226], [96, 120, 114, 150, 100, 186, 118, 214], [296, 130, 282, 160, 300, 190, 286, 230], [178, 230, 166, 256, 180, 284], [40, 60, 58, 100, 44, 140], [360, 60, 340, 110, 358, 160]]) { ink(c, L, 13, GELAP, 0.3, 0.1); ink(c, L, 6, KUNCI, 0.2, 0.1); }
    });
    const bdn = lajur([[0, 56, 47], [0.2, 60, 49], [0.46, 92, 62], [0.7, 124, 74], [0.86, 112, 62], [1, 44, 40]]);
    s.tube([[0, 282, 0], [0, 344, 5], [0, 416, 8], [0, 486, 4], [0, 536, -4], [0, 580, 4]], 20, t => bdn(t) as [number, number], {}, { up: [0, 0, 1], n: 2.25, steps: 15, w: bobot([0.08, n.pusar], [0.46, n.dada]), uv: (a, t) => D.uv(((((-a / 6.28318) * 400 + 200) % 400) + 400) % 400, 330 - t * 330) });
    // leher dan punggung bungkuk
    s.tube([[0, 536, -22], [0, 566, -2], [0, 596, 16]], 12, t => [54 - t * 16, 44 - t * 10], W(n.dada, { c: KULIT }), { up: [0, 0, 1], steps: 4 });

    // ----- kepala: muka div, alis tebal, hidung pesek, taring ke atas, telinga runcing -----
    const M = at.reg(150, 140, 1.5, -75, -70).pen(c => {
      c.fillStyle = KULIT; c.fillRect(-75, -70, 150, 140); poly(c, [-75, -70, 75, -70, 75, -36, 30, -26, 0, -34, -30, -26, -75, -36], GELAP);
      for (const k of [1, -1]) { poly(c, [k * 7, -5, k * 20, -17, k * 45, -20, k * 42, 1, k * 22, 7], '#160a0c', true); ink(c, [k * 4, -13, k * 20, -27, k * 52, -32], 11, GELAP, 0.8, 0.15); ink(c, [k * 12, 24, k * 30, 16, k * 44, 32], 5, '#33191b'); ink(c, [k * 50, -6, k * 58, 14, k * 48, 38], 5, '#33191b'); ink(c, [k * 26, 12, k * 37, 9, k * 48, 13], 6, KUNCI, 0.2, 0.2); ink(c, [k * 28, 22, k * 38, 20, k * 46, 25], 5, KUNCI, 0.2, 0.2); }
      poly(c, [0, -58, 7, -46, 0, -34, -7, -46], KUNCI);
    });
    s.grid(16, 14, (i, j) => { const v = j / 14, u = (i / 8 - 1) * 1.5, y = 652 - v * 104, w = 54 * Math.pow(Math.sin(Math.PI * clamp(0.16 + v * 0.7)), 0.55), x = Math.sin(u) * w, z0 = 18 + Math.cos(u) * 46, h = Math.exp(-((x / 10) ** 2)) * (17 * Math.exp(-(((v - 0.6) / 0.1) ** 2)) + 7 * Math.exp(-(((v - 0.42) / 0.12) ** 2))), al = 11 * Math.exp(-(((v - 0.3) / 0.07) ** 2)) * Math.cos(u * 0.8), mt = -10 * Math.exp(-(((v - 0.44) / 0.07) ** 2)) * Math.exp(-(((Math.abs(x) - 26) / 13) ** 2)), mc = 12 * Math.exp(-(((v - 0.82) / 0.16) ** 2)) * Math.exp(-((x / 26) ** 2)); return { p: [x, y, z0 + h + al + mt + mc], uv: M.uv(x, (v - 0.45) * 104) }; }, W(n.kepala), { ext: false, back: 5 });
    s.ball([0, 604, 8], [54, 56, 50], W(n.kepala, { c: GELAP }), 12, 9); s.tube([[-34, 560, 44], [-22, 546, 66], [0, 540, 76], [22, 546, 66], [34, 560, 44]], 8, () => [15, 13], W(n.rahang, { c: '#3d1f20' }), { steps: 9 }); s.ball([0, 562, 48], [27, 8, 20], W(n.rahang, { c: '#ffd46a', glow: 1, line: 0 }), 10, 5);
    for (const k of [1, -1]) {
      s.plate([[k * 9, -4], [k * 21, 6.5], [k * 40, 10], [k * 34, 0], [k * 20, -5.5]].map(p => p as [number, number]), 8, [0, 609, 60], [1, 0, -k * 0.34], [0, 1, 0], W(n.kepala, { c: '#fff0a0', glow: 1, line: 0 }));
      s.tube([[k * 24, 556, 68], [k * 31, 572, 76], [k * 29, 592, 74]], 6, t => [6.5 * (1 - t * 0.92), 6.5 * (1 - t * 0.92)], W(n.rahang, { c: GADING, line: 0.7 }), { steps: 5 }); for (const x of [8, 16]) s.tube([[k * x, 566, 71], [k * x, 553, 73]], 5, t => [3.6 * (1 - t * 0.9), 3.6 * (1 - t * 0.9)], W(n.kepala, { c: GADING, line: 0.4 }), { steps: 2 });
      helai(s, [[k * 48, 604, 12], [k * 82, 622, -2], [k * 118, 652, -26]], 17, 8, KULIT, GELAP, W(n.kepala), { up: [0, 0, 1], steps: 5, puncak: 0.25, pangkal: 0.8 }); s.geo(new THREE.TorusGeometry(9, 2.2, 5, 12), new THREE.Matrix4().makeTranslation(k * 84, 603, 0), W(n.kepala, { c: EMAS, metal: 1, line: 0.5 }));
      // tanduk besar: keluar, melengkung naik, bercincin emas
      const J: V3[] = [[k * 30, 640, 14], [k * 70, 668, -6], [k * 114, 684, 0], [k * 142, 724, 24], [k * 128, 778, 44], [k * 100, 806, 48]]; s.tube(J, 9, t => { const r = 21 * Math.pow(1 - t, 0.72) * (1 + 0.06 * Math.sin(t * 58)) + 0.6; return [r, r]; }, W(n.kepala, { c: TANDUK }), { steps: 22, c: t => mix(TANDUK, '#8f5a3c', clamp(t * 1.25 - 0.2)) });
      for (const [i, r] of [[1, 20], [2, 17]] as const) { const a = J[i], b = J[i + 1], d = new THREE.Vector3(b[0] - J[i - 1][0], b[1] - J[i - 1][1], b[2] - J[i - 1][2]).normalize(); s.geo(new THREE.CylinderGeometry(r, r, 11, 14), new THREE.Matrix4().compose(new THREE.Vector3(...a), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), new THREE.Vector3(1, 1, 1)), W(n.kepala, { c: EMAS, metal: 1 })); }
      helai(s, [[k * 20, 648, 34], [k * 34, 684, 26], [k * 30, 722, 34]], 9, 8, TANDUK, '#8f5a3c', W(n.kepala), { steps: 5, puncak: 0.15, pangkal: 0.9 });
    }

    // ----- lengan -----
    for (const [k, N] of [[1, 'L'], [-1, 'R']] as const) {
      const b = n['bahu' + N], e = n['siku' + N], h = n['tangan' + N], j = n['jari' + N], f = lajur([[0, 40, 42], [0.16, 47, 50], [0.34, 36, 38], [0.48, 29, 31], [0.62, 39, 40], [0.84, 29, 28], [1, 23, 21]]);
      const A = at.reg(200, 260, 0.62).pen(c => { c.fillStyle = KULIT; c.fillRect(0, 0, 200, 260); poly(c, [70, 14, 130, 14, 138, 70, 100, 92, 62, 70], '#6b3a32', true); for (const L of [[58, 72, 100, 98, 142, 72], [40, 20, 34, 80, 48, 128], [160, 20, 166, 80, 152, 128], [60, 150, 78, 200, 72, 250], [140, 150, 122, 200, 128, 250]]) ink(c, L, 7, '#33191b'); for (const L of [[92, 30, 106, 56, 94, 80], [30, 150, 48, 176, 38, 204], [168, 160, 152, 190, 166, 220], [108, 150, 96, 176, 108, 206]]) { ink(c, L, 12, GELAP, 0.3, 0.1); ink(c, L, 5.5, KUNCI, 0.2, 0.1); } });
      s.tube([[k * 74, 532, -4], [k * 126, 536, -2], [k * 158, 480, 0], [k * 176, 416, 4], [k * 184, 356, 24], [k * 190, 298, 48]], 14, t => f(t) as [number, number], {}, { up: [0, 0, 1], steps: 17, w: bobot([0.02, n.dada], [0.2, b], [0.5, b], [0.66, e], [0.94, e], [1, h]), uv: (a, t) => A.uv(((((-a / 6.28318) * 200 + 100) % 200) + 200) % 200, t * 260) });
      // gelang lengan atas & pelindung pergelangan emas
      const cincin = (p: V3, d: V3, r: number, t: number, w: number, c = EMAS) => { const Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize()), m = new THREE.Matrix4().compose(new THREE.Vector3(...p), Q, new THREE.Vector3(1, 1, 1)); s.geo(new THREE.CylinderGeometry(r, r, t, 18, 1, true), m, W(w, { c, metal: 1 })); for (const y of [-t / 2, t / 2]) s.geo(new THREE.TorusGeometry(r, 4, 5, 18).rotateX(Math.PI / 2).translate(0, y, 0), m, W(w, { c, metal: 1, line: 0.7 })); };
      cincin([k * 156, 484, 0], [k * 0.42, -1, 0], 43, 16, b); s.ball([k * 172, 494, 38], [9, 11, 6], W(b, { c: '#ff6a2a', glow: 0.8, line: 0.6 }), 7, 5); cincin([k * 187, 330, 34], [k * 0.08, -1, 0.42], 35, 48, e); for (let i = 0; i < 6; i++) { const a = -1.2 + i * 0.48; s.ball([k * 187 + Math.sin(a) * 37, 331 - Math.cos(a) * 12, 34 + Math.cos(a) * 34], 5.5, W(e, { c: i % 2 ? '#ff6a2a' : '#4fd0b8', line: 0.5 }), 6, 4); }
      // tangan bercakar
      s.ball([k * 191, 272, 56], [25, 29, 19], W(h, { c: KULIT }), 10, 7); for (const [x, z, l] of [[-20, 8, 44], [-7, 14, 52], [8, 13, 50], [21, 6, 42]] as const) { s.tube([[k * 191 + x, 258, 58 + z], [k * 191 + x * 1.25, 236, 72 + z], [k * 191 + x * 1.2, 258 - l, 68 + z]], 7, t => [9.5 - t * 3, 9.5 - t * 3], W(j, { c: '#3d1f20' }), { steps: 4 }); s.tube([[k * 191 + x * 1.2, 262 - l, 68 + z], [k * 191 + x * 1.15, 236 - l, 58 + z]], 6, t => [7 * (1 - t * 0.94), 7 * (1 - t * 0.94)], W(j, { c: KUNCI, glow: 0.75, line: 0.6 }), { steps: 3 }); }
      s.tube([[k * 172, 276, 62], [k * 158, 252, 76], [k * 158, 230, 78]], 7, t => [9.5 - t * 6, 9.5 - t * 6], W(j, { c: '#3d1f20' }), { steps: 4 });
      rantai(s, [[k * 214, 312, 34], [k * 220, 288, 34], [k * 222, 264, 34], [k * 224, 240, 35], [k * 227, 217, 36]], 10, 3.6, '#7d6f74', () => [[n['rantai' + N], 1]]);
    }

    // ----- kalung lebar berlapis dan sabuk ketukan pintu -----
    for (const [r, y, d, t] of [[60, 566, 0.2, 5], [76, 556, 0.34, 6], [94, 543, 0.46, 7]] as const) s.geo(new THREE.TorusGeometry(r, t, 6, 30).rotateX(Math.PI / 2 + d).scale(1, 1, 0.8), new THREE.Matrix4().makeTranslation(0, y, 10), W(n.dada, { c: r === 76 ? PERUNGGU : EMAS, metal: 1 }));
    for (let i = 0; i < 11; i++) { const a = -1.25 + i * 0.25, x = Math.sin(a) * 97, z = 8 + Math.cos(a) * 74, y = 540 - Math.cos(a) * 34; s.tube([[x, y, z], [x * 1.02, y - 13, z + 3], [x * 1.02, y - 25, z + 1]], 6, t => { const m = Math.sin(Math.PI * clamp(0.2 + t * 0.8)) * 8; return [Math.max(0.6, m), Math.max(0.6, m * 0.7)]; }, W(n.dada, { c: i % 2 ? '#ff6a2a' : EMAS, metal: i % 2 ? 0 : 1, glow: i % 2 ? 0.5 : 0, line: 0.6 }), { steps: 4 }); }
    const sb = new THREE.Matrix4().makeTranslation(0, 294, 2); s.geo(new THREE.CylinderGeometry(66, 72, 44, 24, 1, true).scale(1, 1, 0.84), sb, W(n.pusar, { c: PERUNGGU, metal: 1 })); for (const y of [-22, 22]) s.geo(new THREE.TorusGeometry(y > 0 ? 66 : 72, 6, 6, 24).rotateX(Math.PI / 2).scale(1, 1, 0.84).translate(0, y, 0), sb, W(n.pusar, { c: EMAS, metal: 1 }));
    // muka perunggu Durham: surai memancar, mata berongga, cincin di mulut
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = Math.sin(a), y = Math.cos(a); helai(s, [[x * 30, 290 + y * 30, 66], [x * 47, 290 + y * 47, 74], [x * 58 + y * 7, 290 + y * 58 - x * 7, 68]], 10, 6, EMAS, PERUNGGU, W(n.pusar, { metal: 1, line: 0.7 }), { steps: 3, seg: 5, up: [0, 0, 1], pangkal: 0.8 }); }
    s.ball([0, 290, 66], [39, 41, 22], W(n.pusar, { c: PERUNGGU, metal: 1 }), 14, 9); s.ball([0, 278, 88], [21, 15, 15], W(n.pusar, { c: EMAS, metal: 1 }), 9, 6); s.ball([0, 286, 103], [9, 6, 5], W(n.pusar, { c: '#4a2a18', line: 0.4 }), 6, 4); s.ball([0, 267, 98], [16, 5, 8], W(n.pusar, { c: '#2a1410', line: 0.3 }), 8, 4); for (const k of [1, -1]) s.tube([[k * 11, 268, 102], [k * 11.5, 257, 104]], 5, t => [4 * (1 - t * 0.85), 4 * (1 - t * 0.85)], W(n.pusar, { c: GADING, line: 0.5 }), { steps: 2 });
    for (const k of [1, -1]) { s.ball([k * 17, 300, 82], [14.5, 11.5, 7], W(n.pusar, { c: '#2a1410', line: 0.5 }), 9, 6); s.ball([k * 17, 299, 86], [8.5, 6.5, 6], W(n.pusar, { c: '#ffd45a', glow: 1, line: 0 }), 8, 5); s.tube([[k * 3, 306, 90], [k * 17, 316, 90], [k * 34, 306, 80]], 6, t => [6.5 - Math.abs(t - 0.5) * 6, 6], W(n.pusar, { c: EMAS, metal: 1, line: 0.7 }), { steps: 4 }); }
    s.geo(new THREE.TorusGeometry(33, 5.5, 7, 24), new THREE.Matrix4().makeTranslation(0, 240, 110), W(n.cincin, { c: EMAS, metal: 1 }));

  },
};
export function ifrit(): Rig {
  let g = 0, ay = 0;
  return rakit('ifrit', ifritR, {
    tinggi: 4.8, skala: 1.98, ujung: ['rahang', 0, -12, 60], bola: [400, 560],
    tempel(b, h) {
      const api = apiMat(h, ['#fff3b0', '#ff9a24', '#d9300c'], { sel: 7, panjang: 2.1, laju: 1.7, gerigi: 0.62, batas: [0.26, 0.6], pilin: 0.9, ayun: 34 }), kecil = apiMat(h, ['#fff3b0', '#ff9a24', '#d9300c'], { sel: 5, panjang: 1.4, laju: 1.8, gerigi: 0.85, ayun: 16, batas: [0.26, 0.58] }), jgt = apiMat(h, ['#ffb84a', '#f56a18', '#c4280c'], { sel: 5, panjang: 1.3, laju: -1.6, gerigi: 0.8, ayun: 14, batas: [0.16, 0.5] }), pusar = apiMat(h, ['#ffb43a', '#f0560f', '#3a1420'], { sel: 4, panjang: 1.5, laju: -1.1, gerigi: 1.02, batas: [0.3, 0.52], pilin: 1.7, ayun: 30 }), asap = apiMat(h, ['#7a2c1a', '#43191f', '#23121a'], { sel: 6, panjang: 1.5, laju: 0.9, gerigi: 0.8, batas: [0.24, 0.5], ayun: 24, terang: 0.8 });
      // badan bawah: pusaran api yang menyempit ke tanah, dilapisi asap yang robek-robek
      pasang(b.pusar, selubung([[58, -8, 0], [76, -58, 4, 4], [84, -118, 2, 12], [68, -180, -6, 6], [42, -238, -20, -14], [12, -296, -46, -22]], 22, 18), pusar); pasang(b.pusar, selubung([[50, -10, 0], [64, -60, 2, 4], [70, -118, 0, 12], [54, -178, -8, 6], [30, -230, -20, -14], [6, -276, -40, -20]], 16, 12), api);
      // rambut, janggut, bahu, sayap
      pasang(b.kepala, selubung([[46, 24, -18], [54, 62, -30], [40, 108, -48], [16, 156, -66], [2, 196, -78]], 14, 10), kecil); pasang(b.rahang, selubung([[21, -44, 28], [23, -62, 32], [15, -92, 30], [3, -132, 20]], 12, 8), jgt);
      for (const [N, k] of [['L', 1], ['R', -1]] as const) {
        pasang(b['bahu' + N], selubung([[32, 18, -4], [35, 44, -8, k * 5], [22, 80, -16, k * 13], [2, 122, -24, k * 24]], 12, 8), kecil);
        const bentuk = (sk: number, z0: number, n0: number, ga: number) => buluApi(Array.from({ length: n0 }, (_, i) => { const t = i / (n0 - 1), a = 0.34 + ga + t * 1.62, l = (326 - t * 150 - Math.max(0, 0.2 - t) * 260) * sk, r = 10 + t * 62; return { p: [k * (Math.sin(0.62) * r + 4), Math.cos(0.62) * r * 0.9 - t * 22, z0] as V3, d: [k * Math.sin(a), Math.cos(a), -0.16] as V3, s: [k * Math.cos(a), -Math.sin(a), 0.12] as V3, l, w: 31 * sk, k: [k * 0.14, -0.2, -0.22] as V3 }; }));
        pasang(b['sayap' + N], bentuk(1.12, -20, 7, 0.1), asap); pasang(b['sayap' + N], bentuk(0.92, 0, 7, 0), api);
      }
      const c = halo('#ff7a1c', 760, 0.32); c.position.set(0, -20, -40); b.dada.add(c);
    },
    gerak(b, dt, t, s, h) {
      g = redam(g, clamp(s.speed / 2.4), 5, dt); const a = s.wind, p = s.swing, d = Math.sin(t * 1.5), e = Math.sin(t * 1.5 - 0.7);
      b.pusar.position.set(Math.sin(t * 0.8) * 5, 300 + d * 9 + a * 16 - p * 40, 0); b.pusar.rotation.set(0.16 * g - a * 0.12 + p * 0.2, 0, Math.sin(t * 0.8) * 0.03);
      b.dada.rotation.set(0.05 + 0.1 * g - a * 0.3 + p * 0.5 - s.hurt * 0.1 + e * 0.02, Math.sin(t * 0.6) * 0.05, 0); b.kepala.rotation.set(0.04 - 0.12 * g - a * 0.2 - p * 0.3 + s.hurt * 0.16, Math.sin(t * 0.6 - 0.5) * 0.14 * (1 - a), Math.sin(t * 0.45) * 0.05); b.rahang.rotation.x = 0.04 + a * 0.3 + p * 0.55 + s.hurt * 0.25 + Math.max(0, Math.sin(t * 0.9)) * 0.06;
      for (const [N, k] of [['L', 1], ['R', -1]] as const) { b['bahu' + N].rotation.set(0.06 + 0.3 * g - a * 2.25 - p * 0.95 + e * 0.04, 0, k * (0.08 + a * 0.3 + d * 0.03)); b['siku' + N].rotation.set(-0.34 - a * 0.55 + p * 0.2 + Math.sin(t * 1.5 - 1.2) * 0.05, 0, -k * (0.06 + a * 0.16)); b['tangan' + N].rotation.set(0.1 + a * 0.4 - p * 0.35, 0, 0); b['jari' + N].rotation.x = -0.12 + Math.sin(t * 1.3 + k) * 0.1 + a * -0.4 + p * 0.5;
        b['sayap' + N].rotation.set(0.1 - 0.35 * g + p * 0.3, k * (0.36 + 0.14 * Math.sin(t * 1.9) - a * 0.5 + 0.3 * g), k * (0.05 * d - a * 0.18)); const r = b['rantai' + N]; ay += (Math.sin(t * 2.1) * 0.1 + g * 0.5 - ay) * Math.min(1, dt * 5); r.rotation.x = -(b['bahu' + N].rotation.x + b['siku' + N].rotation.x + b['tangan' + N].rotation.x + b.dada.rotation.x) + ay; }
      b.cincin.rotation.x = Math.sin(t * 1.9) * 0.1 - b.pusar.rotation.x + g * 0.25;
      h.nyala.value = 1 + 0.25 * Math.sin(t * 3.1) + a * 1.6 + p; h.u.uGlow.value = (gfx.mode === 'tinggi' ? 2.2 : 1.3) * (1 + a * 0.5);
    },
  });
}
