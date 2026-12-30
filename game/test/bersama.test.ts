/** Main bersama: tempat bersama, undangan, tombol Siap, duel, penonton, chat, dan teman. Tanpa jaringan, supaya batas waktunya bisa dipercepat. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALASAN_LAPOR } from '../shared/protocol.ts';
import type { P } from './bot.ts';
process.env.VELMORIA_PENUH = '6';
const { db, got, io, jalan, mk, Party, tim } = await import('./bot.ts');
const { hub, online, pindah, pulang, tonton, worlds } = await import('../server/tempat.ts');
const U = await import('../server/undangan.ts');
const { bisukan, chat, daftarTeman, jawabTeman, laporkan, orang, tambahTeman, aturIzin } = await import('../server/sosial.ts');
const { kasar, sensor } = await import('../server/batas.ts');
U.LAMA.kartu = 60; U.LAMA.siap = 60;
const tidur = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Pemain yang baru masuk: berdiri di Mansion, timnya hanya berisi dirinya. */
function hadir(nama: string, house: string | null = 'pyrendor', over: object = {}): P {
  const p = mk(house as string, over); p.p.name = nama; online.set(p.id, p); new Party(io, p); pindah(p, hub(io, '00a_mansion_gerbang', p.p.house)); p.loadTill = 0; return p;
}
const bubar = (...ps: P[]) => { for (const p of ps) { U.hilang(p); online.delete(p.id); } };
const siapkan = (...ps: P[]) => { for (const p of ps) p.loadTill = 0; };
/** Kartu terakhir yang masih terbuka di layar pemain ini. */
const kartu = (p: P) => { const tutup = new Set(got(p, 'kartu:hapus')); return got(p, 'kartu').filter(k => !tutup.has(k.id)).at(-1); };
const jawab = (p: P, ya: boolean) => { const k = kartu(p); assert.ok(k, `${p.name} tidak punya kartu`); return U.jawab(p, k.id, ya); };
const pesan = (p: P) => got(p, 'toast').map(t => t.teks).join(' | ');
const jarak = (a: P, b: P) => Math.hypot(a.s.x - b.s.x, a.s.z - b.s.z);
/** Dekatkan waktu ke ronde yang berjalan lalu tumbangkan `kalah`, sampai duelnya selesai. */
function tuntaskan(kalah: P[]) { const w = kalah[0].world; siapkan(...w.members); for (let r = 0; r < 2; r++) { jalan(w, 3.3); for (const p of kalah) w.hurtPlayer(p, 9999); jalan(w, 3); } return w; }

test('yang baru masuk bertemu di Mansion yang sama; kalau penuh dibuka salinannya', () => {
  const a = hadir('Ani', null), b = hadir('Budi', null);
  assert.equal(a.world, b.world, 'belum punya asrama pun sudah bertemu'); assert.equal(a.world.map, '00a_mansion_gerbang');
  assert.ok(a.world.dto(a).warga.some(m => m.id === b.id)); assert.ok(a.world.dto(a).titik[b.id]); assert.ok(jarak(a, b) > 1, 'tidak menumpuk');
  const lain = Array.from({ length: 5 }, (_, i) => hadir('Orang' + i, 'aetheris'));
  assert.equal(a.world.members.length, 6); assert.notEqual(lain[4].world, a.world); assert.equal(lain[4].world.salinan, 2);
  assert.notEqual(hub(io, '06_common_room', 'aetheris'), hub(io, '06_common_room', 'vesperyn'), 'tiap asrama punya ruang rekreasi sendiri');
  bubar(a); const c = hadir('Citra'); assert.equal(c.world, b.world, 'tempat yang longgar diisi lagi'); bubar(b, c, ...lain); assert.ok(![...worlds].some(w => w.map === '00a_mansion_gerbang'), 'tempat kosong ditutup');
});

