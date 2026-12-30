import { HOUSE_IDS, HOUSES, type GfxMode, type HouseId, type Look } from '../../shared/data.ts';
import { unlockAudio } from '../audio.ts';
import type { Game } from '../game.ts';
import { perisai } from '../icons.ts';
import { LOGO } from '../logo.ts';
import { api, ask, connect } from '../net.ts';
import { suggestMode } from '../render/engine.ts';
import { emit, S, setting, setToken } from '../store.ts';
import { editor, petak, potret, PRESETS, randomLook } from './editor.ts';
import { $, busy, clicks, closePanel, el, esc, open, tbl, toast } from './kit.ts';

const MODES: [GfxMode, string, string][] = [['ringan', 'Ringan', 'Untuk HP dan laptop biasa. Bayangan sederhana, hemat baterai.'], ['sedang', 'Sedang', 'Bayangan dinamis, tekstur timbul, dan pantulan pada lantai.'], ['tinggi', 'Tinggi', 'Lantai cermin dan cahaya menyala penuh. Untuk PC dengan kartu grafis.']];
export const modeCards = (now: GfxMode | null) => { const s = suggestMode(); return `<div class="pilihgrafik">${MODES.map(([k, n, d]) => `<button data-k="mode" data-v="${k}" class="${(now ?? s) === k ? 'aktif' : ''}">${k === s ? '<em>Disarankan</em>' : ''}<span class="kaca"><img src="/tex/mode-${k}.webp" alt="Contoh tampilan mode ${n}" width="480" height="280"></span><b>${n}</b><small>${d}</small></button>`).join('')}</div>`; };
export function pickMode(): Promise<void> {
  return new Promise(ok => { document.body.classList.remove('memuat'); const b = open('grafik', 'Pilih mode grafik', `${modeCards(null)}<p class="halus" style="text-align:center">Bisa diganti kapan saja di Pengaturan.</p>`, { lebar: 860, wajib: true }); clicks(b, { mode: v => { unlockAudio(); setting('mode', v as GfxMode); closePanel(); ok(); } }); });
}
export const logo = () => `<div class="logo" role="img" aria-label="Akademi Sihir Velmoria"><svg class="kecil-l" viewBox="0 -148 ${LOGO.kecil.w} 158"><path class="a" d="${LOGO.kecil.a}"/></svg><svg viewBox="0 -152 ${LOGO.besar.w} 164"><path class="a" d="${LOGO.besar.a}"/><path class="b" d="${LOGO.besar.b}"/></svg><i class="pemisah"></i></div>`;

/** Layar judul. Selesai saat token didapat dan soket tersambung. */
export function login(): Promise<void> {
  return new Promise(done => {
    const root = el(`<div class="judul">${logo()}<div class="menu-judul">${tbl('tamu', 'Masuk Tanpa Daftar', { utama: true })}<p class="halus">Langsung main. Progres bisa disimpan nanti dengan mendaftar.</p><div class="baris">${tbl('akun', 'Masuk dengan akun', { v: 'masuk' })}${tbl('akun', 'Daftar akun', { v: 'daftar' })}</div><p class="galat" role="alert"></p></div></div>`);
    const enter = async (t: string) => { setToken(t); document.body.classList.add('memuat'); try { await connect(); } catch (e) { document.body.classList.remove('memuat'); throw e; } closePanel(); root.remove(); done(); };
    type Mode = 'masuk' | 'daftar' | 'lupa';
    const akun = (mode: Mode) => {
      const [judul, kirim, isi] = { masuk: ['Masuk', 'Masuk', 'current-password'], daftar: ['Daftar akun', 'Buat akun', 'new-password'], lupa: ['Pulihkan akun', 'Simpan password baru', 'new-password'] }[mode];
      const b = open('akun', judul, `<form class="rapi" novalidate><label class="isian">Nama akun<input name="u" autocomplete="username" maxlength="16" autocapitalize="off" spellcheck="false"></label>${mode === 'lupa' ? '<label class="isian">Kode pemulihan<input name="c" maxlength="12" autocapitalize="characters" autocomplete="one-time-code"></label>' : ''}<label class="isian">${mode === 'lupa' ? 'Password baru' : 'Password'}<input name="p" type="password" autocomplete="${isi}" maxlength="72"></label><p class="galat" role="alert"></p><button class="tbl utama lebar">${kirim}</button></form><div class="baris pisah">${mode === 'masuk' ? '<button class="teks" data-k="akun" data-v="daftar">Daftar akun baru</button><button class="teks" data-k="akun" data-v="lupa">Lupa password</button>' : '<button class="teks" data-k="akun" data-v="masuk">Sudah punya akun</button>'}</div>`, { lebar: 460 });
      clicks(b, { akun: v => akun(v as Mode) }); if (!S.touch) $<HTMLInputElement>('input', b).focus();
      $('form', b).onsubmit = e => {
        e.preventDefault(); unlockAudio(); const f = new FormData(e.target as HTMLFormElement), u = String(f.get('u')).trim(), p = String(f.get('p')), btn = $<HTMLButtonElement>('form .tbl', b), err = $('.galat', b);
        busy(btn, async () => { if (mode === 'masuk') await enter((await api<{ token: string }>('login', { username: u, password: p })).token); else if (mode === 'lupa') await enter((await api<{ token: string }>('reset', { username: u, code: f.get('c'), password: p })).token); else { const r = await api<{ token: string; recovery: string }>('register', { username: u, password: p }); await recovery(r.recovery); await enter(r.token); } }, err);
      };
    };
    clicks(root, { akun: v => akun(v as Mode), tamu: (_v, b) => { unlockAudio(); busy(b, async () => enter((await api<{ token: string }>('guest', { name: '' })).token), $('.galat', root)); } });
    $('#layar-ui').append(root);
  });
}
export function recovery(code: string): Promise<void> { return new Promise(ok => { const b = open('pulih', 'Simpan kode pemulihan', `<p>Kode ini satu-satunya cara masuk lagi kalau kamu lupa password. Catat atau tangkap layar sekarang.</p><p class="kap" style="text-align:center;font-size:2.7rem;letter-spacing:.06em;user-select:text;-webkit-user-select:text">${esc(code)}</p>${tbl('ok', 'Sudah kusimpan', { utama: true, cls: 'lebar' })}`, { lebar: 480, wajib: true }); clicks(b, { ok: () => { closePanel(); ok(); } }); }); }

