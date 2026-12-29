import * as THREE from 'three';
import { gfx } from './kit.ts';

/** Tekstur PBR prosedural 512px: warna + normal + kekasaran, tanpa berkas gambar. */
export type TexKind = 'marmer' | 'marmer_hitam' | 'safir' | 'obsidian' | 'duel' | 'bata' | 'batu' | 'lumut' | 'kayu' | 'basal' | 'lava' | 'kulit_kayu' | 'atap' | 'papan' | 'papan_cat';
const S = 512;
type Px = { h: number; r: number; g: number; b: number; k: number };

// Derau nilai yang mulus & berulang tanpa sambungan
const tab = new Float32Array(65536); { let s = 1234567; for (let i = 0; i < 65536; i++) { s = (s * 16807) % 2147483647; tab[i] = s / 2147483647; } }
function vn(x: number, y: number, p: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const h = (a: number, b: number) => tab[(((a % p) + p) % p) * 251 + (((b % p) + p) % p) * 17 + p * 31 & 65535];
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x: number, y: number, p: number, o = 4) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += vn(x * p, y * p, p) * a; n += a; a *= 0.5; p *= 2; } return s / n; };
const hex = (c: string) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function tile(o: { a: string; b: string; vein: string; grout: string; n: number; rough: number; inlay?: string }) {
  const A = hex(o.a), B = hex(o.b), V = hex(o.vein), Gc = hex(o.grout), I = o.inlay ? hex(o.inlay) : null;
  return (u: number, v: number): Px => {
    const gx = u * o.n, gy = v * o.n, fx = gx % 1, fy = gy % 1, i = Math.floor(gx), j = Math.floor(gy);
    const e = Math.min(fx, fy, 1 - fx, 1 - fy), g = smooth(0.012, 0.026, e);
    const ox = tab[i * 7 + j * 13 + 3], n = fbm(u + ox, v + ox * 2, 4, 5), w = fbm(u + n * 0.3 + ox * 3, v + ox, 5, 4);
    const vn_ = Math.pow(1 - Math.abs(w - 0.5) * 2, 14), v2 = Math.pow(1 - Math.abs(n - 0.48) * 2, 20);
    let c = mix((i + j) % 2 ? A : B, (i + j) % 2 ? B : A, n * 0.35); c = c.map(x => x * (0.86 + n * 0.28)); c = mix(c, V, vn_ * 0.55 + v2 * 0.35);
    let k = o.rough + n * 0.1;
    if (I) { const d = Math.abs(fx - 0.5) + Math.abs(fy - 0.5), q = smooth(0.012, 0.004, Math.abs(d - 0.36)); c = mix(c, I, q); k -= q * 0.1; }
    c = mix(Gc, c, g);
    return { h: g * 0.6 + n * 0.03, r: c[0], g: c[1], b: c[2], k: g < 0.5 ? 0.55 : k };
  };
}
function masonry(o: { a: string; b: string; grout: string; rows: number; cols: number; rough: number; moss?: string; crack?: string; soft?: number }) {
  const sf = o.soft ?? 1, A = hex(o.a), B = hex(o.b), Gc = hex(o.grout), Ms = o.moss ? hex(o.moss) : null, Cr = o.crack ? hex(o.crack) : null;
  return (u: number, v: number): Px => {
    const wob = (fbm(u, v, 8, 2) - 0.5) * 0.012, y = (v + wob) * o.rows, j = ((Math.floor(y) % o.rows) + o.rows) % o.rows, off = (j % 2) * 0.5 + tab[j * 9] * 0.2, x = (u + wob) * o.cols + off, i = ((Math.floor(x) % o.cols) + o.cols) % o.cols;
    const fx = x - Math.floor(x), fy = y - Math.floor(y), ax = o.rows / o.cols, e = Math.min(Math.min(fx, 1 - fx) * ax, Math.min(fy, 1 - fy));
    const g = smooth(0.025, 0.11, e), n = fbm(u, v, 8, 5), id = tab[i * 31 + j * 57 + 11];
    let c = mix(A, B, id * 0.75 + n * 0.25).map(q => q * (1 - 0.26 * sf + n * 0.52 * sf)); c = mix(Gc, c, g);
    let h = g * (0.62 + id * 0.22) + n * 0.26 * sf, k = o.rough;
    if (Ms) { const m = smooth(0.5, 0.68, fbm(u + 0.3, v, 4, 4) + (1 - g) * 0.16); c = mix(c, Ms.map(q => q * (0.6 + n * 0.8)), m); h += m * 0.12; k = 0.92; }
    if (Cr) { const m = Math.pow(1 - Math.abs(fbm(u, v + 0.4, 5, 4) - 0.5) * 2, 26); c = mix(c, Cr, m * 0.9); h -= m * 0.3; }
    return { h, r: c[0], g: c[1], b: c[2], k };
  };
}
const KINDS: Record<TexKind, { f: (u: number, v: number) => Px; bump: number }> = {
  marmer: { f: tile({ a: '#d8cbb4', b: '#8f8172', vein: '#c39b55', grout: '#6b5430', n: 4, rough: 0.16, inlay: '#c59a47' }), bump: 1.2 },
  marmer_hitam: { f: tile({ a: '#3b3f54', b: '#7c7a86', vein: '#cfa65a', grout: '#8d6d35', n: 4, rough: 0.15, inlay: '#c59a47' }), bump: 1.2 },
  safir: { f: tile({ a: '#2a4a94', b: '#182c63', vein: '#7ec8ff', grout: '#c28d3e', n: 4, rough: 0.15, inlay: '#d0a04c' }), bump: 1.2 },
  obsidian: { f: tile({ a: '#241a38', b: '#130d20', vein: '#8d3fc0', grout: '#5a2380', n: 3, rough: 0.1 }), bump: 1 },
  duel: { f: tile({ a: '#dcd6ca', b: '#b4ada3', vein: '#c39b55', grout: '#8d7446', n: 4, rough: 0.2 }), bump: 1.2 },
  bata: { f: masonry({ a: '#d6ccba', b: '#b3a692', grout: '#7d715f', rows: 6, cols: 3, rough: 0.8, soft: 0.5 }), bump: 2.6 },
  batu: { f: masonry({ a: '#87918a', b: '#616b68', grout: '#39413a', rows: 6, cols: 4, rough: 0.9, moss: '#5a7d36' }), bump: 6 },
  basal: { f: masonry({ a: '#4d3d3c', b: '#352a2c', grout: '#180f0f', rows: 5, cols: 4, rough: 0.7, crack: '#ff6a18' }), bump: 6 },
  papan: { f: (u, v) => { const y = v * 6, j = Math.floor(y), fy = y - j, x = u + tab[j * 5] , e = Math.min(fy, 1 - fy), g = smooth(0.012, 0.05, e), n = fbm(x, v * 0.25 + tab[j] , 4, 4), gr = 0.5 + 0.5 * Math.sin((n * 9 + v * 40) * 3), c = mix(hex('#8a5a34'), hex('#5b3820'), clamp(gr * 0.5 + tab[j * 3 + 1] * 0.5)).map(q => q * (0.3 + g * 0.7)); return { h: g * 0.7 + gr * 0.12, r: c[0], g: c[1], b: c[2], k: 0.5 }; }, bump: 3 },
  papan_cat: { f: (u, v) => { const y = v * 6, j = Math.floor(y), fy = y - j, x = u + tab[j * 5] , e = Math.min(fy, 1 - fy), g = smooth(0.012, 0.05, e), n = fbm(x, v * 0.25 + tab[j] , 4, 4), gr = 0.5 + 0.5 * Math.sin((n * 9 + v * 40) * 3), c = mix(hex('#e6dccf'), hex('#a89c90'), clamp(gr * 0.5 + tab[j * 3 + 1] * 0.5)).map(q => q * (0.3 + g * 0.7)); return { h: g * 0.7 + gr * 0.12, r: c[0], g: c[1], b: c[2], k: 0.5 }; }, bump: 3 },
  kayu: { f: (u, v) => { const n = fbm(u, v * 0.3, 5, 5), g = 0.5 + 0.5 * Math.sin(n * 34 + u * 25.13), c = mix(hex('#6e4527'), hex('#442816'), g * 0.7 + fbm(u, v, 16, 2) * 0.3); return { h: g * 0.35, r: c[0], g: c[1], b: c[2], k: 0.62 }; }, bump: 2 },
  kulit_kayu: { f: (u, v) => { const n = fbm(u * 1, v, 4, 5), r = Math.pow(1 - Math.abs(fbm(u + n * 0.12, v * 0.5, 9, 3) - 0.5) * 2, 5), c = mix(hex('#6a4e37'), hex('#33241a'), r).map(q => q * (0.75 + n * 0.5)); return { h: 1 - r, r: c[0], g: c[1], b: c[2], k: 0.95 }; }, bump: 6 },
  lumut: { f: (u, v) => { const n = fbm(u, v, 5, 5), m = fbm(u + 0.5, v + 0.2, 9, 4), f = fbm(u, v, 40, 2); let c = mix(hex('#35512c'), hex('#5e7d3a'), clamp(n * 1.5 - 0.3)); c = mix(c, hex('#5a4530'), smooth(0.56, 0.7, m)); c = c.map(q => q * (0.65 + f * 0.75)); return { h: f * 0.6 + n * 0.5, r: c[0], g: c[1], b: c[2], k: 0.96 }; }, bump: 3 },
  lava: { f: (u, v) => { const n = fbm(u, v, 4, 5), w = fbm(u + n * 0.4, v + n * 0.3, 5, 4), cr = smooth(0.42, 0.62, w), c = mix(mix(hex('#ffcf4a'), hex('#ff5a10'), smooth(0.25, 0.45, w)), hex('#3a0d08'), cr); return { h: cr, r: c[0], g: c[1], b: c[2], k: 0.5 + cr * 0.4 }; }, bump: 3 },
  atap: { f: (u, v) => { const y = v * 10, j = Math.floor(y), x = u * 10 + (j % 2) * 0.5, fx = x % 1, fy = y - j, d = Math.hypot((fx - 0.5) * 1.1, fy - 0.2), g = smooth(0.62, 0.5, d), n = tab[Math.floor(x) * 7 + j * 3 + 9], c = mix(hex('#2c3a5c'), hex('#465680'), n * g); return { h: g * (1 - fy), r: c[0] * (0.5 + g * 0.5), g: c[1] * (0.5 + g * 0.5), b: c[2] * (0.5 + g * 0.5), k: 0.7 }; }, bump: 4 },
};

