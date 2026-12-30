/**
 * Semua ajakan bermain bersama: undangan tim, tantangan duel, tombol Siap sebelum ekspedisi, tanding ulang, dan permintaan teman.
 * Aturannya satu: tidak ada yang dimulai sebelum orangnya menjawab.
 */
import type { Server } from 'socket.io';
import { EXPEDITIONS, MAPS, type MapId } from '../shared/maps.ts';
import type { JenisKartu, KartuDTO, TungguDTO } from '../shared/protocol.ts';
import { codes, Party } from './party.ts';
import type { Player } from './player.ts';
import { keSamping, lepas, online, pindah, worlds } from './tempat.ts';
import { daftar, World } from './world.ts';

export const LAMA = { kartu: 30_000, siap: 20_000, jeda: 60_000 };

type Isi = Pick<KartuDTO, 'judul' | 'teks' | 'catatan' | 'ya' | 'tidak'>;
interface Ajakan {
  jenis: JenisKartu; dari: Player; map?: MapId;
  isi: (p: Player) => Isi;
  /** Judul di layar pengajak selama menunggu jawaban; kosong = tidak perlu ditampilkan. */
  tunggu?: string;
  /** true: harus diterima semua orang (duel). false: yang menerima saja yang ikut. */
  semua?: boolean;
  /** Alasan jawaban "ya" belum bisa diterima; kartunya tetap terbuka. */
  cek?: (p: Player) => string | null;
  jadi: (ya: Player[]) => void;
  batal?: (oleh: Player | null) => void;
}
interface Tawaran extends Ajakan { id: number; mulai: number; sampai: number; orang: Map<Player, boolean | null> }
const tawaran = new Map<number, Tawaran>();
let no = 0;
/** Jeda antar-ajakan ke orang yang sama: kunci -> boleh lagi pada waktu ini. */
const jeda = new Map<string, number>();
const sisaJeda = (k: string) => Math.max(0, Math.ceil(((jeda.get(k) ?? 0) - Date.now()) / 1000));
const beriJeda = (k: string, ms: number) => { jeda.set(k, Date.now() + ms); };

const kartu = (o: Tawaran, p: Player): KartuDTO => ({ id: o.id, jenis: o.jenis, dari: o.dari.siapa(), map: o.map, ms: Math.max(0, o.sampai - Date.now()), total: o.sampai - o.mulai, ...o.isi(p) });
function kabari(o: Tawaran) {
  if (o.tunggu) o.dari.send('tunggu', { id: o.id, jenis: o.jenis, judul: o.tunggu, map: o.map, ms: Math.max(0, o.sampai - Date.now()), total: o.sampai - o.mulai, orang: [...o.orang].map(([p, jawab]) => ({ ...p.siapa(), jawab })) } satisfies TungguDTO);
}
function tawarkan(a: Ajakan, kepada: Player[], ms: number) {
  const mulai = Date.now(), o: Tawaran = { ...a, id: ++no, mulai, sampai: mulai + ms, orang: new Map(kepada.map(p => [p, null])) };
  tawaran.set(o.id, o); for (const p of kepada) p.send('kartu', kartu(o, p)); kabari(o);
}
function tutup(o: Tawaran) {
  tawaran.delete(o.id); for (const p of o.orang.keys()) p.send('kartu:hapus', o.id); if (o.tunggu) o.dari.send('tunggu:hapus', o.id);
}
function selesai(o: Tawaran) { tutup(o); o.jadi([...o.orang].filter(([, y]) => y).map(([p]) => p)); }
function batalkan(o: Tawaran, oleh: Player | null) { tutup(o); o.batal?.(oleh); }

