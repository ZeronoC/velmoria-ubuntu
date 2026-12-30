import './style.css';
import { MAPS, type MapId } from '../shared/maps.ts';
import type { HouseId } from '../shared/data.ts';
import type { ResultDTO } from '../shared/protocol.ts';
import type { SpellId } from '../shared/spells.ts';
import { SPELLS, TITLES } from '../shared/spells.ts';
import { intip, sfx, siapkanMusik, tegang, unlockAudio, volumes } from './audio.ts';
import { Game } from './game.ts';
import { ikon, MAP_ICON, pasangIkon } from './icons.ts';
import { ask, connect } from './net.ts';
import { suggestMode } from './render/engine.ts';
import { loadArt } from './render/karya.ts';
import { muatModel } from './render/model.ts';
import { on, S, setting, setToken } from './store.ts';
import { banner, initHud, peek } from './ui/hud.ts';
import { canClose, closePanel, open, clicks, panel, tbl, toast, $ } from './ui/kit.ts';
import { bukaObrolan, initObrolan } from './ui/obrolan.ts';
import * as P from './ui/panels.ts';
import { initSosial, orang, sapa } from './ui/sosial.ts';
import { creator, fullscreen, login, pickMode, quickJoin } from './ui/screens.ts';

pasangIkon(); const B = document.body.classList; B.toggle('sentuh', S.touch); B.toggle('kidal', S.set.kidal);
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, unlockAudio, { passive: true });
const TIPS = ['Perfect Cast menghemat 15% Mana. Gambar cepat dan rapi.', 'Umbra Bind lalu Ignis Flare memicu Ledakan Bayangan.', 'Musuh yang diperlambat Chrono Pulse menambah 2 pantulan Tempest Arc.', 'Zona merah di lantai menunjukkan ke mana serangan akan jatuh.', 'Dekati teman yang pingsan untuk menolongnya. Lebih cepat di dalam Verdant Bloom.', 'Lumen Bolt yang mengenai musuh mengembalikan sedikit Mana.', 'Lupa gestur? Ketuk ikon mantranya, garisnya diputar ulang untukmu.', 'Lingkaran emas di Aula Besar memberi Mana tak terbatas untuk berlatih.', 'Dekati pemain lain lalu pilih Sapa untuk mengundangnya ke tim atau mengajaknya duel.', 'Temanmu sudah berangkat duluan? Kamu masih bisa menyusul sebelum boss muncul.', 'Tim boleh berisi murid dari asrama berbeda. Di Benteng Gerhana itu malah memberi bonus.'];
const judulMap = (m: MapId) => MAPS[m].nama.replace('&', 'dan');
$('#muat .gambar-map').innerHTML = ikon('akademi'); $('#putar > div').insertAdjacentHTML('afterbegin', ikon('ponsel')); $('#putar button').onclick = () => fullscreen(true);
on('memuat', (m: MapId) => { $('#muat .gambar-map').innerHTML = ikon(S.world ? MAP_ICON[m] : 'akademi'); $('#muat .nama-map').textContent = S.world ? judulMap(m) : 'Akademi Sihir Velmoria'; $('#muat .tips').textContent = TIPS[Math.floor(Math.random() * TIPS.length)]; });

const kain = loadArt(); // potongan lembar konsep yang jadi kain baju para tokoh
const model = muatModel(); // karakter .glb; di jaringan lambat permainan tidak menunggu lebih dari 5 detik
const code = new URLSearchParams(location.search).get('room');
if (!S.set.mode) { if (code && /^\d{4}$/.test(code)) setting('mode', suggestMode()); else await pickMode(); }
await kain; await Promise.race([model, new Promise(r => setTimeout(r, 5000))]);
const g = new Game($<HTMLCanvasElement>('#layar')); P.setGame(g); model.then(() => g.syncParty());
if (import.meta.env.DEV) Object.assign(window, { game: g, S, ask, P, intip, sfx, tegang, volumes });

