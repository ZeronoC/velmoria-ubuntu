import type { MapId } from './maps.ts';

export type AtkKind = 'melee' | 'slam' | 'lunge' | 'shot' | 'fan' | 'rain' | 'line' | 'cross' | 'ring' | 'cone' | 'summon' | 'blink';
export interface Atk {
  k: AtkKind; range: number; wind: number; cd: number; dmg: number;
  r?: number; n?: number; spd?: number; burn?: number; phase?: number; add?: string; clang?: boolean;
}
export interface EnemyDef {
  nama: string; hp: number; speed: number; r: number; xp: number; h: number; keep: number; boss?: boolean; tier: number; atk: Atk[];
}
/** keep = jarak yang ingin dijaga dari pemain. */
export const ENEMIES: Record<string, EnemyDef> = {
  boneka: { nama: 'Boneka Latihan', hp: 99999, speed: 0, r: 0.6, xp: 0, h: 2.2, keep: 0, tier: 0, atk: [] },

  wisp: { nama: 'Wisp Kabut', hp: 42, speed: 2.6, r: 0.5, xp: 14, h: 1.9, keep: 7.5, tier: 1, atk: [{ k: 'shot', range: 11, wind: 0.7, cd: 2.6, dmg: 9, spd: 8.5 }] },
  serigala: { nama: 'Serigala Bayangan', hp: 58, speed: 4.6, r: 0.65, xp: 16, h: 1.6, keep: 3.4, tier: 1, atk: [{ k: 'lunge', range: 5, wind: 0.75, cd: 2.8, dmg: 13, r: 1.1 }] },
  penjaga_lumut: { nama: 'Penjaga Lumut', hp: 120, speed: 1.9, r: 0.9, xp: 26, h: 2.6, keep: 1.8, tier: 1, atk: [{ k: 'slam', range: 2.7, wind: 1.1, cd: 3, dmg: 18, r: 3 }] },
  akar_kuno: {
    nama: 'Penjaga Akar Kuno', hp: 780, speed: 1.7, r: 1.5, xp: 160, h: 5, keep: 3, boss: true, tier: 1, atk: [
      { k: 'slam', range: 4.2, wind: 1.25, cd: 4.5, dmg: 24, r: 4.4 },
      { k: 'rain', range: 20, wind: 1.35, cd: 6, dmg: 18, r: 2.1, n: 4 },
      { k: 'line', range: 16, wind: 1.15, cd: 5.5, dmg: 22, r: 1.5 },
      { k: 'summon', range: 99, wind: 1, cd: 17, dmg: 0, n: 2, add: 'wisp', phase: 1 },
    ],
  },

  grimoire: { nama: 'Grimoire Hidup', hp: 105, speed: 2.8, r: 0.6, xp: 30, h: 2, keep: 8, tier: 2, atk: [{ k: 'fan', range: 12, wind: 0.8, cd: 3, dmg: 11, spd: 9.5, n: 3 }] },
  golem_kristal: { nama: 'Golem Kristal', hp: 250, speed: 1.9, r: 1, xp: 48, h: 2.9, keep: 1.9, tier: 2, atk: [{ k: 'slam', range: 3, wind: 1.05, cd: 3, dmg: 23, r: 3.3 }] },
  pencuri_rune: { nama: 'Pencuri Rune', hp: 120, speed: 5, r: 0.5, xp: 34, h: 2.2, keep: 1.7, tier: 2, atk: [{ k: 'melee', range: 2.3, wind: 0.5, cd: 1.7, dmg: 14, r: 2.6, clang: true }] },
  arsiparis: {
    nama: 'Arsiparis Gerhana', hp: 1350, speed: 2.5, r: 1, xp: 320, h: 3.6, keep: 7, boss: true, tier: 2, atk: [
      { k: 'fan', range: 18, wind: 0.8, cd: 3.2, dmg: 16, spd: 10, n: 5 },
      { k: 'ring', range: 9, wind: 1.4, cd: 7, dmg: 26, r: 9 },
      { k: 'rain', range: 20, wind: 1.2, cd: 6.5, dmg: 21, r: 2.2, n: 5 },
      { k: 'blink', range: 99, wind: 0.5, cd: 8, dmg: 0 },
      { k: 'summon', range: 99, wind: 1, cd: 18, dmg: 0, n: 2, add: 'grimoire', phase: 1 },
    ],
  },

  roh_bara: { nama: 'Roh Bara', hp: 190, speed: 3, r: 0.55, xp: 52, h: 2, keep: 7.5, tier: 3, atk: [{ k: 'shot', range: 12, wind: 0.6, cd: 2.2, dmg: 18, spd: 10, burn: 5 }] },
  ksatria_abu: { nama: 'Ksatria Abu', hp: 330, speed: 3.3, r: 0.6, xp: 66, h: 2.4, keep: 1.9, tier: 3, atk: [{ k: 'melee', range: 2.6, wind: 0.7, cd: 1.9, dmg: 26, r: 3, clang: true }] },
  anjing_neraka: { nama: 'Anjing Neraka', hp: 210, speed: 5.2, r: 0.7, xp: 56, h: 1.7, keep: 3.6, tier: 3, atk: [{ k: 'lunge', range: 6, wind: 0.65, cd: 2.4, dmg: 22, r: 1.2, burn: 4 }] },
  ifrit: {
    nama: 'Ifrit Penjaga Gerbang', hp: 2350, speed: 2.5, r: 1.6, xp: 620, h: 4.8, keep: 3.4, boss: true, tier: 3, atk: [
      { k: 'cone', range: 7, wind: 1.05, cd: 4.5, dmg: 29, r: 7.5, burn: 6 },
      { k: 'slam', range: 4.5, wind: 1.2, cd: 5, dmg: 35, r: 5 },
      { k: 'rain', range: 20, wind: 1.15, cd: 6, dmg: 27, r: 2.4, n: 6, burn: 5 },
      { k: 'lunge', range: 14, wind: 1, cd: 8, dmg: 32, r: 2.2 },
      { k: 'summon', range: 99, wind: 1, cd: 20, dmg: 0, n: 2, add: 'roh_bara', phase: 1 },
    ],
  },

  pengawal_ordo: { nama: 'Pengawal Ordo Gerhana', hp: 340, speed: 3.6, r: 0.6, xp: 90, h: 2.5, keep: 2, tier: 4, atk: [{ k: 'melee', range: 2.8, wind: 0.62, cd: 1.7, dmg: 30, r: 3.2, clang: true }, { k: 'shot', range: 12, wind: 0.8, cd: 4.5, dmg: 22, spd: 11 }] },
  bayangan_malrik: { nama: 'Bayangan Malrik', hp: 250, speed: 3.6, r: 0.6, xp: 80, h: 2.4, keep: 8, tier: 4, atk: [{ k: 'fan', range: 14, wind: 0.75, cd: 2.8, dmg: 20, spd: 11, n: 3 }] },
  malrik: {
    nama: 'Lord Malrik', hp: 3900, speed: 2.9, r: 1.1, xp: 1200, h: 3.9, keep: 6, boss: true, tier: 4, atk: [
      { k: 'fan', range: 20, wind: 0.75, cd: 3, dmg: 23, spd: 12, n: 5 },
      { k: 'rain', range: 24, wind: 1.1, cd: 5.5, dmg: 33, r: 2.5, n: 7 },
      { k: 'ring', range: 12, wind: 1.35, cd: 7.5, dmg: 38, r: 11 },
      { k: 'cone', range: 7, wind: 0.9, cd: 6, dmg: 34, r: 8, clang: true },
      { k: 'cross', range: 24, wind: 1.3, cd: 8, dmg: 39, r: 1.6, n: 3, phase: 1 },
      { k: 'summon', range: 99, wind: 1, cd: 22, dmg: 0, n: 2, add: 'bayangan_malrik', phase: 1 },
      { k: 'blink', range: 99, wind: 0.4, cd: 9, dmg: 0, phase: 1 },
      { k: 'cross', range: 24, wind: 1.15, cd: 6, dmg: 42, r: 1.5, n: 6, phase: 2 },
    ],
  },
};