export function jawab(pl: Player, id: number, ya: boolean): string | null {
  const o = tawaran.get(id);
  if (!o || o.orang.get(pl) !== null) return 'Ajakan ini sudah tidak berlaku.';
  if (ya) { const e = o.cek?.(pl); if (e) return e; }
  o.orang.set(pl, ya); pl.send('kartu:hapus', o.id);
  if (!ya && o.semua) batalkan(o, pl);
  else if ([...o.orang.values()].every(v => v !== null)) selesai(o);
  else kabari(o);
  return null;
}
/** Pengajak membatalkan ajakannya sendiri. */
export function tarik(pl: Player, id: number): string | null {
  const o = tawaran.get(id); if (!o || o.dari !== pl) return 'Ajakan ini sudah tidak berlaku.';
  tutup(o); for (const [p, y] of o.orang) if (y !== false && o.jenis !== 'teman') p.toast(`${pl.name} membatalkan ajakannya.`);
  return null;
}
/** Ketua berangkat tanpa menunggu yang belum menjawab. */
export function sekarang(pl: Player, id: number): string | null {
  const o = tawaran.get(id); if (!o || o.dari !== pl || o.jenis !== 'siap') return 'Ajakan ini sudah tidak berlaku.';
  selesai(o); return null;
}
/** Dipanggil tiap tick: ajakan yang waktunya habis. Diam dianggap belum bisa ikut. */
export function kedaluwarsa() {
  const now = Date.now();
  for (const o of [...tawaran.values()]) if (now >= o.sampai) { if (o.semua || o.jenis !== 'siap') batalkan(o, null); else selesai(o); }
}
export function sapuJeda() { const now = Date.now(); for (const [k, t] of jeda) if (t < now) jeda.delete(k); }
/** Pemain mulai bertarung atau pergi: ajakan yang menyangkut dirinya ditutup. Permintaan teman dibiarkan kecuali ia benar-benar pergi. */
export function lupakan(pl: Player, pergi = false) {
  for (const o of [...tawaran.values()]) {
    if (o.jenis === 'teman' && !pergi) continue;
    if (o.dari === pl) tutup(o); else if (o.orang.get(pl) === null) jawab(pl, o.id, false);
  }
}
/** Setelah tersambung lagi, kartu yang masih berlaku ditampilkan ulang. */
export function ulangi(pl: Player) { for (const o of tawaran.values()) { if (o.orang.get(pl) === null) pl.send('kartu', kartu(o, pl)); if (o.dari === pl) kabari(o); } }
const menunggu = (pl: Player, j: JenisKartu[], t?: Player) => [...tawaran.values()].some(o => o.dari === pl && j.includes(o.jenis) && (!t || o.orang.has(t)));

/** Boleh diajak? Setelan "teman saja" atau "tidak ada", bisukan, dan koneksi diperiksa di sini. */
function tolakDari(me: Player, t: Player): string | null {
  if (t === me) return 'Itu kamu sendiri.';
  if (!t.sock) return `${t.name} sedang tidak tersambung.`;
  if (me.party === t.party) return null;
  const a = t.p.sosial.undang;
  return t.bisu.has(me.id) || a === 'tidak' || (a === 'teman' && !t.teman.has(me.id)) ? `${t.name} sedang tidak menerima undangan.` : null;
}

// ================= TIM =================
export function undang(me: Player, t: Player): string | null {
  const e = tolakDari(me, t); if (e) return e;
  if (t.tarung) return `${t.name} sedang bertarung. Coba lagi nanti.`;
  const sama = me.party === t.party;
  if (!sama && me.party.locked && me.party.host !== me) return 'Tim sedang dikunci ketua.';
  if (menunggu(me, ['tim'], t)) return `Undanganmu untuk ${t.name} masih menunggu jawaban.`;
  const k = `tim ${me.id} ${t.id}`, s = sisaJeda(k); if (s) return `Tunggu ${s} detik sebelum mengundang ${t.name} lagi.`;
  beriJeda(k, 5000);
  tawarkan({
    jenis: 'tim', dari: me,
    isi: p => ({
      judul: me.name, teks: sama ? 'mengajakmu ke tempatnya.' : me.world.mode === 'coop' && me.world.bisaSusul ? `mengajakmu ikut bertarung di ${me.world.m.nama}.` : 'mengundangmu masuk ke timnya.',
      catatan: !sama && p.party.members.length > 1 ? 'Kamu akan keluar dari timmu yang sekarang.' : undefined, ya: 'Terima', tidak: 'Tolak',
    }),
    jadi: ([p]) => {
      if (!p) { beriJeda(k, 30_000); me.toast(`${t.name} belum bisa ikut sekarang.`); return; }
      if (p.party !== me.party) {
        if (me.party.penuh) p.toast(`Tim ${me.name} sudah penuh, jadi kamu hanya pindah ke sampingnya.`);
        else { me.party.add(p); p.toast(`Kamu masuk ke tim ${me.name}.`, 'baik'); }
      } else me.toast(`${p.name} menuju tempatmu.`, 'baik');
      if (p.party === me.party && p.p.house && me.world.bisaSusul) { masukEkspedisi(p, me.world); return; }
      const e = keSamping(p, me); if (e) p.toast(e, 'buruk');
    },
    batal: () => { beriJeda(k, 30_000); me.toast(`${t.name} tidak menjawab undanganmu.`); },
  }, [t], LAMA.kartu);
  return null;
}
/** Keluar dari tim: dapat tim baru berisi dirinya sendiri. */
export function sendiri(pl: Player) { const lama = pl.party; lama.remove(pl); new Party(lama.io, pl); }
/** Masuk lewat kode atau tautan undangan dari luar game. */
export function gabungKode(me: Player, code: string): string | null {
  const t = codes.get(code);
  if (!t) return 'Tim itu tidak ada atau sudah bubar.';
  if (t === me.party) return null;
  if (t.kicked.has(me.id)) return 'Kamu tidak bisa masuk ke tim ini lagi.';
  if (t.locked) return 'Tim sedang dikunci ketuanya.';
  if (t.penuh) return 'Tim sudah penuh (4/4).';
  if (!me.p.house) return 'Pilih asrama dulu.';
  if (me.tarung) return 'Selesaikan dulu pertarunganmu.';
  t.add(me);
  if (t.host.world.bisaSusul) me.toast('Timmu sedang ekspedisi. Tekan Susul untuk ikut.'); else { const e = keSamping(me, t.host); if (e) me.toast(e); }
  return null;
}

