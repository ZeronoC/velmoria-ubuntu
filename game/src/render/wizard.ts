import * as THREE from 'three';
import { HOUSES, KARAKTER, type Equip, type Look } from '../../shared/data.ts';
import { HOUSE_ICON } from '../icons.ts';
import { uniform } from './baju.ts';
import { BAJU, jubahnya } from './busana.ts';
import { Cape } from './jubah.ts';
import { vesperynCoat } from './pakaian.ts';
import { sepatu } from './sepatu.ts';
import { gerakan, type RigState } from './gerak.ts';
import { gfx, halo } from './kit.ts';
import { modelUntuk, rigModel } from './model.ts';
import { aksesori } from './aksesori.ts';
import { Atlas } from './paint.ts';
import { hair } from './rambut.ts';
import { clamp, lineMat, Sculpt, skinMat, type SkinU, type V3 } from './sculpt.ts';
import { BN, FEMALE, gripAt, head, MALE, skeleton, type Ctx3 } from './tubuh.ts';
import { weapon, weaponInfo } from './tongkat.ts';

export type { RigState };
export interface Rig {
  root: THREE.Group; readonly tip: THREE.Object3D; height: number;
  /** Warna bara yang lepas dari ujung tongkat, atau null kalau tongkatnya tidak dipegang. */
  readonly bara?: string | null;
  update(dt: number, t: number, s: RigState): void;
  flash(on: boolean): void; dispose(): void;
}
export interface WizardOpts { house: string; look: Look; equip: Equip; weapon?: 'sword'; ghost?: string; scale?: number; seed?: number }

/** Gambar konsep: 640 piksel dari telapak sampai pucuk rambut = 1,95 satuan dunia. */
export const PX = 1.95 / 640;
const K = KARAKTER.kustomisasi;
/** Warna KAIN tiap asrama di gambar konsep; lebih redup daripada warna UI-nya. [utama, aksen] */
export const CLOTH: Record<string, [string, string]> = { pyrendor: ['#8a3035', '#c79a55'], vesperyn: ['#24523f', '#b9c3cc'], aetheris: ['#2c4a7a', '#bd8a55'], alderhart: ['#a8691f', '#e0c478'], akademi: ['#33467a', '#c9a35a'], gerhana: ['#3a1436', '#b0643c'] };
/** Warna kulit palet → warna cat supaya hasilnya di layar sama dengan di lembar konsep. */
const KULIT: Record<string, string> = { '#f7d7c4': '#f7d8b6', '#fbe0cf': '#fff0da', '#f2d8cb': '#f5e9df', '#f3ddd5': '#f7f0e8', '#f6d8c6': '#fbe3cd', '#fce5da': '#fff8ee', '#e8be9e': '#f1d5b3', '#fae0ce': '#ffefda', '#f2d4c2': '#f4d9c2', '#e5d5d2': '#ddd3ce' };
/** Cara berdiri menurut lembar konsep: [bukaan kaki, bukaan lengan] (radian, + = ke luar). */
export const TEGAK: Record<string, [number, number]> = { pyrenguard_plate: [0.15, 0.16], shadow_alchemist: [0.02, 0.17], starlight_tunic: [0.03, 0.18], aetheris_runebound: [0.085, -0.06], forest_mantle: [0.1, 0], eclipse_archmage: [0.14, 0.14] };
const FEM_HAIR = new Set(['high_ponytail', 'wavy_bob', 'long_flowing', 'twin_braids']);
/** Postur 0 tegap, 1 ramping; kalau belum dipilih, mengikuti tokoh pemilik gaya rambutnya di lembar konsep. */
export const isSlim = (l: Look) => (l.tubuh === undefined ? FEM_HAIR.has(l.gayaRambut) : l.tubuh === 1);

/** Cetakan tokoh (jala + tekstur) dipakai bersama oleh rig yang berpenampilan sama; tiga cetakan terakhir yang menganggur disimpan. */
interface Cetakan { geo: THREE.BufferGeometry; geoL: THREE.BufferGeometry; tex: THREE.Texture; move: THREE.Vector2; spec: ReturnType<typeof jubahnya>; ref: number }
const CETAK = new Map<string, Cetakan>();
function lepas(m: Cetakan) { m.ref--; let sisa = 3; for (const [k, c] of [...CETAK].reverse()) if (c.ref <= 0 && sisa-- <= 0) { c.geo.dispose(); c.geoL.dispose(); c.tex.dispose(); CETAK.delete(k); } }

