import { HOUSES } from '../../shared/data.ts';
import { ENEMIES } from '../../shared/enemies.ts';
import type { Pt } from '../../shared/gesture.ts';
import { DUMMIES, MAPS, MENTOR_POS } from '../../shared/maps.ts';
import { F, type StageDTO } from '../../shared/protocol.ts';
import { questGoal, QUESTS, TUTORIAL } from '../../shared/quests.ts';
import { ITEMS, QUICK_CHAT, SPELLS, STIKER, xpNeed, type SpellId } from '../../shared/spells.ts';
import { sfx } from '../audio.ts';
import type { Game } from '../game.ts';
import { ikon, perisai, type NamaIkon } from '../icons.ts';
import { ask, send } from '../net.ts';
import { bertim, house, isHost, on, rekan, S, setting } from '../store.ts';
import { $, busy, clicks, drawStroke, esc, gestureSvg, nomor, tbl, toast } from './kit.ts';
import { lokasi } from './sosial.ts';

let G: Game, H: HTMLElement; const R = <T extends HTMLElement = HTMLElement>(c: string) => $<T>(c, H);
const MENU: [string, NamaIkon, string, string][] = [['kodeks', 'kodeks', 'Kodeks mantra', 'C'], ['tas', 'tas', 'Tas', 'I'], ['tim', 'tim', 'Tim', 'T'], ['obrolan', 'chat', 'Obrolan', 'Enter'], ['setelan', 'gir', 'Pengaturan', 'Esc']];
const bar = (c: string, lagi = false) => `<div class="bar ${c}"><i>${lagi ? '<s></s>' : ''}<u></u></i><span></span></div>`;
export function initHud(g: Game, aksi: Record<string, (v?: string) => void>) {
  G = g; H = $('#hud');
  H.innerHTML = `
    <div class="status"><div class="diriku"><div class="lencana"></div><div><b class="nm"></b>${bar('hp', true)}${bar('mp')}${bar('xp')}</div></div><div class="efek"></div><button class="simpan tbl kecil" data-k="simpan"></button><div class="tim"></div><button class="susul tbl kecil utama" data-k="susul" hidden></button><div class="tujuan" hidden></div></div>
    <div class="atas"><div class="boss" hidden><b></b>${bar('', true)}</div><div class="skor" hidden></div></div>
    <div class="kananatas"><div class="kirimenu"><div class="menu">${MENU.map(([k, i, n, t]) => `<button data-k="${k}" aria-label="${n} (${t})" title="${n}">${ikon(i)}${S.touch ? '' : t}</button>`).join('')}</div><button class="online" data-k="orang" title="Pemain online${S.touch ? '' : ' (O)'}">${ikon('orang')}<span></span></button></div><div class="radarbox"><canvas width="272" height="272"></canvas><div class="ping">${ikon('sinyal')}<span></span></div></div></div>
    <div class="sorot"><b></b><i></i><span></span></div><div class="pesan"></div><p class="petunjuk" hidden></p>
    <div class="ucapan" hidden><div class="kata">${QUICK_CHAT.map((q, i) => `<button data-k="bilang" data-v="${i}">${q}</button>`).join('')}</div><div class="stiker">${STIKER.map((h, i) => `<button data-k="bilang" data-v="${QUICK_CHAT.length + i}" aria-label="Lambang ${HOUSES[h].nama}">${perisai(h)}</button>`).join('')}</div>${tbl('obrolan', 'Tulis pesan', { ikon: 'chat', cls: 'kecil lebar' })}</div><div class="contekan" hidden></div>
    <div class="bawahtengah"><div class="ajak"><button class="dekat tbl" data-k="dekat" hidden></button><button class="dekat orang-dekat tbl" data-k="sapa" hidden></button></div><div class="ramuan"></div><div class="tonton" hidden><p></p><div class="baris tengah">${tbl('gantitonton', 'Ganti pemain', { ikon: 'mata', cls: 'kecil' })}${tbl('pulang', 'Selesai menonton', { utama: true, cls: 'kecil' })}</div></div></div>
    <div class="pojok"><div class="mantra"></div><div class="sampul"><button data-k="kunci" aria-label="Kunci target (R)" title="Kunci target">${ikon('sasaran')}<span>Kunci</span>${S.touch ? '' : '<kbd>R</kbd>'}</button><button data-k="jarak" aria-label="Jarak kamera" title="Jarak kamera">${ikon('kamera')}<span>Jarak</span></button><button data-k="contek" aria-label="Contekan gestur (V)" title="Contekan gestur">${ikon('gulungan')}<span>Gestur</span>${S.touch ? '' : '<kbd>V</kbd>'}</button></div><div id="pad"></div></div>`;
  g.input.pad = $('#pad'); document.body.classList.toggle('tanpa-contek', !S.set.contek);
  clicks(H, { ...Object.fromEntries(Object.entries(aksi).map(([k, f]) => [k, (v: string) => f(v)])), bilang: v => { send('say', { i: Number(v) }); R('.ucapan').hidden = true; }, kunci: () => g.toggleLock(), contek: () => peek(), intip: v => intip(v as SpellId), dekat: () => aksi.interaksi(), ramu: v => g.useSlot(Number(v)), sapa: () => aksi.sapa(), susul: (_v, b) => busy(b, () => ask('susul')), gantitonton: () => g.gantiTonton(), pulang: (_v, b) => busy(b, () => ask('pulang')) });
  const angka = () => { R('.online span').textContent = `${S.jumlah} online`; }; on('jumlah', n => { S.jumlah = n; angka(); }); on('welcome', angka); on('tonton', tontonan);
  on('hud', full); on('party', full); on('panel', () => setTimeout(() => near(G.near))); on('tik', tick); on('stage', stage); on('dekat', near); on('kunci', b => $('[data-k=kunci]', H).classList.toggle('aktif', !!b)); on('ping', ping);
  on('luka', () => { H.classList.add('luka'); setTimeout(() => H.classList.remove('luka'), 90); }); on('perfect', () => banner('Perfect Cast', '', 'sempurna')); on('kombo', n => banner(n, 'Kombo mantra'));
  on('rapal', r => { live = null; if (r.ok) { hantu = null; if (r.spell === 'lumen_bolt') pernahV = true; } say(r.teks, r.ok ? (r.spell ? SPELLS[r.spell as SpellId].warna : '') : null); strokes.push({ p: r.pts, t: performance.now(), ok: r.ok, c: r.ok ? SPELLS[r.spell as SpellId].warna : '#a9adab' }); }); on('gagal', m => say(m, null));
  on('fail', m => { say(m, null); sfx('goyah'); }); on('gores', p => { live = p; }); on('ambil', i => toast(`${ITEMS[i as keyof typeof ITEMS].nama} masuk ke tas`, 'baik'));
  on('bossmuncul', t => banner(ENEMIES[t].nama, 'Boss muncul')); on('boss', () => { R('.boss').hidden = true; });
  const c = $<HTMLCanvasElement>('#goresan'), fit = () => { c.width = innerWidth; c.height = innerHeight; }; addEventListener('resize', fit); fit();
}
// ---------- Goresan mantra + bayangan gestur ----------
let live: Pt[] | null = null, kotor = false, pernahV = false; const strokes: { p: Pt[]; t: number; ok: boolean; c: string }[] = [];
/** Gestur yang ditayangkan ulang sebagai contoh: dari contekan (sementara) atau dari latihan (sampai berhasil ditiru). */
let hantu: { p: Pt[]; c: string; t: number; sampai: number } | null = null;
export function intip(s: SpellId) { const p = S.p?.gestures[s]?.[0]; if (!p) { say('Gestur mantra ini belum direkam', null); return; } hantu = { p, c: SPELLS[s].warna, t: performance.now(), sampai: performance.now() + 3600 }; }
function strokeLayer() {
  const c = $<HTMLCanvasElement>('#goresan'), x = c.getContext('2d')!, now = performance.now(), sibuk = G.busy(); if (kotor) x.clearRect(0, 0, c.width, c.height); kotor = false;
  if (hantu && !live?.length && !sibuk) {
    const h = hantu, r = S.touch ? $('#pad').getBoundingClientRect() : { left: innerWidth / 2 - 100, top: innerHeight * 0.55 - 100, width: 200, height: 200 }, s = Math.min(r.width, r.height) * 0.66, q = h.p.map(([a, b]) => [r.left + r.width / 2 + a * s, r.top + r.height / 2 + b * s] as Pt), k = ((now - h.t) % 2100) / 1150, n = Math.max(2, Math.ceil(Math.min(1, k) * q.length));
    x.globalAlpha = 0.34; x.strokeStyle = '#f3e2b8'; x.lineWidth = 3; x.lineJoin = x.lineCap = 'round'; x.setLineDash([1, 8]); x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.stroke(); x.setLineDash([]);
    const a = k > 1.45 ? Math.max(0, 1 - (k - 1.45) * 3) : 1; drawStroke(x, q.slice(0, n), h.c, 0.85 * a); const e = q[n - 1]; x.globalAlpha = a; x.fillStyle = '#fff6df'; x.beginPath(); x.arc(e[0], e[1], 7, 0, 7); x.fill(); x.globalAlpha = 1; kotor = true; if (now > h.sampai) hantu = null;
  }
  if (live?.length && !sibuk) { drawStroke(x, live, house().warnaCahaya, 1); kotor = true; }
  for (let i = strokes.length; i--;) { const s = strokes[i], k = (now - s.t) / (s.ok ? 520 : 380); if (k >= 1) { strokes.splice(i, 1); continue; } let p = s.p; if (!s.ok) p = p.map(([a, b], j) => [a + Math.sin(j * 7) * k * 16, b + Math.cos(j * 5) * k * 16 + k * k * 22] as Pt); drawStroke(x, p, s.c, 1 - k); kotor = true; }
}
export function say(t: string, color: string | null) { const p = R('.pesan'); p.className = 'pesan' + (color === null ? ' gagal' : ''); p.style.color = color ? `color-mix(in srgb, ${color}, #fff 38%)` : ''; p.textContent = t; void p.offsetWidth; p.classList.add('muncul'); }
export function banner(t: string, sub = '', cls = '') { const p = R('.sorot'); p.className = 'sorot ' + cls; $('b', p).textContent = t; $('span', p).textContent = sub; void p.offsetWidth; p.classList.add('muncul'); }
let peekT = 0;
/** V: di PC memunculkan/menyembunyikan garis gestur di bawah ikon mantra, di HP membuka lembar contekan. */
export function peek() {
  if (!S.touch) { setting('contek', !S.set.contek); document.body.classList.toggle('tanpa-contek', !S.set.contek); return; }
  const c = R('.contekan'); if (!c.hidden) { c.hidden = true; return; } const p = S.p!; c.innerHTML = p.spells.filter(s => p.gestures[s]).map(s => `<div style="color:${SPELLS[s].warna}">${gestureSvg(p.gestures[s][0], SPELLS[s].warna)}${SPELLS[s].nama}</div>`).join(''); c.hidden = false; clearTimeout(peekT); peekT = setTimeout(() => (c.hidden = true), 4000) as unknown as number;
}
function full() {
  const p = S.p; if (!p) return; const h = house(), r = document.documentElement.style; r.setProperty('--rumah', h.warnaUtama); r.setProperty('--aksen', h.warnaAksen); r.setProperty('--cahaya', h.warnaCahaya);
  R('.lencana').innerHTML = perisai(p.house) + nomor(p.level); R('.lencana').title = `Tingkat ${p.level}`; R('.nm').textContent = p.name; R('.xp u').style.transform = `scaleX(${p.level >= 20 ? 1 : p.xp / xpNeed(p.level)})`;
  const g = R('.simpan'); g.hidden = !p.guest || !p.house; g.innerHTML = `${S.touch ? 'Simpan progres' : 'Daftar & Simpan Progres'}${p.pending ? ` (${p.pending} poin)` : ''}`;
  R('.mantra').innerHTML = p.spells.map(s => `<button data-k="intip" data-v="${s}" data-s="${s}" class="${p.gestures[s] ? '' : 'belum'}" aria-label="${SPELLS[s].nama}, lihat gesturnya" title="${SPELLS[s].nama}"><span class="lam">${ikon(s)}<b></b></span><span class="gor" style="color:${SPELLS[s].warna}">${p.gestures[s] ? gestureSvg(p.gestures[s][0], SPELLS[s].warna) : ''}</span></button>`).join('');
  R('.ramuan').innerHTML = p.slots.map((s, i) => { const n = s ? p.items[s] ?? 0 : 0; return `<button data-k="ramu" data-v="${i}" class="${n ? '' : 'kosong'}" title="${s ? ITEMS[s].nama : 'Kosong'}" aria-label="${s ? `${ITEMS[s].nama}, ${n} buah` : 'Slot ramuan kosong'}">${S.touch ? '' : `<em>${i + 1}</em>`}${s ? `${ikon(s)}<b>${n}</b>` : ''}</button>`; }).join('');
  // Teman satu tim: HP saat bertarung di tempat yang sama, selain itu tempatnya
  const t = S.party, w = S.world, laga = !!w && w.mode !== 'hub', o = t?.members.filter(m => m.id !== p.id) ?? []; R('.tim').innerHTML = o.map(m => `<div data-id="${m.id}">${perisai(m.house)}<b>${esc(m.name)}${m.id === t!.host ? ikon('mahkota') : ''}</b>${laga && S.warga.has(m.id) ? bar('hp') : `<small>${m.online ? (S.warga.has(m.id) ? 'Di tempat yang sama' : lokasi(m.di)) : 'Terputus'}</small>`}</div>`).join('');
  const ms = t?.misi, sl = R('.susul'); sl.hidden = !ms?.susul || ms.ikut.includes(p.id) || w?.mode !== 'hub'; if (ms) sl.textContent = `Susul ke ${MAPS[ms.map].nama.replace('&', 'dan')}`; $('[data-k=kodeks]', H).classList.toggle('baru', p.spells.some(s => !p.gestures[s])); tontonan(); goal();
}
/** Pelacak tujuan + penanda di dunia. */
function goal() {
  const p = S.p, w = S.world, box = R('.tujuan'); if (!p || !w) return; let t = '', sub = '', at: [number, number] | null = null; const map = w.map;
  if (w.mode === 'hub') {
    const act = QUESTS.filter(q => p.quests[q.id] && !p.quests[q.id].done);
    if (p.tut === 0) { t = TUTORIAL[0]; at = G.saran; }
    else if (p.tut < 4 && bertim()) { t = 'Gambar huruf V untuk menembakkan Lumen Bolt'; sub = isHost() ? 'Pilih ekspedisi lewat Waystone di Aula Besar' : 'Ketua timmu memilih ekspedisinya'; }
    else if (p.tut < 4 && map !== '00_aula_akademi') { t = 'Pergi ke Aula Besar untuk latihan pertama'; const e = MAPS[map].interact.find(i => i.arg === '00_aula_akademi'); at = e ? [e.x, e.z] : null; }
    else if (p.tut === 1) { t = TUTORIAL[1]; sub = `${p.quests._latihan?.n ?? 0} dari 3`; at = DUMMIES[0]; } else if (p.tut < 4) t = TUTORIAL[p.tut];
    else if (act.length) { const q = act[0], g = questGoal(q, p.house); t = `${g.teks}`; sub = `${q.judul}, ${p.quests[q.id].n} dari ${g.n}. Berangkat lewat Waystone`; }
    else if (QUESTS.some(q => !p.quests[q.id] && p.cleared >= q.tier - 1)) { const q = QUESTS.filter(x => !p.quests[x.id] && p.cleared >= x.tier - 1).sort((a, b) => Number(b.mentor === p.house) - Number(a.mentor === p.house))[0]; t = `Temui ${HOUSES[q.mentor].mentor}`; sub = `Belajar ${SPELLS[q.spell].nama}`; if (map === '00_aula_akademi') at = MENTOR_POS[q.mentor]; }
    else t = p.cleared < 4 ? 'Buka Waystone untuk ekspedisi berikutnya' : 'Tantang pemain lain duel lewat tombol Sapa';
    if (bertim() && !isHost() && p.tut >= 4) sub = 'Ketua timmu memilih ekspedisinya';
    if (!at && p.tut >= 4 && t && !MAPS[map].interact.some(i => i.aksi === 'waystone')) { const e = MAPS[map].interact.find(i => i.arg === '00_aula_akademi'); if (e) { at = [e.x, e.z]; sub = t; t = 'Menuju Aula Besar'; } }
  } else if (w.mode === 'coop') { const s = G.stage; if (s && !s.boss) { t = s.wave ? `Gelombang ${s.wave} dari ${s.waves}` : 'Bersiap'; const n = [...G.foes.values()].filter(e => !e.dead).length; sub = s.wave && n ? `${n} musuh tersisa` : s.text; } else if (s?.boss) { t = 'Kalahkan boss'; sub = 'Hindari zona merah di lantai'; } }
  box.hidden = !t; const h = `${ikon('sasaran')}<b>${t}</b>${sub ? `<small>${sub}</small>` : ''}`; if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; } if (!at !== !G.markAt || (at && G.markAt && (at[0] !== G.markAt[0] || at[1] !== G.markAt[1]))) if (!G.cine) G.mark(at);
  // Selama latihan pertama garis contohnya diputar terus di layar, jadi pemain tinggal menirukan
  const v = p.gestures.lumen_bolt?.[0], dekat = p.tut === 1 && map === '00_aula_akademi' ? Math.hypot(DUMMIES[0][0] - G.me.x, DUMMIES[0][1] - G.me.z) < 11 : p.tut < 4 && !pernahV && w.mode === 'coop', aegis = p.tut === 3 ? p.gestures.aegis_ward?.[0] : null, g = aegis ?? (dekat ? v : null), n = R('.petunjuk');
  if (g) { if (!hantu || hantu.p !== g) hantu = { p: g, c: SPELLS[aegis ? 'aegis_ward' : 'lumen_bolt'].warna, t: performance.now(), sampai: 1e15 }; else hantu.sampai = 1e15; } else if (hantu && hantu.sampai > 1e14) hantu = null;
  n.hidden = !(p.tut > 0 && p.tut < 4) || !(g || S.touch === false && p.tut === 1); if (!n.hidden) { const x = S.touch ? (g ? '<b>Tirukan garisnya di dalam bingkai</b>' : '') : g ? '<b>Tahan klik kiri, tarik mengikuti garis</b><br>Klik kanan memutar kamera' : 'Bergerak dengan W A S D, klik kanan memutar kamera'; if (n.dataset.h !== x) { n.dataset.h = x; n.innerHTML = x; } if (!x) n.hidden = true; }
}
export const refreshGoal = goal;
let lastStage = '';
function stage(s: StageDTO) {
  const w = S.world; if (!w) return; const sk = R('.skor'); sk.hidden = w.mode !== 'pvp'; document.body.classList.toggle('duel', !sk.hidden);
  if (w.mode === 'pvp') { const sc = s.score ?? [0, 0], tm = (n: number) => { const L = [...S.warga.values()].filter(m => m.team === n); return `<span class="pihak">${perisai(L[0]?.house)}<em>${esc(L.map(m => m.name).join(', '))}</em></span>`; }; sk.innerHTML = `${tm(0)}<div>${sc[0]} : ${sc[1]}<small>${esc(s.tajuk ?? '')}</small>${s.penonton ? `<small class="mata">${ikon('mata')}${s.penonton} menonton</small>` : ''}</div>${tm(1)}`; }
  const key = w.seq + s.text + s.wave; if (key !== lastStage && s.text && w.mode !== 'hub') { lastStage = key; if (!s.boss) banner(w.mode === 'pvp' ? s.text : s.wave ? `Gelombang ${s.wave}` : MAPS[w.map].nama.replace('&', 'dan'), w.mode === 'pvp' ? s.tajuk ?? '' : s.wave ? `dari ${s.waves}` : 'Kalahkan semua musuh, lalu hadapi boss-nya'); } goal();
}
function near(i: { label: string; aksi: string; arg?: string } | null) {
  const o = G.orang, s = R('.orang-dekat'); s.hidden = !o || G.panel; if (o) s.innerHTML = `${S.touch ? ikon('orang') : `<kbd>${i ? 'G' : 'F'}</kbd>`}<span>Sapa ${esc(S.warga.get(o.id)?.name ?? '')}</span>`;
  const b = R('.dekat'); b.hidden = !i || G.panel; if (!i) return; const l = i.aksi === 'pintu' ? `Pintu ${HOUSES[i.arg!].nama}` : i.aksi === 'mentor' ? `Bicara dengan ${HOUSES[i.arg!].mentor}` : i.aksi === 'toko' ? 'Belanja di Tuan Garrick Hollow' : i.label; b.innerHTML = `${S.touch ? ikon('tangan') : '<kbd>F</kbd>'}<span>${l}</span>`;
}
/** Bilah bawah untuk penonton duel. */
function tontonan() { const u = S.world?.tonton ? G.lihat() : null, m = u && S.warga.get(u.id), t = R('.tonton'); t.hidden = !S.world?.tonton; $('p', t).innerHTML = m ? `Menonton <b>${esc(m.name)}</b>` : 'Menunggu para petarung'; }
function ping() { const e = R('.ping'), n = S.ping, c = n > 180 ? ['#f0826e', '#7c3227'] : n > 90 ? ['#f2cf6e', '#8a6a2a'] : ['#8fce8a', '#3f7a45']; const k = $('.ic', e) as unknown as SVGElement; k.style.setProperty('--ia', c[0]); k.style.setProperty('--ib', c[0]); $('span', e).textContent = `${n} ms${n > 180 ? ', lambat' : ''}`; }
let gi = 0; const EF: [number, NamaIkon, string][] = [[F.shield, 'aegis_ward', 'Perisai'], [F.ward, 'ward_tonic', 'Kebal 40%'], [F.burn, 'terbakar', 'Terbakar'], [F.poison, 'racun', 'Racun'], [F.slow, 'lambat', 'Lambat'], [F.bind, 'umbra_bind', 'Terikat'], [F.sandbox, 'mana', 'Mana tak terbatas']];
let ef = '', hp0 = 0;
function tick() {
  strokeLayer(); const u = G.my, p = S.p, nonton = !!S.world?.tonton; H.hidden = !G.ready; H.classList.toggle('sembunyi', !!G.cine); document.body.classList.toggle('menonton', nonton && G.ready); if (nonton && G.ready && gi++ % 10 === 0) { tontonan(); radar(); } if (!u || !p || H.hidden || G.cine) return; const X = (e: HTMLElement, k: number) => { e.style.transform = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`; };
  const h = u.hp / u.maxHp; X(R('.hp u'), h); if (u.hp !== hp0) { X(R('.hp s'), h); hp0 = u.hp; } X(R('.mp u'), u.mp / 100); R('.hp span').textContent = `${u.hp} / ${u.maxHp}`; R('.mp span').textContent = String(u.mp); const dn = !!(u.fl & F.down); H.classList.toggle('gawat', !dn && h < 0.28); H.classList.toggle('pingsan', dn);
  const e = EF.filter(([f]) => u.fl & f).map(x => `<span>${ikon(x[1])}${x[2]}</span>`).join('') + (dn ? `<span>${ikon('hati')}${S.world?.mode !== 'pvp' && (S.party?.members.length ?? 1) > 1 ? 'Pingsan. Tunggu temanmu menolong' : 'Pingsan'}</span>` : ''); if (e !== ef) R('.efek').innerHTML = ef = e;
  const n = performance.now(); for (const d of H.querySelectorAll<HTMLElement>('.mantra button')) { const s = d.dataset.s as SpellId, l = u.fl & F.sandbox ? 0 : Math.max(0, (S.cds[s] ?? 0) - n), lam = d.firstElementChild as HTMLElement, tx = l > 950 ? String(Math.ceil(l / 1000)) : ''; lam.style.setProperty('--k', String(Math.min(1, l / 1000 / SPELLS[s].cd))); if (lam.lastElementChild!.textContent !== tx) lam.lastElementChild!.textContent = tx; if (l > 0) d.dataset.cd = '1'; else if (d.dataset.cd) { delete d.dataset.cd; d.classList.remove('siap'); void d.offsetWidth; d.classList.add('siap'); } d.classList.toggle('kurang', !(u.fl & F.sandbox) && u.mp < SPELLS[s].mp); }
  for (const d of H.querySelectorAll<HTMLElement>('.tim > div')) { const m = G.units.get(d.dataset.id!); const q = m && $('u', d); if (!m || !q) continue; X(q, m.hp / m.maxHp); d.classList.toggle('pingsan', !!(m.fl & F.down)); }
  const b = [...G.foes.values()].find(x => ENEMIES[x.type].boss && !x.dead), bb = R('.boss'); bb.hidden = !b; if (b) { $('b', bb).textContent = ENEMIES[b.type].nama; X($('u', bb), b.hp / b.maxHp); X($('s', bb), b.hp / b.maxHp); }
  if (gi++ % 4 === 0) { radar(); if (S.world?.mode === 'coop' || p.tut < 4) goal(); }
}
/** Radar: tiap jenis punya bentuk sendiri, tidak hanya warna. Teman bulat, musuh segitiga, boss gerigi, tujuan bintang. */
function radar() {
  const c = R('canvas') as unknown as HTMLCanvasElement, x = c.getContext('2d')!, m = MAPS[G.map], W = 272, C = W / 2, Rr = C - 13, ext = 'r' in m.bounds ? m.bounds.r : Math.max(m.bounds.hx, m.bounds.hz), k = (Rr - 5) / ext; x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(C, C, Rr, 0, 7); x.fillStyle = '#18212ac9'; x.fill(); x.clip();
  const P = (a: number, b: number): [number, number] => [C + a * k, C + b * k], dot = (a: number, b: number, r: number, col: string) => { x.fillStyle = col; x.beginPath(); x.arc(...P(a, b), r, 0, 7); x.fill(); }, poli = (a: number, b: number, r: number, n: number, col: string, dalam = 1, sudut = -Math.PI / 2) => { const [p, q] = P(a, b); x.beginPath(); for (let i = 0; i < n; i++) { const t = sudut + (i / n) * Math.PI * 2, s = i % 2 ? r * dalam : r; x[i ? 'lineTo' : 'moveTo'](p + Math.cos(t) * s, q + Math.sin(t) * s); } x.closePath(); x.fillStyle = col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#10161c'; x.stroke(); };
  x.fillStyle = '#cdb27c1f'; x.strokeStyle = '#cdb27c66'; x.lineWidth = 2; x.beginPath(); if ('hx' in m.bounds) x.rect(C - m.bounds.hx * k, C - m.bounds.hz * k, m.bounds.hx * 2 * k, m.bounds.hz * 2 * k); else x.arc(C, C, m.bounds.r * k, 0, 7); x.fill(); x.stroke();
  for (const [a, b, r] of m.circles) dot(a, b, r * k, '#cdb27c30'); for (const [a, b, hx, hz] of m.boxes) { x.fillStyle = '#cdb27c30'; x.fillRect(C + (a - hx) * k, C + (b - hz) * k, hx * 2 * k, hz * 2 * k); }
  if (S.world?.mode === 'hub') for (const i of m.interact) poli(i.x, i.z, 7, 4, '#d9c08f'); for (const d of G.drops.values()) dot(d.x, d.z, 6, ITEMS[d.item].warna); if (G.markAt) poli(...G.markAt, 17, 8, '#ffe39a', 0.36);
  for (const e of G.foes.values()) if (!e.dead && e.type !== 'boneka') ENEMIES[e.type].boss ? poli(e.x, e.z, 17, 12, '#e06ad0', 0.6) : poli(e.x, e.z, 10, 3, '#f0826e');
  for (const u of G.units.values()) if (u !== G.my) { const dn = u.fl & F.down; if (dn) { if ((performance.now() / 260) % 2 < 1) { dot(u.x, u.z, 15, '#ff5a4a'); x.fillStyle = '#fff'; const [a, b] = P(u.x, u.z); x.fillRect(a - 2, b - 8, 4, 16); x.fillRect(a - 8, b - 2, 16, 4); } } else { const w = HOUSES[u.house]?.warnaCahaya ?? '#fff'; if (S.world?.mode !== 'hub' || rekan(u.id)) { dot(u.x, u.z, 11, '#10161c'); dot(u.x, u.z, 8.5, w); } else if (u.ada) dot(u.x, u.z, 5, w + 'c0'); } }
  const [a, b] = P(G.me.x, G.me.z); x.save(); x.translate(a, b); x.rotate(Math.PI - G.eng.yaw); const gr = x.createRadialGradient(0, 0, 4, 0, 0, 64); gr.addColorStop(0, '#fff6df66'); gr.addColorStop(1, '#fff6df00'); x.fillStyle = gr; x.beginPath(); x.moveTo(0, 0); x.lineTo(-34, -56); x.lineTo(34, -56); x.fill(); x.rotate(G.eng.yaw - G.me.yaw); x.fillStyle = '#fff'; x.strokeStyle = '#10161c'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -14); x.lineTo(10, 10); x.lineTo(0, 5); x.lineTo(-10, 10); x.closePath(); x.fill(); x.stroke(); x.restore(); x.restore();
  x.strokeStyle = '#cdb27c'; x.lineWidth = 3; x.beginPath(); x.arc(C, C, Rr, 0, 7); x.stroke(); x.strokeStyle = '#8f7a53'; x.lineWidth = 1.5; x.beginPath(); x.arc(C, C, Rr - 6, 0, 7); x.stroke(); for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2, p = C + Math.cos(t) * Rr, q = C + Math.sin(t) * Rr; x.beginPath(); for (const [d, e] of [[0, -11], [7, 0], [0, 11], [-7, 0]]) x.lineTo(p + (i % 2 ? d : e), q + (i % 2 ? e : d)); x.closePath(); x.fillStyle = '#e9d6a8'; x.fill(); x.strokeStyle = '#18212a'; x.lineWidth = 2; x.stroke(); }
}
