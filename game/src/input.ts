import type { Pt } from '../shared/gesture.ts';
import { S } from './store.ts';

export interface InputHooks {
  strokeStart(x: number, y: number): void; strokeMove(p: Pt[]): void; strokeEnd(p: Pt[], ms: number): void;
  look(dx: number, dy: number): void; zoom(d: number): void; key(k: string): void; tap(x: number, y: number): void;
}
/** Pointer Events: tiap jari punya peran sendiri (analog, gestur, kamera), jadi bisa dipakai bersamaan. */
export class Input {
  move = { x: 0, y: 0 }; keys = new Set<string>(); on = false; hooks: InputHooks; el: HTMLElement; stick: HTMLElement; knob: HTMLElement; pad: HTMLElement;
  private role = new Map<number, 'stick' | 'pad' | 'cam'>(); private pts: Pt[] = []; private t0 = 0; private cam: { x: number; y: number; sx: number; sy: number; t: number } | null = null; private base = { x: 0, y: 0 }; private joy = { x: 0, y: 0 };

  constructor(el: HTMLElement, h: InputHooks) {
    this.el = el; this.hooks = h; this.stick = document.getElementById('analog')!; this.knob = this.stick.firstElementChild as HTMLElement; this.pad = document.getElementById('pad')!;
    el.addEventListener('pointerdown', e => this.down(e)); el.addEventListener('pointermove', e => this.moveE(e));
    for (const t of ['pointerup', 'pointercancel'] as const) el.addEventListener(t, e => this.up(e));
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => { e.preventDefault(); if (this.on) h.zoom(Math.sign(e.deltaY) * 0.7); }, { passive: false });
    addEventListener('keydown', e => { if ((e.target as HTMLElement).closest?.('input,select,textarea')) return; const k = e.code; if (!e.repeat) h.key(k); if (this.on) { this.keys.add(k); if (/^(Arrow|Space|Tab|Enter|NumpadEnter)/.test(k)) e.preventDefault(); } });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.reset());
  }
  reset() { this.keys.clear(); this.role.clear(); this.pts = []; this.cam = null; this.joy = { x: 0, y: 0 }; this.stick.classList.remove('aktif'); this.knob.style.transform = ''; }
  enable(b: boolean) { if (this.on && !b) { if (this.pts.length) this.hooks.strokeEnd([], 0); this.reset(); } this.on = b; }
  private zone(e: PointerEvent): 'stick' | 'pad' | 'cam' {
    if (S.world?.tonton) return 'cam'; if (e.pointerType !== 'touch') return e.button === 2 || e.button === 1 ? 'cam' : 'pad';
    const r = this.pad.getBoundingClientRect(), m = 14; if (e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m) return 'pad';
    const x = S.set.kidal ? innerWidth - e.clientX : e.clientX; return x < innerWidth * 0.42 && e.clientY > innerHeight * 0.36 ? 'stick' : 'cam';
  }
  private down(e: PointerEvent) {
    if (!this.on) return; if (e.pointerType === 'touch' && !S.touch) { S.touch = true; document.body.classList.add('sentuh'); }
    (document.activeElement as HTMLElement)?.blur?.(); const z = this.zone(e); if ([...this.role.values()].includes(z)) return;
    try { this.el.setPointerCapture(e.pointerId); } catch { /* pointer sintetis */ } this.role.set(e.pointerId, z);
    if (z === 'stick') { this.base = { x: e.clientX, y: e.clientY }; this.stick.style.left = e.clientX + 'px'; this.stick.style.top = e.clientY + 'px'; this.stick.classList.add('aktif'); }
    else if (z === 'cam') this.cam = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() };
    else { this.pts = [[e.clientX, e.clientY]]; this.t0 = performance.now(); this.hooks.strokeStart(e.clientX, e.clientY); }
  }
  private moveE(e: PointerEvent) {
    const z = this.role.get(e.pointerId); if (!z) return;
    if (z === 'stick') { let dx = e.clientX - this.base.x, dy = e.clientY - this.base.y; const d = Math.hypot(dx, dy), R = 52; if (d > R) { dx *= R / d; dy *= R / d; } this.knob.style.transform = `translate(${dx}px,${dy}px)`; const k = d < 7 ? 0 : 1; this.joy = { x: (dx / R) * k, y: (-dy / R) * k }; }
    else if (z === 'cam' && this.cam) { this.hooks.look(e.clientX - this.cam.x, e.clientY - this.cam.y); this.cam.x = e.clientX; this.cam.y = e.clientY; }
    else if (z === 'pad') { for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const l = this.pts[this.pts.length - 1]; if (Math.hypot(c.clientX - l[0], c.clientY - l[1]) > 2.5) this.pts.push([c.clientX, c.clientY]); } this.hooks.strokeMove(this.pts); }
  }
  private up(e: PointerEvent) {
    const z = this.role.get(e.pointerId); if (!z) return; this.role.delete(e.pointerId);
    if (z === 'stick') { this.joy = { x: 0, y: 0 }; this.stick.classList.remove('aktif'); this.stick.style.left = this.stick.style.top = this.knob.style.transform = ''; }
    else if (z === 'cam') { const c = this.cam; this.cam = null; if (c && performance.now() - c.t < 260 && Math.hypot(c.x - c.sx, c.y - c.sy) < 8) this.hooks.tap(c.x, c.y); }
    else { const p = this.pts, ms = performance.now() - this.t0; this.pts = []; this.hooks.strokeEnd(p, ms); }
  }
  get looking() { return !!this.cam; }
  get drawing() { return this.pts.length > 0; }
  poll() {
    const k = this.keys, h = (a: string, b: string) => (k.has(a) || k.has(b) ? 1 : 0); let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft') + this.joy.x, y = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown') + this.joy.y;
    const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } this.move.x = this.on ? x : 0; this.move.y = this.on ? y : 0; return this.move;
  }
}
/** Kirim paling banyak 90 titik. */
export function thin(p: Pt[]): Pt[] { const n = 90, r = p.length <= n ? p : Array.from({ length: n }, (_, i) => p[Math.round((i / (n - 1)) * (p.length - 1))]); return r.map(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10] as Pt); }
