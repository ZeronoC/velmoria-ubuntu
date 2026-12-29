import { DEFAULT_LOOK, KARAKTER, TOKOH, type Equip, type Look } from '../../shared/data.ts';
import { ENEMIES } from '../../shared/enemies.ts';
import { penjagaAkar } from './akar.ts';
import { golemKristal, penjagaLumut } from './golem.ts';
import { ifrit } from './ifrit.ts';
import { boneka, grimoire, rohBara, wisp } from './roh.ts';
import { anjingNeraka, serigala } from './satwa.ts';
import { buildWizard, type Rig } from './wizard.ts';

const L = (o: Partial<Look>): Look => ({ ...DEFAULT_LOOK, ...o });
const E = (pakaian: string, jubah: string, sepatu: string, topi: string, tongkat: string): Equip => ({ pakaian, jubah, sepatu, topi, tongkat });
const preset = (id: string) => { const t = TOKOH.find(k => k.id === id)!; return { ...t.look, ...t.equip, asrama: t.asrama }; };

/** Tokoh NPC & boss berwujud penyihir memakai preset dari data_karakter.json. */
export const NPC = {
  gideon: { house: 'pyrendor', look: L({ gayaRambut: 'scholar_tousled', warnaRambut: '#6b231b', bentukMuka: 'berwibawa', gayaMata: 'tajam_berani' }), equip: E('pyrenguard_plate', 'jubah_bahu_api', 'bot_zirah_api', 'tanpa_topi', 'phoenix_ebony') },
  selene: { house: 'vesperyn', look: L({ gayaRambut: 'wavy_bob', warnaRambut: '#2e1a47', bentukMuka: 'tajam_misterius', gayaMata: 'kucing_misterius', warnaMata: '#10b981', warnaKulit: '#f2d4c2' }), equip: E('shadow_alchemist', 'jubah_panjang_vesperyn', 'bot_bertali_tinggi', 'topi_penyihir_klasik', 'serpent_willow') },
  thaddeus: { house: 'aetheris', look: L({ gayaRambut: 'archmage_long', warnaRambut: '#e2e8f0', bentukMuka: 'berwibawa', gayaMata: 'tenang_cerdas', warnaMata: '#60a5fa', aksesorisMuka: 'kacamata_bulat' }), equip: E('aetheris_runebound', 'jubah_bintang', 'sepatu_akademi', 'tanpa_topi', 'starlight_crescent') },
  brielle: { house: 'alderhart', look: L({ gayaRambut: 'twin_braids', warnaRambut: '#c68b3e', bentukMuka: 'lembut_bulat', gayaMata: 'lembut_bercahaya', warnaMata: '#84cc16', warnaKulit: '#e8be9e' }), equip: E('starlight_tunic', 'jubah_tudung_hutan', 'bot_petualang_hutan', 'jepit_phoenix', 'oak_amber') },
  garrick: { house: 'akademi', look: L({ gayaRambut: 'curly_warm', warnaRambut: '#7c4a2d', bentukMuka: 'berwibawa', gayaMata: 'tenang_cerdas', warnaMata: '#f59e0b', warnaKulit: '#c9926b', aksesorisMuka: 'kacamata_setengah' }), equip: E('forest_mantle', 'tanpa_jubah', 'bot_petualang_hutan', 'tanpa_topi', 'ashwood_spark') },
};
export function buildMonster(type: string): Rig {
  const h = ENEMIES[type]?.h ?? 2;
  switch (type) {
    case 'boneka': return boneka();
    case 'wisp': return wisp();
    case 'roh_bara': return rohBara();
    case 'serigala': return serigala();
    case 'anjing_neraka': return anjingNeraka();
    case 'penjaga_lumut': return penjagaLumut();
    case 'golem_kristal': return golemKristal();
    case 'ifrit': return ifrit();
    case 'akar_kuno': return penjagaAkar();
    case 'grimoire': return grimoire();
    case 'pencuri_rune': return buildWizard({ house: 'aetheris', look: L({ gayaRambut: 'sleek_rival', warnaRambut: '#1e3a5f', aksesorisMuka: 'topeng_gerhana', warnaMata: '#38bdf8', gayaMata: 'dingin_sipit' }), equip: E('vesperyn_coat', 'jubah_panjang_vesperyn', 'bot_ramping_perak', 'tanpa_topi', 'aether_willow'), weapon: 'sword', scale: 1.02 });
    case 'arsiparis': return buildWizard({ house: 'aetheris', look: L({ gayaRambut: 'archmage_long', warnaRambut: '#3b4252', bentukMuka: 'tajam_misterius', gayaMata: 'dingin_sipit', warnaMata: '#818cf8', warnaKulit: '#e5d5d2', aksesorisMuka: 'kacamata_bulat' }), equip: E('aetheris_runebound', 'jubah_gerhana', 'bot_obsidian_rune', 'mahkota_rune', 'northstar_relic'), scale: h / 1.95 });
    case 'ksatria_abu': return buildWizard({ house: 'pyrendor', look: L({ gayaRambut: 'eclipse_wild', warnaRambut: '#3b4252', aksesorisMuka: 'topeng_gerhana', warnaKulit: '#e5d5d2', warnaMata: '#e11d48' }), equip: E('pyrenguard_plate', 'jubah_gerhana', 'bot_zirah_api', 'mahkota_gerhana', 'phoenix_ebony'), weapon: 'sword', scale: 1.18 });
    case 'pengawal_ordo': return buildWizard({ house: 'gerhana', look: L({ gayaRambut: 'sleek_rival', warnaRambut: '#111827', aksesorisMuka: 'topeng_gerhana', warnaKulit: '#e5d5d2', warnaMata: '#e11d48' }), equip: E('eclipse_archmage', 'jubah_bahu_api', 'bot_obsidian_rune', 'mahkota_gerhana', 'eclipse_staff'), weapon: 'sword', scale: 1.22 });
    case 'bayangan_malrik': { const p = preset('10_lord_malrik'); return buildWizard({ house: 'gerhana', look: p, equip: p, ghost: '#a030e0', scale: 1.2 }); }
    default: { const p = preset('10_lord_malrik'); return buildWizard({ house: 'gerhana', look: p, equip: p, scale: h / 1.95 }); }
  }
}
export const presetRig = (id: string, scale = 1) => { const p = preset(id); return buildWizard({ house: p.asrama, look: p, equip: p, scale }); };
