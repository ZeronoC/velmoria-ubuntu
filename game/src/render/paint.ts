import * as THREE from 'three';
import type { Look } from '../../shared/data.ts';
import { clamp, curve, lerp, mix, type V3 } from './sculpt.ts';

/** Tekstur tokoh dilukis ke satu kanvas (atlas) dengan koordinat piksel gambar konsep. */
export type Ctx = CanvasRenderingContext2D;
export const tone = (c: string, to: string, k: number) => '#' + new THREE.Color().setStyle(c).convertLinearToSRGB().lerp(new THREE.Color().setStyle(to).convertLinearToSRGB(), k).convertSRGBToLinear().getHexString();
export const dark = (c: string, k = 0.3) => tone(c, '#1a1020', k);
export const light = (c: string, k = 0.3) => tone(c, '#fff4e0', k);
export const rgba = (c: string, a: number) => { const q = new THREE.Color().setStyle(c).getHex(); return `rgba(${q >> 16},${(q >> 8) & 255},${q & 255},${a})`; };

export class Reg {
  private at: Atlas; X: number; Y: number; W: number; H: number; w: number; h: number; ox: number; oy: number;
  constructor(at: Atlas, X: number, Y: number, W: number, H: number, w: number, h: number, ox: number, oy: number) { this.at = at; this.X = X; this.Y = Y; this.W = W; this.H = H; this.w = w; this.h = h; this.ox = ox; this.oy = oy; }
  /** Titik lokal (piksel gambar) → koordinat atlas. */
  uv(x: number, y: number): [number, number] { const S = this.at.S; return [(this.X + clamp((x - this.ox) / this.w, 0.002, 0.998) * this.W) / S, 1 - (this.Y + clamp((y - this.oy) / this.h, 0.002, 0.998) * this.H) / S]; }
  pen(fn: (c: Ctx) => void) { const c = this.at.x; c.save(); c.beginPath(); c.rect(this.X - 2, this.Y - 2, this.W + 4, this.H + 4); c.clip(); c.translate(this.X, this.Y); c.scale(this.W / this.w, this.H / this.h); c.translate(-this.ox, -this.oy); c.lineJoin = c.lineCap = 'round'; fn(c); c.restore(); return this; }
}
export class Atlas {
  cv = document.createElement('canvas'); x: Ctx; S: number; private k: number; private sky: Uint16Array;
  constructor(S: number) { this.S = S; this.k = S / 1024; this.sky = new Uint16Array(S / 4); this.sky.fill(12, 0, 3); this.cv.width = this.cv.height = S; this.x = this.cv.getContext('2d', { willReadFrequently: false })!; this.x.fillStyle = '#fff'; this.x.fillRect(0, 0, 8, 8); }
  get white(): [number, number] { return [2 / this.S, 1 - 2 / this.S]; }
  /** Pesan bidang w×h piksel gambar dengan kerapatan d, titik kiri-atas lokal (ox, oy). */
  reg(w: number, h: number, d: number, ox = 0, oy = 0): Reg {
    const W = Math.round(w * d * this.k), H = Math.round(h * d * this.k);
    // garis langit: taruh di tempat paling rendah yang muat
    const n = Math.ceil((W + 6) / 4), M = this.sky.length; let bx = 0, by = 1e9;
    for (let x = 0; x + n <= M; x++) { let y = 0; for (let i = x; i < x + n && y < by; i++) if (this.sky[i] > y) y = this.sky[i]; if (y < by) { by = y; bx = x; } }
    if (by + H + 3 > this.S) console.warn('atlas penuh', w, h, d);
    this.sky.fill(by + H + 6, bx, bx + n); return new Reg(this, bx * 4 + 3, by + 3, W, H, w, h, ox, oy);
  }
  texture(): THREE.CanvasTexture { const t = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
}

// ---------- Pena ----------
const flat = (p: number[], n: number, close = false): [number, number][] => { const q: V3[] = []; for (let i = 0; i < p.length; i += 2) q.push([p[i], p[i + 1], 0]); return curve(q, n, close).map(v => [v[0], v[1]]); };
/** Poligon; s=true membuat sisinya melengkung lewat titik-titik. */
export function poly(c: Ctx, p: number[], fill: string | CanvasGradient, s = false) {
  c.beginPath(); if (s) flat(p, p.length * 3, true).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); else for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[0], p[1]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
/** Goresan tinta: tebal w di tengah, menipis ke ujung a (awal) & b (akhir). */
export function ink(c: Ctx, p: number[], w: number, col: string, a = 0.25, b = 0.25, peak = 0.5) {
  const n = Math.max(8, p.length * 3), q = p.length > 4 ? flat(p, n) : Array.from({ length: n + 1 }, (_, i) => [lerp(p[0], p[2], i / n), lerp(p[1], p[3], i / n)] as [number, number]), L: [number, number][] = [], R: [number, number][] = [];
  q.forEach(([x, y], i) => { const t = i / n, u = q[Math.max(0, i - 1)], v = q[Math.min(n, i + 1)], dx = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dx, dy) || 1, k = t < peak ? lerp(a, 1, Math.sin((t / peak) * Math.PI / 2)) : lerp(1, b, 1 - Math.cos(((t - peak) / (1 - peak)) * Math.PI / 2)), h = (w * k) / 2; L.push([x - (dy / l) * h, y + (dx / l) * h]); R.push([x + (dy / l) * h, y - (dx / l) * h]); });
  c.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = col; c.fill();
}
export const line = (c: Ctx, p: number[], w: number, col: string) => ink(c, p, w, col, 1, 1);
/** Pita emas/perak: garis gelap di bawah, warna di atas, kilau tipis. */
export function trim(c: Ctx, p: number[], w: number, col: string) { line(c, p, w + 1.5, dark(col, 0.72)); line(c, p, w, col); line(c, p, w * 0.32, light(col, 0.45)); }
export const both = (fn: (s: number) => void) => { fn(1); fn(-1); };
const mir = (p: number[], s: number) => p.map((v, i) => (i % 2 ? v : v * s));
export { mir };