const sapaDekat = () => { if (g.orang && !g.panel) { sfx('klik'); sapa(g.orang.id); } };
const interaksi = () => { const i = g.near; if (g.panel) return; if (!i) return sapaDekat(); sfx('klik'); ({ pintu: () => P.pintu(i.arg as HouseId), ritual: P.ritual, pergi: () => { if (i.arg === '00_aula_akademi' && !S.p?.house) return toast('Pilih asramamu dulu lewat salah satu dari 4 pintu.'); travel(i.arg as MapId); }, waystone: () => P.waystone(), piala: P.piala, mentor: () => P.mentor(i.arg as HouseId), toko: P.toko, cermin: P.cermin, kodeks: () => P.kodeks() } as Record<string, () => void>)[i.aksi]?.(); };
const travel = (m: MapId) => { ask('travel', { map: m }).catch(e => toast(e.message, 'buruk')); };
/** Di HP saat bertarung tombol chat membuka pesan cepat dulu; selain itu langsung obrolan. */
const chat = () => { if (S.touch && S.world?.mode !== 'hub' && !S.world?.tonton && $('.ucapan').hidden) $('.ucapan').hidden = false; else { $('.ucapan').hidden = true; bukaObrolan(); } };
const aksi = { kodeks: () => P.kodeks(), tas: P.tas, tim: () => P.waystone('tim'), orang: () => orang(), obrolan: chat, sapa: sapaDekat, setelan: () => P.setelan(), simpan: P.simpan, interaksi, jarak: () => { const j = ((S.set.jarak + 1) % 3) as 0 | 1 | 2; setting('jarak', j); toast(`Kamera ${['dekat', 'sedang', 'luas'][j]}`); } };
initHud(g, aksi); initSosial(g, aksi.tim); initObrolan(g, sapa, P.simpan);
on('panel', id => { g.panel = !!id; }); on('tombol', (k: string) => {
  if (k === 'Escape') return void (panel() ? canClose() && closePanel() : g.ready && !g.cine && P.setelan()); if (!g.ready) return; const same: Record<string, string> = { KeyC: 'kodeks', KeyI: 'tas', KeyT: 'waystone', KeyO: 'orang' }; if (panel()) { if (panel()!.id === same[k] && canClose()) closePanel(); return; } if (g.cine) return;
  ({ KeyF: interaksi, KeyG: sapaDekat, KeyC: aksi.kodeks, KeyI: aksi.tas, KeyT: aksi.tim, KeyO: aksi.orang, Enter: () => setTimeout(bukaObrolan), NumpadEnter: () => setTimeout(bukaObrolan), KeyB: () => { $('.ucapan').hidden = !$('.ucapan').hidden || !!S.world?.tonton; }, KeyV: peek, Tab: () => g.cycle(), KeyR: () => g.toggleLock(), Digit1: () => g.useSlot(0), Digit2: () => g.useSlot(1), Digit3: () => g.useSlot(2) } as Record<string, () => void>)[k]?.();
});
// Putar pratinjau karakter dengan menggeser layar
let rx: number | null = null; $('#area').addEventListener('pointerdown', e => { if (g.cine === 'cermin') rx = e.clientX; }); addEventListener('pointermove', e => { if (rx !== null) { g.pvYaw += (e.clientX - rx) * 0.012 * (g.preview ? 1 : -1); rx = e.clientX; } }); addEventListener('pointerup', () => { rx = null; });