// ================= EKSPEDISI =================
export function berangkat(me: Player, map: MapId): string | null {
  const t = me.party, i = EXPEDITIONS.indexOf(map), M = MAPS[map];
  if (!me.p.house) return 'Pilih asrama dulu.';
  if (t.host !== me) return 'Hanya ketua tim yang bisa memilih map.';
  if (me.tarung) return 'Selesaikan dulu pertarunganmu.';
  if (t.members.length === 1 && me.p.tut < 4) return 'Selesaikan latihan pertama di Aula Besar dulu.';
  if (i > me.p.cleared) return 'Taklukkan boss tingkat sebelumnya untuk membuka map ini.';
  if (menunggu(me, ['siap', 'duel', 'ulang'])) return 'Masih menunggu jawaban ajakanmu yang tadi.';
  const lain = t.members.filter(m => m !== me && m.sock && !m.tarung), siap = lain.filter(m => m.p.house);
  for (const m of lain) if (!m.p.house) m.toast('Timmu mau berangkat. Pilih asramamu dulu supaya bisa ikut.', 'buruk');
  if (!siap.length) { mulaiEkspedisi(me, [me], map); return null; }
  tawarkan({
    jenis: 'siap', dari: me, map, tunggu: `Berangkat ke ${M.nama}`,
    isi: () => ({ judul: M.nama, teks: `${me.name} mengajak tim berangkat. Tingkat ${M.tier}.`, catatan: 'Kalau belum bisa, kamu tetap di tim dan boleh menyusul.', ya: 'Siap', tidak: 'Nanti' }),
    jadi: ya => mulaiEkspedisi(me, [me, ...ya], map),
  }, siap, LAMA.siap);
  return null;
}
function mulaiEkspedisi(me: Player, orang: Player[], map: MapId) {
  if (!me.sock || me.tarung) { for (const p of orang) p.toast('Ketua tim belum bisa berangkat.'); return; }
  const ikut = orang.filter(p => p === me || (p.sock && p.party === me.party && !p.tarung)), w = new World(me.world.io, map, 'coop'); worlds.add(w);
  for (const p of ikut) { lupakan(p); p.tunggu = null; pindah(p, w, null, false); }
  w.mulai();
}
function masukEkspedisi(p: Player, w: World) {
  lupakan(p); p.tunggu = null; for (const m of w.members) m.toast(`${p.name} menyusul!`, 'baik'); pindah(p, w);
}
export function susul(me: Player): string | null {
  const w = me.party.members.find(m => m.world.mode === 'coop' && !m.world.over)?.world;
  if (!w) return 'Timmu tidak sedang ekspedisi.';
  if (w === me.world) return null;
  if (!me.p.house) return 'Pilih asrama dulu.';
  if (me.tarung) return 'Selesaikan dulu pertarunganmu.';
  if (!w.bisaSusul) return w.stage.boss !== null ? 'Boss sudah muncul. Tunggu sampai mereka selesai.' : 'Ekspedisinya sudah penuh.';
  masukEkspedisi(me, w); return null;
}