// ---------- Muka ----------
interface Mata { in: [number, number]; out: [number, number]; top: [number, number]; bot: [number, number]; c: [number, number]; r: [number, number]; lash: number; wing: [number, number]; brow: number[]; bw: number }
/** Ukuran mata diambil dari potret tiap tokoh; x dari garis tengah muka, y dari garis mata, piksel gambar. */
export const MATA: Record<string, Mata> = {
  tajam_berani: { in: [7.6, 1.1], out: [22.8, -2.3], top: [14.2, -4.2], bot: [15.2, 4.5], c: [14.2, -0.5], r: [4.3, 5.1], lash: 2.0, wing: [1.6, -1.1], brow: [3.8, -3.2, 12, -7.6, 22.4, -11.4], bw: 2.3 },
  berbinar_heroik: { in: [7.2, 0.8], out: [23, -1.2], top: [14.6, -6.2], bot: [15.2, 5.9], c: [14.8, 0.2], r: [5.1, 6.3], lash: 2.0, wing: [1.4, -1.3], brow: [5, -8.6, 14, -11.6, 23.6, -9.4], bw: 1.8 },
  dingin_sipit: { in: [6.6, 1.3], out: [21.8, -2.3], top: [13.6, -3.7], bot: [13.8, 3.3], c: [13.2, -0.4], r: [4.4, 4.4], lash: 1.9, wing: [1.9, -1.2], brow: [3.4, -3.6, 12, -7.4, 21.6, -9.4], bw: 1.8 },
  kucing_misterius: { in: [7.2, 1.4], out: [23.6, -3.2], top: [14.6, -5.3], bot: [15.6, 4.8], c: [14.9, 0.1], r: [5.1, 5.8], lash: 2.2, wing: [2.6, -2.1], brow: [5.6, -7.6, 14.6, -11.2, 23.4, -11.4], bw: 1.4 },
  tenang_cerdas: { in: [7.4, 1.0], out: [22.8, -1.8], top: [15, -5.6], bot: [15.8, 5.4], c: [15.2, 0], r: [5.0, 5.9], lash: 1.7, wing: [1.1, -0.6], brow: [4.8, -7.8, 12.8, -11, 21.6, -11.8], bw: 1.5 },
  lembut_bercahaya: { in: [7.4, 1.0], out: [24, -0.4], top: [15.4, -6.7], bot: [15.8, 6.5], c: [15.5, 0.4], r: [5.6, 7.0], lash: 2.5, wing: [1.6, -1.7], brow: [6.4, -12, 14.6, -14, 23, -11.8], bw: 1.2 },
};
export const EYE_Y = 133;
/** Warna mata palet → warna iris yang dipakai di lembar konsep. */
const IRIS: Record<string, string> = { '#f59e0b': '#d9982f', '#10b981': '#5fae86', '#84cc16': '#a0cc48', '#38bdf8': '#6f9ad8', '#818cf8': '#7c84dc', '#d97706': '#b0955a', '#60a5fa': '#7fb2e2', '#e11d48': '#dd3f57' };
export interface FaceOpt { look: Look; fem: boolean; tua?: boolean; glow: string; shut?: boolean; shout?: boolean; jaw?: number }
export function paintFace(c: Ctx, o: FaceOpt) {
  const l = o.look, skin = l.warnaKulit, sh = tone(skin, '#a85a48', 0.42), sh2 = tone(skin, '#8a3f3a', 0.62), M0 = MATA[l.gayaMata] ?? MATA.tajam_berani, E: Mata = o.tua ? { ...M0, top: [M0.top[0], M0.top[1] * 0.62], bot: [M0.bot[0], M0.bot[1] * 0.68], r: [M0.r[0] * 0.8, M0.r[1] * 0.72], out: [M0.out[0], M0.out[1] * 0.5], brow: [4.2, -3.4, 11.5, -7.4, 21.4, -7], lash: M0.lash * 0.8 } : M0, Y = EYE_Y + (o.fem ? 1.5 : o.tua ? -2.6 : 0), ln = dark(tone(skin, '#5a2a22', 0.8), 0.45);
  c.fillStyle = skin; c.fillRect(-32, 90, 64, 90);
  // bayangan poni di dahi & sisi muka
  { const n = l.gayaRambut === 'archmage_long' || l.gayaRambut === 'eclipse_wild' ? 13 : l.gayaRambut === 'curly_warm' ? 6 : 0; poly(c, [-32, 86, 32, 86, 32, 121 - n * 0.4, 22, 116 - n, 12, 119.5 - n, 2, 115 - n, -8, 120 - n, -18, 115.5 - n, -32, 121 - n * 0.4], rgba(sh, 0.5), true); }
  both(s => poly(c, mir([32, 104, 27.4, 112, 26, 124, 25.6, 134, 27, 142, 32, 146], s), rgba(sh, 0.4), true));
  if (o.fem) both(s => { const g = c.createRadialGradient(s * 19, Y + 11, 0, s * 19, Y + 11, 7.5); g.addColorStop(0, 'rgba(240,110,100,.15)'); g.addColorStop(1, 'rgba(240,110,100,0)'); c.fillStyle = g; c.fillRect(-32, Y, 64, 24); });
  // hidung & mulut
  if (o.fem) { poly(c, [-0.9, Y + 13.4, 1.1, Y + 13.2, 0.9, Y + 14.9, -0.5, Y + 15.1], sh, true); }
  else { poly(c, [-1.2, Y + 6, 0, Y + 8, -0.2, Y + 14.6, -1.7, Y + 14.6, -1.8, Y + 11], rgba(sh, 0.42), true); poly(c, [-2.6, Y + 14.2, -0.4, Y + 15.6, 1.8, Y + 14.8, 0.4, Y + 17, -1.6, Y + 16.6], rgba(sh, 0.62), true); ink(c, [-2.2, Y + 15.6, -0.5, Y + 16.4, 1.2, Y + 15.9], 0.6, rgba(sh2, 0.8), 0.1, 0.2); }
  if (o.shout) { poly(c, [-5, 153.2, 0, 152.4, 5, 153.2, 3.6, 158.4, 0, 159.8, -3.6, 158.4], '#6d2326', true); poly(c, [-3.6, 153.4, 3.6, 153.4, 3, 154.8, -3, 154.8], '#fff'); poly(c, [-2.4, 158.4, 0, 156.9, 2.4, 158.4, 0, 159.5], '#d8706c', true); }
  else if (o.fem) { ink(c, [-7.2, 154.4, -3.4, 156.2, 0, 156.5, 3.4, 156.2, 7.2, 154.4], 1.05, sh2, 0.25, 0.25); ink(c, [-2.6, 159.3, 2.6, 159.3], 0.7, rgba(sh, 0.8)); }
  else if (o.tua) void 0;
  else { ink(c, l.gayaMata === 'berbinar_heroik' || l.gayaMata === 'lembut_bercahaya' ? [-7.8, 155.4, -2, 157, 3, 156.8, 8, 154.4] : [-7.4, 156.8, -2, 156.3, 7.4, 156.4], 1.15, sh2, 0.35, 0.3); ink(c, [-2.8, 160.6, 2.8, 160.6], 0.8, rgba(sh, 0.9)); }
  if (o.tua) both(s => { ink(c, mir([4.4, Y + 11, 7.6, Y + 14, 9.4, Y + 18], s), 0.7, rgba(sh2, 0.5), 0.1, 0.1); ink(c, mir([6.5, Y + 7.6, 12, Y + 9.6, 17, Y + 8], s), 0.6, rgba(sh2, 0.45), 0.1, 0.1); ink(c, [-9 + s, Y - 19 - s * 2, 9 + s, Y - 19 - s * 2], 0.6, rgba(sh2, 0.35), 0.1, 0.1); });
  const hair = tone(l.warnaRambut, '#1c1016', 0.62), brow = o.tua ? tone(l.warnaRambut, '#5d5450', 0.78) : hair, lash = o.tua ? '#3a3234' : dark(hair, 0.55), iris = tone(IRIS[l.warnaMata] ?? l.warnaMata, '#6a4a2c', 0.08);
  if (l.aksesorisMuka === 'topeng_gerhana') lukisTopeng(c, Y);
  both(s => {
    const jx = o.fem ? (l.gayaMata === 'kucing_misterius' ? 0.9 : l.bentukMuka === 'lembut_bulat' ? 2.6 : 2) : 0, m = (p: number[]) => p.map((v, i) => (i % 2 ? v + Y : (v + jx) * s)), I = E.in, O = E.out, T = E.top, D = E.bot, W: [number, number] = [O[0] + E.wing[0] * (o.fem ? 1.35 : 1), O[1] + E.wing[1] * (o.fem ? 1.35 : 1)];
    const up = [I[0], I[1], (I[0] + T[0]) / 2 - 0.4, (I[1] + T[1]) / 2 - 1.1, T[0], T[1], (T[0] + O[0]) / 2 + 0.6, (T[1] + O[1]) / 2 - 1.2, O[0], O[1]], lo = [O[0], O[1], (O[0] + D[0]) / 2 + 0.6, (O[1] + D[1]) / 2 + 1.1, D[0], D[1], (I[0] + D[0]) / 2 - 0.6, (I[1] + D[1]) / 2 + 0.9, I[0], I[1]];
    ink(c, m(E.brow), E.bw * (o.fem ? 0.82 : 1.22) * (o.tua ? 1.3 : 1), brow, l.gayaMata === 'lembut_bercahaya' ? 0.4 : 0.95, 0.15, 0.3);
    if (o.shut) { ink(c, m([I[0], 1.4, (I[0] + O[0]) / 2, 4.2, O[0] + 0.6, 0.6]), E.lash * 1.05, lash, 0.35, 0.5); if (o.fem) for (const k of [0, 1]) ink(c, m([O[0] - 1.6 - k * 3, 1.9 + k, O[0] + 0.8 - k * 2.4, 4.4 + k]), 0.9, lash, 1, 0.1); return; }
    ink(c, m([I[0] + 1.6, T[1] + 0.4 - 2.6, T[0], T[1] - 3.1, O[0] - 1.4, O[1] - 3.4]), 0.75, rgba(sh2, 0.7), 0.1, 0.1);
    if (l.gayaMata === 'kucing_misterius' && o.fem) poly(c, m([I[0] + 2, T[1] - 0.2, T[0], T[1] - 2.8, O[0], O[1] - 3, W[0], W[1] - 1, O[0], O[1]]), rgba('#8e3f57', 0.4), true);
    // bola mata
    c.save(); c.beginPath(); [...flat(m(up), 24), ...flat(m(lo), 24)].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = '#f7f1ee'; c.fill(); c.clip();
    const [cx, cy] = [(E.c[0] + jx) * s, E.c[1] + Y], [rx, ry] = E.r, g = c.createLinearGradient(0, cy - ry, 0, cy + ry);
    g.addColorStop(0, dark(iris, 0.84)); g.addColorStop(0.4, dark(iris, 0.5)); g.addColorStop(0.64, dark(iris, 0.1)); g.addColorStop(1, light(iris, o.fem ? 0.42 : 0.24));
    c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.fillStyle = g; c.fill(); c.lineWidth = o.fem ? 0.8 : 0.6; c.strokeStyle = rgba(dark(iris, 0.8), o.fem ? 0.9 : 0.7); c.stroke();
    c.beginPath(); c.ellipse(cx, cy + ry * 0.46, rx * 0.66, ry * 0.36, 0, 0, Math.PI); c.fillStyle = rgba(light(iris, 0.7), o.fem ? 0.7 : 0.34); c.fill();
    c.beginPath(); c.ellipse(cx, cy - 0.2, rx * 0.4, ry * 0.42, 0, 0, 7); c.fillStyle = dark(iris, 0.88); c.fill();
    poly(c, m([I[0] - 1, I[1] - 0.6, T[0], T[1], O[0] + 1, O[1] - 0.6, O[0], O[1] + 1.4, T[0], T[1] + 2.5, I[0], I[1] + 1.2]), o.fem ? 'rgba(70,30,60,.42)' : 'rgba(58,26,44,.55)', true);
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx - rx * 0.32, cy - ry * 0.36, rx * (o.fem ? 0.34 : 0.24), ry * (o.fem ? 0.27 : 0.19), -0.3, 0, 7); c.fill(); c.beginPath(); c.ellipse(cx + rx * 0.44, cy + ry * 0.36, rx * 0.15, ry * 0.13, 0, 0, 7); c.fill();
    c.restore();
    // bulu mata
    ink(c, m([I[0] - 0.6, I[1] + 0.3, (I[0] + T[0]) / 2 - 0.4, (I[1] + T[1]) / 2 - 1.1, T[0], T[1], (T[0] + O[0]) / 2 + 0.6, (T[1] + O[1]) / 2 - 1.2, O[0], O[1], W[0], W[1]]), E.lash * (o.fem ? 1.22 : 1.3), lash, 0.32, 0.12, 0.66);
    ink(c, m([O[0], O[1] + 0.5, O[0] - 0.8, O[1] + 2.6, (O[0] + D[0]) / 2 + 0.8, (O[1] + D[1]) / 2 + 1.2]), 1.0, lash, 0.8, 0.1);
    ink(c, m([(O[0] + D[0]) / 2, (O[1] + D[1]) / 2 + 1.1, D[0], D[1] + 0.2, (I[0] + D[0]) / 2, (I[1] + D[1]) / 2 + 1]), 0.55, rgba(ln, 0.6), 0.3, 0.1);
    if (o.fem) { ink(c, m([O[0] - 2.4, O[1] - 1.8, O[0] + 1.2, O[1] - 4.6]), 1.1, lash, 1, 0.1); }
  });
  if (l.aksesorisMuka === 'rune_pipi') lukisRune(c, Y, o.glow);
  if (o.tua && !o.fem) {
    // kumis dan janggut rapi
    const J = tone(l.warnaRambut, '#e9e6e4', 0.3), D = rgba(dark(J, 0.42), 0.8); 
    poly(c, [-13.6, 156, -12, 163.6, -7, 169.4, 0, 173, 7, 169.4, 12, 163.6, 13.6, 156, 11, 161, 7, 163, 3.6, 159.6, 0, 157.2, -3.6, 159.6, -7, 163, -11, 161], J, true); for (const x of [-6, -2.2, 2, 6.2]) ink(c, [x, 162, x * 0.9, 166, x * 0.6, 170.5], 0.7, D, 0.2, 0.1);
    poly(c, [-13.6, 157.6, -11.6, 151.4, -6.6, 147.6, -1.6, 147.2, 0, 148.2, 1.6, 147.2, 6.6, 147.6, 11.6, 151.4, 13.6, 157.6, 11.6, 161, 9.4, 156.2, 5.4, 152.6, 0, 151.8, -5.4, 152.6, -9.4, 156.2, -11.6, 161], J, true); both(s => { ink(c, mir([1.4, 151.6, 6, 152.4, 10, 156.6, 11.8, 160.6], s), 0.8, D, 0.2, 0.2); ink(c, mir([3, 148.8, 8.4, 151, 11.8, 156], s), 0.6, D, 0.1, 0.1); }); ink(c, [-6.6, 155.2, 0, 154.8, 6.6, 155.2], 1.2, sh2, 0.3, 0.3);
  }
}
/** Topeng Gerhana: separuh atas muka, dilukis sebelum mata supaya mata tetap terlihat. */
function lukisTopeng(c: Ctx, Y: number) {
  for (const s of [1, -1]) { const P = mir([0, Y - 9, 8, Y - 13, 20, Y - 17, 33, Y - 20, 33, Y + 5, 26, Y + 13, 17, Y + 11.5, 9, Y + 8.6, 4, Y + 12, 0, Y + 16], s); poly(c, P, '#241c2e'); poly(c, mir([4, Y - 7, 20, Y - 13, 31, Y - 15, 30, Y - 8, 18, Y - 8, 6, Y - 3], s), '#3b2c4a', true); line(c, P.slice(0, 8), 1.5, '#a07a4a'); line(c, P.slice(8), 1.5, '#a07a4a'); line(c, mir([24, Y + 3, 27, Y + 7, 25, Y + 11], s), 1, '#d050e0'); }
  poly(c, [0, Y - 13, 3.2, Y - 6, 0, Y + 1, -3.2, Y - 6], '#c040d8'); line(c, [0, Y - 14, 0, Y - 20], 1.2, '#a07a4a');
}
/** Rune pipi: kisi wajik menyala di sisi kiri muka (lembar kustomisasi, "Runic Mystery"). */
function lukisRune(c: Ctx, Y: number, glow: string) {
  const w = tone('#8ff3ec', glow, 0.25), x = 24.6, L = (p: number[], a = 1) => { line(c, p, 2.6, rgba(w, 0.28 * a)); line(c, p, 1.05, rgba(light(w, 0.35), 0.95 * a)); };
  L([x, Y - 15, x + 3.4, Y - 9.4, x, Y - 4, x - 3.4, Y - 9.4, x, Y - 15]); L([x, Y - 6, x + 5, Y + 1.6, x, Y + 9, x - 5, Y + 1.6, x, Y - 6].map((v, i) => (i % 2 ? v + 6 : v))); L([x, Y + 3, x + 2.4, Y + 7.4, x, Y + 11.6, x - 2.4, Y + 7.4, x, Y + 3]); L([x, Y + 15, x + 2.6, Y + 19, x, Y + 23, x - 2.6, Y + 19, x, Y + 15]); L([x, Y - 21, x, Y - 16]); L([x - 1, Y + 24, x - 3, Y + 28], 0.8);
}

