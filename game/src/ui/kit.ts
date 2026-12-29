import { normalize, type Pt } from '../../shared/gesture.ts';
import { sfx } from '../audio.ts';
import { ikon, type NamaIkon } from '../icons.ts';
import { emit } from '../store.ts';

export const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export function el<T extends HTMLElement = HTMLElement>(html: string): T { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; }
/** Pasang klik lewat atribut data-k, sekali untuk seluruh wadah. */
export function clicks(root: HTMLElement, map: Record<string, (v: string, b: HTMLButtonElement) => unknown>) {
  root.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-k]'); if (!b || !root.contains(b) || b.disabled) return; const f = map[b.dataset.k!]; if (f) { sfx('klik'); f(b.dataset.v ?? '', b); } });
  return root;
}
/** Jalankan aksi tombol: kunci tombolnya, tampilkan pesan galat bila gagal. */
export async function busy(b: HTMLButtonElement | null, fn: () => Promise<unknown>, err?: HTMLElement | null) { if (b) b.disabled = true; if (err) err.textContent = ''; try { await fn(); return true; } catch (e) { const m = (e as Error).message; if (err) err.textContent = m; else toast(m, 'buruk'); sfx('goyah'); return false; } finally { if (b) b.disabled = false; } }

const TANDA = { info: 'gulungan', baik: 'cek', buruk: 'peringatan' } as const;
export function toast(t: string, jenis: 'info' | 'baik' | 'buruk' = 'info') { const box = $('#toast'); for (const x of [...box.children]) if (x.textContent === t) x.remove(); const d = el(`<div class="${jenis}">${ikon(TANDA[jenis])}<span>${esc(t)}</span></div>`); box.append(d); while (box.children.length > 3) box.firstElementChild!.remove(); setTimeout(() => d.remove(), 2600 + t.length * 35); }

/** halaman = satu layar penuh berbingkai, kotak = di tengah, sisi = laci kanan (dunia tetap terlihat), bawah = percakapan. */
export type Jenis = 'halaman' | 'kotak' | 'sisi' | 'bawah';
interface Panel { id: string; jenis: Jenis; root: HTMLElement; body: HTMLElement; close(): void; onClose?: () => void }
let cur: Panel | null = null;
export const panel = () => cur;
export function open(id: string, judul: string, html: string, o: { jenis?: Jenis; lebar?: number; ikon?: string; wajib?: boolean; onClose?: () => void } = {}): HTMLElement {
  const old = cur, jenis = o.jenis ?? 'kotak'; cur = null; if (old) { old.root.remove(); old.onClose?.(); }
  const hal = jenis === 'halaman', root = el(`<div class="tirai ${jenis}" data-id="${id}"><section class="lembar" role="dialog" aria-modal="true" aria-label="${esc(judul)}" style="--lebar:${(o.lebar ?? 620) / 18}rem">${hal ? '<i class="bingkai-hal"></i><i class="sisi-hal"></i><i class="sisi-hal balik"></i>' : ''}<header>${hal ? '<i class="gulir"></i>' : o.ikon ?? ''}<h2>${judul}</h2>${hal ? '<i class="gulir balik"></i>' : ''}</header>${o.wajib ? '' : `<button class="tutup" aria-label="Tutup">${ikon('tutup')}<span>Tutup</span></button>`}<div class="isi">${html}</div></section></div>`), body = $('.isi', root);
  const p: Panel = { id, jenis, root, body, onClose: o.onClose, close: () => { if (cur !== p) return; cur = null; root.remove(); document.body.classList.remove('penuh'); sfx('tutup'); emit('panel', null); p.onClose?.(); } };
  $('.tutup', root)?.addEventListener('click', p.close); if (!o.wajib && jenis === 'kotak') root.addEventListener('pointerdown', e => { if (e.target === root) p.close(); });
  cur = p; document.body.classList.toggle('penuh', hal); $('#layar-ui').append(root); sfx('buka'); emit('panel', id); return body;
}
export const closePanel = () => cur?.close();
export const canClose = () => !!cur && !!$('.tutup', cur.root);
/** Tombol plakat. */
export const tbl = (k: string, isi: string, o: { v?: string; utama?: boolean; ikon?: NamaIkon; mati?: boolean; cls?: string } = {}) => `<button class="tbl ${o.utama ? 'utama' : ''} ${o.cls ?? ''}" data-k="${k}"${o.v !== undefined ? ` data-v="${esc(o.v)}"` : ''}${o.mati ? ' disabled' : ''}>${o.ikon ? ikon(o.ikon) : ''}<span>${isi}</span></button>`;
export const nomor = (n: number | string) => `<span class="nomor"><span>${n}</span></span>`;
export const kartu = (gambar: string, judul: string, ket: string, ekor = '') => `<div class="kartu">${gambar}<div><b>${judul}</b><small>${ket}</small></div>${ekor}</div>`;

