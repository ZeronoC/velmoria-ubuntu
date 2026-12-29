import { POT } from './potongan.ts';
import type { Ctx } from './paint.ts';

/** Potongan gambar konsep yang dipakai sebagai kain (dibuat tools/tekstur.mjs). */
const IMG = new Map<string, HTMLImageElement>(), wait = new Map<string, Promise<void>>();
export function loadArt(names: string[] = Object.keys(POT)): Promise<unknown> {
  return Promise.all(names.map(n => { let p = wait.get(n); if (!p) { p = new Promise(r => { const i = new Image(); i.onload = () => { IMG.set(n, i); r(); }; i.onerror = () => { wait.delete(n); r(); }; i.src = `/tex/${n}.webp`; }); wait.set(n, p); } return p; }));
}
/** Teruskan satu kolom tepi potongan ke samping (sisi jubah yang tidak terlihat di gambar tampak belakang). u = -1..1 letak kolomnya. */
export function juntai(c: Ctx, id: string, u: number, x: number, w: number, h: number, lewati?: [number, number]): boolean {
  const [n, k] = id.split('.'), im = IMG.get(n), r = POT[n]?.[k]; if (!im || !r) return false;
  const X = r[0] + (0.5 + u / 2) * r[2] - 2, Y = r[1] + 0.5, D = r[3] - 1, [a, b] = lewati ?? [0, 0], m = (a + b) / 2;
  c.save(); c.imageSmoothingQuality = 'high'; if (!lewati) c.drawImage(im, X, Y, 4, D, x, 0, w, h); else { c.drawImage(im, X, Y, 4, D * a, x, 0, w, h * m + 0.5); c.drawImage(im, X, Y + D * b, 4, D * (1 - b), x, h * m, w, h * (1 - m)); } c.restore(); return true;
}
/** Satu kolom potongan (u = 0..1) dilembutkan ke bawah lalu direntang mendatar menutupi persegi lokal. */
export function kolom(c: Ctx, id: string, u: number, x: number, y: number, w: number, h: number, a: number) {
  const [n, k] = id.split('.'), im = IMG.get(n), r = POT[n]?.[k]; if (!im || !r) return; const t = document.createElement('canvas'); t.width = 1; t.height = 14; const q = t.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(im, r[0] + r[2] * u - 2, r[1] + 0.5, 4, r[3] - 1, 0, 0, 1, 14);
  c.save(); c.globalAlpha *= a; c.imageSmoothingEnabled = true; c.drawImage(t, 0, 0, 1, 14, x, y, w, h); c.restore();
}
/** Tempel potongan 'nama.bagian' ke persegi lokal. */
export function stamp(c: Ctx, id: string, x: number, y: number, w: number, h: number, a = 1): boolean {
  const [n, k] = id.split('.'), im = IMG.get(n), r = POT[n]?.[k]; if (!im || !r) return false;
  c.save(); c.globalAlpha *= a; c.imageSmoothingQuality = 'high'; c.drawImage(im, r[0] + 0.5, r[1] + 0.5, r[2] - 1, r[3] - 1, x, y, w, h); c.restore(); return true;
}