test('undangan: diterima pindah ke samping pengundang dan masuk tim, ditolak tidak terjadi apa-apa', async () => {
  const a = hadir('Ani'), b = hadir('Budi', 'aetheris'); pindah(a, hub(io, '00_aula_akademi', 'pyrendor'));
  assert.equal(U.undang(a, b), null); assert.equal(kartu(b).jenis, 'tim'); assert.notEqual(a.party, b.party, 'belum ada yang terjadi sebelum dijawab'); assert.notEqual(a.world, b.world);
  assert.match(U.undang(a, b)!, /menunggu jawaban/);
  assert.equal(jawab(b, false), null); assert.notEqual(a.party, b.party); assert.match(pesan(a), /Budi belum bisa ikut/); assert.match(U.undang(a, b)!, /Tunggu \d+ detik/);
  // arah sebaliknya: B mengundang A
  assert.equal(U.undang(b, a), null); assert.equal(jawab(a, true), null); assert.equal(a.party, b.party); assert.equal(a.party.host, b); assert.equal(a.world, b.world); assert.ok(jarak(a, b) < 3.5, `jarak ${jarak(a, b)}`);
  // setelan penerima
  const c = hadir('Citra'), d = hadir('Dodi'); aturIzin(d, 'tidak'); assert.match(U.undang(c, d)!, /tidak menerima undangan/); aturIzin(d, 'teman'); assert.match(U.undang(c, d)!, /tidak menerima undangan/); assert.match(U.tantang(c, d)!, /tidak menerima undangan/);
  d.teman.add(c.id); assert.equal(U.undang(c, d), null); d.teman.clear(); aturIzin(d, 'semua'); jawab(d, false);
  // diam sampai waktunya habis
  assert.equal(U.undang(d, c), null); await tidur(80); U.kedaluwarsa(); assert.equal(kartu(c), undefined); assert.match(pesan(d), /Citra tidak menjawab/); assert.match(U.jawab(c, got(c, 'kartu').at(-1).id, true)!, /tidak berlaku/);
  // tim penuh: tetap dipindahkan, tetapi tidak masuk tim
  const e = hadir('Eka'), f = hadir('Fajar'); a.party.add(e); a.party.add(f); assert.ok(b.party.penuh); assert.equal(U.undang(b, c), null); jawab(c, true); assert.notEqual(c.party, b.party); assert.match(pesan(c), /sudah penuh/);
  bubar(a, b, c, d, e, f);
});

test('kode undangan dari luar game', () => {
  const a = hadir('Ani'), b = hadir('Budi', null), kode = a.party.open(); pindah(a, hub(io, '00_aula_akademi', 'pyrendor'));
  assert.match(U.gabungKode(b, kode)!, /Pilih asrama/); b.p.house = 'aetheris'; a.party.locked = true; assert.match(U.gabungKode(b, kode)!, /dikunci/); a.party.locked = false;
  assert.equal(U.gabungKode(b, kode), null); assert.equal(b.party, a.party); assert.equal(b.world, a.world); assert.match(U.gabungKode(hadir('Citra'), '0000')!, /tidak ada/);
  bubar(a, b, ...[...online.values()]);
});

test('berangkat bersama: Siap ikut, Nanti tetap di tempat dan boleh menyusul sampai boss muncul', async () => {
  const a = hadir('Ani', 'pyrendor', { cleared: 2 }), b = hadir('Budi', 'aetheris'), c = hadir('Citra', 'alderhart'), d = hadir('Dodi', 'vesperyn'); for (const p of [b, c, d]) a.party.add(p);
  assert.match(U.berangkat(b, '01_hutan_kabut')!, /ketua/); assert.match(U.berangkat(a, '04_benteng_gerhana')!, /Taklukkan/);
  assert.equal(U.berangkat(a, '03_katakomba_bara'), null); assert.equal(a.world.mode, 'hub', 'belum berangkat sebelum dijawab'); for (const p of [b, c, d]) assert.equal(kartu(p).jenis, 'siap');
  const lobi = c.world; assert.equal(jawab(b, true), null); assert.equal(jawab(c, false), null); assert.deepEqual(got(a, 'tunggu').at(-1).orang.map((o: any) => o.jawab), [true, false, null]);
  await tidur(80); U.kedaluwarsa(); // D diam saja
  const w = a.world; assert.equal(w.map, '03_katakomba_bara'); assert.deepEqual(w.members, [a, b]); assert.equal(c.world, lobi); assert.equal(d.world, lobi); assert.equal(c.party, a.party, 'tetap di tim');
  assert.deepEqual(a.party.dto().misi, { map: '03_katakomba_bara', susul: true, ikut: [a.id, b.id] });
  siapkan(a, b); jalan(w, 2.5); const n = w.enemies.length; assert.ok(n > 0);
  assert.equal(U.susul(c), null); assert.equal(c.world, w); assert.equal(w.members.length, 3);
  // boss muncul: tidak bisa disusul lagi, dan kekuatannya mengikuti jumlah peserta
  siapkan(c); w.stage.wave = w.stage.waves - 1; for (const e of w.enemies) e.dead = true; w.nextWave(); assert.notEqual(w.stage.boss, null); assert.match(U.susul(d)!, /Boss sudah muncul/); assert.ok(w.enemies.at(-1)!.maxHp > w.enemies.at(-1)!.def.hp);
  // B murid baru: dapat hadiah, tetapi petanya sendiri tetap harus dibuka berurutan
  const tinta = b.p.ink; w.over = true; w.victory(); assert.ok(b.p.ink > tinta); assert.equal(b.p.cleared, 0); assert.equal(a.p.cleared, 3); assert.equal(got(b, 'result')[0].win, true);
  assert.ok(w.tutupPada > w.t); for (const p of [a, b, c]) pulang(p); assert.equal(a.world, lobi, 'pulang ke tempat semula'); assert.equal(a.party.members.length, 4); assert.ok(!worlds.has(w));
  bubar(a, b, c, d);
});

