/** Chat, teman, daftar online, bisukan, dan laporan. */
import type { Server } from 'socket.io';
import { ALASAN_LAPOR, CHAT_MAKS, SALURAN, type ChatDTO, type Izin, type OrangDTO, type Saluran, type SiapaDTO, type TemanDTO } from '../shared/protocol.ts';
import { limited, sensor } from './batas.ts';
import { mintaTeman, permintaan, putusTeman, siapaIni, simpanLaporan, TEMAN_MAKS, temanDari, terimaTeman } from './db.ts';
import type { Player } from './player.ts';
import { online } from './tempat.ts';
import { kartuTeman } from './undangan.ts';
import { siaran } from './world.ts';

// ================= CHAT =================
const RIWAYAT = 50;
const global: ChatDTO[] = [];
let no = 0;
/** Satu baris tanpa karakter pengatur, panjang dibatasi, kata kasar disamarkan. */
const rapikan = (raw: unknown) => sensor(String(raw ?? '').slice(0, CHAT_MAKS * 2).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().replace(/^(.{0,160}).*$/su, '$1'));

export function chat(me: Player, ke: Saluran, raw: unknown, id?: unknown): string | null {
  if (!SALURAN.includes(ke)) return 'Kolom chat tidak dikenal.';
  const teks = rapikan(raw); if (!teks) return 'Tulis pesannya dulu.';
  if (me.p.guest && ke === 'global') return 'Tamu hanya bisa membaca chat Global. Buat akun untuk ikut menulis.';
  if (limited('chat' + me.id, 5, 6000) || (ke === 'global' && limited('chatg' + me.id, 2, 6000))) return 'Pelan-pelan. Tunggu beberapa detik.';
  const ulang = `${ke}:${teks}`; if (me.ucap.at(-1)?.teks === ulang && limited('ulang' + me.id, 1, 15_000)) return 'Pesan yang sama baru saja terkirim.';
  const m: ChatDTO = { n: ++no, ke, dari: me.siapa(), teks, t: Date.now() };
  let tuju: Iterable<Player>;
  if (ke === 'global') { global.push(m); if (global.length > RIWAYAT) global.shift(); tuju = online.values(); }
  else if (ke === 'sekitar') tuju = [...me.world.members, ...me.world.penonton];
  else if (ke === 'tim') { if (me.party.members.length < 2) return 'Kamu belum punya teman satu tim.'; tuju = me.party.members; }
  else {
    const t = online.get(String(id)); if (!me.teman.has(String(id))) return 'Pesan pribadi hanya untuk teman.';
    if (!t?.sock) return 'Temanmu sedang tidak online.';
    m.untuk = { id: t.id, name: t.name }; tuju = [me, t];
  }
  const baca = [...tuju].filter(p => !p.bisu.has(me.id));
  me.ucap.push({ teks: ulang, siapa: ke === 'global' ? null : new Set(baca.map(p => p.id)) }); if (me.ucap.length > 12) me.ucap.shift();
  for (const p of baca) p.send('chat', m);
  return null;
}
export const riwayat = (me: Player) => global.filter(m => !m.dari || !me.bisu.has(m.dari.id));

/** Kabar akademi: berita yang sama tidak diulang dalam 10 menit. */
export function pasangKabar(io: Server) {
  siaran.kabar = (teks, kunci) => {
    if (limited('kabar' + kunci, 1, 600_000)) return;
    const m: ChatDTO = { n: ++no, ke: 'global', dari: null, teks: sensor(teks), t: Date.now() };
    global.push(m); if (global.length > RIWAYAT) global.shift(); io.emit('chat', m);
  };
}

// ================= DAFTAR ONLINE =================
export const jumlah = () => { let n = 0; for (const p of online.values()) if (p.sock) n++; return n; };
const rinci = (p: Player): OrangDTO => ({ ...p.siapa(), di: p.tempat(), sibuk: p.tarung, tim: p.party.members.length, tamu: p.p.guest });
export const seorang = (id: string): OrangDTO | null => { const p = online.get(id); return p?.sock ? rinci(p) : null; };
/** Teman dan orang di tempat yang sama didahulukan. */
export function orang(me: Player, cari: unknown): OrangDTO[] {
  const q = String(cari ?? '').trim().toLowerCase().slice(0, 20), nilai = (p: Player) => (p.party === me.party ? 4 : 0) + (me.teman.has(p.id) ? 2 : 0) + (p.world === me.world ? 1 : 0);
  return [...online.values()].filter(p => p !== me && p.sock && (!q || p.name.toLowerCase().includes(q))).sort((a, b) => nilai(b) - nilai(a) || a.name.localeCompare(b.name)).slice(0, 100).map(rinci);
}

