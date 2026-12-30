/** Main bersama: kartu undangan di kanan atas, daftar pemain online, Sapa, teman, dan laporan. */
import { HOUSES } from '../../shared/data.ts';
import { MAPS } from '../../shared/maps.ts';
import { ALASAN_LAPOR, type KartuDTO, type OrangDTO, type SiapaDTO, type TemanDTO, type TempatDTO, type TungguDTO } from '../../shared/protocol.ts';
import { TITLES } from '../../shared/spells.ts';
import { buzz, sfx } from '../audio.ts';
import type { Game } from '../game.ts';
import { ikon, MAP_ICON, perisai, type NamaIkon } from '../icons.ts';
import { ask } from '../net.ts';
import { dibisukan, on, rekan, S } from '../store.ts';
import { $, busy, clicks, closePanel, el, esc, open, panel, tbl, toast } from './kit.ts';
import { bukaObrolan } from './obrolan.ts';

let G: Game;
const namaMap = (m: TempatDTO['map']) => MAPS[m].nama.replace('&', 'dan');
/** Kalimat pendek tentang keberadaan seseorang. */
export function lokasi(d: TempatDTO): string {
  if (d.tonton) return 'Menonton duel'; if (d.mode === 'pvp') return d.usai ? 'Baru selesai duel' : 'Sedang bertarung di Arena Duel'; if (d.mode === 'coop') return d.usai ? `Baru selesai di ${namaMap(d.map)}` : `Sedang bertarung di ${namaMap(d.map)}`;
  return (d.rumah ? `Ruang rekreasi ${HOUSES[d.rumah].nama}` : namaMap(d.map)) + (d.salinan > 1 ? ` ${d.salinan}` : '');
}
const asrama = (o: SiapaDTO) => (o.house ? `${HOUSES[o.house].nama} Lv ${o.level}` : 'Murid baru');

// ================= KARTU AJAKAN =================
interface Lembar { el: HTMLElement; sampai: number; id: number; tunggu: boolean }
const lembar = new Map<string, Lembar>();
const waktu = (d: { ms: number; total: number }) => `<i class="waktu" aria-hidden="true"><u style="animation-duration:${d.total}ms;animation-delay:${d.ms - d.total}ms"></u></i>`;
function taruh(k: string, html: string, d: { id: number; ms: number }, tunggu: boolean): HTMLElement { const e = el(html), lama = lembar.get(k); if (lama) lama.el.replaceWith(e); else $('#ajakan').append(e); lembar.set(k, { el: e, sampai: performance.now() + d.ms, id: d.id, tunggu }); hitung(); return e; }
function buang(k: string) { const l = lembar.get(k); if (!l) return; lembar.delete(k); l.el.remove(); hitung(); }
const teratas = () => [...lembar.values()].find(l => !l.tunggu);
/** Sisa detik, dan petunjuk tombol keyboard hanya di kartu paling atas. */
function hitung() { const now = performance.now(), t = teratas(); for (const [k, l] of lembar) { const s = Math.ceil((l.sampai - now) / 1000); if (s < -2) { buang(k); return; } $('.detik', l.el).textContent = String(Math.max(0, s)); l.el.classList.toggle('teratas', l === t); } }

