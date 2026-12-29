import type { HouseId } from '../shared/data.ts';
import type { MapId } from '../shared/maps.ts';
import type { ItemId, SpellId } from '../shared/spells.ts';
import { SILUET, SIMBOL, type NamaIkon } from './ikon.ts';

/** Siluet lambang untuk bendera, pintu, dan bordir di dunia 3D (aturan isi nonzero). */
export const HOUSE_ICON: Record<HouseId, string> = { pyrendor: SILUET.pyrendor, vesperyn: SILUET.vesperyn, aetheris: SILUET.aetheris, alderhart: SILUET.alderhart };
export const MAP_ICON: Record<MapId, NamaIkon> = { '00a_mansion_gerbang': 'map_mansion', '00_aula_akademi': 'map_aula', '01_hutan_kabut': 'map_hutan', '02_menara_kristal': 'map_menara', '03_katakomba_bara': 'map_katakomba', '04_benteng_gerhana': 'map_benteng', '05_arena_duel': 'map_arena', '06_common_room': 'map_rekreasi' };
/** Emas pada ikon selalu sama; hanya "tenaganya" yang berwarna: [terang, gelap, kilau]. */
export const TENAGA: Partial<Record<NamaIkon, [string, string, string]>> & Record<SpellId | ItemId, [string, string, string]> = {
  lumen_bolt: ['#ffe7a3', '#b98a35', '#fffbe6'], aegis_ward: ['#6fb1ee', '#2a5796', '#e2f3ff'], ignis_flare: ['#ff7a35', '#b0321b', '#ffd36b'], umbra_step: ['#9d86ea', '#4a3695', '#e5dcff'], verdant_bloom: ['#6cc279', '#2a6e3e', '#e2f7b8'], chrono_pulse: ['#e8c262', '#94682a', '#fff3c8'], tempest_arc: ['#7fd0f5', '#2a6fa8', '#eafaff'], umbra_bind: ['#b67be0', '#5c2b8c', '#f3dcff'], astral_nova: ['#f090c0', '#97386f', '#ffe9f4'],
  crimson_elixir: ['#dd4b45', '#841d25', '#ffc9b0'], aether_draught: ['#4c9be8', '#1f4f97', '#d3ecff'], poison_vial: ['#8fbf3f', '#456b1a', '#ecf8b0'], ward_tonic: ['#d9b45a', '#87632a', '#fff1c4'], phoenix_tear: ['#ff9150', '#bb3f23', '#ffe2a8'],
  perisai_pyrendor: ['#8d2b30', '#c9594f', '#ffd9a0'], perisai_vesperyn: ['#1f5743', '#4f9a7c', '#d8f5df'], perisai_aetheris: ['#24467c', '#5d8bc9', '#dcecff'], perisai_alderhart: ['#9a6a1e', '#e3bd62', '#fff0c0'], perisai_akademi: ['#2b3d5e', '#5672a3', '#e8f4ff'],
  map_hutan: ['#5fae7c', '#28604a', '#ffe2a0'], map_menara: ['#7db4ee', '#2f5fa6', '#eaf5ff'], map_katakomba: ['#ff8a3c', '#b8321d', '#ffd978'], map_benteng: ['#e868b8', '#7c2a78', '#ffd0f0'], map_arena: ['#c7514a', '#7d2527', '#ffe6b0'], map_mansion: ['#8d5a3a', '#5d3826', '#ffe6b0'], map_aula: ['#6aa2e6', '#2c5492', '#ffe08a'], map_rekreasi: ['#ff8a3c', '#b8321d', '#ffd978'],
  gerhana: ['#ff6aae', '#8d1f5c', '#ffd0e2'], hati: ['#dd4b45', '#841d25', '#ffc9b0'], mana: ['#4c9be8', '#1f4f97', '#d3ecff'], racun: ['#8fbf3f', '#456b1a', '#ecf8b0'], terbakar: ['#ff7a35', '#b0321b', '#ffd36b'], lambat: ['#7fd0f5', '#2a6fa8', '#eafaff'], tinta: ['#5d86c9', '#2b4576', '#e8f4ff'],
};
export const ikon = (n: NamaIkon, cls = '') => { const w = TENAGA[n]; return `<svg class="ic ${cls}" viewBox="0 0 64 64" aria-hidden="true"${w ? ` style="--w:${w[0]};--x:${w[1]};--y:${w[2]}"` : ''}><use href="#i-${n}"/></svg>`; };
export const perisai = (h: string | null | undefined, cls = '') => ikon(`perisai_${h && h in HOUSE_ICON ? h : 'akademi'}` as NamaIkon, cls);
/** Simbolnya cukup sekali di halaman; setiap pemakaian hanya merujuk ke sini. */
export function pasangIkon() { const d = document.createElement('div'); d.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(SIMBOL).map(([n, s]) => `<symbol id="i-${n}" viewBox="0 0 64 64">${s}</symbol>`).join('')}</svg>`; document.body.prepend(d.firstElementChild!); }
export type { NamaIkon };
