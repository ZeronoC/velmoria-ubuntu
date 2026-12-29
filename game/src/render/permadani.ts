import * as THREE from 'three';
import { HOUSES, type HouseId } from '../../shared/data.ts';
import { HOUSE_ICON } from '../icons.ts';
import { gfx, rng, shade } from './kit.ts';

/**
 * Permadani dengan tata letak karpet Persia: medali di tengah, bidang bersulur, bingkai utama yang diapit garis pengaman,
 * dan "abrash" (pita warna yang sedikit belang karena benang dicelup bertahap).
 */
type X = CanvasRenderingContext2D;
const KREM = '#ead9b4';
function kanvas(w: number, h: number): [HTMLCanvasElement, X] { const k = gfx.mode === 'tinggi' ? 1 : gfx.mode === 'sedang' ? 0.75 : 0.5, c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const x = c.getContext('2d')!; x.scale(k, k); return [c, x]; }
function jadi(c: HTMLCanvasElement, ulang = false) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = gfx.mode === 'ringan' ? 2 : 8; if (ulang) t.wrapT = THREE.RepeatWrapping; return t; }
function anyam(x: X, w: number, h: number, seed: number) {
  const r = rng(seed); for (let y = 0; y < h;) { const t = 14 + r() * 60; x.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * 0.1})` : `rgba(255,240,210,${r() * 0.07})`; x.fillRect(0, y, w, t); y += t; }
  x.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 0; y < h; y += 4) x.fillRect(0, y, w, 1.6); x.fillStyle = 'rgba(255,245,220,.05)'; for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1.4, h);
}
/** Palmet: bunga kipas berkelopak lima, motif bingkai klasik. */
function palmet(x: X, s: number, a: string, b: string) {
  for (let i = -2; i <= 2; i++) { x.save(); x.rotate(i * 0.46); x.fillStyle = i % 2 ? b : a; x.beginPath(); x.moveTo(0, s * 0.3); x.quadraticCurveTo(s * 0.32, -s * 0.36, 0, -s * (i ? 0.86 : 1)); x.quadraticCurveTo(-s * 0.32, -s * 0.36, 0, s * 0.3); x.fill(); x.restore(); }
  x.fillStyle = b; x.beginPath(); x.arc(0, s * 0.3, s * 0.2, 0, 7); x.fill();
}
/** Setangkai bunga kecil pengisi bidang. */
function tangkai(x: X, s: number, a: string, b: string) {
  x.strokeStyle = b; x.lineWidth = s * 0.12; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, s); x.quadraticCurveTo(s * 0.3, s * 0.3, 0, -s * 0.2); x.stroke();
  for (const k of [1, -1]) { x.fillStyle = b; x.beginPath(); x.ellipse(k * s * 0.4, s * 0.42, s * 0.34, s * 0.13, -k * 0.6, 0, 7); x.fill(); }
  x.fillStyle = a; for (let i = 0; i < 5; i++) { const q = i * 1.2566 - 1.57; x.beginPath(); x.arc(Math.cos(q) * s * 0.26, -s * 0.4 + Math.sin(q) * s * 0.26, s * 0.2, 0, 7); x.fill(); } x.fillStyle = b; x.beginPath(); x.arc(0, -s * 0.4, s * 0.13, 0, 7); x.fill();
}
const lambang = (x: X, h: HouseId, s: number, c: string) => { x.save(); x.scale(s / 64, s / 64); x.translate(-32, -32); x.fillStyle = c; x.fill(new Path2D(HOUSE_ICON[h])); x.restore(); };

export function permadaniBulat(h: HouseId): THREE.Texture {
  const [c, x] = kanvas(1024, 1024), H = HOUSES[h], M = shade(H.warnaUtama, -0.2), D = shade(H.warnaUtama, -0.5), G = shade(H.warnaUtama, -0.72), A = H.warnaAksen, L = shade(H.warnaUtama, 0.12); x.translate(512, 512);
  const cakram = (r: number, k: string) => { x.fillStyle = k; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }, putar = (n: number, r: number, f: (i: number) => void) => { for (let i = 0; i < n; i++) { x.save(); x.rotate((i / n) * Math.PI * 2); x.translate(0, -r); f(i); x.restore(); } };
  cakram(512, KREM); putar(180, 508, () => { x.fillStyle = 'rgba(60,40,20,.4)'; x.fillRect(-1.2, -4, 2.4, 9); }); cakram(498, G); putar(72, 487, i => { x.fillStyle = i % 2 ? A : KREM; x.beginPath(); x.arc(0, 0, 4.6, 0, 7); x.fill(); }); cakram(476, A); cakram(470, D);
  // bingkai utama: sulur berombak dengan palmet berselang-seling
  x.strokeStyle = KREM; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 480; i++) { const a = (i / 480) * Math.PI * 2, r = 430 + Math.sin(a * 14) * 17; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } x.stroke();
  putar(28, 430, i => { x.translate(0, i % 2 ? 13 : -13); if (i % 2) x.rotate(Math.PI); palmet(x, 27, i % 2 ? A : KREM, i % 2 ? KREM : L); }); putar(28, 430, () => { x.rotate(0.112); x.fillStyle = L; x.beginPath(); x.ellipse(24, 0, 9, 4.5, 0.9, 0, 7); x.fill(); });
  cakram(390, A); cakram(384, G); putar(60, 375, i => { x.rotate(Math.PI / 4); x.fillStyle = i % 2 ? KREM : A; x.fillRect(-4, -4, 8, 8); }); cakram(366, A); cakram(361, M);
  // bidang: bunga tersusun selang-seling
  for (let k = 0; k < 6; k++) putar(14 + k * 5, 172 + k * 34, i => { if ((i + k) % 2) return; tangkai(x, 13, k % 2 ? KREM : A, D); });
  // empat kartus lambang, bagian atasnya menghadap ke tengah
  for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2); x.translate(0, 268); const lobus = (s: number) => { x.beginPath(); for (let q = 0; q <= 64; q++) { const a = (q / 64) * Math.PI * 2, r = s * (1 + 0.09 * Math.abs(Math.sin(a * 4))); x.lineTo(Math.sin(a) * r, -Math.cos(a) * r * 1.06); } x.fill(); }; x.fillStyle = A; lobus(76); x.fillStyle = G; lobus(70); x.strokeStyle = KREM; x.lineWidth = 2.4; x.beginPath(); x.arc(0, 0, 61, 0, 7); x.stroke(); lambang(x, h, 92, A); x.restore(); }
  // medali
  for (const [r, k, n] of [[152, A, 16], [145, D, 16], [112, KREM, 12], [107, M, 12]] as const) { x.fillStyle = k; x.beginPath(); for (let q = 0; q <= 192; q++) { const a = (q / 192) * Math.PI * 2, s = r * (0.9 + 0.1 * Math.abs(Math.cos(a * n / 2))); x.lineTo(Math.sin(a) * s, -Math.cos(a) * s); } x.fill(); } putar(12, 78, i => palmet(x, 26, i % 2 ? A : KREM, D)); cakram(34, A); cakram(29, G);
  x.save(); x.beginPath(); x.arc(0, 0, 512, 0, 7); x.clip(); x.translate(-512, -512); anyam(x, 1024, 1024, 31); x.restore(); return jadi(c);
}

export function permadaniLajur(dasar: string, aksen: string): THREE.Texture {
  const [c, x] = kanvas(512, 1024), M = shade(dasar, -0.16), D = shade(dasar, -0.5), G = shade(dasar, -0.7), L = shade(dasar, 0.16);
  x.fillStyle = G; x.fillRect(0, 0, 512, 1024); x.fillStyle = D; x.fillRect(22, 0, 468, 1024); x.fillStyle = aksen; for (const u of [14, 88]) for (const s of [u, 512 - u - 5]) x.fillRect(s, 0, 5, 1024); x.fillStyle = M; x.fillRect(93, 0, 326, 1024);
  for (const s of [0, 1]) { x.save(); if (s) { x.translate(512, 0); x.scale(-1, 1); } x.strokeStyle = KREM; x.lineWidth = 3.4; x.beginPath(); for (let y = 0; y <= 1024; y += 8) x.lineTo(54 + Math.sin((y / 1024) * Math.PI * 16) * 12, y); x.stroke(); for (let i = 0; i < 16; i++) { x.save(); x.translate(54 + (i % 2 ? 9 : -9), 32 + i * 64); x.rotate(i % 2 ? -Math.PI / 2 : Math.PI / 2); palmet(x, 21, i % 2 ? aksen : KREM, i % 2 ? KREM : L); x.restore(); } for (let i = 0; i < 64; i++) { x.fillStyle = i % 2 ? aksen : KREM; x.beginPath(); x.arc(7, 8 + i * 16, 3, 0, 7); x.fill(); } x.restore(); }
  for (const y of [256, 768]) { // medali belah ketupat berundak
    const undak = (w: number, h: number, n: number, k: string) => { x.fillStyle = k; for (let i = 0; i < n; i++) { const a = (i + 1) / n, b = 1 - i / n; x.fillRect(256 - w * a, y - h * b, w * a * 2, h * b * 2); } }; undak(142, 206, 13, aksen); undak(135, 197, 13, G); undak(104, 152, 11, KREM); undak(99, 146, 11, L); undak(62, 92, 8, G);
    for (let i = 0; i < 8; i++) { x.save(); x.translate(256, y); x.rotate(i * Math.PI / 4); x.translate(0, -40); palmet(x, i % 2 ? 17 : 24, i % 2 ? aksen : KREM, D); x.restore(); } x.fillStyle = aksen; x.beginPath(); x.arc(256, y, 13, 0, 7); x.fill();
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.save(); x.translate(256 + a * 118, y + b * 196); tangkai(x, 23, KREM, D); x.restore(); x.save(); x.translate(256 + a * 128, y + b * 122); tangkai(x, 15, aksen, D); x.restore(); } }
  for (const y of [0, 512, 1024]) { x.save(); x.translate(256, y); for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.translate(0, -20); palmet(x, 17, i % 2 ? aksen : KREM, D); x.restore(); } x.restore(); }
  anyam(x, 512, 1024, 47); return jadi(c, true);
}
