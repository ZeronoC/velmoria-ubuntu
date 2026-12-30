/** Chat: kotak di kiri bawah untuk PC, laci di sisi untuk layar sentuh. Isinya sama. */
import { HOUSES } from '../../shared/data.ts';
import { CHAT_MAKS, SALURAN, type ChatDTO, type Saluran, type TemanDTO } from '../../shared/protocol.ts';
import { QUICK_CHAT } from '../../shared/spells.ts';
import { sfx } from '../audio.ts';
import type { Game } from '../game.ts';
import { ikon } from '../icons.ts';
import { ask, send } from '../net.ts';
import { bertim, dibisukan, on, S } from '../store.ts';
import { $, clicks, closePanel, el, esc, open, panel, toast } from './kit.ts';

const NAMA: Record<Saluran, string> = { global: 'Global', sekitar: 'Sekitar', tim: 'Tim', teman: 'Teman' };
const pesan: ChatDTO[] = []; const belum: Record<Saluran, number> = { global: 0, sekitar: 0, tim: 0, teman: 0 };
/** Waktu tiba di layar ini, untuk memudarkan pesan lama saat kotaknya tertutup. */
const tiba = new WeakMap<ChatDTO, number>(); const TAMPIL = 14_000;
let G: Game, kotak: HTMLElement, buka = false, tab: Saluran = 'sekitar', kepada: { id: string; name: string } | null = null, teman: TemanDTO[] | null = null;
let aksiNama: (id: string) => void = () => {}, daftar: () => void = () => {};

const warna = (m: ChatDTO) => HOUSES[m.dari?.house ?? 'akademi']?.warnaCahaya ?? '#fff';
const aku = (id?: string) => id === S.p?.id;
/** Satu baris chat. `label`: sebutkan salurannya, dipakai saat semua saluran tercampur. */
function baris(m: ChatDTO, label = false): string {
  if (!m.dari) return `<p class="kabar">${ikon('piala')}<span>${esc(m.teks)}</span></p>`;
  const siapa = m.ke === 'teman' ? (aku(m.dari.id) ? `Kamu ke ${esc(m.untuk?.name ?? '')}` : esc(m.dari.name)) : esc(m.dari.name), id = aku(m.dari.id) ? m.untuk?.id ?? '' : m.dari.id;
  return `<p class="ch-${m.ke}">${label && m.ke !== 'sekitar' ? `<em>${NAMA[m.ke]}</em>` : ''}<button data-k="siapa" data-v="${esc(id)}" style="color:${warna(m)}">${siapa}</button><span>${esc(m.teks)}</span></p>`;
}
const cocok = (m: ChatDTO) => m.ke === tab && !(m.dari && dibisukan(m.dari.id)) && (tab !== 'teman' || !kepada || m.dari?.id === kepada.id || m.untuk?.id === kepada.id);
/** Kenapa belum bisa menulis di saluran ini; kosong = bisa. */
function halangan(): string {
  if (tab === 'global' && S.p?.guest) return `Tamu hanya bisa membaca chat Global. <button type="button" class="teks" data-k="daftar">Daftar akun</button>`;
  if (tab === 'tim' && !bertim()) return 'Kamu belum punya teman satu tim. Dekati pemain lain, lalu undang.';
  if (tab === 'teman' && !S.teman.size) return S.p?.guest ? 'Pesan pribadi butuh akun, supaya daftar temanmu tersimpan. <button type="button" class="teks" data-k="daftar">Daftar akun</button>' : 'Belum ada teman. Dekati pemain lain, lalu pilih Tambah teman.';
  if (tab === 'teman' && !kepada) return teman?.some(t => t.di) ? 'Pilih teman yang mau dikirimi pesan.' : 'Belum ada temanmu yang online.';
  return '';
}
const kerangka = `<div class="tab saluran" role="tablist"></div><div class="tujuan-pesan" hidden></div><form><input name="t" maxlength="${CHAT_MAKS}" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" aria-label="Tulis pesan"><button class="kirim" aria-label="Kirim">${ikon('lanjut')}</button></form><p class="larangan halus" hidden></p><p class="galat" role="alert"></p><div class="alur" role="log" aria-live="off"></div>`;