test('ekspedisi yang berakhir langsung dikabarkan ke anggota tim yang tidak ikut', () => {
  const a = hadir('Ani'), b = hadir('Budi'); a.party.add(b); a.p.cleared = 2; assert.equal(U.berangkat(a, '02_menara_kristal'), null); jawab(b, false); const w = a.world; assert.equal(w.mode, 'coop'); assert.equal(b.world.mode, 'hub'); siapkan(a);
  assert.equal(b.party.dto().misi?.susul, true); a.party.dirty = false; for (let i = 0; i < 3 && !w.over; i++) { w.hurtPlayer(a, 9999); jalan(w, 3); }
  assert.ok(w.over, 'semua peserta tumbang'); assert.ok(a.party.dirty, 'tim harus dikabari'); assert.equal(b.party.dto().misi, null); bubar(a, b);
});
test('semua menjawab Siap atau ketua menekan Berangkat sekarang: langsung jalan', () => {
  const a = hadir('Ani'), b = hadir('Budi'), c = hadir('Citra'); a.party.add(b); a.party.add(c);
  U.berangkat(a, '01_hutan_kabut'); jawab(b, true); assert.equal(a.world.mode, 'hub'); assert.equal(U.sekarang(b, kartu(c).id), 'Ajakan ini sudah tidak berlaku.'); assert.equal(U.sekarang(a, kartu(c).id), null); assert.deepEqual(a.world.members, [a, b]); assert.equal(kartu(c), undefined);
  // undangan dari dalam ekspedisi: teman langsung ikut bertarung
  const d = hadir('Dodi'); assert.equal(U.undang(a, d), null); assert.match(kartu(d).teks, /ikut bertarung/); jawab(d, true); assert.equal(d.world, a.world); assert.equal(d.party, a.party);
  assert.match(U.undang(c, d)!, /sedang bertarung/); bubar(a, b, c, d);
});

test('duel 1 lawan 1: harus diterima, tidak perlu satu tim, lalu kembali ke tempat semula', () => {
  const a = hadir('Ani'), b = hadir('Budi', 'aetheris'), z = hadir('Zaki', null); assert.match(U.tantang(a, z)!, /belum memilih asrama/); assert.match(U.tantang(z, a)!, /Pilih asrama/);
  assert.equal(U.tantang(a, b), null); assert.equal(a.world.mode, 'hub'); assert.match(kartu(b).teks, /menantangmu duel 1 lawan 1/); jawab(b, false); assert.equal(a.world.mode, 'hub'); assert.match(pesan(a), /Budi belum bisa duel/); assert.match(U.tantang(a, b)!, /Tunggu \d+ detik/, 'jeda satu menit untuk orang yang sama');
  Object.assign(a.s, { x: a.s.x + 1 }); const asal = [a.s.x, a.s.z], lobi = a.world, timA = a.party;
  assert.equal(U.tantang(b, a), null); jawab(a, true); const w = a.world; assert.equal(w, b.world); assert.equal(w.mode, 'pvp'); assert.notEqual(a.party, b.party); assert.notEqual(a.s.team, b.s.team);
  assert.match(U.tantang(z, a) ?? '', /Pilih asrama/); z.p.house = 'vesperyn'; assert.match(U.tantang(z, a)!, /sedang bertarung/);
  tuntaskan([b]); assert.ok(w.over); const r = got(a, 'result')[0]; assert.deepEqual([r.win, r.ink, r.points], [true, 35, 20]); assert.deepEqual([got(b, 'result')[0].win, got(b, 'result')[0].ink], [false, 15]); assert.ok(!b.s.down, 'yang kalah berdiri lagi');
  assert.ok(w.tutupPada - w.t <= 15); pulang(a); assert.equal(a.world, lobi); assert.ok(Math.hypot(a.s.x - asal[0], a.s.z - asal[1]) < 2, 'titik yang sama'); assert.equal(a.party, timA);
  // tanding ulang butuh persetujuan lagi dan tidak kena jeda satu menit
  assert.equal(U.tandingUlang(b), null); assert.equal(kartu(a).jenis, 'ulang'); jawab(a, true); assert.equal(a.world.mode, 'pvp'); assert.equal(a.world, b.world);
  // pergi di tengah duel = kalah
  siapkan(a, b); const w2 = a.world; jalan(w2, 3.3); pulang(a); assert.match(pesan(a), /dihitung kalah/); jalan(w2, 0.2); assert.equal(got(b, 'result').at(-1).win, true); assert.equal(got(a, 'result').length, 1);
  bubar(a, b, z);
});