function kartu(d: KartuDTO) {
  const gb = d.jenis === 'siap' ? ikon(MAP_ICON[d.map!]) : perisai(d.dari.house), kecil: Record<KartuDTO['jenis'], NamaIkon> = { tim: 'tim', duel: 'duel', ulang: 'duel', siap: 'tim', teman: 'hati' };
  const e = taruh('k' + d.id, `<article class="ajakan j-${d.jenis}" role="alertdialog" aria-label="${esc(d.judul)} ${esc(d.teks)}"><div class="gb">${gb}${ikon(kecil[d.jenis], 'jenis')}</div><div class="kata"><b>${esc(d.judul)}</b><p>${esc(d.teks)}</p>${d.catatan ? `<small>${esc(d.catatan)}</small>` : ''}</div><span class="detik"></span><div class="pilih">${S.touch ? '' : '<kbd>Y</kbd>'}${tbl('ya', d.ya, { utama: true, cls: 'kecil' })}${S.touch ? '' : '<kbd>N</kbd>'}${tbl('tidak', d.tidak, { cls: 'kecil' })}</div>${waktu(d)}</article>`, d, false);
  // kartu muncul di atas pad gambar: ketukan yang sudah terlanjur jalan jangan sampai terhitung menjawab
  const lahir = performance.now(), dini = () => S.touch && performance.now() - lahir < 500;
  clicks(e, { ya: (_v, b) => dini() || jawab(d, true, b), tidak: (_v, b) => dini() || jawab(d, false, b) }); sfx('undangan'); buzz([18, 50, 18]);
}
function jawab(d: KartuDTO, ya: boolean, b: HTMLButtonElement | null) {
  if (ya && ['buat', 'undang', 'pulih'].includes(panel()?.id ?? '')) { toast('Selesaikan dulu jendela yang terbuka, lalu terima.'); return; }
  busy(b, async () => { await ask('kartu:jawab', { id: d.id, ya }); if (ya && d.jenis === 'siap' && (S.party?.members.length ?? 0) > 2) toast('Kamu siap. Menunggu yang lain.', 'baik'); });
}
function tunggu(d: TungguDTO) {
  const siap = d.jenis === 'siap', J = (j: boolean | null) => (j === null ? '<small>Menunggu</small>' : j ? `<small class="ok">${siap ? 'Siap' : 'Menerima'}</small>` : `<small>${siap ? 'Nanti' : 'Menolak'}</small>`);
  const e = taruh('t' + d.id, `<article class="ajakan tunggu"><div class="gb">${ikon(d.map ? MAP_ICON[d.map] : 'tim')}</div><div class="kata"><b>${esc(d.judul)}</b><ul>${d.orang.map(o => `<li>${perisai(o.house)}<span>${esc(o.name)}</span>${J(o.jawab)}</li>`).join('')}</ul></div><span class="detik"></span><div class="pilih">${siap ? tbl('mulai', 'Berangkat sekarang', { utama: true, cls: 'kecil' }) : ''}${tbl('batal', 'Batal', { cls: 'kecil' })}</div>${waktu(d)}</article>`, d, true);
  clicks(e, { mulai: (_v, b) => busy(b, () => ask('siap:mulai', { id: d.id })), batal: (_v, b) => busy(b, () => ask('kartu:tarik', { id: d.id })) });
}

// ================= TINDAKAN KE SESEORANG =================
type Info = (OrangDTO | TemanDTO) & { tamu?: boolean };
const diSini = (o: Info) => !!G.units.get(o.id)?.ada;
/** Tombol yang masuk akal untuk orang ini saat ini; alasan yang belum bisa dituliskan di bawahnya. */
function tindakan(o: Info): string {
  const sama = rekan(o.id), kawan = S.teman.has(o.id), aku = S.p!, n = S.party?.members.length ?? 1, di = o.di, laga = !!di && di.mode === 'pvp' && !di.usai && !di.tonton, dua = !o.sibuk && (sama ? n === 4 : n === 2 && o.tim === 2);
  const no = !di ? 'Sedang tidak online.' : o.sibuk ? 'Sedang bertarung, jadi belum bisa diundang atau ditantang.' : !o.house ? 'Belum memilih asrama, jadi belum bisa duel.' : !aku.house ? 'Pilih asramamu dulu supaya bisa duel.' : '';
  const B = (k: string, i: NamaIkon, t: string, mati = false, utama = false) => tbl(k, t, { v: o.id, ikon: i, mati, utama, cls: 'kecil' });
  return `<div class="tindakan">${di ? B('undang', 'tim', sama ? 'Ajak ke sini' : 'Undang ke tim', o.sibuk, true) + B('duel', 'duel', 'Ajak duel', o.sibuk || !o.house || !aku.house) : ''}${dua ? B('duel2', 'duel', 'Duel 2 lawan 2') : ''}${laga ? B('tonton', 'mata', 'Tonton duelnya', false, true) : ''}${di && kawan ? B('pesan', 'chat', 'Kirim pesan') : ''}${di && !kawan && !o.tamu ? B('teman', 'hati', 'Tambah teman') : ''}${diSini(o) ? B('lambai', 'tangan', 'Lambaikan tangan') : ''}</div>${no ? `<p class="halus">${no}</p>` : ''}<div class="baris kecilan">${di ? `<button class="teks" data-k="bisu" data-v="${esc(o.id)}">${dibisukan(o.id) ? 'Buka bisu' : 'Bisukan'}</button><button class="teks" data-k="lapor" data-v="${esc(o.id)}">Laporkan</button>` : ''}${kawan ? `<button class="teks" data-k="putus" data-v="${esc(o.id)}">Hapus teman</button>` : ''}</div>`;
}
/** Jalankan tombol dari tindakan(). `nama` mencari orangnya, `usai` dipanggil sesudah berhasil. */
function tombol(cari: (id: string) => Info | undefined, usai: (tutup: boolean) => void): Record<string, (v: string, b: HTMLButtonElement) => unknown> {
  const jalan = (ev: string, pesan: (n: string) => string, tutup = true) => (v: string, b: HTMLButtonElement) => busy(b, async () => { await ask(ev, { id: v }); const t = pesan(cari(v)?.name ?? 'Pemain itu'); if (t) toast(t, 'baik'); usai(tutup); });
  return {
    undang: jalan('undang', n => `Undangan terkirim ke ${n}.`), duel: jalan('duel', () => ''), duel2: jalan('duel:tim', () => ''), tonton: jalan('tonton', () => ''), lambai: jalan('lambai', () => ''),
    teman: (v, b) => busy(b, async () => { const r = await ask<{ status: string }>('teman:minta', { id: v }); if (r.status !== 'jadi') toast(r.status === 'menunggu' ? 'Permintaan temanmu masih menunggu jawaban.' : `Permintaan teman terkirim ke ${cari(v)?.name}.`, 'baik'); usai(false); }),
    pesan: v => { const o = cari(v); closePanel(); if (o) bukaObrolan('teman', { id: o.id, name: o.name }); },
    bisu: (v, b) => busy(b, async () => { const ya = !dibisukan(v); await ask('bisu', { id: v, ya }); toast(ya ? `Chat dan undangan dari ${cari(v)?.name} disembunyikan.` : `${cari(v)?.name} tidak lagi dibisukan.`); setTimeout(() => usai(false), 120); }),
    lapor: v => { const o = cari(v); if (o) lapor(o); },
    putus: (v, b) => { if (b.dataset.yakin !== '1') { b.dataset.yakin = '1'; b.textContent = 'Yakin hapus?'; return; } return busy(b, async () => { await ask('teman:hapus', { id: v }); usai(false); }); },
  };
}