on('toast', t => { if (/^3 Perfect/.test(t.teks)) g.float(g.me.x, 2.6, g.me.z, '+1 Poin Asrama', 'poin'); else toast(t.teks, t.jenis); }); on('tutdone', () => { banner('Latihan selesai', 'Kamu dapat 60 Astral Ink dan 2 Crimson Elixir'); sfx('menang'); });
on('title', t => toast(`Gelar baru: ${TITLES[t]}`, 'baik'));
const queue: SpellId[] = []; const next = () => { if (panel() || g.cine || !g.ready || S.world?.mode !== 'hub') return; const s = queue.shift(); if (s && !S.p?.gestures[s]) P.rekam(s); };
on('unlock', (s: SpellId) => { sfx('buka_mantra'); banner(SPELLS[s].nama, 'Mantra baru terbuka'); queue.push(s); setTimeout(next, 1900); }); on('panel', id => { if (!id) setTimeout(next, 400); });
let res: ResultDTO | null = null; on('result', (r: ResultDTO) => { res = r; banner(r.win ? 'Kemenangan' : 'Kalah', ''); setTimeout(() => { if (res === r) P.hasil(r); }, r.win ? 2300 : 1300); });
// Berpindah tempat: jendela yang masih terbuka ditutup, kecuali yang memang harus diselesaikan dulu
on('memuat', () => { if (S.world && panel()?.id !== 'simpan' && (canClose() || panel()?.id === 'hasil')) closePanel(); });
on('masuk', w => { if (S.p?.house) B.add('main'); res = null; if (panel()?.id === 'hasil') closePanel(); if (w.tonton) { banner('Tribun Arena', 'Kamu menonton duel'); return; } if (w.mode === 'hub') { banner(judulMap(w.map as MapId), w.salinan > 1 ? `Tempat ke-${w.salinan}` : ''); setTimeout(next, 2200); for (const s of S.p?.spells ?? []) if (!S.p!.gestures[s] && !queue.includes(s) && s !== 'aegis_ward') queue.push(s); if (S.p?.tut === 2 && !queue.includes('aegis_ward')) queue.push('aegis_ward'); } });
on('net', (s: string) => {
  if (s === 'off') open('putus', 'Koneksi terputus', '<p>Menyambung ulang. Tempatmu dan timmu dijaga selama 30 detik.</p>', { lebar: 420, wajib: true });
  else if (s === 'on') { if (panel()?.id === 'putus') { closePanel(); toast('Tersambung lagi.', 'baik'); } }
  else { const b = open('putus', s === 'ganti' ? 'Dibuka di tempat lain' : 'Sesi berakhir', `<p>${s === 'ganti' ? 'Akun ini baru saja dibuka di tab atau perangkat lain.' : 'Sesi tamu berlaku 5 menit setelah tab ditutup. Mulai lagi dari halaman masuk.'}</p>${tbl('ok', s === 'ganti' ? 'Main di sini' : 'Ke halaman masuk', { utama: true, cls: 'lebar' })}`, { lebar: 420, wajib: true }); clicks(b, { ok: () => location.reload() }); }
});
addEventListener('beforeunload', e => { if (S.p?.guest && S.p.house && S.world?.mode === 'coop' && !g.usai) e.preventDefault(); });

// Dari tautan tim yang sudah bubar: buatkan kode baru begitu pemain punya asrama.
let mauTim = false; on('mautim', () => { mauTim = true; });
const buatTim = () => { if (!mauTim || !S.p?.house || !g.ready || g.cine || panel()) return; mauTim = false; ask('room:create').then(() => P.waystone('tim')).catch(e => toast(e.message, 'buruk')); };
on('panel', id => { if (!id) setTimeout(buatTim, 300); }); on('masuk', () => setTimeout(buatTim, 3000));

// ---------- Alur masuk ----------
async function start() {
  await g.title(); siapkanMusik();
  if (code && /^\d{4}$/.test(code)) { if (await quickJoin(code, g)) return; history.replaceState(null, '', '/'); }
  if (S.token && !S.p) { try { await connect(); } catch { setToken(null); } }
  B.remove('memuat'); if (!S.p) await login();
  if (!g.ready) await new Promise<void>(r => { const f = on('masuk', () => { f(); r(); }); });
  if (!S.p!.house) { await creator(g); B.add('main'); banner('Mansion Velmoria', 'Hampiri salah satu dari 4 pintu besar'); } else { fullscreen(); buatTim(); }
}
start().catch(e => { console.error(e); B.remove('memuat'); open('gagal', 'Game gagal dimuat', `<p>${e.message}</p><button class="tbl utama" onclick="location.reload()">Muat ulang</button>`, { wajib: true, lebar: 440 }); });