test('duel 2 lawan 2: dua tim berisi dua, atau satu tim berempat dibagi dua', () => {
  const [a, b, c, d] = ['Ani', 'Budi', 'Citra', 'Dodi'].map(n => hadir(n)); a.party.add(b);
  assert.match(U.tantangTim(a, c)!, /dua tim berisi 2/); c.party.add(d); assert.equal(U.tantangTim(a, c), null); for (const p of [b, c, d]) assert.match(kartu(p).catatan, /Ani dan Budi melawan Citra dan Dodi/);
  jawab(b, true); jawab(d, true); assert.equal(a.world.mode, 'hub'); jawab(c, false); assert.equal(a.world.mode, 'hub', 'satu menolak, semua batal'); assert.match(pesan(b), /Citra belum bisa duel/);
  assert.equal(U.tantangTim(c, a), null); for (const p of [a, b, d]) jawab(p, true); const w = a.world; assert.equal(w.members.length, 4); assert.equal(a.s.team, b.s.team); assert.equal(c.s.team, d.s.team); assert.notEqual(a.s.team, c.s.team);
  tuntaskan([a, b]); assert.equal(got(c, 'result')[0].win, true); assert.equal(got(a, 'result')[0].win, false); for (const p of [a, b, c, d]) pulang(p); assert.equal(a.party, b.party); assert.equal(c.party, d.party); bubar(a, b, c, d);
  const [e, f, g, h] = ['Eka', 'Fajar', 'Gita', 'Hana'].map(n => hadir(n)); for (const p of [f, g, h]) e.party.add(p); assert.equal(U.tantangTim(e, null), null); for (const p of [f, g, h]) jawab(p, true); assert.equal(e.world.mode, 'pvp'); assert.equal(e.world.members.filter(p => p.s.team === 0).length, 2); assert.equal(e.party.members.length, 4); bubar(e, f, g, h);
});

test('undangan yang diterima selagi pengundangnya duel menunggu sampai selesai', () => {
  const a = hadir('Ani'), b = hadir('Budi'), c = hadir('Citra'); assert.equal(U.undang(a, c), null); U.tantang(a, b); const k = kartu(c); jawab(b, true); assert.equal(a.world.mode, 'pvp');
  if (kartu(c)) assert.equal(U.jawab(c, k.id, true), null); else { c.party.remove(c); a.party.add(c); }
  assert.equal(c.world.mode, 'hub', 'tidak ikut terseret ke arena'); tuntaskan([b]); pulang(a); pulang(b); assert.equal(a.world, c.world); bubar(a, b, c);
});

test('menonton duel dari tribun', () => {
  const a = hadir('Ani'), b = hadir('Budi'), c = hadir('Citra'), d0 = hadir('Dodi'); U.tantang(a, b); jawab(b, true); const w = a.world, lobi = c.world; tonton(c, w);
  assert.ok(c.menonton); assert.ok(!c.tarung); assert.deepEqual(w.members, [a, b]); const d = got(c, 'world').at(-1); assert.equal(d.tonton, true); assert.equal(d.warga.length, 2); assert.equal(w.stage.penonton, 1);
  siapkan(a, b); jalan(w, 3.3); w.hurtPlayer(c, 50); assert.ok(!w.members.includes(c)); pulang(c); assert.equal(c.world, lobi); assert.equal(w.stage.penonton, 0); assert.ok(!w.over, 'penonton pergi tidak menghentikan duel');
  tonton(c, w); pulang(a); pulang(b); assert.equal(c.world.mode, 'hub', 'arena kosong: penonton dipulangkan'); bubar(a, b, c, d0);
});

