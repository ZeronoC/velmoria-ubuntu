/**
 * Pengenal gestur satu-tarikan, turunan $1 Unistroke Recognizer.
 * Beda dari $1 asli: rotasi hanya ditoleransi ±18° dan skala seragam, supaya
 * "garis ke atas" dan "garis ke kanan" bisa jadi dua mantra berbeda.
 */
export type Pt = [number, number];
export const N_POINTS = 40;

export function pathLength(p: Pt[]): number {
  let l = 0;
  for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return l;
}

function resample(src: Pt[], n: number): Pt[] {
  const total = pathLength(src);
  if (total === 0) return Array.from({ length: n }, () => [src[0][0], src[0][1]] as Pt);
  const step = total / (n - 1);
  const out: Pt[] = [[src[0][0], src[0][1]]];
  let acc = 0, prev = src[0], i = 1;
  while (i < src.length && out.length < n) {
    const cur = src[i];
    const d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
    if (d > 0 && acc + d >= step) {
      const t = (step - acc) / d;
      const q: Pt = [prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])];
      out.push(q); prev = q; acc = 0;
    } else { acc += d; prev = cur; i++; }
  }
  const last = src[src.length - 1];
  while (out.length < n) out.push([last[0], last[1]]);
  return out;
}

export function normalize(src: Pt[]): Pt[] {
  const p = resample(src, N_POINTS);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, cx = 0, cy = 0;
  for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); cx += x; cy += y; }
  const s = Math.max(x1 - x0, y1 - y0) || 1;
  cx /= p.length; cy /= p.length;
  return p.map(([x, y]) => [(x - cx) / s, (y - cy) / s] as Pt);
}

function distAt(a: Pt[], b: Pt[], ang: number): number {
  const c = Math.cos(ang), s = Math.sin(ang);
  let d = 0;
  for (let i = 0; i < a.length; i++) d += Math.hypot(a[i][0] * c - a[i][1] * s - b[i][0], a[i][0] * s + a[i][1] * c - b[i][1]);
  return d / a.length;
}

const MAX_ANG = (18 * Math.PI) / 180;
const PHI = (Math.sqrt(5) - 1) / 2;

/** Kemiripan 0..1 dari dua pola yang sudah dinormalisasi. */
export function similarity(a: Pt[], b: Pt[]): number {
  let lo = -MAX_ANG, hi = MAX_ANG;
  let x1 = PHI * lo + (1 - PHI) * hi, x2 = (1 - PHI) * lo + PHI * hi;
  let f1 = distAt(a, b, x1), f2 = distAt(a, b, x2);
  while (hi - lo > 0.03) {
    if (f1 < f2) { hi = x2; x2 = x1; f2 = f1; x1 = PHI * lo + (1 - PHI) * hi; f1 = distAt(a, b, x1); }
    else { lo = x1; x1 = x2; f1 = f2; x2 = (1 - PHI) * lo + PHI * hi; f2 = distAt(a, b, x2); }
  }
  return Math.max(0, 1 - Math.min(f1, f2) / 0.5);
}

export const bestScore = (norm: Pt[], samples: Pt[][]) => samples.reduce((m, s) => Math.max(m, similarity(norm, s)), 0);

export function recognize(raw: Pt[], templates: Record<string, Pt[][]>): { spell: string; score: number } | null {
  const n = normalize(raw);
  let best: { spell: string; score: number } | null = null;
  for (const [spell, samples] of Object.entries(templates)) {
    const score = bestScore(n, samples);
    if (!best || score > best.score) best = { spell, score };
  }
  return best;
}

export type Tolerance = 'santai' | 'normal' | 'ketat';
export const TOLERANCE: Record<Tolerance, number> = { santai: 0.7, normal: 0.77, ketat: 0.84 };
export const PERFECT_SCORE = 0.9;
export const PERFECT_MS = 1100;
export const CONFLICT_SCORE = 0.8;
export const CALIB_SCORE = 0.76;

/** Pola bawaan Lumen Bolt: huruf V. */
export const LUMEN_TEMPLATE: Pt[][] = [normalize([[0, 0], [0.5, 1], [1, 0]])];

export function validStroke(raw: unknown): raw is Pt[] {
  return Array.isArray(raw) && raw.length >= 2 && raw.length <= 96 &&
    raw.every(p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])) &&
    pathLength(raw as Pt[]) > 0;
}

/** Cek 3 sampel kalibrasi: konsisten satu sama lain & tidak bentrok dengan mantra lain. */
export function checkBinding(samples: Pt[][], others: Record<string, Pt[][]>): { ok: true } | { ok: false; reason: 'beda' | 'bentrok'; with?: string } {
  for (let i = 0; i < samples.length; i++)
    for (let j = i + 1; j < samples.length; j++)
      if (similarity(samples[i], samples[j]) < CALIB_SCORE) return { ok: false, reason: 'beda' };
  for (const [spell, tpl] of Object.entries(others))
    if (samples.some(s => bestScore(s, tpl) > CONFLICT_SCORE)) return { ok: false, reason: 'bentrok', with: spell };
  return { ok: true };
}
