import * as THREE from 'three';
import { bintang } from './seni.ts';
import { dark, light, tone, type Reg } from './paint.ts';
import { clamp, lerp, mix, sstep, type Sty, type V3 } from './sculpt.ts';
import { BN, only, type Ctx3 } from './tubuh.ts';

/** Topi, mahkota, jepit, dan kacamata; ukuran diambil dari kepala tiap tokoh di lembar konsep. */
const PI = Math.PI, EMAS = '#b98f4d', K = only(BN.head);
const lingkar = (n: number, f: (g: number) => V3): V3[] => Array.from({ length: n }, (_, i) => f((i / n) * PI * 2));

export function kacamata(q: Ctx3, setengah: boolean, tua: boolean) {
  const s = q.s, c = setengah ? (tua ? '#5d4d3a' : '#453d44') : '#6f5539', st: Sty = { c, metal: 0.35, w: K, line: 0.1 }, y = 700 - (tua ? 131 : 133.5) - (q.d.fem ? 1.5 : 0), cx = q.d.fem ? 17 : 15.2, r = setengah ? 9.8 : 10.4;
  const Z = (x: number) => 43.5 - Math.pow(Math.abs(x) / 27, 2.4) * 9;
  for (const e of [1, -1]) {
    const P: V3[] = setengah && !tua ? ([[-r - 1.6, 1.5], [-r - 1, -4], [-r + 3, -7], [0, -7.6], [r - 2, -7], [r + 1.6, -4], [r + 2.4, 2.2], [r - 1, 3.4], [0, 3], [-r + 1, 2.4]] as [number, number][]).map(([x, d]) => [e * (cx + x), y + d, Z(cx + x)]) : lingkar(20, g => [e * (cx + Math.cos(g) * r), y - 1 + Math.sin(g) * r * (tua ? (Math.sin(g) > 0 ? 0.7 : 1.02) : 0.98), Z(cx + Math.cos(g) * r)]);
    s.tube(P, 5, () => [0.5, 0.5], st, { close: true, steps: 36 }); s.tube([[e * (cx + r), y + 1.5, Z(cx + r)], [e * 29.6, y + 2.5, 26], [e * 31, y + 1.5, 4], [e * 30.4, y - 2, -7]], 5, () => [0.5, 0.5], st, { steps: 10 });
  }
  s.tube([[-cx + r - 0.4, y + 0.5, Z(cx - r)], [-2.2, y + 2.6, 44.6], [2.2, y + 2.6, 44.6], [cx - r + 0.4, y + 0.5, Z(cx - r)]], 5, () => [0.5, 0.5], st, { steps: 8 });
}
/** Mahkota berduri: duri = [sudut derajat dari depan, tinggi, lebar setengah]. */
function mahkota(q: Ctx3, o: { duri: [number, number, number][]; c: string; permata: string; y: number; rx: number; zf: number; zb: number; h: number }) {
  const s = q.s, all = o.duri.flatMap(([d, h, w]) => (d === 0 || d === 180 ? [[d, h, w]] : [[d, h, w], [360 - d, h, w]])), cols: [number, number, number][] = [];
  // kolom rapat di tiap duri supaya ujungnya runcing
  const A = new Set<number>(); for (let i = 0; i < 24; i++) A.add(i * 15); for (const [d, , w] of all) for (const k of [-w, -w * 0.45, 0, w * 0.45, w]) A.add((d + k + 360) % 360);
  for (const d of [...A].sort((a, b) => a - b)) { let up = 0, dn = 0; for (const [e, h, w] of all) { const t = Math.abs(((d - e + 540) % 360) - 180) / w; if (t < 1) { up = Math.max(up, h * Math.pow(1 - t, 1.35)); dn = Math.max(dn, h * (e === 0 ? 0.36 : 0.24) * (1 - t)); } } cols.push([d, up, dn]); }
  const pt = (d: number, y: number, g: number): V3 => { const a = (d * PI) / 180, c = Math.cos(a), f = 1 + Math.max(0, o.y - y) * 0.0022; return [Math.sin(a) * (o.rx + g) * f, 700 - y, c * ((c > 0 ? o.zf : o.zb) + g) * f]; }, N = cols.length;
  for (const g of [1.1, -1.1]) s.grid(N, 5, (i, j) => { const [d, up, dn] = cols[i % N], v = j / 5, y0 = o.y - o.h / 2 - up, y1 = o.y + o.h / 2 + dn; return { p: pt(d, lerp(y0, y1, v), g * (v > 0.05 && v < 0.98 ? 1 : 0.2)), c: mix(light(o.c, 0.18), dark(o.c, 0.35), clamp(Math.abs(v - 0.75) * 0.5 + (g < 0 ? 0.6 : 0))) }; }, { c: o.c, metal: 0.9, w: K, line: g > 0 ? 0.7 : 0 }, { flip: g < 0 });
  for (const v of [-0.5, 0.5]) s.tube(lingkar(28, a => pt((a * 180) / PI, o.y + v * o.h, 1.4)), 5, () => [1.1, 1.1], { c: light(o.c, 0.15), metal: 0.95, w: K, line: 0.4 }, { close: true, steps: 44 });
  const z = o.zf + 2; s.plate([[0, 13], [8.6, 0], [0, -13], [-8.6, 0]], 2.6, [0, 700 - o.y, z], [1, 0, 0], [0, 1, 0], { c: o.c, metal: 0.95, w: K }, 1); s.plate([[0, 9], [5.6, 0], [0, -9], [-5.6, 0]], 2.4, [0, 700 - o.y, z + 2.4], [1, 0, 0], [0, 1, 0], { c: o.permata, glow: 0.22, w: K, line: 0.4 }, 2.2);
}
/** Topi penyihir Aria: pinggiran miring bertabur bintang, kerucut menekuk, dua pita, pita simpul berastrolab. */
function topiPenyihir(q: Ctx3) {
  const s = q.s, navy = q.house === 'aetheris' ? '#2f3368' : tone(q.pri, '#1d1a30', 0.5), bawah = q.house === 'aetheris' ? '#33549c' : tone(q.pri, '#2a2c52', 0.35), P = '#a9825a';
  const T: Reg = q.at.reg(240, 240, 0.62, -120, -120).pen(c => { const g = c.createRadialGradient(0, 0, 30, 0, 0, 120); g.addColorStop(0, dark(bawah, 0.6)); g.addColorStop(0.55, bawah); g.addColorStop(1, dark(bawah, 0.25)); c.fillStyle = g; c.fillRect(-120, -120, 240, 240); let r = 5; for (let i = 0; i < 170; i++) { r = (r * 16807) % 2147483647; const a = (r % 628) / 100, d = 44 + ((r >> 8) % 74), e = 0.4 + ((r >> 4) % 9) / 9; c.fillStyle = `rgba(226,236,255,${0.45 + e * 0.4})`; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, e, 0, 7); c.fill(); } });
  const M = new THREE.Matrix4().compose(new THREE.Vector3(0, 700 - 81, -4), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0, -0.17, 'ZXY')), new THREE.Vector3(1, 1, 1));
  s.at(M, () => {
    const R = (a: number) => 114 + 4 * Math.sin(a * 2 + 0.6), Y = (a: number, t: number) => -26 * Math.pow(t, 1.25) - 9 * Math.max(0, Math.cos(a)) * t * t + 3 * Math.sin(a * 3 + 1) * t * t + (1 - t) * 2, p = (a: number, t: number, g: number): V3 => { const r = lerp(39, R(a), t); return [Math.sin(a) * r, Y(a, t) + g, Math.cos(a) * r]; };
    s.grid(40, 6, (i, j) => { const a = (i / 40) * PI * 2, t = j / 6; return { p: p(a, t, 1), c: mix(navy, light(navy, 0.16), sstep(0.2, 0.8, t) * (0.5 + 0.5 * Math.sin(a * 2 + 1))) }; }, { w: K, c: navy });
    s.grid(40, 6, (i, j) => { const a = (i / 40) * PI * 2, q0 = p(a, j / 6, -1); return { p: q0, uv: T.uv(q0[0], q0[2]) }; }, { w: K, c: '#ffffff', line: 0 }, { flip: true });
    s.tube(lingkar(40, a => p(a, 0.992, 0)), 5, () => [1.6, 1.6], { c: light(navy, 0.1), w: K, line: 0.6 }, { close: true, steps: 60 }); s.tube(lingkar(40, a => p(a, 0.945, 1.5)), 4, () => [0.62, 0.62], { c: '#a58a92', w: K, line: 0.1 }, { close: true, steps: 60 });
  });
  const J: [V3, number][] = [[[0, 700 - 88, -4], 46.5], [[1, 700 - 79, -8], 43.5], [[3, 700 - 68, -13], 37], [[5, 700 - 45, -21], 28], [[10, 700 - 25, -32], 20], [[20, 700 - 12, -45], 14.5], [[33, 700 - 13, -60], 10.5], [[45, 700 - 26, -73], 8], [[55, 700 - 40, -85], 6], [[66, 700 - 47, -93], 4], [[74, 700 - 62, -99], 1]];
  const rr = (t: number) => { const k = t * (J.length - 1), i = Math.min(J.length - 2, k | 0); return lerp(J[i][1], J[i + 1][1], k - i) * (1 + 0.035 * Math.sin(t * 34) * sstep(0.12, 0.4, t)); };
  s.tube(J.map(j => j[0]), 22, t => [rr(t), rr(t)], { c: navy, w: K }, { steps: 34, up: [0, 0, 1], c: (t, a) => mix(navy, light(navy, 0.2), clamp(0.25 + 0.5 * Math.sin(a * 2 + t * 9))) });
  // dua pita menyilang
  for (const [y, z, r, tx, tz, w] of [[76, -8.6, 44.6, -0.2, -0.15, 6.6], [60, -14, 38.6, -0.06, -0.3, 5.6]]) s.at(new THREE.Matrix4().compose(new THREE.Vector3(1.4, 700 - y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tx, 0, tz, 'ZXY')), new THREE.Vector3(1, 1, 1)), () => s.tube(lingkar(24, a => [Math.sin(a) * r, 0, Math.cos(a) * r]), 6, () => [w, 1.3], { c: P, metal: 0.35, w: K, line: 0.6 }, { close: true, steps: 44, up: v => [v[0], 0, v[2]], n: 3 }));
  // simpul + astrolab
  const O: V3 = [35, 700 - 80, 27], ux = new THREE.Vector3(0.62, -0.16, -0.77).normalize(), n = new THREE.Vector3(0.77, 0.05, 0.62).normalize(), uy = new THREE.Vector3().crossVectors(n, ux).normalize();
  s.at(new THREE.Matrix4().makeBasis(ux, uy, n).setPosition(...O), () => {
    for (const e of [1, -1]) { s.tube([[e * 3, 0, 1], [e * 13, 9, 3], [e * 24, 7, 1.5], [e * 24, -6, 1.5], [e * 13, -8, 3], [e * 3, 0, 1]], 6, t => { const g = 4.6 * Math.sin(PI * clamp(t, 0.06, 0.94)); return [1.1, g]; }, { c: P, metal: 0.35, w: K, line: 0.6 }, { steps: 18, up: [0, 0, 1], n: 3 }); s.plate([[0, 0], [e * 9, -26], [e * 4.6, -23.5], [e * 1.4, -29], [e * -4, -2]], 1.6, [e * 2, -2, 0.4], [1, 0, 0], [0, 1, 0], { c: dark(P, 0.12), metal: 0.3, w: K, line: 0.6 }, 0.6); }
    s.tube(lingkar(20, a => [Math.cos(a) * 9.4, Math.sin(a) * 9.4, 5]), 5, () => [1.5, 1.5], { c: EMAS, metal: 0.95, w: K, line: 0.5 }, { close: true, steps: 28 }); s.tube(lingkar(16, a => [Math.cos(a) * 5, Math.sin(a) * 5, 5]), 5, () => [0.8, 0.8], { c: EMAS, metal: 0.95, w: K, line: 0.4 }, { close: true, steps: 20 }); s.plate(bintang(4, 12.5, 2.2), 1.6, [0, 0, 5], [1, 0, 0], [0, 1, 0], { c: light(EMAS, 0.3), metal: 0.95, w: K, line: 0.5 }, 0.6);
  });
  // bintang gantung di ujung topi
  s.tube([[74, 700 - 62, -99], [74, 700 - 74, -99]], 4, () => [0.7, 0.7], { c: EMAS, metal: 0.9, w: K, line: 0.3 }, { steps: 2 }); s.plate(bintang(5, 12, 5.4), 5, [74, 700 - 85, -101.5], [0.8, 0, 0.6], [0, 1, 0], { c: '#ffd66b', glow: 0.75, w: K, line: 0.5 }, 1.8);
}
/** Jepit bulu phoenix di pangkal ekor kuda (Lyra); di rambut lain dipasang di atas telinga kiri. */
function jepitPhoenix(q: Ctx3) {
  const s = q.s, pony = q.look.gayaRambut === 'high_ponytail', O: V3 = pony ? [19, 700 - 86, -30] : [35, 700 - 104, -4], B = new THREE.Matrix4().makeBasis(new THREE.Vector3(0.62, 0, -0.78), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.78, 0, 0.62)).setPosition(...O);
  s.at(pony ? B : B.scale(new THREE.Vector3(0.84, 0.84, 0.84)), () => {
    const bulu = (P: V3[], w: number, z: number, c0: string, c1: string) => s.tube(P.map(([x, y, d]) => [x, y, d + z] as V3), 6, t => { const e = w * Math.pow(Math.sin(PI * clamp(0.16 + t * 0.84)), 0.8) + 0.05; return [e, e * 0.26]; }, { c: c0, w: K, glow: 0.42, line: 0.55 }, { steps: 9, up: [0, 0, 1], c: t => mix(c0, c1, sstep(0.25, 1, t)) });
    bulu([[0, 0, 0], [14, 9, 0], [25, 24, -1], [27, 48, -3]], 7, 0, '#b3281e', '#ffb648'); bulu([[2, -3, 0], [18, 2, 1], [31, 13, 0], [37, 32, -2]], 6.4, 1.6, '#c4371f', '#ff9a3a'); bulu([[2, -5, 0], [18, -5, 1], [31, 2, 1], [40, 14, 0]], 5.4, 3, '#a8241c', '#ff7a2c'); bulu([[-2, 3, 0], [5, 14, -1], [11, 30, -2], [9, 47, -4]], 5, -1, '#8f1f1f', '#e8562a');
    s.ball([0, 0, 3], [8.4, 9, 4], { c: EMAS, metal: 0.95, w: K }, 12, 8); s.ball([0, 0, 6], [4.6, 5, 2.4], { c: '#d8321f', glow: 0.4, w: K, line: 0.4 }, 10, 6); s.tube([[-3, 5, -2], [8, -18, -3], [19, -40, -4]], 5, t => [1.7 - t, 1.7 - t], { c: '#6d2620', w: K, line: 0.5 }, { steps: 5 }); cincinKecil(s, [18, -38, -4]);
  });
}
const cincinKecil = (s: Ctx3['s'], p: V3) => s.ball(p, [2.4, 3.6, 2.4], { c: EMAS, metal: 0.95, w: K, line: 0.4 }, 8, 6);
/** Tangkai daun emas Freya, dari pelipis menyusuri kepang samping. */
function jepitDaun(q: Ctx3) {
  const s = q.s, P: V3[] = [[40, 700 - 96, 6], [45, 700 - 108, 0], [47, 700 - 121, -5], [46, 700 - 134, -9]], c = '#d9ab4a';
  s.tube(P, 5, () => [1.1, 1.1], { c, metal: 0.85, w: K, line: 0.4 }, { steps: 10 }); for (let i = 0; i < 7; i++) { const t = i / 6, j = Math.min(2, (t * 3) | 0), f = t * 3 - j, o = [0, 1, 2].map(k => lerp(P[j][k], P[j + 1][k], f)) as V3, e = i % 2 ? 1 : -1; s.plate([[0, 0], [2.8, 5], [0, 12.5], [-2.8, 5]], 1.2, [o[0] + 1, o[1], o[2]], [0, -0.62 * e, 0.78], [0.25, 0.78, 0.6 * e], { c: i % 3 ? c : light(c, 0.2), metal: 0.8, w: K, line: 0.45 }, 0.5); }
}
/** Ranting perak dan anting Selene; bagian dari gaya rambut bob-nya. */
export function jepitRanting(q: Ctx3) {
  const s = q.s, st: Sty = { c: '#c3cad2', metal: 0.95, w: K, line: 0.45 }, b = (P: number[][], r = 1.1) => s.tube(P.map(([x, y]) => [x, 700 - y, 45 - Math.pow(Math.max(0, x - 14) / 20, 2) * 20] as V3), 5, t => [r * (1 - t * 0.55), r * (1 - t * 0.55)], st, { steps: 7 });
  b([[24, 127], [28, 119], [33, 109], [37, 103]], 1.5); b([[27, 121], [25, 114], [27, 107]]); b([[30, 115], [36, 114], [39, 118], [36, 123]]); b([[33, 110], [31, 104], [33, 100]]); b([[36, 119], [32, 124], [31, 130]]);
  for (const [x, y] of [[27, 106.5], [33, 99.5], [31, 130]]) s.ball([x, 700 - y, 45 - Math.pow((x - 14) / 20, 2) * 20], 1.5, st, 6, 5);
  s.tube([[29.4, 700 - 144, -3], [30, 700 - 150, -2]], 4, () => [0.6, 0.6], st, { steps: 2 }); s.tube([[30, 700 - 150, -2], [30.4, 700 - 155, -2], [30.2, 700 - 161, -2]], 6, t => { const e = 2.6 * Math.sin(PI * clamp(t, 0.05, 0.98)); return [e, e]; }, { ...st, c: '#9fb0b0' }, { steps: 5 });
}
export function aksesori(q: Ctx3) {
  const t = q.equip.topi, m = q.look.aksesorisMuka, tua = q.look.bentukMuka === 'berwibawa' && !q.d.fem;
  if (m === 'kacamata_bulat' || m === 'kacamata_setengah') kacamata(q, m === 'kacamata_setengah', tua);
  if (q.look.gayaRambut === 'wavy_bob' && t === 'tanpa_topi') jepitRanting(q);
  if (t === 'topi_penyihir_klasik') topiPenyihir(q);
  else if (t === 'jepit_phoenix') (q.house === 'alderhart' ? jepitDaun : jepitPhoenix)(q);
  else if (t === 'mahkota_gerhana') mahkota(q, { duri: [[0, 44, 9], [27, 31, 6.5], [54, 24, 6.5], [90, 18, 8], [130, 14, 8], [180, 22, 9]], c: '#7c654a', permata: '#6d2f96', y: 104, rx: 40, zf: 47, zb: 45, h: 5 });
  else if (t === 'mahkota_rune') { mahkota(q, { duri: [[0, 24, 11], [32, 14, 9], [66, 11, 9], [110, 8, 10], [180, 12, 12]], c: '#c9a35a', permata: '#6fb7ff', y: 100, rx: 40, zf: 45, zb: 45, h: 6 }); q.s.plate(bintang(8, 15, 5, 9), 1.6, [0, 600, 46.4], [1, 0, 0], [0, 1, 0], { c: '#e3c98a', metal: 0.95, w: K, line: 0.5 }, 0.6); }
}
