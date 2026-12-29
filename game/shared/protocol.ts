import type { Look, Equip, HouseId } from './data.ts';
import type { MapId } from './maps.ts';
import type { Zone } from './enemies.ts';
import type { Pt } from './gesture.ts';
import type { ItemId, SpellId } from './spells.ts';

export interface QuestState { n: number; done: boolean }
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
}
export interface MemberDTO { id: string; name: string; house: HouseId | null; level: number; title: string; look: Look; equip: Equip; online: boolean; team: number }
export interface PartyDTO { code: string | null; host: string; locked: boolean; members: MemberDTO[] }

export type Mode = 'hub' | 'coop' | 'pvp';
export interface StageDTO { wave: number; waves: number; boss: number | null; text: string; score?: [number, number]; tajuk?: string }
export interface WorldDTO { seq: number; map: MapId; mode: Mode; theme: HouseId; stage: StageDTO; drops: [number, ItemId, number, number][]; you: [number, number, number] }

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
  | { k: 'combo'; x: number; z: number; name: string };

export interface ResultDTO {
  win: boolean; mode: Mode; map: MapId; xp: number; ink: number; points: number; pending: boolean;
  gear: string[]; spells: SpellId[]; levelUp: number | null; alliance: boolean; tajuk?: string; score?: [number, number];
}
export interface CupDTO { week: string; endsAt: number; points: Record<HouseId, number>; lastWinner: HouseId | null }
export type Ack<T = object> = ({ ok: true } & T) | { ok: false; err: string };
