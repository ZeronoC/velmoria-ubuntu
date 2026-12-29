import * as THREE from 'three';
import { KARAKTER } from '../../shared/data.ts';
import { dark, light, tone } from './paint.ts';
import { clamp, lerp, mix, sstep, type Sculpt, type Sty, type V3 } from './sculpt.ts';
import { BN, only, type Ctx3 } from './tubuh.ts';

/** Delapan tongkat, digambar menurut tongkat yang dipegang tiap tokoh di lembar konsep. */
const TK = KARAKTER.kustomisasi.tongkat, PI = Math.PI;
export interface Weapon { staff: boolean; glow: string; tipY: number; halo: number }
/** Tongkat dibuat di ruang lokal: +Y ke ujung, pusat di genggaman; lalu direbahkan supaya ujungnya menghadap depan. */
export const LAY = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0));
const UJUNG: Record<string, [number, number, string?]> = { ashwood_spark: [132, 58], oak_amber: [146, 66, '#ffb347'], serpent_willow: [112, 62, '#4ee08a'], aether_willow: [140, 62, '#6fd0ff'], starlight_crescent: [134, 64, '#a9c6ff'], phoenix_ebony: [136, 66, '#ff7a3c'], northstar_relic: [167, 128, '#8fc4ff'], eclipse_staff: [182, 150, '#ff3f7a'] };
export function weaponInfo(id: string, sword: boolean): Weapon {
  const w = TK.find(x => x.id === id) ?? TK[0], staff = !sword && (id === 'northstar_relic' || id === 'eclipse_staff'), u = UJUNG[id] ?? UJUNG.ashwood_spark;
  return { staff, glow: sword ? w.warna : u[2] ?? w.warna, tipY: sword ? 300 : u[0], halo: sword ? 58 : u[1] };
}
interface Alat { s: Sculpt; W: Sty; G: Sty; q: Ctx3 }
/** Kristal runcing dua ujung. */
const kristal = (a: Alat, y0: number, y1: number, r: number, c: string, o: { x?: number; z?: number; g?: number; m?: number; gem?: boolean } = {}) => a.s.tube([[o.x ?? 0, y0, o.z ?? 0], [o.x ?? 0, lerp(y0, y1, o.m ?? 0.38), o.z ?? 0], [o.x ?? 0, y1, o.z ?? 0]], 6, t => { const k = t < (o.m ?? 0.38) ? t / (o.m ?? 0.38) : 1 - (t - (o.m ?? 0.38)) / (1 - (o.m ?? 0.38)), e = r * k + 0.05; return [e, e * 0.8]; }, { ...(o.gem === false ? a.W : a.G), c, glow: o.g ?? 0.9, line: 0.4 }, { steps: 6, c: (t, b) => mix(c, '#ffffff', 0.18 + 0.4 * Math.max(0, Math.cos(b * 3)) * Math.sin(t * PI)) });
/** Batang lurus dengan jari-jari menurut tabel [y, r]. */
const batang = (a: Alat, T: [number, number][], c: string, o: { bengkok?: number; metal?: number; kulit?: number; seg?: number; steps?: number } = {}) => { const y0 = T[0][0], y1 = T[T.length - 1][0], r = (y: number) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < y) i++; return lerp(T[i][1], T[i + 1][1], clamp((y - T[i][0]) / (T[i + 1][0] - T[i][0]))); }, N = o.steps ?? 20, b = o.bengkok ?? 0; a.s.tube(Array.from({ length: 9 }, (_, i) => { const y = lerp(y0, y1, i / 8); return [Math.sin(y * 0.05) * b, y, Math.cos(y * 0.043) * b * 0.7] as V3; }), o.seg ?? 8, t => { const e = r(lerp(y0, y1, t)) * (1 + (o.kulit ?? 0) * Math.sin(t * 41) * Math.sin(t * 17 + 1)); return [e, e]; }, { ...a.W, c, metal: o.metal }, { steps: N, up: [0, 0, 1], c: o.kulit ? (t, k) => mix(c, t % 0.13 < 0.05 ? dark(c, 0.45) : light(c, 0.16), 0.5 + 0.3 * Math.cos(k)) : undefined }); };
/** Sulur/lilitan heliks sepanjang batang. */
const lilit = (a: Alat, y0: number, y1: number, r0: number, r1: number, w: number, putar: number, fase: number, c: string, o: Partial<Sty> = {}, steps = 22) => a.s.tube(Array.from({ length: Math.max(6, Math.round(putar * 8)) + 1 }, (_, i, A = Math.max(6, Math.round(putar * 8))) => { const t = i / A, g = fase + t * putar * PI * 2, r = lerp(r0, r1, t); return [Math.sin(g) * r, lerp(y0, y1, t), Math.cos(g) * r] as V3; }), 6, t => { const e = w * (0.55 + 0.45 * Math.sin(PI * clamp(t, 0.08, 0.92))); return [e, e]; }, { ...a.W, c, line: 0.5, ...o }, { steps });
const cincin = (a: Alat, y: number, r: number, w: number, c: string) => a.s.tube([[0, y - w, 0], [0, y, 0], [0, y + w, 0]], 10, t => { const e = r * (0.86 + 0.14 * Math.sin(t * PI)); return [e, e]; }, { ...a.W, c, metal: 0.9, line: 0.55 }, { steps: 4 });
const daun = (a: Alat, p: V3, u: V3, n: V3, l: number, c: string, glow = 0) => a.s.plate([[0, 0], [l * 0.24, l * 0.4], [0, l], [-l * 0.24, l * 0.4]], 1, p, u, n, { ...a.W, c, line: 0.4, glow }, 0.4);
/** Lengkung bertepi (bulan sabit, cincin): [sudut0, sudut1] derajat di bidang XY, tebal menurut t. */
const busur = (a: Alat, x: number, y: number, r: number, d0: number, d1: number, w: (t: number) => number, c: string, o: Partial<Sty> & { th?: number; steps?: number } = {}) => { const { th = 0.6, steps = 26, ...st } = o; a.s.tube(Array.from({ length: 13 }, (_, i) => { const g = lerp(d0, d1, i / 12) * PI / 180; return [x + Math.cos(g) * r, y + Math.sin(g) * r, 0] as V3; }), 6, t => [w(t) * th, w(t)], { ...a.W, c, metal: 0.9, line: 0.6, ...st }, { steps, up: [0, 0, 1] }); };
const duri = (a: Alat, x: number, y: number, sudut: number, l: number, w: number, c: string, o: Partial<Sty> = {}) => { const g = sudut * PI / 180, d: V3 = [Math.cos(g), Math.sin(g), 0]; a.s.tube([[x - d[0] * l * 0.25, y - d[1] * l * 0.25, 0], [x + d[0] * l * 0.15, y + d[1] * l * 0.15, 0], [x + d[0] * l, y + d[1] * l, 0]], 4, t => { const e = w * (t < 0.32 ? 0.35 + t * 2 : (1 - t) / 0.68) + 0.05; return [e, e]; }, { ...a.W, c, metal: 0.9, line: 0.5, ...o }, { steps: 5, up: [0, 0, 1] }); };

