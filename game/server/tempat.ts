/** Tempat bersama dan perpindahan antar-tempat: siapa berdiri di mana. */
import type { Server } from 'socket.io';
import type { HouseId } from '../shared/data.ts';
import { blocked, type MapId } from '../shared/maps.ts';
import type { Player, Titik } from './player.ts';
import { World } from './world.ts';

export const online = new Map<string, Player>();
export const worlds = new Set<World>();
/** Lewat dari ini, tempat yang sama dibuka lagi sebagai salinan. */
export const PENUH = Number(process.env.VELMORIA_PENUH) || 20;
/** Undangan boleh sedikit melewati batas supaya teman tidak terpisah. */
const LEBIH = 4;

/** Salinan pertama yang masih muat; kalau semua penuh, dibuka satu lagi. */
export function hub(io: Server, map: MapId, asrama: HouseId | null): World {
  const rumah = map === '06_common_room' ? asrama ?? 'pyrendor' : null;
  const sama = [...worlds].filter(w => w.mode === 'hub' && w.map === map && w.rumah === rumah).sort((a, b) => a.salinan - b.salinan), muat = sama.find(w => w.members.length < PENUH);
  if (muat) return muat;
  const w = new World(io, map, 'hub', rumah); while (sama.some(x => x.salinan === w.salinan)) w.salinan++;
  worlds.add(w); return w;
}

/** Tinggalkan tempat sekarang. Tempat yang jadi kosong ditutup, penontonnya dipulangkan. */
export function lepas(pl: Player) {
  const w = pl.world; if (!w) return;
  if (w.mode === 'hub') pl.balik = { w, at: [pl.s.x, pl.s.z, pl.s.yaw] };
  w.keluar(pl);
  if (!w.members.length) { worlds.delete(w); for (const q of [...w.penonton]) pulang(q); }
}
export function pindah(pl: Player, w: World, at: Titik | null = null, kabari = true) {
  lepas(pl); w.masuk(pl, at, kabari); worlds.add(w); pl.party.dirty = true;
}
export function tonton(pl: Player, w: World) { lepas(pl); w.duduk(pl); pl.party.dirty = true; }

/** Kembali ke tempat bersama yang terakhir, di titik yang sama. */
export function pulang(pl: Player) {
  const lama = pl.world; if (lama.mode === 'hub') return;
  const b = pl.balik, kalah = lama.mode === 'pvp' && !lama.over && !pl.menonton;
  const w = b && worlds.has(b.w) && b.w.members.length < PENUH + LEBIH ? b.w : hub(lama.io, b?.w.map ?? (pl.p.house ? '00_aula_akademi' : '00a_mansion_gerbang'), b?.w.rumah ?? pl.p.house);
  pindah(pl, w, b?.at ?? null);
  if (kalah) { pl.toast('Kamu meninggalkan duel, jadi dihitung kalah.', 'buruk'); for (const m of lama.members) m.toast(`${pl.name} meninggalkan duel.`); }
  for (const o of online.values()) if (o.tunggu === pl) { const e = keSamping(o, pl); if (e) o.toast(e, 'buruk'); }
}

/** Pindah ke samping seseorang. Kalau orang itu masih bertarung, perpindahannya menunggu sampai selesai. Mengembalikan alasan kalau tidak bisa. */
export function keSamping(pl: Player, t: Player): string | null {
  pl.tunggu = null;
  if (!online.has(t.id)) return `${t.name} sudah keluar dari permainan.`;
  const w = t.world;
  if (w.mode !== 'hub') { pl.tunggu = t; pl.toast(`${t.name} masih ${t.menonton ? 'menonton duel' : 'bertarung'}. Kamu dipindahkan begitu selesai.`); return null; }
  if (!pl.p.house && w.map !== '00a_mansion_gerbang') return `Pilih asramamu dulu, baru bisa menyusul ${t.name}.`;
  if (w === pl.world) {
    const [x, z] = w.titikDekat(t.s.x, t.s.z), yaw = Math.atan2(t.s.x - x, t.s.z - z);
    if (Math.hypot(pl.s.x - t.s.x, pl.s.z - t.s.z) > 4 && !blocked(w.m, x, z)) { Object.assign(pl.s, { x, z, yaw }); pl.send('pos', [x, z, yaw]); }
    return null;
  }
  if (w.members.length >= PENUH + LEBIH) return `Tempat ${t.name} sedang penuh sekali. Coba lagi sebentar.`;
  const [x, z] = w.titikDekat(t.s.x, t.s.z); pindah(pl, w, [x, z, Math.atan2(t.s.x - x, t.s.z - z)]);
  return null;
}