/** Buat karakter setelah masuk pertama kali. */
export function creator(g: Game): Promise<void> {
  return new Promise(done => {
    let look: Look = { ...S.p!.look }; const show = () => g.setPreview({ house: S.p?.house ?? 'pyrendor', look, equip: S.p!.equip }); g.cine = 'cermin'; g.pvYaw = 0; show();
    const nm = /^Murid \d+$/.test(S.p!.name) ? '' : S.p!.name;
    const b = open('buat', 'Murid Baru', `<form><label class="isian">Nama panggilan<input name="n" maxlength="16" value="${esc(nm)}" placeholder="3 sampai 16 huruf" autocomplete="nickname"></label></form><div class="ed"></div>`, { jenis: 'sisi', lebar: 560, wajib: true });
    b.after(el(`<div class="kaki"><p class="galat" role="alert"></p><div class="baris">${tbl('acak', 'Acak', { ikon: 'segar' })}${tbl('jadi', 'Masuki mansion', { utama: true })}</div></div>`));
    const kaki = $('.kaki'), ed = editor($('.ed', b), { look, preset: true, onLook: l => { look = l; show(); } });
    const go = (btn: HTMLButtonElement) => busy(btn, async () => { const n = $<HTMLInputElement>('input', b).value.trim(); if (n || !nm) await ask('name', { name: n }); await ask('look', { look }); S.p!.look = look; closePanel(); g.setPreview(null); g.lepasKamera(); g.syncParty(); fullscreen(); done(); }, $('.galat', kaki));
    $('form', b).onsubmit = e => { e.preventDefault(); go($<HTMLButtonElement>('[data-k=jadi]', kaki)); };
    clicks(kaki, { acak: () => { look = randomLook(); ed.set(look); show(); }, jadi: (_v, btn) => go(btn) });
  });
}