export function weapon(q: Ctx3, id: string, sword: boolean, grip: V3) {
  const s = q.s, w = TK.find(x => x.id === id) ?? TK[0], a: Alat = { s, q, W: { w: only(BN.wand) }, G: { w: only(BN.gem) } }, I = weaponInfo(id, sword), T = I.tipY, EM = '#b98f4d', PR = '#aab4bf';
  const jenis: Record<string, () => void> = {
    // Kaelen: ranting berbuku-buku, ujung menyala bara
    ashwood_spark: () => {
      const wood: Sty = { ...a.W, c: w.kayu }, r = (t: number) => (t < 0.06 ? lerp(2.6, 4.4, t / 0.06) : t < 0.18 ? lerp(4.4, 2.8, (t - 0.06) / 0.12) : t < 0.3 ? lerp(2.8, 3.2, (t - 0.18) / 0.12) : lerp(3, 0.9, (t - 0.3) / 0.7)) * (1 + 0.16 * Math.sin(t * 41) * Math.sin(t * 17 + 1));
      s.tube([[0.5, -27, 0], [-0.6, -12, 0.4], [0.4, 4, -0.3], [1.6, 34, 0.6], [-0.8, 72, -0.5], [0.4, 106, 0.3], [0, T - 2, 0]], 8, t => [r(t), r(t)], wood, { steps: 22, up: [0, 0, 1], c: (t, k) => mix(t > 0.9 ? tone(w.kayu, w.warna, (t - 0.9) * 7) : w.kayu, t % 0.13 < 0.05 ? dark(w.kayu, 0.45) : light(w.kayu, 0.16), 0.5 + 0.3 * Math.cos(k)) });
      s.tube([[-3.2, -1, 2.4], [-1, 5, 3.8], [3.4, 11, 1], [1.6, 17, -3.4], [-2.8, 23, -1.6]], 5, () => [0.75, 0.75], { ...wood, c: light(w.kayu, 0.12), line: 0.4 }, { steps: 12 }); s.ball([0, T, 0], [1.7, 4, 1.7], { ...a.G, c: w.warna, glow: 1, line: 0 }, 8, 6);
    },
    // Lyra: kayu eboni, gelang emas berukir, mata tombak kristal api
    phoenix_ebony: () => {
      batang(a, [[-32, 3.4], [-20, 4], [6, 3.6], [22, 4.6], [30, 3.2], [92, 2.6], [100, 4]], '#4a2f28', { bengkok: 0.6, kulit: 0.1 }); duri(a, 0, -32, -90, 13, 4.4, EM); cincin(a, -30, 5, 2.4, EM); cincin(a, 20, 6, 3.6, EM); duri(a, 0, 26, 90, 15, 3.4, EM); kristal(a, 14, 26, 2.4, '#ff8a3c', { z: 5.4, gem: false, g: 0.7 }); lilit(a, 34, 90, 3.6, 3.4, 0.9, 1.6, 0, EM, { metal: 0.9 }); cincin(a, 96, 6.4, 4.4, EM);
      for (let i = 0; i < 4; i++) { const g = (i / 4) * PI * 2, x = Math.sin(g), z = Math.cos(g); s.tube([[x * 4, 94, z * 4], [x * 9.4, 106, z * 9.4], [x * 8.4, 120, z * 8.4], [x * 4.6, 134, z * 4.6]], 5, t => [2.6 * (1 - t * 0.85), 1.8 * (1 - t * 0.85)], { ...a.W, c: EM, metal: 0.9, line: 0.5 }, { steps: 7 }); } kristal(a, T - 34, T + 20, 7.4, '#ff5a2a', { m: 0.42 });
    },
    // Damien & Selene: batang hitam berzirah perak, cakar ular memeluk bola zamrud
    serpent_willow: () => {
      batang(a, [[-34, 3.8], [-20, 3.4], [4, 3.6], [90, 2.8]], '#26262b', { metal: 0.2 }); duri(a, 0, -34, -90, 11, 4.6, '#6d757d'); cincin(a, -32, 5, 2.2, PR); cincin(a, 14, 5.4, 3, PR); cincin(a, 22, 4.6, 1.8, '#7d868f'); lilit(a, 26, 88, 3.5, 3.3, 1, 2.2, 0.6, '#5c666f', { metal: 0.85 }); cincin(a, 86, 6, 3.4, PR);
      for (let i = 0; i < 3; i++) { const g = (i / 3) * PI * 2 + 0.4, x = Math.sin(g), z = Math.cos(g); s.tube([[x * 3, 86, z * 3], [x * 13, 95, z * 13], [x * 16.5, 111, z * 16.5], [x * 11, 126, z * 11], [x * 3.6, 131, z * 3.6]], 6, t => { const e = lerp(3.2, 0.5, t); return [e, e]; }, { ...a.W, c: '#8a949d', metal: 0.9, line: 0.6 }, { steps: 12 }); duri(a, 0, 0, 0, 0.01, 0.01, PR); }
      s.ball([0, T, 0], 11.4, { ...a.G, c: '#36c46c', glow: 0.85, line: 0.4 }, 14, 10, { c: (_a, v) => mix('#1f8f4c', '#b9ffd0', sstep(0.4, 0.05, v)) }); kristal(a, T + 13, T + 27, 2.6, '#9a6be0', { g: 0.7 });
    },
    // Orion: willow berpilin, kristal melayang lepas dari ujungnya
    aether_willow: () => {
      batang(a, [[-30, 4.2], [-22, 3.2], [2, 3.4], [110, 1.2]], '#6b4a34', { bengkok: 1.1, kulit: 0.16 }); s.ball([0, -31, 0], [4.8, 4.2, 4.8], { ...a.W, c: '#5a3c2a' }, 8, 6); lilit(a, -4, 84, 3.6, 2, 1.5, 2.4, 0.3, '#7d5a40'); lilit(a, 10, 100, 3.3, 1.6, 1, 2, 2.6, '#8c684a');
      kristal(a, T - 15, T + 15, 6.2, '#5fc8ff', { m: 0.5 }); for (const [x, z, f] of [[10, 3, 0], [-9, -5, 1], [4, -10, 2]] as V3[]) s.tube([[x * 0.8, T - 18 + f * 3, z * 0.8], [x * 1.3, T - 8 + f * 3, z * 1.1], [x, T - 3 + f * 3, z], [x * 1.4, T + 8 + f * 3, z * 1.2]], 4, t => [0.8 * Math.sin(PI * clamp(t, 0.1, 0.95)) + 0.05, 0.8 * Math.sin(PI * clamp(t, 0.1, 0.95)) + 0.05], { ...a.G, c: '#bdeaff', glow: 1, line: 0 }, { steps: 6 });
    },
    // Aria: gagang kayu, batang perak, bulan sabit mutiara dengan kristal di pelukannya
    starlight_crescent: () => {
      batang(a, [[-34, 4], [-24, 3.4], [10, 3.6]], '#7a5a44', { kulit: 0.08, steps: 10 }); s.ball([0, -35, 0], [4.6, 4, 4.6], { ...a.W, c: '#a9845c', metal: 0.7 }, 8, 6); cincin(a, 12, 4.8, 2.4, '#b08a63'); batang(a, [[12, 2.8], [92, 2.6]], '#b9bfcc', { metal: 0.8 }); cincin(a, 22, 3.8, 1.6, '#dfe4ee'); cincin(a, 86, 4.6, 2, '#b08a63'); cincin(a, 94, 5.6, 3.4, '#cbb193');
      busur(a, 0, T, 25, -262, 82, t => 6.4 * Math.pow(Math.sin(PI * clamp(t, 0.015, 0.985)), 0.8), '#d9cfe0', { th: 0.55, steps: 34 }); busur(a, 0, T, 21.4, -240, 60, t => 1.7 * Math.sin(PI * clamp(t, 0.03, 0.97)), '#8d86c4', { th: 1.6, steps: 30, line: 0 }); kristal(a, T - 15, T + 15, 6, '#9dbdff', { m: 0.5 });
    },
    // Rowan & Freya: dahan ek bersulur; tegap = tombak ambar, ramping = bunga ambar yang mekar
    oak_amber: () => {
      const f = q.d.fem, K = f ? '#a98452' : '#6d432c', L = f ? '#c6a468' : '#7f5236'; batang(a, [[-40, 4.4], [-30, 3.6], [8, 3.6], [20, 4.6], [28, 3.4], [100, 3], [118, 4]], K, { bengkok: 1.4, kulit: 0.14 }); if (f) duri(a, 0, -38, -90, 12, 4.4, L); else s.ball([0, -41, 0], [6, 5.4, 6], { ...a.W, c: '#a07a45', metal: 0.5 }, 10, 7); cincin(a, 22, 5.8, 3, f ? '#c9a35f' : '#a07a45');
      lilit(a, 30, 116, 4.4, 5, 1.5, 1.5, 0.4, L); lilit(a, 40, 120, 4.2, 5.4, 1.2, 1.4, 3.4, f ? '#d4b67c' : '#5d7a35'); if (!f) for (const [y, g] of [[44, 1], [62, 3], [78, 5], [92, 0.4]]) daun(a, [Math.sin(g) * 4.4, y, Math.cos(g) * 4.4], [Math.cos(g), 0, -Math.sin(g)], [Math.sin(g) * 0.8, 0.6, Math.cos(g) * 0.8], 9, '#8fa548');
      if (f) { for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const g = ((i + j * 0.5) / 6) * PI * 2, x = Math.sin(g), z = Math.cos(g), R = j ? 10 : 15; s.tube([[x * 3, 120, z * 3], [x * R, 130 + j * 3, z * R], [x * (R + 2), 143 + j * 5, z * (R + 2)], [x * (R - 3), 158 + j * 5, z * (R - 3)]], 6, t => [6.4 * Math.pow(Math.sin(PI * clamp(t * 0.9 + 0.08)), 0.8) + 0.1, 1.2], { ...a.W, c: j ? '#ffd97a' : '#f2b552', glow: 0.55, line: 0.45 }, { steps: 7, up: () => [x, 0.2, z] }); } kristal(a, T - 18, T + 20, 5.6, '#ffc85a'); }
      else { for (let i = 0; i < 4; i++) { const g = (i / 4) * PI * 2 + 0.3, x = Math.sin(g), z = Math.cos(g); s.tube([[x * 3.4, 112, z * 3.4], [x * 8.6, 122, z * 8.6], [x * 8.4, 136, z * 8.4], [x * 3.8, 148, z * 3.8]], 5, t => [2 * (1 - t * 0.8), 2 * (1 - t * 0.8)], { ...a.W, c: L, line: 0.5 }, { steps: 8 }); } kristal(a, T - 26, T + 26, 8.2, '#ffa838', { m: 0.4 }); }
    },
    // Alaric: batang kristal, cincin emas berduri delapan mengelilingi bola langit
    northstar_relic: () => {
      const y0 = -398; batang(a, [[y0 + 52, 5.4], [-60, 4.8], [60, 4.4]], '#bccbe8', { seg: 6, steps: 12 }); s.tube([[0, y0 + 56, 0], [0, y0 + 40, 0], [0, y0 + 22, 0], [0, y0, 0]], 6, t => { const e = [6.4, 8.8, 5.6, 0.4], i = Math.min(2, (t * 3) | 0), r = lerp(e[i], e[i + 1], t * 3 - i); return [r, r]; }, { ...a.W, c: EM, metal: 0.95 }, { steps: 9 });
      kristal(a, 40, 112, 6.4, '#a9c8f5', { gem: false, g: 0.4, m: 0.7 }); cincin(a, 92, 8, 3.2, EM); cincin(a, 100, 6.6, 2, '#d8b56c'); lilit(a, 30, 90, 6, 7.4, 1.4, 0.9, 0.5, EM, { metal: 0.95 }, 14); lilit(a, 100, 132, 5, 9, 2.2, 0.55, 0, EM, { metal: 0.95 }, 10); lilit(a, 100, 132, 5, 9, 2.2, 0.55, PI, EM, { metal: 0.95 }, 10); kristal(a, 104, 124, 4.4, '#7fb4ff', { gem: false, g: 0.8 });
      busur(a, 0, T, 33, 0, 360, () => 3.4, EM, { th: 0.8, steps: 40 }); busur(a, 0, T, 33, 0, 360, () => 1.2, '#f0dca4', { th: 3.2, steps: 32, line: 0 }); for (let i = 0; i < 8; i++) if (i !== 2) duri(a, Math.cos(i * PI / 4) * 35, T + Math.sin(i * PI / 4) * 35, i * 45, 17, 5, '#d8bd7c'); duri(a, 0, T + 34, 90, 10, 4.6, EM); kristal(a, T + 40, T + 68, 5.6, '#9ed0ff', { gem: false, m: 0.3 });
      s.ball([0, T, 0], 16.5, { ...a.G, c: '#4f8fe6', glow: 0.9, line: 0.3 }, 16, 12, { c: (an, v) => mix('#3f7fdc', '#fff2c0', clamp(0.5 + 0.7 * Math.sin(an * 2 + v * 9) * Math.sin(v * 7 + 1), 0, 1) * 0.8) }); s.tube(Array.from({ length: 16 }, (_, i) => { const g = (i / 16) * PI * 2; return [Math.cos(g) * 25, T + Math.cos(g) * 11, Math.sin(g) * 22] as V3; }), 5, () => [1.4, 1.4], { ...a.G, c: '#d8b56c', metal: 0.9, line: 0.5 }, { close: true, steps: 32 });
    },
    // Malrik: dua dahan hitam berpilin, sabit berduri memeluk matahari hitam
    eclipse_staff: () => {
      const y0 = -398, H = '#2b272f', E = '#8f6a45'; batang(a, [[y0 + 40, 5], [-20, 5.2], [30, 4.4]], H, { kulit: 0.08, steps: 16 }); for (const f of [0, PI]) lilit(a, 14, 128, 5, 6.4, 4, 1.7, f, f ? '#37323c' : H, {}, 30); cincin(a, y0 + 46, 7, 4, E); s.tube([[0, y0 + 44, 0], [0, y0 + 26, 0], [0, y0, 0]], 4, t => { const e = t < 0.4 ? lerp(5, 9, t / 0.4) : lerp(9, 0.3, (t - 0.4) / 0.6); return [e, e * 0.6]; }, { ...a.W, c: H, metal: 0.6 }, { steps: 8 }); kristal(a, y0 + 16, y0 + 36, 3.4, '#d050e0', { z: 5, gem: false, g: 0.7 });
      cincin(a, 126, 8.4, 3.6, E); duri(a, 0, 132, 90, 18, 9, E); kristal(a, 128, 150, 5, '#c040d8', { z: 6, gem: false, g: 0.8 });
      const W = (t: number) => 8.6 * Math.pow(Math.sin(PI * clamp(t * 0.93 + 0.035)), 0.62); busur(a, 0, T, 41, 104, 366, W, H, { th: 0.62, steps: 40, metal: 0.5 }); busur(a, 0, T, 34.5, 124, 350, t => 1.9 * Math.sin(PI * clamp(t, 0.04, 0.96)), '#ff6f7e', { th: 2.6, steps: 34, line: 0, metal: 0, glow: 0.6 }); busur(a, 0, T, 47.4, 118, 352, t => 1.5 * Math.sin(PI * clamp(t, 0.05, 0.95)), E, { th: 2.4, steps: 34, line: 0.4 });
      duri(a, -11, T + 40, 97, 40, 7.4, H, { metal: 0.5 }); for (const [g, l] of [[202, 15], [236, 20], [318, 24]]) duri(a, Math.cos(g * PI / 180) * 47, T + Math.sin(g * PI / 180) * 47, g, l, 5.6, E);
      s.ball([0, T, 0], 19.5, { ...a.G, c: '#08040a', line: 0 }, 18, 12); s.tube(Array.from({ length: 24 }, (_, i) => { const g = (i / 24) * PI * 2; return [Math.cos(g) * 20.4, T + Math.sin(g) * 20.4, 0] as V3; }), 5, t => { const e = 1.5 + 0.7 * Math.sin(t * PI * 6 + 0.8); return [e, e]; }, { ...a.W, c: '#ff4f86', glow: 1, line: 0 }, { close: true, steps: 48, up: [0, 0, 1] });
      // lidah korona: melengkung searah putaran, panjangnya tidak sama
      for (let i = 0; i < 11; i++) { const g = i * 0.571 + 0.2, l = 0.3 + 0.17 * ((i * 5) % 4) / 3, k = 5 + ((i * 7) % 5), P = (d: number, r: number): V3 => [Math.cos(g + d) * r, T + Math.sin(g + d) * r, 0]; s.tube([P(0, 20.2), P(l * 0.55, 22.6), P(l, 21 + k)], 4, t => { const e = 1.7 * (1 - t) ** 0.8 + 0.1; return [e, e * 0.8]; }, { ...a.W, c: i % 3 ? '#ff6a94' : '#ffb0a0', glow: 1, line: 0 }, { steps: 6, up: [0, 0, 1] }); }
    },
  };
  s.at(new THREE.Matrix4().makeTranslation(...grip).multiply(LAY), () => { if (sword) bladeSword(q, w.warna); else (jenis[id] ?? jenis.ashwood_spark)(); });
}
function bladeSword(q: Ctx3, glow: string) {
  const s = q.s, W = only(BN.wand);
  s.tube([[0, -34, 0], [0, 18, 0]], 8, () => [4, 4], { c: '#2a1c18', w: W }, { steps: 6 }).ball([0, -38, 0], 7, { c: '#8d7a4a', metal: 1, w: W }, 10, 8);
  s.tube([[-40, 24, 0], [-22, 18, 0], [0, 20, 0], [22, 18, 0], [40, 24, 0]], 6, t => [lerp(3, 6, Math.sin(t * Math.PI)), lerp(3, 6, Math.sin(t * Math.PI))], { c: '#8d7a4a', metal: 1, w: W }, { steps: 12 });
  s.plate([[-12, 0], [12, 0], [10, 236], [0, 280], [-10, 236]], 4.5, [0, 22, -2.2], [1, 0, 0], [0, 1, 0], { c: '#aab3c4', metal: 1, w: W }, 1.4).plate([[-2, 0], [2, 0], [1.6, 200], [0, 214], [-1.6, 200]], 6.4, [0, 30, -3.2], [1, 0, 0], [0, 1, 0], { c: glow, glow: 1, w: W, line: 0 });
}