const cache = new Map<string, { map: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture }>();
export function tex(kind: TexKind) {
  const full = gfx.mode !== 'ringan', key = kind + full, hit = cache.get(key);
  if (hit) return hit;
  const { f, bump } = KINDS[kind], col = new Uint8ClampedArray(S * S * 4), H = new Float32Array(S * S), rgh = new Uint8Array(S * S * 4);
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const p = f(x / S, y / S); H[i] = p.h;
    col[i * 4] = p.r; col[i * 4 + 1] = p.g; col[i * 4 + 2] = p.b; col[i * 4 + 3] = 255;
    rgh[i * 4 + 1] = clamp(p.k) * 255; rgh[i * 4 + 3] = 255;
  }
  const mk = (d: Uint8Array | Uint8ClampedArray, srgb: boolean) => {
    const t = new THREE.DataTexture(new Uint8Array(d.buffer as ArrayBuffer), S, S, THREE.RGBAFormat);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = full ? 8 : 2; t.needsUpdate = true;
    return t;
  };
  const out: { map: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture } = { map: mk(col, true) };
  if (full) {
    const nm = new Uint8Array(S * S * 4);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (H[y * S + ((x + S - 1) % S)] - H[y * S + ((x + 1) % S)]) * bump, dy = (H[((y + S - 1) % S) * S + x] - H[((y + 1) % S) * S + x]) * bump, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
      nm[i] = (dx / l * 0.5 + 0.5) * 255; nm[i + 1] = (dy / l * 0.5 + 0.5) * 255; nm[i + 2] = (1 / l * 0.5 + 0.5) * 255; nm[i + 3] = 255;
    }
    out.normalMap = mk(nm, false); out.roughnessMap = mk(rgh, false);
  }
  cache.set(key, out);
  return out;
}