/** Kotak Sapa: untuk orang di dekatmu, atau siapa pun yang namanya diklik. */
export async function sapa(id: string) {
  let o: Info; try { o = (await ask<{ orang: OrangDTO[] }>('orang', { id })).orang[0]; } catch (e) { toast((e as Error).message); return; }
  const g = S.warga.get(id)?.title, isi = () => `<div class="siapa">${perisai(o.house, 'besar')}<div><b>${asrama(o)}</b>${g && g !== 'murid_baru' && TITLES[g] ? `<p>${TITLES[g]}</p>` : ''}<p class="halus">${diSini(o) ? 'Di dekatmu' : lokasi(o.di!)}${o.tim > 1 ? `, dalam tim berisi ${o.tim}` : ''}${o.tamu ? ', tamu' : ''}</p></div></div>${tindakan(o)}`;
  const b = open('sapa', esc(o.name), isi(), { lebar: 520 }); clicks(b, tombol(() => o, tutup => { if (panel()?.id !== 'sapa') return; if (tutup) closePanel(); else b.innerHTML = isi(); }));
}
function lapor(o: SiapaDTO) {
  const b = open('lapor', `Laporkan ${esc(o.name)}`, `<p>Laporanmu dan chat terakhirnya yang pernah kamu lihat disimpan untuk pemilik server.</p><div class="daftar">${ALASAN_LAPOR.map(a => `<button class="kartu" data-k="kirim" data-v="${a}">${ikon('peringatan')}<div><b>${a}</b></div></button>`).join('')}</div><label class="geser"><span>Bisukan juga pemain ini</span><input type="checkbox" class="sak" checked></label>`, { lebar: 480 });
  clicks(b, { kirim: (v, btn) => busy(btn, async () => { const diam = $<HTMLInputElement>('.sak', b).checked; await ask('lapor', { id: o.id, alasan: v }); if (diam && !dibisukan(o.id)) await ask('bisu', { id: o.id, ya: true }).catch(() => {}); closePanel(); toast('Laporan tersimpan. Terima kasih.', 'baik'); }) });
}

