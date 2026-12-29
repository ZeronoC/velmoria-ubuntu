export type SpellId = 'lumen_bolt' | 'aegis_ward' | 'ignis_flare' | 'umbra_step' | 'verdant_bloom' | 'chrono_pulse' | 'tempest_arc' | 'umbra_bind' | 'astral_nova';
export interface Spell { id: SpellId; nama: string; mp: number; cd: number; warna: string; efek: string; sumber: string; dmg: number }

export const SPELLS: Record<SpellId, Spell> = {
  lumen_bolt: { id: 'lumen_bolt', nama: 'Lumen Bolt', mp: 8, cd: 0.8, warna: '#ffe9a8', dmg: 15, efek: 'Tembakan energi cepat ke target.', sumber: 'Terbuka sejak awal' },
  aegis_ward: { id: 'aegis_ward', nama: 'Aegis Ward', mp: 18, cd: 6, warna: '#8fd3ff', dmg: 0, efek: 'Perisai cahaya yang menyerap serangan selama 4 detik.', sumber: 'Latihan Pertahanan Dasar di Aula Besar' },
  ignis_flare: { id: 'ignis_flare', nama: 'Ignis Flare', mp: 22, cd: 5, warna: '#ff6b2b', dmg: 34, efek: 'Bola api yang meledak di area dan membakar musuh.', sumber: 'Quest Prof. Gideon Hale' },
  umbra_step: { id: 'umbra_step', nama: 'Umbra Step', mp: 15, cd: 4.5, warna: '#9b7bff', dmg: 0, efek: 'Melesat cepat ke arah gerak dan kebal sesaat.', sumber: 'Quest Madam Selene Vane' },
  verdant_bloom: { id: 'verdant_bloom', nama: 'Verdant Bloom', mp: 28, cd: 10, warna: '#5fe38a', dmg: 0, efek: 'Lingkaran pemulih HP tim, mempercepat pertolongan.', sumber: 'Quest Prof. Brielle Oakhart' },
  chrono_pulse: { id: 'chrono_pulse', nama: 'Chrono Pulse', mp: 25, cd: 9, warna: '#ffd45e', dmg: 8, efek: 'Gelombang yang memperlambat musuh dan memotong cooldown 2 detik.', sumber: 'Quest Prof. Thaddeus Mercer' },
  tempest_arc: { id: 'tempest_arc', nama: 'Tempest Arc', mp: 26, cd: 6.5, warna: '#6fc3ff', dmg: 30, efek: 'Petir berantai yang memantul ke 3 musuh.', sumber: 'Kalahkan Arsiparis Gerhana' },
  umbra_bind: { id: 'umbra_bind', nama: 'Umbra Bind', mp: 24, cd: 8.5, warna: '#b04dff', dmg: 14, efek: 'Rantai bayangan yang mengikat musuh. Sambung dengan Ignis Flare untuk Ledakan Bayangan.', sumber: 'Kalahkan Ifrit Penjaga Gerbang' },
  astral_nova: { id: 'astral_nova', nama: 'Astral Nova', mp: 45, cd: 16, warna: '#ff8ae2', dmg: 105, efek: 'Ledakan bintang-gerhana pamungkas di area luas.', sumber: 'Kalahkan Lord Malrik' },
};
export const SPELL_IDS = Object.keys(SPELLS) as SpellId[];

export const MOVE_SPEED = 6;
export const DASH_DIST = 6.5;
export const DASH_TIME = 0.2;
export const TARGET_RANGE = 19;
export const REVIVE_TIME = 2.5;
export const REVIVE_RANGE = 2.4;
export const MP_REGEN = 9;
/** Lumen Bolt yang kena mengembalikan sedikit Mana, jadi akurasi dihargai. */
export const LUMEN_REFUND = 3;
export const MAX_LEVEL = 20;
export const xpNeed = (lvl: number) => 80 + 60 * lvl;
export const maxHpAt = (lvl: number) => 100 + 10 * (lvl - 1);
export const masteryLevel = (n: number) => Math.min(5, Math.floor(Math.sqrt(n / 12)));

export type ItemId = 'crimson_elixir' | 'aether_draught' | 'poison_vial' | 'ward_tonic' | 'phoenix_tear';
export const ITEMS: Record<ItemId, { nama: string; efek: string; warna: string; harga: number }> = {
  crimson_elixir: { nama: 'Crimson Elixir', efek: 'Memulihkan 45% HP.', warna: '#ef4444', harga: 25 },
  aether_draught: { nama: 'Aether Draught', efek: 'Mengisi 60 Mana.', warna: '#3b9dff', harga: 20 },
  poison_vial: { nama: 'Venom Flask', efek: 'Dilempar ke musuh: racun 6 detik dan pertahanan turun.', warna: '#7ddc3a', harga: 30 },
  ward_tonic: { nama: 'Ward Tonic', efek: 'Serangan yang diterima berkurang 40% selama 10 detik.', warna: '#ffc94d', harga: 35 },
  phoenix_tear: { nama: 'Phoenix Tear', efek: 'Bangkit sendiri saat pingsan.', warna: '#ff8a3d', harga: 70 },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

export const QUICK_CHAT = ['Ayo kombo!', 'Tolong revive!', 'Butuh heal!', 'Awas boss!', 'Siap!', 'GG!', 'Ikut aku!', 'Terima kasih!'];
/** Stiker lambang asrama; nomornya menyambung setelah pesan cepat. */
export const STIKER = ['pyrendor', 'vesperyn', 'aetheris', 'alderhart'] as const;

/** Kosmetik yang dijual Tuan Garrick Hollow. */
export const SHOP_GEAR: Record<string, number> = {
  jubah_bahu_api: 180, jubah_panjang_vesperyn: 180, jubah_tudung_hutan: 140, jubah_bintang: 260,
  bot_ramping_perak: 120, bot_bertali_tinggi: 120, bot_petualang_hutan: 90,
  topi_penyihir_klasik: 160, jepit_phoenix: 110, mahkota_rune: 300, vesperyn_coat: 200,
};

export const TITLES: Record<string, string> = {
  murid_baru: 'Murid Baru', ahli_perfect: 'Ahli Perfect Cast', penyelamat: 'Penyelamat Tim',
  penakluk_gerhana: 'Penakluk Gerhana', duelis: 'Duelis Velmoria', penjaga_piala: 'Penjaga Piala',
};