// ================= TEMAN =================
const perluAkun = 'Buat akun dulu supaya daftar temanmu tersimpan.';
const kirimTeman = (...p: (Player | undefined)[]) => { for (const q of p) q?.send('teman', [...q.teman]); };
function jadian(a: string, b: string) {
  const [x, y] = [online.get(a), online.get(b)]; x?.teman.add(b); y?.teman.add(a); kirimTeman(x, y);
  const [m, n] = [siapaIni(a)?.name, siapaIni(b)?.name]; x?.toast(`Kamu dan ${n} sekarang berteman.`, 'baik'); y?.toast(`Kamu dan ${m} sekarang berteman.`, 'baik');
}
export function tambahTeman(me: Player, id: string): string | { status: string } {
  const t = online.get(id);
  if (me.p.guest) return perluAkun;
  if (!t || t === me) return 'Pemain itu sudah tidak online.';
  if (t.p.guest) return `${t.name} masih tamu, jadi belum bisa jadi teman.`;
  if (me.teman.size >= TEMAN_MAKS) return `Daftar teman penuh (${TEMAN_MAKS}).`;
  if (limited('minta' + me.id, 10, 60_000)) return 'Terlalu banyak permintaan. Tunggu sebentar.';
  const s = mintaTeman(me.id, t.id);
  if (s === 'jadi') jadian(me.id, t.id);
  else if (s === 'terkirim' && !t.bisu.has(me.id)) kartuTeman(me, t, () => { if (terimaTeman(me.id, t.id)) jadian(me.id, t.id); });
  return s === 'sudah' ? `${t.name} sudah temanmu.` : { status: s };
}
/** Jawaban dari daftar permintaan di panel Teman. */
export function jawabTeman(me: Player, dari: string, ya: boolean): string | null {
  if (!permintaan(me.id).includes(dari)) return 'Permintaan itu sudah tidak ada.';
  if (!ya) { putusTeman(dari, me.id); return null; }
  if (me.teman.size >= TEMAN_MAKS) return `Daftar teman penuh (${TEMAN_MAKS}).`;
  if (terimaTeman(dari, me.id)) jadian(dari, me.id);
  return null;
}
export function hapusTeman(me: Player, id: string) { putusTeman(me.id, id); const t = online.get(id); me.teman.delete(id); t?.teman.delete(me.id); kirimTeman(me, t); }
export function daftarTeman(me: Player): { teman: TemanDTO[]; minta: SiapaDTO[] } {
  const teman = [...me.teman].flatMap((id): TemanDTO[] => { const p = online.get(id), s = p?.siapa() ?? siapaIni(id); return s ? [{ ...s, di: p?.sock ? p.tempat() : null, sibuk: !!p?.tarung, tim: p?.party.members.length ?? 0 }] : []; });
  return { teman: teman.sort((a, b) => +!!b.di - +!!a.di || a.name.localeCompare(b.name)), minta: permintaan(me.id).flatMap(id => siapaIni(id) ?? []) };
}
/** Baru masuk: kabari teman yang sedang online, dan beri tahu siapa saja yang sudah ada. */
export function sapaTeman(me: Player) {
  me.teman = new Set(temanDari(me.id)); const ada = [...me.teman].flatMap(id => { const p = online.get(id); return p?.sock ? [p] : []; });
  for (const p of ada) if (!p.bisu.has(me.id)) p.toast(`${me.name} sedang online.`, 'baik');
  if (ada.length) me.toast(ada.length === 1 ? `Temanmu ${ada[0].name} sedang online.` : `${ada.length} temanmu sedang online.`, 'baik');
}

// ================= KEAMANAN =================
export function bisukan(me: Player, id: string, ya: boolean): string | null {
  const s = me.p.sosial;
  if (!ya) { s.bisu = s.bisu.filter(b => b.id !== id); me.bisu.delete(id); me.touch(); return null; }
  const t = online.get(id); if (!t || t === me) return 'Pemain itu sudah tidak online.';
  if (!me.bisu.has(id)) { s.bisu = [...s.bisu, { id, name: t.name }].slice(-100); me.bisu = new Set(s.bisu.map(b => b.id)); me.touch(); }
  return null;
}
export function aturIzin(me: Player, v: Izin): string | null {
  if (!['semua', 'teman', 'tidak'].includes(v)) return 'Pilihan tidak dikenal.';
  me.p.sosial.undang = v; me.touch(); return null;
}
/** Laporan disimpan bersama pesan terakhir orang itu, hanya yang memang terbaca oleh pelapornya. Dibaca pemilik server lewat "velmoria laporan". */
export function laporkan(me: Player, id: string, alasan: unknown): string | null {
  const t = online.get(id); if (!t || t === me) return 'Pemain itu sudah tidak online.';
  if (!ALASAN_LAPOR.includes(alasan as never)) return 'Pilih alasannya dulu.';
  if (limited(`lapor${me.id}${id}`, 1, 600_000) || limited('lapor' + me.id, 5, 600_000)) return 'Laporanmu sudah tersimpan.';
  simpanLaporan(me.siapa(), t.siapa(), alasan as string, t.ucap.filter(u => !u.siapa || u.siapa.has(me.id)).map(u => u.teks)); return null;
}