// ---------- Rambut ----------
/** Bidang rambut: x = arah keliling kepala (0..100), y = tinggi gambar. Kilau berupa pita zig-zag seperti di gambar. */
export function paintHair(c: Ctx, hex: string, y0: number, y1: number, ring: number, tip?: string) {
  const g = c.createLinearGradient(0, y0, 0, y1), hsl = new THREE.Color().setStyle(hex).getHSL({ h: 0, s: 0, l: 0 }), lum = hsl.l, dingin = hsl.h > 0.45 && hsl.h < 0.9;
  if (tip) { g.addColorStop(0, hex); g.addColorStop(0.34, hex); g.addColorStop(0.54, tip); g.addColorStop(1, tip); } else { g.addColorStop(0, tone(hex, '#fff2dc', 0.05)); g.addColorStop(0.5, hex); g.addColorStop(1, dark(hex, 0.12)); }
  c.fillStyle = g; c.fillRect(0, y0, 100, y1 - y0);
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, dk = rgba(dark(hex, lum > 0.6 ? 0.34 : 0.5), 0.5), hi = lum > 0.7 ? '#ffffff' : tone(hex, dingin ? '#b9b4ea' : '#ffe9d0', lum > 0.55 ? 0.7 : 0.36);
  for (let i = 0; i < 46; i++) { const x = rnd() * 100, a = y0 + rnd() * (y1 - y0) * 0.55, h = 26 + rnd() * (y1 - y0) * 0.5; ink(c, [x, a, x + 1.6 - rnd() * 3, a + h * 0.5, x + 3 - rnd() * 6, a + h], 0.75, dk, 0.1, 0.1); }
  // kilau: gugusan taji pendek yang terputus-putus melingkari kepala, bukan pita penuh
  for (let x = -3; x < 103; x += 1.7 + rnd() * 1.3) { const g = Math.sin(x * 0.42) + Math.sin(x * 0.19 + 1) * 0.6; if (g < -0.15) continue; const h = (3.2 + rnd() * 4.6) * clamp(0.45 + g * 0.5, 0.4, 1.1), y = ring + Math.sin(x * 0.42) * 1.6 + rnd() * 1.6, w = 1.5 + rnd() * 1.1; poly(c, [x - w, y, x - w * 0.3, y - h, x + w * 0.5, y - h * 0.55, x + w, y + 0.5, x + w * 0.35, y + h, x - w * 0.35, y + h * 0.5], rgba(hi, lum > 0.55 ? 0.9 : 0.62)); }
}

