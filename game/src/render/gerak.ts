import type * as THREE from 'three';
import { lerp, sstep } from './sculpt.ts';
import { BN } from './tubuh.ts';

export interface RigState { speed: number; down: boolean; cast: number; swing: number; wind: number; hurt: number; dash: number; win?: boolean; /** Tongkat di tangan (tempur atau sedang menggambar mantra). */ siaga?: boolean; /** Sisa detik melambaikan tangan. */ lambai?: number }
export interface Gerak { run: number; dn: number; ck: number; S: number; ph: number; langkah(dt: number, t: number, st: RigState): void }
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Gerak tubuh dari rumus: diam, lari, rapal, dash, pingsan. Dipakai rangka buatan (wizard.ts) dan disalurkan ke rangka Mixamo (model.ts). */
export function gerakan(B: THREE.Bone[], o: { sword: boolean; staff: boolean; kaki: number; lengan: number }): Gerak {
  const { sword, staff, kaki, lengan } = o, bas = B.map(b => b.position.clone()); let ph = 0, run = 0, dn = 0, ck = 0, wk = 0;
  const g: Gerak = { run: 0, dn: 0, ck: 0, S: 0, ph: 0, langkah: (dt, t, st) => {
    const sp = st.speed;
    run = damp(run, Math.min(1, sp / 3.4), 11, dt); ph += dt * (4.4 + sp * 1.22); dn = damp(dn, st.down ? 1 : 0, 7, dt); ck = damp(ck, st.cast > 0 ? 1 : 0, 20, dt); wk = damp(wk, st.wind, 14, dt);
    const S = Math.sin(ph), br = Math.sin(t * 1.9), i = 1 - run, b = (n: number) => B[n].rotation;
    // panggul & badan
    const bob = Math.abs(Math.cos(ph)); B[BN.hip].position.y = bas[BN.hip].y + (bob * 13 - 9) * run - i * (1.2 + br * 0.8) - (st.dash > 0 ? 14 : 0);
    b(BN.hip).set(0.13 * run + (st.dash > 0 ? 0.3 : 0), S * 0.16 * run, S * 0.035 * run + i * 0.012); b(BN.waist).set(0.05 * run - st.hurt * 0.22 + br * 0.008 * i, -S * 0.16 * run, -i * 0.012);
    b(BN.chest).set(0.05 * run - st.hurt * 0.18 + br * 0.014 * i, -S * 0.17 * run + ck * 0.1 - wk * 0.42 + st.swing * 0.6, -S * 0.02 * run);
    b(BN.neck).set(-0.1 * run, S * 0.08 * run, 0); b(BN.head).set(-0.1 * run + st.hurt * 0.2 + Math.sin(t * 0.9) * 0.018, S * 0.06 * run + Math.sin(t * 0.47) * 0.13 * i, Math.sin(t * 0.63) * 0.02 * i);
    // kaki: ayun depan menekuk, tumpuan lurus
    for (const [L, p, sd] of [[BN.legL, ph, 1], [BN.legR, ph + Math.PI, -1]] as const) {
      const a = Math.sin(p), sw = Math.max(0, -Math.cos(p + 0.25)); b(L).set((a * 0.78 - 0.16 - sw * 0.1) * run - i * 0.02 * sd, 0, i * kaki * sd - 0.03 * sd * run); b(L + 1).set((0.16 + 1.42 * sw * sw) * run + i * 0.03, 0, -i * 0.012 * sd); b(L + 2).set((0.34 * Math.max(0, a) - 0.2 * Math.max(0, -a) + sw * 0.35) * run, sd * (kaki > 0.05 ? 0.38 : 0.16) * i, -i * (kaki - 0.025) * sd);
    }
    // lengan kiri bebas
    b(BN.armL).set(S * -0.72 * run + br * 0.012 + (ck - wk) * 0.12, 0, lengan * i + (0.02 + Math.max(0, lengan) * 0.5) * run + ck * 0.12); b(BN.foreL).set(-0.1 * i - (0.95 + S * -0.25) * run - ck * 0.25, 0, Math.max(0, lengan) * 0.5 * i); b(BN.handL).set(-0.1, 0.1, 0.06);
    // lengan kanan membawa tongkat
    const c = st.cast > 0 ? st.cast : 0, fw = c > 0 ? sstep(0.15, 0.6, 1 - c) : 0, up = ck * (1 - fw), A = b(BN.armR), F = b(BN.foreR), D = b(BN.handR), T = b(BN.wand);
    if (sword) { A.set(-0.35 - wk * 2.2 + st.swing * 1.5 + S * 0.3 * run, 0, 0.2 + wk * 0.3); F.set(-0.8 + wk * 0.3, 0, 0); D.set(0, 0, 0); T.set(0.25 - wk * 0.9 + st.swing * 0.9, 0, 0); }
    else if (staff) { A.set(-0.42 + S * 0.16 * run - up * 1.0 - ck * 0.5 - wk * 1.3, 0, -0.3 * i - 0.1); F.set(-1.12 + ck * 0.45 + wk * 0.4, 0, 0); D.set(0, 0, 0); T.set(-Math.PI / 2 - A.x - F.x - b(BN.chest).x - b(BN.waist).x - b(BN.hip).x + ck * (0.35 + fw * 0.5) + run * 0.25, 0, 0); }
    else { A.set(lerp(0.06 + S * 0.5 * run, -1.35, ck) - up * 0.95 - wk * 1.9 + br * 0.012, 0, lerp(-(0.12 + Math.max(0, lengan) * 0.55) * i - 0.05 * run, 0.12, ck) - up * 0.25); F.set(lerp(-0.14 * i - 0.9 * run, -0.12, ck) - up * 0.75, 0, 0); D.set(0.1 * ck, -0.12 * i, -0.05 * i); T.set(lerp(lerp(1.0, 0.55, run), 1.05 + fw * 0.35, ck) - up * 0.9, lerp(-0.42 * i - 0.15 * run, 0, ck), 0); }
    if (st.win) { A.set(-2.7 + Math.sin(t * 6) * 0.1, 0, -0.25); F.set(-0.3, 0, 0); T.set(0.9, 0, 0); b(BN.armL).set(-2.3, 0, 0.35); b(BN.foreL).set(-0.7, 0, 0); B[BN.hip].position.y += Math.abs(Math.sin(t * 5)) * 22; }
    if (st.lambai) { const k = Math.min(1, st.lambai * 3), L = b(BN.armL), D2 = b(BN.foreL); L.set(lerp(L.x, -2.75, k), 0, lerp(L.z, 0.4, k)); D2.set(lerp(D2.x, -0.3, k), 0, k * (0.1 + Math.sin(t * 11) * 0.42)); }
    // pingsan: rebah ke belakang
    B[0].rotation.x = -dn * 1.42; B[0].position.set(0, dn * 34, dn * 170); if (dn > 0.01) { b(BN.armL).z = lerp(b(BN.armL).z, 0.7, dn); A.z = lerp(A.z, -0.7, dn); }
    b(BN.gem).z = t * 1.1;
    b(BN.hair1).set(-run * 0.42 + Math.sin(t * 2.2) * 0.025 + S * 0.05 * run, 0, Math.sin(ph + 0.6) * 0.09 * run); b(BN.hair2).set(-run * 0.36 + Math.sin(t * 2.2 - 0.8) * 0.04, 0, Math.sin(ph) * 0.12 * run); b(BN.hair3).set(-run * 0.28 + Math.sin(t * 2.2 - 1.6) * 0.05, 0, Math.sin(ph - 0.6) * 0.14 * run);
    g.run = run; g.dn = dn; g.ck = ck; g.S = S; g.ph = ph;
  } };
  return g;
}