// ================= DUEL =================
const siapDuel = (p: Player): string | null => (!p.sock ? `${p.name} sedang tidak tersambung.` : !p.p.house ? `${p.name} belum memilih asrama.` : p.tarung ? `${p.name} sedang bertarung.` : null);
function ajakDuel(me: Player, tim: Player[][], jenis: 'duel' | 'ulang'): string | null {
  const semua = tim.flat(), dua = semua.length === 4, sisi = tim.map(s => daftar(s.map(p => p.name)));
  if (!me.p.house) return 'Pilih asrama dulu.';
  if (me.tarung) return 'Selesaikan dulu pertarunganmu.';
  for (const p of semua) if (p !== me) { const e = siapDuel(p) ?? (jenis === 'ulang' ? null : tolakDari(me, p)); if (e) return e; }
  if (menunggu(me, ['duel', 'ulang', 'siap'])) return 'Masih menunggu jawaban ajakanmu yang tadi.';
  const kunci = semua.filter(p => p !== me).map(p => `${jenis} ${me.id} ${p.id}`);
  for (const k of kunci) { const s = sisaJeda(k); if (s) return `Tunggu ${s} detik sebelum menantang orang yang sama lagi.`; }
  if (jenis === 'duel') for (const k of kunci) beriJeda(k, LAMA.jeda);
  tawarkan({
    jenis, dari: me, map: '05_arena_duel', semua: true, tunggu: dua ? `Duel ${sisi[0]} lawan ${sisi[1]}` : `Menantang ${sisi[1]}`,
    isi: () => ({ judul: me.name, teks: jenis === 'ulang' ? 'ingin tanding ulang.' : dua ? 'mengajak duel 2 lawan 2.' : 'menantangmu duel 1 lawan 1.', catatan: dua ? `${sisi[0]} melawan ${sisi[1]}` : undefined, ya: 'Terima', tidak: 'Tolak' }),
    cek: p => siapDuel(p) && (p.p.house ? 'Selesaikan dulu pertarunganmu.' : 'Pilih asrama dulu.'),
    jadi: () => mulaiDuel(tim),
    batal: oleh => { if (jenis === 'ulang') for (const k of kunci) beriJeda(k, LAMA.jeda); for (const p of semua) if (p !== oleh) p.toast(oleh ? `${oleh.name} belum bisa duel sekarang.` : 'Ajakan duel tidak dijawab semua pemain.'); },
  }, semua.filter(p => p !== me), LAMA.kartu);
  return null;
}
export function mulaiDuel(tim: Player[][]) {
  const semua = tim.flat(), e = semua.map(siapDuel).find(Boolean);
  if (e) { for (const p of semua) p.toast(`Duel batal. ${e}`, 'buruk'); return; }
  const w = new World(semua[0].world.io, '05_arena_duel', 'pvp'); worlds.add(w); w.tim = tim;
  for (const p of tim[0].flatMap((a, i) => [a, tim[1][i]])) { lupakan(p); p.tunggu = null; pindah(p, w, null, false); }
  w.mulai();
}
export const tantang = (me: Player, t: Player) => (t === me ? 'Itu kamu sendiri.' : ajakDuel(me, [[me], [t]], 'duel'));
/** Dua tim berdua, atau satu tim berempat yang dibagi dua. */
export function tantangTim(me: Player, t: Player | null): string | null {
  const a = me.party.members, b = t?.party.members;
  if (!t || t.party === me.party) {
    if (a.length !== 4) return 'Duel di dalam tim butuh tepat 4 orang.';
    const [x, ...s] = [me, ...a.filter(m => m !== me)]; return ajakDuel(me, [[x, s[0]], [s[1], s[2]]], 'duel');
  }
  if (a.length !== 2 || b!.length !== 2) return 'Duel 2 lawan 2 butuh dua tim berisi 2 orang.';
  return ajakDuel(me, [[me, a.find(m => m !== me)!], [t, b!.find(m => m !== t)!]], 'duel');
}
export function tandingUlang(me: Player): string | null {
  const t = me.duelTadi; if (!t) return 'Belum ada duel yang bisa diulang.';
  return ajakDuel(me, t[0].includes(me) ? t : [t[1], t[0]], 'ulang');
}

// ================= TEMAN =================
export function kartuTeman(me: Player, t: Player, jadi: () => void) {
  if (menunggu(me, ['teman'], t)) return;
  if (t.tarung) { t.toast(`${me.name} ingin berteman. Jawab nanti di daftar Teman.`); return; }
  tawarkan({ jenis: 'teman', dari: me, isi: () => ({ judul: me.name, teks: 'ingin berteman denganmu.', ya: 'Terima', tidak: 'Nanti' }), jadi: ([p]) => { if (p) jadi(); } }, [t], LAMA.kartu);
}

/** Pemain benar-benar keluar dari permainan. */
export function hilang(pl: Player) {
  lupakan(pl, true); lepas(pl); pl.party.remove(pl);
  for (const o of online.values()) if (o.tunggu === pl) { o.tunggu = null; o.toast(`${pl.name} sudah keluar dari permainan.`); }
}
