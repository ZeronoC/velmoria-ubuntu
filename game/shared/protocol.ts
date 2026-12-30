import type { Look, Equip, HouseId } from './data.ts';
import type { MapId } from './maps.ts';
import type { Zone } from './enemies.ts';
import type { Pt } from './gesture.ts';
import type { ItemId, SpellId } from './spells.ts';

export interface QuestState { n: number; done: boolean }
/** Siapa yang boleh mengirim undangan dan tantangan. */
export type Izin = 'semua' | 'teman' | 'tidak';
export interface Sosial { undang: Izin; bisu: { id: string; name: string }[] }
export interface Profile {
  id: string; name: string; guest: boolean; username: string | null; house: HouseId | null;
  look: Look; equip: Equip; owned: string[];
  spells: SpellId[]; gestures: Record<string, Pt[][]>; mastery: Record<string, number>;
  items: Record<string, number>; slots: (ItemId | null)[];
  quests: Record<string, QuestState>; cleared: number; tut: number;
  titles: string[]; title: string;
  stats: { perfect: number; revive: number; duelWin: number; boss: number };
  daily: { day: string; perfect: number; coop: number; duel: number; claimed: string[]; duelPts: number };
  level: number; xp: number; ink: number; pending: number; houseMoves: number;
  sosial: Sosial;
}
export interface MemberDTO { id: string; name: string; house: HouseId | null; level: number; title: string; look: Look; equip: Equip; online: boolean; team: number }

export type Mode = 'hub' | 'coop' | 'pvp';
/** Lokasi seseorang. `rumah` hanya untuk ruang rekreasi, `salinan` > 1 kalau tempatnya penuh dan dibuka lagi. */
export interface TempatDTO { map: MapId; mode: Mode; rumah: HouseId | null; salinan: number; usai: boolean; tonton: boolean }
export interface AnggotaDTO extends MemberDTO { di: TempatDTO }
/** `misi`: ekspedisi yang sedang dijalani sebagian tim; `susul` = masih boleh menyusul. */
export interface PartyDTO { code: string | null; host: string; locked: boolean; members: AnggotaDTO[]; misi: { map: MapId; susul: boolean; ikut: string[] } | null }

export interface StageDTO { wave: number; waves: number; boss: number | null; text: string; score?: [number, number]; tajuk?: string; penonton?: number }
export interface WorldDTO { seq: number; map: MapId; mode: Mode; theme: HouseId; salinan: number; tonton: boolean; stage: StageDTO; drops: [number, ItemId, number, number][]; you: [number, number, number]; warga: MemberDTO[]; titik: Record<string, [number, number, number]> }
/** Perubahan daftar orang di tempat yang sama. */
export interface WargaDTO { ubah: MemberDTO[]; hapus: string[] }

/** Bit status di snapshot. */
export const F = { down: 1, shield: 2, slow: 4, bind: 8, burn: 16, poison: 32, off: 64, inv: 128, ward: 256, sandbox: 512, moving: 1024 } as const;

// [id, x, z, yaw, hp, maxHp, mp, flags, revive 0-100]
export type PRow = [string, number, number, number, number, number, number, number, number];
// [id, type, x, z, yaw, hp, maxHp, state, flags]  state: 0 diam 1 jalan 2 ancang-ancang 3 pukul
export type ERow = [number, string, number, number, number, number, number, number, number];
// [id, kind, x, z, vx, vz]
export type BRow = [number, string, number, number, number, number];
export interface Snap { t: number; p: PRow[]; e: ERow[]; b: BRow[] }

export type GameEvent =
  | { k: 'cast'; id: string; s: SpellId; perfect: boolean; x: number; z: number; a: number; to?: [number, number][]; r?: number; ms?: number }
  | { k: 'dmg'; on: string | number; x: number; z: number; n: number; c: 'hit' | 'perfect' | 'poison' | 'heal' | 'hurt' | 'block' | 'combo'; h?: number }
  | { k: 'boom'; x: number; z: number; r: number; c: string }
  | { k: 'zone'; id: number; z: Zone; ms: number; c: string; clang?: boolean }
  | { k: 'swing'; id: number; clang?: boolean }
  | { k: 'dash'; id: number; x: number; z: number }
  | { k: 'spawn'; id: number; type: string; x: number; z: number }
  | { k: 'die'; id: number; type: string; x: number; z: number }
  | { k: 'drop'; id: number; item: ItemId; x: number; z: number }
  | { k: 'take'; id: number; by: string }
  | { k: 'down'; id: string } | { k: 'up'; id: string }
  | { k: 'item'; id: string; item: ItemId; to?: [number, number] }
  | { k: 'stage'; s: StageDTO }
  | { k: 'say'; id: string; i: number }
  | { k: 'lambai'; id: string; ke: string | null }
  | { k: 'combo'; x: number; z: number; name: string };

export interface ResultDTO {
  win: boolean; mode: Mode; map: MapId; xp: number; ink: number; points: number; pending: boolean;
  gear: string[]; spells: SpellId[]; levelUp: number | null; alliance: boolean; tajuk?: string; score?: [number, number];
}
export interface CupDTO { week: string; endsAt: number; points: Record<HouseId, number>; lastWinner: HouseId | null }

// ---------- Main bersama ----------
export interface SiapaDTO { id: string; name: string; house: HouseId | null; level: number }
export interface OrangDTO extends SiapaDTO { di: TempatDTO; sibuk: boolean; tim: number; tamu: boolean }
export interface TemanDTO extends SiapaDTO { di: TempatDTO | null; sibuk: boolean; tim: number }

export type JenisKartu = 'tim' | 'duel' | 'ulang' | 'siap' | 'teman';
/** Ajakan yang butuh jawaban. `ms` = sisa waktu, supaya tidak bergantung pada jam perangkat. */
export interface KartuDTO { id: number; jenis: JenisKartu; dari: SiapaDTO; judul: string; teks: string; catatan?: string; map?: MapId; ms: number; total: number; ya: string; tidak: string }
/** Yang dilihat pengajaknya: siapa saja yang sudah menjawab. */
export interface TungguDTO { id: number; jenis: JenisKartu; judul: string; map?: MapId; ms: number; total: number; orang: (SiapaDTO & { jawab: boolean | null })[] }

export type Saluran = 'global' | 'sekitar' | 'tim' | 'teman';
export const SALURAN: Saluran[] = ['global', 'sekitar', 'tim', 'teman'];
export const CHAT_MAKS = 160;
/** `dari` null = kabar akademi. `untuk` hanya pada pesan pribadi. */
export interface ChatDTO { n: number; ke: Saluran; dari: SiapaDTO | null; teks: string; t: number; untuk?: { id: string; name: string } }
export const ALASAN_LAPOR = ['Kata kasar atau menghina', 'Mengganggu terus-menerus', 'Nama tidak pantas', 'Curang'] as const;

export type Ack<T = object> = ({ ok: true } & T) | { ok: false; err: string };