/** Gambar gestur tersimpan sebagai garis beranimasi dengan titik awal. */
export function gestureSvg(p: Pt[] | undefined, color: string): string {
  if (!p) return ''; const d = 'M' + p.map(([x, y]) => `${(50 + x * 74).toFixed(1)} ${(50 + y * 74).toFixed(1)}`).join('L');
  return `<svg viewBox="0 0 100 100" style="color:${color}" aria-hidden="true"><path class="jejak-dasar" d="${d}"/><path class="jejak" pathLength="1" d="${d}"/><circle cx="${50 + p[0][0] * 74}" cy="${50 + p[0][1] * 74}" r="5.5" fill="#fff3d2"/></svg>`;
}
/** Kanvas menggambar satu tarikan. */
export function strokePad(c: HTMLCanvasElement, color: string, done: (p: Pt[], ms: number) => void, ghost?: () => Pt[] | null) {
  const x = c.getContext('2d')!; let pts: Pt[] = [], t0 = 0, id = -1;
  const size = () => { const r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio); if (c.width !== Math.round(r.width * k)) { c.width = r.width * k; c.height = r.height * k; } x.setTransform(k, 0, 0, k, 0, 0); return r; };
  const draw = () => { const r = size(); x.clearRect(0, 0, r.width, r.height); const g = ghost?.(); if (g && !pts.length) { const s = Math.min(r.width, r.height) * 0.62; x.strokeStyle = '#e9d6a866'; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; x.setLineDash([2, 11]); x.beginPath(); g.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](r.width / 2 + a * s, r.height / 2 + b * s)); x.stroke(); x.setLineDash([]); } drawStroke(x, pts, color, 1); };
  c.onpointerdown = e => { id = e.pointerId; try { c.setPointerCapture(id); } catch { /* sintetis */ } const r = c.getBoundingClientRect(); pts = [[e.clientX - r.left, e.clientY - r.top]]; t0 = performance.now(); draw(); e.stopPropagation(); };
  c.onpointermove = e => { if (e.pointerId !== id) return; const r = c.getBoundingClientRect(); pts.push([e.clientX - r.left, e.clientY - r.top]); draw(); };
  c.onpointerup = c.onpointercancel = e => { if (e.pointerId !== id) return; id = -1; const p = pts, ms = performance.now() - t0; let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); setTimeout(() => { if (id < 0) { pts = []; draw(); } }, 380); if (p.length > 3 && l > 40) done(p, ms); };
  requestAnimationFrame(draw); setTimeout(draw, 60); return { redraw: draw };
}
export function drawStroke(x: CanvasRenderingContext2D, p: Pt[], color: string, a: number) {
  if (p.length < 2) return; x.lineCap = x.lineJoin = 'round'; x.globalAlpha = a; const path = () => { x.beginPath(); x.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) x.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); x.lineTo(...p[p.length - 1]); x.stroke(); };
  x.globalCompositeOperation = 'lighter'; x.strokeStyle = color; x.lineWidth = 17; x.globalAlpha = a * 0.22; path(); x.lineWidth = 9; x.globalAlpha = a * 0.45; path(); x.globalCompositeOperation = 'source-over'; x.strokeStyle = '#fffdf4'; x.lineWidth = 3.4; x.globalAlpha = a; path(); x.globalAlpha = 1;
}
export { normalize };