// ---------- Kain ----------
/** Lipatan kain bergaya sel: bidang gelap bertepi tegas. */
export const fold = (c: Ctx, p: number[], col: string, a = 0.55) => poly(c, p, rgba(col, a), true);

export interface UniTone { skin: string; coat: string; pipe: string; shirt: string; pri: string; acc: string; pants: string; belt: string }
/** Blazer seragam, tampak depan. Koordinat = lembar Kaelen, digeser ke garis tengah badan. */
export function uniFront(c: Ctx, t: UniTone, crest: string, fem: boolean) {
  const K = t.coat, sh = dark(K, 0.5), hi = light(K, 0.1), w = fem ? 0.84 : 1, X = (p: number[]) => p.map((v, i) => (i % 2 ? v : v * w));
  c.fillStyle = K; c.fillRect(-80, 150, 160, 270);
  both(s => { fold(c, mir([80, 150, 62, 190, 54, 260, 50, 300, 54, 340, 80, 400], s), sh, 0.5); fold(c, mir(X([47, 236, 53, 268, 47, 300, 41, 286]), s), sh, 0.55); fold(c, mir(X([44, 300, 38, 316, 46, 330, 52, 312]), s), sh, 0.4); line(c, mir(X([46, 226, 44, 262, 40, 298, 42, 334]), s), 0.8, rgba(sh, 0.95)); poly(c, mir(X([24, 176, 40, 190, 46, 214, 40, 226, 30, 200]), s), rgba(hi, 0.5), true); });
  // celana di bawah bukaan blazer
  poly(c, X([-27, 336, 27, 336, 46, 420, -46, 420]), t.pants); ink(c, [0.5, 352, 0.5, 392, -3, 404], 0.9, dark(t.pants, 0.75), 1, 0.3); ink(c, [8, 353, 8, 384, 4, 396, 0.5, 400], 0.7, dark(t.pants, 0.6), 1, 0.3); fold(c, [-34, 392, -10, 398, 0, 410, -24, 404], dark(t.pants, 0.5), 0.6); fold(c, [34, 392, 10, 398, 0, 412, 24, 404], dark(t.pants, 0.5), 0.6);
  // kemeja
  poly(c, X([-16, 160, 16, 160, 21, 196, 21.4, 226, 20.6, 262, 22, 286, 23.6, 312, 25, 337, -25, 337, -23.6, 312, -22, 286, -20.6, 262, -21.4, 226, -21, 196]), t.shirt);
  const ss = tone(t.shirt, '#8a7a94', 0.42), sk = tone(t.skin, '#a85a48', 0.35); poly(c, X([-14, 160, 14, 160, 9, 180, 2, 193, -2, 193, -9, 180]), tone(t.skin, '#a85a48', 0.14)); poly(c, X([-18, 158, 18, 158, 15, 175, 8, 181, 1, 184.5, -7, 181.5, -15, 175]), '#' + mix(t.skin, '#8a4238', 0.5).getHexString(), true);
  both(s => { fold(c, mir(X([21.6, 196, 15, 214, 17.4, 236, 14.6, 262, 17.6, 290, 21, 312, 24, 330, 24, 286, 20.6, 262, 21.4, 226]), s), ss, 0.75); });
  fold(c, X([-24, 318, -13, 322, -4, 333, 6, 326, 16, 330, 24.6, 316, 25, 338, -25, 338]), ss, 0.8); ink(c, X([0, 300, 0, 337]), 0.7, rgba(ss, 0.9), 0.3, 1);
  for (const s of [1, -1]) line(c, X([s * 13, 178, s * 1, 197]), 5.4, dark(t.pri, 0.25));
  // sabuk + gesper
  poly(c, X([-27, 336.5, 27, 336.5, 28.4, 352.5, -28.4, 352.5]), t.belt); line(c, X([-28, 338, 28, 338]), 1.4, light(t.belt, 0.18)); line(c, X([-28.4, 352.4, 28.4, 352.4]), 1.4, dark(t.belt, 0.6)); line(c, X([-28, 336, 28, 336]), 1.1, dark(t.belt, 0.75));
  // kerah lipat (lapel)
  both(s => {
    poly(c, mir(X([14, 166, 27, 180, 38.5, 212, 38, 236, 33, 262, 24.6, 287, 20.8, 262, 21.4, 226, 20.4, 200]), s), tone(K, '#ffffff', 0.045), true);
    line(c, mir(X([20.6, 198, 21.6, 226, 20.8, 262, 23.8, 287]), s), 1.0, dark(K, 0.8)); fold(c, mir(X([22, 226, 27, 240, 28, 262, 24.4, 284, 21, 262]), s), sh, 0.45);
    trim(c, mir(X([29, 186, 38, 212, 38, 237, 33.4, 262, 25.4, 284, 23.4, 300, 24.6, 320, 27.4, 340, 31.4, 360, 36, 380, 44, 396]), s), 2.0, t.pipe);
  });
  // lambang asrama di dada kiri
  const bx = 37 * w, by = 252; c.save(); c.translate(bx, by); const P = [-9.6, -9, 0, -12, 10, -8.4, 9.4, 6, 0.4, 14, -8.4, 7];
  poly(c, P.map((v, i) => v * (i % 2 ? 1.13 : 1.16)), dark(t.acc, 0.7)); poly(c, P.map(v => v * 1.05), t.acc); poly(c, P.map(v => v * 0.86), t.pri); c.fillStyle = light(t.acc, 0.15); c.translate(-7.4, -8.2); c.scale(0.232, 0.232); c.fill(new Path2D(crest)); c.restore();
}
export function uniBack(c: Ctx, t: UniTone) {
  const K = t.coat, sh = dark(K, 0.5); c.fillStyle = K; c.fillRect(-80, 150, 160, 270);
  both(s => { fold(c, mir([80, 150, 60, 200, 53, 262, 50, 300, 56, 350, 80, 400], s), sh, 0.5); line(c, mir([40, 214, 30, 262, 28, 310, 34, 400], s), 0.8, rgba(sh, 0.95)); fold(c, mir([12, 292, 26, 300, 14, 316, 4, 306], s), sh, 0.4); fold(c, mir([20, 206, 34, 224, 24, 262, 12, 236], s), sh, 0.28); });
  line(c, [0, 176, 0, 400], 0.9, rgba(sh, 0.95)); poly(c, [-24, 160, 24, 160, 20, 184, 0, 189, -20, 184], tone(K, '#ffffff', 0.045), true); line(c, [-22, 181, 0, 189, 22, 181], 0.9, dark(K, 0.8));
}
/** Lengan jas: x -20..20 (kanan = sisi luar), y 0..180 sepanjang lengan. */
export function sleeve(c: Ctx, K: string, band: string | null, shirt: string | null, cuffAt = 141) {
  const sh = dark(K, 0.5); c.fillStyle = K; c.fillRect(-24, -10, 48, 200);
  fold(c, [-24, -10, -12, 20, -15, 60, -10, 86, -14, 120, -24, 190], sh, 0.5); fold(c, [-14, 78, 2, 84, 12, 80, 4, 94, -10, 98], sh, 0.55); fold(c, [-16, 100, -2, 100, 7, 108, -8, 112], sh, 0.4); fold(c, [22, 96, 12, 104, 14, 126, 24, 134], sh, 0.4); fold(c, [24, 20, 16, 40, 17, 70, 24, 80], sh, 0.35); ink(c, [6, 88, 14, 84, 19, 76], 0.8, rgba(dark(K, 0.8), 0.9)); ink(c, [-6, 92, 3, 97, 9, 104], 0.8, rgba(dark(K, 0.8), 0.9));
  if (band) { trim(c, [-24, cuffAt, 0, cuffAt - 2, 24, cuffAt], 2.8, band); for (const y of [cuffAt + 9, cuffAt + 18]) { c.fillStyle = dark(band, 0.7); c.beginPath(); c.arc(14, y, 2, 0, 7); c.fill(); c.fillStyle = band; c.beginPath(); c.arc(14, y, 1.3, 0, 7); c.fill(); } }
  if (shirt) { c.fillStyle = shirt; c.fillRect(-24, 170, 48, 20); fold(c, [-24, 170, 24, 170, 24, 173, -24, 173], '#8a7a94', 0.6); line(c, [-24, 169.6, 24, 169.6], 1.2, dark(K, 0.8)); }
}
/** Celana: x -30..30 (kanan = sisi luar), y 385..600. */
export function trousers(c: Ctx, K: string, back = false) {
  const sh = dark(K, 0.45); c.fillStyle = K; c.fillRect(-34, 380, 68, 230);
  fold(c, [-34, 380, -10, 392, -16, 430, -13, 480, -17, 530, -12, 600, -34, 600], sh, 0.55); fold(c, [34, 380, 24, 420, 25, 480, 22, 520, 34, 560], sh, 0.35);
  if (!back) { fold(c, [-22, 398, 4, 402, 14, 410, -4, 412], sh, 0.45); ink(c, [6, 392, 9, 450, 8, 510, 5, 576], 0.85, rgba(dark(K, 0.75), 0.9), 0.4, 0.5); }
  fold(c, [-20, 500, 0, 508, 12, 502, 4, 520, -12, 526], sh, 0.5); fold(c, [-18, 546, -4, 558, 10, 548, 20, 556, 16, 580, -20, 580], sh, 0.6); fold(c, [2, 556, 12, 562, 6, 578, -4, 572], dark(K, 0.65), 0.6);
}
/** Dasi garis miring: x -9..9, y 188..332. */
export function tie(c: Ctx, pri: string, acc: string) {
  c.fillStyle = pri; c.fillRect(-12, 180, 24, 160); fold(c, [12, 180, 5, 210, 6, 260, 4, 330, 12, 340], dark(pri, 0.6), 0.5);
  for (let y = 228; y < 335; y += 19) { for (const d of [0, 4.4]) { line(c, [-12, y + d + 8, 12, y + d - 9], 2.0, dark(acc, 0.35)); line(c, [-12, y + d + 7.8, 12, y + d - 9.2], 1.2, light(acc, 0.12)); } }
  for (const d of [0, 4]) line(c, [-8, 193 + d, 7, 205 + d], 1.4, light(acc, 0.05)); line(c, [-12, 211, 0, 213.5, 12, 211], 1.4, dark(pri, 0.8));
}