// ================= DAFTAR ONLINE & TEMAN =================
export function orang(tab: 'online' | 'teman' = 'online') {
  let L: Info[] = [], minta: SiapaDTO[] = [], cari = '', pilih = '', siap = false; const cariId = (v: string) => L.find(o => o.id === v);
  const b = open('orang', 'Pemain online', `<div class="tab" role="tablist"></div><label class="isian cari"><input type="search" maxlength="20" placeholder="Cari nama" aria-label="Cari nama" autocomplete="off"></label><div class="daftar"></div>`, { jenis: 'sisi', lebar: 540 });
  const baris = (o: Info) => `<div class="orang ${o.id === pilih ? 'buka' : ''}"><button class="kartu" data-k="pilih" data-v="${esc(o.id)}" aria-expanded="${o.id === pilih}">${perisai(o.house)}<div><b>${esc(o.name)}${rekan(o.id) ? '<em>Satu tim</em>' : S.teman.has(o.id) && tab === 'online' ? '<em>Teman</em>' : ''}</b><small>${o.di ? `${asrama(o)}. ${diSini(o) ? 'Di dekatmu' : lokasi(o.di)}` : `${asrama(o)}. Tidak online`}</small></div>${ikon('lanjut', 'panah')}</button>${o.id === pilih ? `<div class="isi-orang">${tindakan(o)}</div>` : ''}</div>`;
  const draw = () => {
    if (panel()?.id !== 'orang') return; const d = $('.daftar', b);
    $('.tab', b).innerHTML = ([['online', `Online (${S.jumlah})`], ['teman', `Teman${S.teman.size ? ` (${S.teman.size})` : ''}`]] as const).map(([k, n]) => `<button role="tab" data-k="tab" data-v="${k}" class="${tab === k ? 'aktif' : ''}">${n}${k === 'teman' && minta.length ? `<b class="hitung">${minta.length}</b>` : ''}</button>`).join(''); $('.cari', b).hidden = tab !== 'online' || S.jumlah < 9;
    const kosong = !siap ? 'Memuat daftar' : tab === 'teman' ? (S.p!.guest ? 'Buat akun dulu supaya daftar temanmu tersimpan.' : 'Belum ada teman. Pilih pemain di daftar Online, lalu Tambah teman.') : cari ? 'Tidak ada pemain dengan nama itu.' : 'Baru kamu yang online. Ajak temanmu lewat tautan di menu Tim.';
    const h = (tab === 'teman' ? minta.map(m => `<div class="kartu">${perisai(m.house)}<div><b>${esc(m.name)}</b><small>Ingin berteman denganmu</small></div>${tbl('terima', 'Terima', { v: m.id, utama: true, cls: 'kecil' })}${tbl('tolak', 'Tolak', { v: m.id, cls: 'kecil' })}</div>`).join('') : '') + L.map(baris).join('') + (L.length || (tab === 'teman' && minta.length) ? '' : `<p class="halus">${kosong}</p>${tab === 'online' && siap && !cari ? tbl('tim', 'Buka menu Tim', { ikon: 'tim' }) : ''}`);
    if (d.dataset.h !== h) { const y = b.scrollTop; d.dataset.h = h; d.innerHTML = h; b.scrollTop = y; }
  };
  let ke = 0; const muat = async () => { const n = ++ke; try { if (tab === 'online') { const r = await ask<{ orang: OrangDTO[] }>('orang', { cari }); if (n !== ke) return; L = r.orang; } else { const r = await ask<{ teman: TemanDTO[]; minta: SiapaDTO[] }>('teman:daftar'); if (n !== ke) return; L = r.teman; minta = r.minta; } siap = true; } catch { /* coba lagi pada putaran berikutnya */ } draw(); };
  draw(); muat(); const t = setInterval(muat, 4000), off = [on('teman', muat), on('jumlah', () => setTimeout(muat, 300)), on('party', draw)], c = on('panel', i => { if (i !== 'orang') { clearInterval(t); off.forEach(f => f()); c(); } });
  let ketik = 0; $('input', b).addEventListener('input', e => { cari = (e.target as HTMLInputElement).value; clearTimeout(ketik); ketik = setTimeout(muat, 250) as unknown as number; });
  clicks(b, {
    ...tombol(cariId, tutup => { if (tutup) closePanel(); else muat(); }), tab: v => { tab = v as typeof tab; L = []; siap = false; pilih = ''; draw(); muat(); }, pilih: v => { pilih = pilih === v ? '' : v; draw(); $('.orang.buka', b)?.scrollIntoView({ block: 'nearest' }); },
    terima: (v, btn) => busy(btn, async () => { await ask('teman:jawab', { id: v, ya: true }); await muat(); }), tolak: (v, btn) => busy(btn, async () => { await ask('teman:jawab', { id: v, ya: false }); await muat(); }), tim: () => bukaTim(),
  });
}
let bukaTim: () => void = () => {};

export function initSosial(g: Game, tim: () => void) {
  G = g; bukaTim = tim;
  on('kartu', kartu); on('kartu:hapus', id => buang('k' + id)); on('tunggu', tunggu); on('tunggu:hapus', id => buang('t' + id));
  // tersambung lagi: server mengirim ulang kartu yang masih berlaku
  on('welcome', () => { for (const k of [...lembar.keys()]) buang(k); }); on('net', s => { if (s !== 'on') for (const k of [...lembar.keys()]) buang(k); });
  on('sapa', sapa); on('tombol', (k: string) => { if (k !== 'KeyY' && k !== 'KeyN') return; const l = teratas(); if (l) $<HTMLButtonElement>(`[data-k=${k === 'KeyY' ? 'ya' : 'tidak'}]`, l.el).click(); });
  setInterval(hitung, 250);
}
