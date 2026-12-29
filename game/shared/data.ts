import karakter from '../../karakter/data_karakter.json' with { type: 'json' };
import maps from '../../maps/data_maps.json' with { type: 'json' };

export const KARAKTER = karakter;
export const MAPS_DATA = maps;

export type HouseId = 'pyrendor' | 'vesperyn' | 'aetheris' | 'alderhart';
export const HOUSE_IDS: HouseId[] = ['pyrendor', 'vesperyn', 'aetheris', 'alderhart'];
export type GfxMode = 'ringan' | 'sedang' | 'tinggi';

export interface HouseInfo {
  nama: string; lambang: string; elemen: string; mentor: string; commonRoom: string;
  temaGestur: string; affinity: string; warnaUtama: string; warnaAksen: string; warnaCahaya: string;
}
export const HOUSES = karakter.asrama as Record<string, HouseInfo>;

export interface Look {
  gayaRambut: string; warnaRambut: string; bentukMuka: string; gayaMata: string;
  warnaMata: string; warnaKulit: string; aksesorisMuka: string;
  /** Postur: 0 tegap (lembar Kaelen), 1 ramping (lembar Lyra). */
  tubuh?: 0 | 1;
}
export interface Equip { pakaian: string; jubah: string; sepatu: string; topi: string; tongkat: string }
export type EquipSlot = keyof Equip;
export const EQUIP_SLOTS: EquipSlot[] = ['pakaian', 'jubah', 'sepatu', 'topi', 'tongkat'];

/** Yang berbeda antara data preset dan lembar konsepnya; yang diikuti gambarnya. */
const SESUAI_GAMBAR: Record<string, Partial<Look & Equip>> = { '04_selene_noctis': { aksesorisMuka: 'none', warnaMata: '#84cc16' }, '07_rowan_greymane': { warnaMata: '#a3a04e' }, '09_archmage_alaric': { topi: 'tanpa_topi' }, '10_lord_malrik': { aksesorisMuka: 'none' } };
const MUKA = ['gayaRambut', 'warnaRambut', 'bentukMuka', 'gayaMata', 'warnaMata', 'warnaKulit', 'aksesorisMuka'] as const;
export interface Tokoh { id: string; nama: string; julukan: string; peran: string; asrama: string; gambar: string; look: Look; equip: Equip }
export const TOKOH: Tokoh[] = karakter.karakter.map(k => {
  const p = { ...(k.preset3D as Record<string, unknown>), ...SESUAI_GAMBAR[k.id] } as unknown as Look & Equip;
  return { id: k.id, nama: k.nama, julukan: k.julukan, peran: k.peran, asrama: k.asrama, gambar: k.gambar3Sisi, look: Object.fromEntries(MUKA.map(q => [q, p[q]])) as unknown as Look, equip: Object.fromEntries(EQUIP_SLOTS.map(q => [q, p[q]])) as unknown as Equip };
});

export const DEFAULT_LOOK: Look = {
  gayaRambut: 'spiky_hero', warnaRambut: '#6b231b', bentukMuka: 'tegas_ksatria', gayaMata: 'tajam_berani',
  warnaMata: '#f59e0b', warnaKulit: '#f7d7c4', aksesorisMuka: 'none',
};
export const DEFAULT_EQUIP: Equip = {
  pakaian: 'seragam_default', jubah: 'jubah_akademi', sepatu: 'sepatu_akademi', topi: 'tanpa_topi', tongkat: 'ashwood_spark',
};
export const DEFAULT_OWNED = ['seragam_default', 'tanpa_jubah', 'jubah_akademi', 'sepatu_akademi', 'tanpa_topi', 'ashwood_spark'];

const K = karakter.kustomisasi;
export function gearInfo(slot: EquipSlot, id: string): { id: string; nama: string; def?: number; magic?: number; tier?: number; efek?: string } | undefined {
  return (K[slot] as { id: string; nama: string }[]).find(x => x.id === id);
}
export function gearSlot(id: string): EquipSlot | undefined {
  return EQUIP_SLOTS.find(s => gearInfo(s, id));
}
export const armorDef = (id: string) => gearInfo('pakaian', id)?.def ?? 10;
export const wandMag = (id: string) => gearInfo('tongkat', id)?.magic ?? 15;

/** Pastikan nilai tampilan berasal dari daftar kustomisasi yang sah. */
export function cleanLook(raw: unknown): Look {
  const r = (raw ?? {}) as Record<string, unknown>;
  const byId = (list: { id: string }[], v: unknown, d: string) => (list.some(x => x.id === v) ? (v as string) : d);
  const byHex = (list: { hex: string }[], k: 'warnaRambut' | 'warnaMata' | 'warnaKulit', d: string) => (list.some(x => x.hex === r[k]) || TOKOH.some(t => t.look[k] === r[k]) ? (r[k] as string) : d);
  return {
    ...(r.tubuh === 0 || r.tubuh === 1 ? { tubuh: r.tubuh } : {}),
    gayaRambut: byId(K.gayaRambut, r.gayaRambut, DEFAULT_LOOK.gayaRambut),
    warnaRambut: byHex(K.warnaRambut, 'warnaRambut', DEFAULT_LOOK.warnaRambut),
    bentukMuka: byId(K.bentukMuka, r.bentukMuka, DEFAULT_LOOK.bentukMuka),
    gayaMata: byId(K.gayaMata, r.gayaMata, DEFAULT_LOOK.gayaMata),
    warnaMata: byHex(K.warnaMata, 'warnaMata', DEFAULT_LOOK.warnaMata),
    warnaKulit: byHex(K.warnaKulit, 'warnaKulit', DEFAULT_LOOK.warnaKulit),
    aksesorisMuka: byId(K.aksesorisMuka, r.aksesorisMuka, 'none'),
  };
}