/** Gambar ulang isi chat di wadahnya (kotak PC atau laci sentuh). */
function gambar() {
  const r = wadah(); if (!r) return tanda(); const terbuka = r !== kotak || buka;
  if (terbuka) {
    belum[tab] = 0; const no = halangan(), f = $<HTMLFormElement>('form', r), i = $<HTMLInputElement>('input', r), L = $('.larangan', r), P = $('.tujuan-pesan', r);
    $('.saluran', r).innerHTML = SALURAN.map(s => `<button type="button" role="tab" data-k="saluran" data-v="${s}" aria-selected="${s === tab}" class="${s === tab ? 'aktif' : ''}">${NAMA[s]}${belum[s] && s !== 'global' ? `<b class="hitung">${Math.min(99, belum[s])}</b>` : ''}</button>`).join('');
    f.hidden = !!no; L.hidden = !no; if (L.innerHTML !== no) L.innerHTML = no; i.placeholder = tab === 'teman' && kepada ? `Pesan untuk ${kepada.name}` : { global: 'Tulis ke semua orang', sekitar: 'Tulis ke orang di sekitarmu', tim: 'Tulis ke timmu', teman: '' }[tab];
    const t = tab === 'teman' ? (teman ?? []).filter(x => x.di || x.id === kepada?.id) : []; P.hidden = !t.length; P.innerHTML = t.map(x => `<button type="button" data-k="kepada" data-v="${esc(x.id)}" class="${x.id === kepada?.id ? 'aktif' : ''}">${esc(x.name)}</button>`).join('');
  }
  const now = performance.now(), L = terbuka ? pesan.filter(cocok).slice(-60) : pesan.filter(m => now - (tiba.get(m) ?? 0) < TAMPIL && !(m.dari && dibisukan(m.dari.id))).slice(-6), a = $('.alur', r), h = L.map(m => baris(m, !terbuka)).join('') || (terbuka && !halangan() ? '<p class="halus">Belum ada pesan di sini.</p>' : '');
  if (a.dataset.h !== h) { a.dataset.h = h; a.innerHTML = h; a.scrollTop = a.scrollHeight; } tanda();
}
const wadah = () => (panel()?.id === 'obrolan' ? panel()!.body : S.touch ? null : kotak);
function tanda() { const b = $('#hud [data-k=obrolan]'); b?.classList.toggle('baru', belum.tim + belum.teman + (S.touch ? belum.sekitar : 0) > 0); }
async function muatTeman() { if (!S.teman.size) { teman = []; return; } try { teman = (await ask<{ teman: TemanDTO[] }>('teman:daftar')).teman; } catch { teman ??= []; } if (kepada && !S.teman.has(kepada.id)) kepada = null; const o = teman.filter(t => t.di); if (!kepada && o.length === 1) kepada = { id: o[0].id, name: o[0].name }; gambar(); }
function pilih(s: Saluran) { tab = s; if (s === 'teman') muatTeman(); gambar(); fokus(); }
const fokus = () => { const r = wadah(), i = r && $<HTMLInputElement>('input', r); if (i && !i.closest('[hidden]') && !S.touch) i.focus(); };