export function buildWizard(o: WizardOpts): Rig {
  const jadi = !o.weapon && !o.ghost && modelUntuk(o.house, o.look, o.equip); if (jadi) return rigModel(jadi, o);
  const H = HOUSES[o.house] ?? HOUSES.pyrendor, l = { ...o.look, warnaKulit: KULIT[o.look.warnaKulit] ?? o.look.warnaKulit }, e = o.equip, low = gfx.mode === 'ringan', d = isSlim(l) ? FEMALE : MALE;
  const face = K.bentukMuka.find(f => f.id === l.bentukMuka) ?? K.bentukMuka[0], sword = o.weapon === 'sword', W = weaponInfo(e.tongkat, sword);
  const kunci = JSON.stringify([o.house, l, e, sword, o.seed ?? 1, gfx.mode]), grip = gripAt(d); let cetak = CETAK.get(kunci);
  if (cetak) { CETAK.delete(kunci); CETAK.set(kunci, cetak); } else {
  const s = new Sculpt(); s.detail = low ? 0.58 : gfx.mode === 'sedang' ? 0.78 : 1; const at = new Atlas(low ? 512 : 1024); s.white = at.white;
  const q: Ctx3 = { s, at, d, look: l, equip: e, house: o.house, pri: (CLOTH[o.house] ?? CLOTH.pyrendor)[0], acc: (CLOTH[o.house] ?? CLOTH.pyrendor)[1], glow: H.warnaCahaya, seed: o.seed ?? 1 };
  const { move } = head(q, face, { tua: l.bentukMuka === 'berwibawa' });
  hair(q, (w, h, dn, ox, oy) => at.reg(w, h, dn, ox, oy), { hat: e.topi === 'topi_penyihir_klasik' });
  if (e.pakaian === 'vesperyn_coat') vesperynCoat(q); else if (BAJU[e.pakaian]) BAJU[e.pakaian](q); else uniform(q, HOUSE_ICON[(o.house in HOUSE_ICON ? o.house : 'pyrendor') as keyof typeof HOUSE_ICON]);
  sepatu(q, e.sepatu); aksesori(q);
  weapon(q, e.tongkat, sword, grip); const spec = jubahnya(q), geo = s.build();
  cetak = { geo, geoL: s.garis(geo, low ? 0.52 : 0.1), tex: at.texture(), move, spec, ref: 0 }; CETAK.set(kunci, cetak);
  }
  const { geo, geoL, tex, move, spec } = cetak, m0 = cetak; m0.ref++;

  // ----- Rakit satu mesh bertulang -----
  const root = new THREE.Group(), px = new THREE.Group();
  const u: SkinU = { uBlink: { value: 0 }, uFlash: { value: 0 }, uGlow: { value: gfx.mode === 'tinggi' ? 2.4 : 1.35 }, uMove: { value: move } };
  const B = skeleton(d, grip, [grip[0], grip[1], grip[2] + W.tipY], [[0, 100, -20], [0, 180, -40], [0, 280, -46]]);
  const mat = skinMat(tex, u), mesh = new THREE.SkinnedMesh(geo, mat); px.add(B[0], mesh); px.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(B); mesh.bind(sk); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 340, 0), 470); mesh.castShadow = !low;
  const lm = lineMat(tex), lines = new THREE.SkinnedMesh(geoL, lm); lines.bind(sk, mesh.bindMatrix); lines.boundingSphere = mesh.boundingSphere; px.add(lines);
  const cape = spec ? new Cape(spec, u, low ? 256 : 512, 700 - 268) : null; if (cape) { cape.mesh.castShadow = !low; px.add(cape.mesh); }
  const tip = new THREE.Object3D(); B[BN.gem].add(tip); const gl = halo(W.glow, W.halo, 0.6); tip.add(gl);
  px.scale.setScalar(PX); root.add(px); const sc = (o.scale ?? 1) * (d.fem ? 0.955 : 1); /* di lembar konsep para perempuan sedikit lebih pendek */ root.scale.setScalar(sc);
  if (o.ghost) { const g = new THREE.MeshBasicMaterial({ color: o.ghost, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); mesh.material = g as never; lines.visible = false; mesh.castShadow = false; if (cape) { cape.mesh.material = g; cape.mesh.castShadow = false; } }

  // ----- Gerak -----
  const [kaki, lengan] = TEGAK[e.pakaian] ?? [0.085, d.fem ? 0.1 : -0.08];
  const G = gerakan(B, { sword, staff: W.staff, kaki, lengan }); let blink = 2 + Math.random() * 3; const seed = o.seed ?? Math.random() * 9, inv = new THREE.Matrix4(), cm = new THREE.Matrix4(), v = new THREE.Vector3();
  const pos = (i: number): V3 => { v.setFromMatrixPosition(B[i].matrixWorld).applyMatrix4(inv); return [v.x, v.y, v.z]; };
  const update: Rig['update'] = (dt, tm, st) => {
    const t = tm + seed, sp = st.speed;
    G.langkah(dt, t, st); const { dn, ck } = G;
    gl.material.opacity = 0.5 + 0.12 * Math.sin(t * 5) + ck * 0.3;
    if (cape) {
      root.updateWorldMatrix(true, false); px.updateMatrixWorld(true); inv.copy(px.matrixWorld).invert(); cm.multiplyMatrices(inv, B[BN.chest].matrixWorld);
      const f = d.fem ? 0.82 : 1, caps: number[][] = []; for (const s0 of [0, 3]) { const a = pos(BN.armL + s0), c1 = pos(BN.foreL + s0), h = pos(BN.handL + s0), g = pos(BN.legL + s0), k = pos(BN.shinL + s0), ft = pos(BN.footL + s0); caps.push([...a, ...c1, 21.5 * f], [...c1, ...h, 19 * f], [...g, ...k, 32 * f], [...k, ...ft, 27 * f]); }
      const h = pos(BN.hip), g = pos(BN.chest); caps.push([h[0], h[1], h[2] - 6, g[0], g[1] + 34, g[2] - 8, 45 * f]); cape.update(Math.min(dt, 0.05), t, px.matrixWorld, cm, caps, clamp(sp / 7 + (st.dash > 0 ? 1 : 0), 0, 1.6));
    }
    blink -= dt; if (blink < 0) blink = 2 + Math.random() * 3.5; u.uBlink.value = blink < 0.13 || dn > 0.5 ? 1 : 0;
  };
  return {
    root, tip, height: 1.95 * sc, update, flash: on => { u.uFlash.value = on ? 1 : 0; },
    dispose: () => { root.removeFromParent(); lepas(m0); mat.dispose(); lm.dispose(); sk.dispose(); cape?.dispose(); (gl.material as THREE.Material).dispose(); if (o.ghost) (mesh.material as THREE.Material).dispose(); },
  };
}
