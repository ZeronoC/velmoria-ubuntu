import type { HouseId } from './data.ts';
import type { SpellId } from './spells.ts';

export interface Quest { id: string; mentor: HouseId; spell: SpellId; judul: string; tier: number; tipe: 'kill' | 'boss' | 'perfect'; n: number; teks: string; dialog: string }
export const QUESTS: Quest[] = [
  { id: 'q_ignis', mentor: 'pyrendor', spell: 'ignis_flare', judul: 'Bara Pertama', tier: 1, tipe: 'kill', n: 7, teks: 'Kalahkan musuh di Hutan Kabut', dialog: 'Api tidak menunggu orang yang ragu. Turunkan makhluk kabut di hutan itu, lalu kuajari kau menyalakan langit.' },
  { id: 'q_umbra', mentor: 'vesperyn', spell: 'umbra_step', judul: 'Langkah Tanpa Suara', tier: 1, tipe: 'boss', n: 1, teks: 'Kalahkan Penjaga Akar Kuno', dialog: 'Yang terpukul biasanya yang berdiri diam. Hadapi Penjaga Akar Kuno, dan pelajari kapan harus menghilang.' },
  { id: 'q_verdant', mentor: 'alderhart', spell: 'verdant_bloom', judul: 'Tangan yang Memulihkan', tier: 2, tipe: 'kill', n: 8, teks: 'Kalahkan musuh di Menara Kristal', dialog: 'Pustaka itu sakit, Nak. Bersihkan makhluk di dalamnya, dan akan kutunjukkan cara membuat luka menutup.' },
  { id: 'q_chrono', mentor: 'aetheris', spell: 'chrono_pulse', judul: 'Detik yang Presisi', tier: 2, tipe: 'perfect', n: 5, teks: 'Lakukan Perfect Cast di Menara Kristal', dialog: 'Waktu hanya patuh pada tangan yang teliti. Tunjukkan padaku goresan yang nyaris tanpa cela.' },
];
/** Asrama sendiri mendapat jalur lebih dekat pada quest mentornya. */
export const questGoal = (q: Quest, house: string | null) => {
  if (q.mentor !== house) return { tipe: q.tipe, n: q.n, teks: q.teks };
  if (q.id === 'q_umbra') return { tipe: 'kill' as const, n: 5, teks: 'Kalahkan musuh di Hutan Kabut' };
  return { tipe: q.tipe, n: Math.ceil(q.n * 0.65), teks: q.teks };
};
export const BOSS_SPELL: Record<number, SpellId | undefined> = { 2: 'tempest_arc', 3: 'umbra_bind', 4: 'astral_nova' };

export const DAILIES = [
  { id: 'perfect', teks: 'Lakukan 5 Perfect Cast', n: 5, ink: 30 },
  { id: 'coop', teks: 'Selesaikan 1 ekspedisi bersama teman', n: 1, ink: 60 },
  { id: 'duel', teks: 'Mainkan 1 duel', n: 1, ink: 40 },
] as const;

export const TUTORIAL = [
  'Hampiri salah satu dari 4 pintu besar untuk memilih asrama',
  'Kenai boneka latihan 3 kali dengan Lumen Bolt: gambar huruf V',
  'Rekam gesturmu sendiri untuk Aegis Ward',
  'Rapal Aegis Ward dengan gestur barumu',
];