/** Tautan undangan ?room=XXXX: pilih karakter, asrama, nama, langsung masuk ke tim pengundang. */
export async function quickJoin(code: string, g: Game): Promise<boolean> {
  type Info = { status: 'buka' | 'penuh' | 'terkunci' | 'bubar'; host?: string; house?: HouseId; n?: number };
  let info: Info; try { info = await api<Info>('room/' + code); } catch (e) { toast((e as Error).message, 'buruk'); return false; }
  if (S.token) { try { document.body.classList.add('memuat'); await connect(); } catch { setToken(null); } }
  document.body.classList.remove('memuat');
  if (info.status !== 'buka') return new Promise(ok => { const why = { penuh: 'Tim ini sudah penuh, 4 dari 4 pemain.', terkunci: 'Ketuanya sedang mengunci tim ini.', bubar: 'Tim ini sudah bubar.', buka: '' }[info.status]; const b = open('undang', `Undangan ${code}`, `<p>${why} Minta tautan baru ke temanmu, atau mulai sendiri dulu.</p><div class="baris">${tbl('ok', 'Masuk ke Mansion Velmoria', { utama: true })}${tbl('baru', 'Buat tim baru')}${info.status === 'bubar' ? '' : '<button class="teks" data-k="ulang">Coba lagi</button>'}</div>`, { lebar: 520, wajib: true }); clicks(b, { ok: () => { closePanel(); ok(false); }, baru: () => { emit('mautim'); closePanel(); ok(false); }, ulang: () => { closePanel(); quickJoin(code, g).then(ok); } }); });
  return new Promise(ok => {
    const old = S.p?.house ? S.p : null; let look: Look = { ...(S.p?.look ?? PRESETS[0].look) }, h: HouseId = old?.house ?? PRESETS[0].asrama; const show = () => g.setPreview({ house: h, look, equip: S.p?.equip ?? { pakaian: 'seragam_default', jubah: 'jubah_akademi', sepatu: 'sepatu_akademi', topi: 'tanpa_topi', tongkat: 'ashwood_spark' } }); g.cine = 'cermin'; g.pvYaw = 0;
    const join = async () => { fullscreen(); await ask('room:join', { code }); closePanel(); g.setPreview(null); g.lepasKamera(); g.syncParty(); document.body.classList.add('main'); emit('hud'); history.replaceState(null, '', '/'); toast(`Kamu masuk ke tim${info.host ? ` ${info.host}` : ''}.`, 'baik'); ok(true); };
    const from = `<p>${info.host ? `<b>${esc(info.host)}</b> mengajakmu masuk ke timnya. ` : ''}Sudah ada ${info.n} dari 4 pemain.</p>`;
    if (old) { show(); const b = open('undang', `Undangan ${code}`, `${from}<p class="galat" role="alert"></p>${tbl('gas', `Masuk sebagai ${esc(old.name)}`, { utama: true, cls: 'lebar' })}`, { jenis: 'sisi', lebar: 480, wajib: true }); clicks(b, { gas: (_v, btn) => { unlockAudio(); busy(btn, join, $('.galat', b)); } }); return; }
    const b = open('undang', `Undangan ${code}`, `${from}<form><label class="isian">Nama panggilan<input name="n" maxlength="16" placeholder="3 sampai 16 huruf" autocomplete="nickname"></label></form><span class="strip">Karakter</span><div class="kar"></div><span class="strip">Asrama</span><div class="asr petak" style="grid-template-columns:repeat(4,1fr)"></div>`, { jenis: 'sisi', lebar: 560, wajib: true });
    b.after(el(`<div class="kaki"><p class="galat" role="alert"></p><div class="baris">${tbl('gas', 'Gabung ke tim', { utama: true })}<button class="teks" data-k="akun">Pakai akun lama</button></div></div>`)); const kaki = $('.kaki');
    let pick = PRESETS[0].id; const draw = () => { $('.kar', b).innerHTML = petak('kar', PRESETS.map(p => ({ v: p.id, img: potret(p.id), nama: p.nama, aktif: p.id === pick }))); $('.asr', b).innerHTML = HOUSE_IDS.map(x => `<button data-k="asr" data-v="${x}" class="sel ${x === h ? 'aktif' : ''}"><span class="kaca">${perisai(x)}</span>${HOUSES[x].nama}</button>`).join(''); show(); }; draw();
    const go = (btn: HTMLButtonElement) => busy(btn, async () => { unlockAudio(); const n = $<HTMLInputElement>('input', b).value.trim(); if (!/^[\p{L}\p{N} _.'-]{3,16}$/u.test(n)) throw new Error('Isi nama 3 sampai 16 huruf.'); if (!S.token) { setToken((await api<{ token: string }>('guest', { name: n })).token); await connect(); g.cine = 'cermin'; } await ask('name', { name: n }); await ask('look', { look }); if (S.p?.house !== h) await ask('house', { house: h }); await join(); }, $('.galat', kaki));
    $('form', b).onsubmit = e => { e.preventDefault(); go($<HTMLButtonElement>('[data-k=gas]', kaki)); };
    clicks(b, { kar: v => { pick = v; const p = PRESETS.find(q => q.id === v)!; look = { ...p.look }; h = p.asrama; draw(); }, asr: v => { h = v as HouseId; draw(); } });
    clicks(kaki, { gas: (_v, btn) => go(btn), akun: () => { closePanel(); g.setPreview(null); g.cine = 'judul'; login().then(async () => { if (!S.p?.house) { ok(false); return; } try { await join(); } catch (e) { toast((e as Error).message, 'buruk'); ok(false); } }); } });
  });
}
/** Layar penuh + kunci mendatar di HP (diabaikan bila tidak didukung). */
export function fullscreen(paksa = false) { if ((!S.touch && !paksa) || document.fullscreenElement) return; const d = document.documentElement as HTMLElement & { webkitRequestFullscreen?(): Promise<void> }; try { Promise.resolve((d.requestFullscreen ?? d.webkitRequestFullscreen)?.call(d)).then(() => (screen.orientation as ScreenOrientation & { lock?(o: string): Promise<void> }).lock?.('landscape')).catch(() => {}); } catch { /* iPhone Safari */ } }

