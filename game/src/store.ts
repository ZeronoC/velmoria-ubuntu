import type { GfxMode, HouseId } from '../shared/data.ts';
import { HOUSES } from '../shared/data.ts';
import type { Tolerance } from '../shared/gesture.ts';
import type { CupDTO, MemberDTO, PartyDTO, Profile, WorldDTO } from '../shared/protocol.ts';
import type { SpellId } from '../shared/spells.ts';

export interface Settings { mode: GfxMode | null; jarak: 0 | 1 | 2; tol: Tolerance; kidal: boolean; sfx: number; bgm: number; bisu: boolean; getar: boolean; kamOto: boolean; sens: number; contek: boolean; obrolan: boolean }
const DEF: Settings = { mode: null, jarak: 1, tol: 'normal', kidal: false, sfx: 0.8, bgm: 0.5, bisu: false, getar: true, kamOto: true, sens: 1, contek: true, obrolan: true };
const read = <T>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k)!) ?? d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* mode privat: cukup di memori */ } };

/** Keadaan klien bersama. */
export const S = {
  set: { ...DEF, ...read<Partial<Settings>>('velmoria.setelan', {}) } as Settings,
  token: read<string | null>('velmoria.token', null),
  p: null as Profile | null, party: null as PartyDTO | null, world: null as WorldDTO | null, cup: null as CupDTO | null,
  /** Semua orang di tempat yang sama, termasuk diri sendiri kecuali sedang menonton. */
  warga: new Map<string, MemberDTO>(), jumlah: 1, teman: new Set<string>(),
  cds: {} as Partial<Record<SpellId, number>>, ping: 0, touch: matchMedia('(pointer: coarse)').matches,
};
export function setting<K extends keyof Settings>(k: K, v: Settings[K]) { S.set[k] = v; write('velmoria.setelan', S.set); emit('setelan', k); }
export function setToken(t: string | null) { S.token = t; write('velmoria.token', t); }
export const house = () => HOUSES[S.p?.house ?? 'akademi'];
export const houseId = () => (S.p?.house ?? 'pyrendor') as HouseId;
export const isHost = () => !S.party || S.party.host === S.p?.id;
/** Satu tim denganku? */
export const rekan = (id: string) => id !== S.p?.id && !!S.party?.members.some(m => m.id === id);
export const bertim = () => (S.party?.members.length ?? 1) > 1;
export const dibisukan = (id: string) => !!S.p?.sosial.bisu.some(b => b.id === id);

type Fn = (d: any) => void;
const subs = new Map<string, Set<Fn>>();
export function on(ev: string, fn: Fn) { let s = subs.get(ev); if (!s) subs.set(ev, (s = new Set())); s.add(fn); return () => { s.delete(fn); }; }
export function emit(ev: string, d?: unknown) { subs.get(ev)?.forEach(f => f(d)); }