function pasang(r: HTMLElement) {
  const f = $<HTMLFormElement>('form', r), i = $<HTMLInputElement>('input', r), g = $('.galat', r); let jeda = 0;
  f.onsubmit = async e => {
    e.preventDefault(); const teks = i.value.trim(); if (!teks) { tutup(); return; }
    i.value = ''; if (!S.touch) tutup(); // langsung bisa bergerak lagi; kalau ditolak server, tulisannya dikembalikan
    try { await ask('chat', { ke: tab, teks, id: kepada?.id }); g.textContent = ''; } catch (x) { sfx('goyah'); if (!i.value) i.value = teks; if (S.touch) { g.textContent = (x as Error).message; clearTimeout(jeda); jeda = setTimeout(() => (g.textContent = ''), 4000) as unknown as number; } else toast((x as Error).message, 'buruk'); }
  };
  clicks(r, { saluran: v => pilih(v as Saluran), kepada: v => { const t = teman?.find(x => x.id === v); if (t) kepada = { id: t.id, name: t.name }; gambar(); fokus(); }, siapa: v => { if (v && !aku(v)) { tutup(); aksiNama(v); } }, daftar: () => { tutup(); daftar(); }, cepat: v => { send('say', { i: Number(v) }); if (panel()?.id === 'obrolan') closePanel(); } });
}
function tutup() { if (panel()?.id === 'obrolan') { closePanel(); return; } if (!buka) return; buka = false; kotak.classList.remove('buka'); $<HTMLInputElement>('input', kotak).blur(); gambar(); }

/** Buka chat. `s`: langsung ke saluran tertentu, `ke`: langsung menulis ke seorang teman. */
export function bukaObrolan(s?: Saluran, ke?: { id: string; name: string }) {
  if (ke) { tab = 'teman'; kepada = ke; } else if (s) tab = s; else { const b = (['teman', 'tim'] as const).find(x => belum[x]); if (b) tab = b; else if (tab === 'tim' && !bertim()) tab = 'sekitar'; }
  if (tab === 'teman') muatTeman(); G.input.reset();
  if (S.touch) { const b = open('obrolan', 'Obrolan', `<div class="cepat">${QUICK_CHAT.map((q, i) => `<button type="button" data-k="cepat" data-v="${i}">${q}</button>`).join('')}</div>${kerangka}`, { jenis: 'sisi', lebar: 500 }); b.classList.add('isi-obrolan'); pasang(b); gambar(); return; }
  if (panel()) closePanel(); buka = true; kotak.classList.add('buka'); gambar(); fokus();
}

export function initObrolan(g: Game, siapa: (id: string) => void, akun: () => void) {
  G = g; aksiNama = siapa; daftar = akun; kotak = el(`<section class="obrolan" aria-label="Obrolan">${kerangka}</section>`); $('#hud').append(kotak); pasang(kotak);
  const i = $<HTMLInputElement>('input', kotak); i.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); tutup(); } if (e.key === 'Tab') { e.preventDefault(); pilih(SALURAN[(SALURAN.indexOf(tab) + (e.shiftKey ? 3 : 1)) % 4]); } });
  kotak.addEventListener('focusout', e => { if (buka && !kotak.contains(e.relatedTarget as Node)) setTimeout(() => { if (buka && !kotak.contains(document.activeElement)) tutup(); }, 150); });
  on('welcome', d => { const lain = pesan.filter(m => m.ke !== 'global'); pesan.length = 0; pesan.push(...(d.global as ChatDTO[]), ...lain); pesan.sort((a, b) => a.t - b.t); gambar(); });
  on('chat', (m: ChatDTO) => {
    pesan.push(m); tiba.set(m, performance.now()); if (pesan.length > 300) pesan.shift(); const r = wadah(), tampak = !!r && (r !== kotak || buka) && cocok(m);
    if (m.dari && !aku(m.dari.id)) {
      if (!tampak) belum[m.ke]++; if (m.ke === 'teman' && !kepada) kepada = { id: m.dari.id, name: m.dari.name };
      if (m.ke === 'tim' || m.ke === 'teman') { sfx('chat'); if (!tampak && (S.touch || !S.set.obrolan)) toast(`${m.dari.name}: ${m.teks}`); }
    }
    gambar();
  });
  on('party', gambar); on('teman', () => { if (tab === 'teman' && wadah()) muatTeman(); }); on('setelan', k => { if (k === 'obrolan') { kotak.classList.toggle('sepi', !S.set.obrolan); gambar(); } }); kotak.classList.toggle('sepi', !S.set.obrolan);
  on('masuk', () => { if (buka) tutup(); }); on('panel', id => { if (id && buka) tutup(); });
  setInterval(() => { if (!buka && !S.touch) gambar(); }, 1000);
}