test('chat: siapa yang bisa menulis dan siapa yang membaca', () => {
  const a = hadir('Ani', 'pyrendor', { guest: false }), b = hadir('Budi', 'aetheris', { guest: false }), t = hadir('Tamu', 'vesperyn'), baca = (p: P) => got(p, 'chat').map(m => `${m.ke}:${m.teks}`); pindah(b, hub(io, '00_aula_akademi', 'aetheris'));
  assert.equal(chat(a, 'global', 'halo semua'), null); for (const p of [a, b, t]) assert.ok(baca(p).includes('global:halo semua')); assert.match(chat(t, 'global', 'halo')!, /Tamu hanya bisa membaca/);
  assert.equal(chat(a, 'sekitar', 'di mansion'), null); assert.ok(baca(t).includes('sekitar:di mansion')); assert.ok(!baca(b).includes('sekitar:di mansion'), 'beda tempat tidak mendengar'); assert.equal(chat(t, 'sekitar', 'hai juga'), null, 'tamu boleh menulis di Sekitar');
  assert.match(chat(b, 'tim', 'halo tim')!, /belum punya teman satu tim/); a.party.add(b); assert.equal(chat(a, 'tim', 'halo tim'), null); assert.ok(baca(b).includes('tim:halo tim')); assert.ok(!baca(t).includes('tim:halo tim'));
  assert.match(chat(b, 'teman', 'rahasia', a.id)!, /hanya untuk teman/); a.teman.add(b.id); b.teman.add(a.id); assert.equal(chat(a, 'teman', 'rahasia', b.id), null); assert.ok(baca(b).includes('teman:rahasia')); assert.ok(!baca(t).includes('teman:rahasia'));
  assert.equal(chat(a, 'sekitar', 'kelima'), null); assert.match(chat(a, 'sekitar', 'satu lagi')!, /Pelan-pelan/, 'dibatasi 5 pesan tiap 6 detik'); assert.match(chat(b, 'sekitar', '   ')!, /Tulis pesannya/);
  bisukan(t, b.id, true); pindah(b, t.world); chat(b, 'sekitar', 'dengar tidak'); assert.ok(baca(a).includes('sekitar:dengar tidak')); assert.ok(!baca(t).includes('sekitar:dengar tidak'), 'yang dibisukan tidak terdengar'); assert.match(U.undang(b, t)!, /tidak menerima undangan/);
  assert.equal(sensor('dasar k0nt0l kau'), 'dasar ****** kau'); assert.ok(kasar('a n j i n g')); for (const x of ['memekik', 'perekat', 'asuransi', 'Sasuke', 'kasur']) assert.ok(!kasar(x), x);
  // laporan hanya membawa pesan yang memang terbaca oleh pelapor
  assert.match(laporkan(t, a.id, 'asal')!, /Pilih alasannya/); assert.equal(laporkan(t, a.id, ALASAN_LAPOR[0]), null); assert.match(laporkan(t, a.id, ALASAN_LAPOR[0])!, /sudah tersimpan/);
  const terbaca = a.ucap.filter(u => !u.siapa || u.siapa.has(t.id)).map(u => u.teks); assert.deepEqual(terbaca, ['global:halo semua', 'sekitar:di mansion', 'sekitar:kelima']); bubar(a, b, t);
});

test('teman: diminta, diterima, terlihat online, dan bisa dihapus', () => {
  const a = hadir('Ani', 'pyrendor', { guest: false }), b = hadir('Budi', 'aetheris', { guest: false }), t = hadir('Tamu'); for (const p of [a, b, t]) db.saveProfile(p.p);
  assert.match(tambahTeman(t, a.id) as string, /Buat akun/); assert.match(tambahTeman(a, t.id) as string, /masih tamu/);
  assert.deepEqual(tambahTeman(a, b.id), { status: 'terkirim' }); assert.equal(kartu(b).jenis, 'teman'); assert.equal(daftarTeman(b).minta[0].id, a.id); jawab(b, true); assert.ok(a.teman.has(b.id) && b.teman.has(a.id)); assert.deepEqual(got(a, 'teman').at(-1), [b.id]);
  const L = daftarTeman(a).teman; assert.equal(L[0].name, 'Budi'); assert.equal(L[0].di?.map, '00a_mansion_gerbang'); assert.equal(orang(a, '')[0].id, b.id, 'teman didahulukan'); assert.deepEqual(orang(a, 'tam').map(o => o.name), ['Tamu']);
  bubar(b); assert.equal(daftarTeman(a).teman[0].di, null); const c = hadir('Citra', 'alderhart', { guest: false }); db.saveProfile(c.p); tambahTeman(c, a.id); jawab(a, false); assert.equal(daftarTeman(a).minta.length, 1, '"Nanti" menyimpan permintaannya'); assert.equal(jawabTeman(a, c.id, true), null); assert.ok(a.teman.has(c.id)); bubar(a, c, t);
});