export const WAVES: Partial<Record<MapId, { waves: string[][]; boss: string }>> = {
  '01_hutan_kabut': { waves: [['wisp', 'wisp', 'serigala'], ['serigala', 'serigala', 'wisp', 'penjaga_lumut']], boss: 'akar_kuno' },
  '02_menara_kristal': { waves: [['grimoire', 'grimoire', 'pencuri_rune'], ['pencuri_rune', 'pencuri_rune', 'grimoire', 'golem_kristal']], boss: 'arsiparis' },
  '03_katakomba_bara': { waves: [['roh_bara', 'anjing_neraka', 'anjing_neraka'], ['ksatria_abu', 'ksatria_abu', 'roh_bara', 'anjing_neraka']], boss: 'ifrit' },
  '04_benteng_gerhana': { waves: [['pengawal_ordo', 'pengawal_ordo', 'bayangan_malrik']], boss: 'malrik' },
};
export const SCALING = [1, 1, 1.6, 2.2, 2.8];
/** Agresivitas: pengali jeda antar-serangan menurut jumlah pemain (solo lebih longgar, berempat lebih rapat). */
export const ATK_GAP = [1.6, 1.6, 1.1, 0.95, 0.8];

/** Perlengkapan yang bisa didapat dari tiap map; [0] zirah & tongkat dijamin saat tamat pertama. */
export const LOOT: Record<number, { armor: string[]; wand: string[]; other: string[]; ink: number }> = {
  1: { armor: ['forest_mantle', 'vesperyn_coat'], wand: ['oak_amber'], other: ['bot_petualang_hutan', 'jubah_tudung_hutan'], ink: 40 },
  2: { armor: ['aetheris_runebound', 'shadow_alchemist', 'starlight_tunic'], wand: ['aether_willow', 'serpent_willow', 'starlight_crescent'], other: ['bot_ramping_perak', 'bot_bertali_tinggi', 'topi_penyihir_klasik', 'jubah_bintang'], ink: 80 },
  3: { armor: ['pyrenguard_plate'], wand: ['phoenix_ebony'], other: ['bot_zirah_api', 'jubah_bahu_api', 'mahkota_rune'], ink: 140 },
  4: { armor: ['eclipse_archmage'], wand: ['northstar_relic', 'eclipse_staff'], other: ['bot_obsidian_rune', 'jubah_gerhana', 'mahkota_gerhana'], ink: 240 },
};

// ---------- Zona telegraph ----------
export type Zone =
  | { k: 'circle'; x: number; z: number; r: number }
  | { k: 'ring'; x: number; z: number; r0: number; r: number }
  | { k: 'line'; x: number; z: number; a: number; len: number; w: number }
  | { k: 'cone'; x: number; z: number; a: number; r: number; half: number };

export function inZone(q: Zone, x: number, z: number, pad = 0.3): boolean {
  const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz);
  if (q.k === 'circle') return d <= q.r + pad;
  if (q.k === 'ring') return d >= q.r0 - pad && d <= q.r + pad;
  if (q.k === 'line') {
    const f = dx * Math.sin(q.a) + dz * Math.cos(q.a), s = Math.abs(dx * Math.cos(q.a) - dz * Math.sin(q.a));
    return f >= -pad && f <= q.len + pad && s <= q.w / 2 + pad;
  }
  if (d < 0.6) return true;
  let da = Math.atan2(dx, dz) - q.a;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  return d <= q.r + pad && Math.abs(da) <= q.half + 0.08;
}