/** Kaca patri gotik: lambang di tengah, warna mengikuti palet. */
export function stainedGlass(pal: string[]): THREE.Texture {
  const key = 'kaca' + pal.join(), hit = cache.get(key); if (hit) return hit.map;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d')!;
  let s = pal.join().length * 733 + 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = pal[0]; x.fillRect(0, 0, 256, 512);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) {
    const a = i * 32, b = j * 32; x.fillStyle = pal[Math.floor(r() * pal.length)]; x.globalAlpha = 0.6 + r() * 0.4;
    x.beginPath(); x.moveTo(a + 16, b - 6); x.lineTo(a + 38, b + 16); x.lineTo(a + 16, b + 38); x.lineTo(a - 6, b + 16); x.fill();
  }
  x.globalAlpha = 1; x.lineWidth = 3; x.strokeStyle = '#1d1712';
  for (let j = -8; j < 24; j++) { x.beginPath(); x.moveTo(0, j * 32); x.lineTo(256, j * 32 + 256); x.moveTo(256, j * 32); x.lineTo(0, j * 32 + 256); x.stroke(); }
  const rose = (cy: number, R: number) => { for (let k = 0; k < 8; k++) { x.save(); x.translate(128, cy); x.rotate(k * Math.PI / 4); x.fillStyle = pal[k % pal.length]; x.beginPath(); x.ellipse(0, -R * 0.55, R * 0.2, R * 0.45, 0, 0, 7); x.fill(); x.stroke(); x.restore(); } x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(128, cy, R * 0.22, 0, 7); x.fill(); x.stroke(); x.lineWidth = 6; x.beginPath(); x.arc(128, cy, R, 0, 7); x.stroke(); x.lineWidth = 3; };
  rose(150, 92); rose(360, 60);
  x.lineWidth = 8; x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 512); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; cache.set(key, { map: t });
  return t;
}
/** Lingkaran rune untuk segel, mantra, dan altar. */
export function runeCircle(): THREE.Texture {
  const hit = cache.get('rune'); if (hit) return hit.map;
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; x.translate(256, 256); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round';
  const ring = (r: number, w: number) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); };
  ring(246, 6); ring(232, 2); ring(186, 4); ring(98, 4); ring(88, 2);
  x.lineWidth = 3; for (const o of [0, Math.PI / 4]) { x.beginPath(); for (let i = 0; i < 4; i++) { const a = o + i * Math.PI / 2; x.lineTo(Math.cos(a) * 186, Math.sin(a) * 186); } x.closePath(); x.stroke(); }
  let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 24; i++) { x.save(); x.rotate(i * Math.PI / 12); x.translate(0, -209); x.lineWidth = 4; x.beginPath(); x.moveTo(0, -13); x.lineTo(0, 13); const a = r() * 20 - 13, b = r() * 14 - 4; x.moveTo(0, a); x.lineTo(9, a + b); if (r() > 0.4) x.lineTo(r() > 0.5 ? 0 : -9, a + b + 8); x.stroke(); x.restore(); }
  for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.beginPath(); x.moveTo(0, -84); x.lineTo(i % 2 ? 8 : 14, -20); x.lineTo(0, 0); x.lineTo(i % 2 ? -8 : -14, -20); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); cache.set('rune', { map: t }); return t;
}
