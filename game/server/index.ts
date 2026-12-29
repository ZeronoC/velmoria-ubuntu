import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import express from 'express';
import { Server, type Socket } from 'socket.io';
import { armorDef, cleanLook, EQUIP_SLOTS, gearSlot, HOUSE_IDS, wandMag, type EquipSlot, type HouseId } from '../shared/data.ts';
import { checkBinding, normalize, validStroke, type Pt } from '../shared/gesture.ts';
import { blocked, collide, MAPS, type MapId } from '../shared/maps.ts';
import type { Ack } from '../shared/protocol.ts';
import { QUESTS } from '../shared/quests.ts';
import { ITEM_IDS, ITEMS, MOVE_SPEED, QUICK_CHAT, STIKER, SHOP_GEAR, SPELLS, TITLES, type ItemId, type SpellId } from '../shared/spells.ts';
import { addCup, createGuest, cup, GUEST_TTL, loadProfile, login, purgeGuests, readToken, resetPassword, saveProfile, setCredentials, signToken, usernameTaken, weekEnd } from './db.ts';
import { codes, parties, Party } from './party.ts';
import { Player } from './player.ts';

const RECONNECT_MS = 30_000;
const PORT = Number(process.env.PORT ?? 3000);
const dev = process.argv.includes('--dev');

const app = express();
const http = createServer(app);
const io = new Server(http, { maxHttpBufferSize: 64_000, pingInterval: 10_000, pingTimeout: 15_000 });
app.disable('x-powered-by');
app.set('trust proxy', 'loopback'); // di belakang Caddy/Nginx di mesin yang sama, alamat asli pemain tetap terbaca
app.use(express.json({ limit: '32kb' }));

// ---------- Validasi & pembatas laju ----------
const BAD = /anjing|bangsat|kontol|memek|ngentot|jancok|goblok|tolol|fuck|shit|bitch|nigg|cunt/i;
export function cleanName(raw: unknown): string | null {
  const s = String(raw ?? '').replace(/\s+/g, ' ').trim();
  return /^[\p{L}\p{N} _.'-]{3,16}$/u.test(s) && !BAD.test(s) ? s : null;
}
const hits = new Map<string, { n: number; t: number }>();
function limited(key: string, max: number, ms: number): boolean {
  const now = Date.now(), h = hits.get(key);
  if (!h || now - h.t > ms) { hits.set(key, { n: 1, t: now }); return false; }
  return ++h.n > max;
}
setInterval(() => { const n = Date.now(); for (const [k, h] of hits) if (n - h.t > 600_000) hits.delete(k); purgeGuests(); }, 60_000).unref();

const badCreds = (u: unknown, p: unknown): string | null =>
  !/^[a-zA-Z0-9_]{3,16}$/.test(String(u ?? '')) || BAD.test(String(u)) ? 'Nama akun harus 3-16 huruf, angka, atau garis bawah.'
    : String(p ?? '').length < 6 || String(p).length > 72 ? 'Password minimal 6 karakter.' : null;

// ---------- REST ----------
type Req = express.Request; type Res = express.Response;
const route = (max: number, fn: (q: Req, r: Res) => Promise<unknown> | unknown) => async (q: Req, r: Res) => {
  if (limited(q.path + q.ip, max, 60_000)) { r.status(429).json({ err: 'Terlalu banyak percobaan. Tunggu sebentar.' }); return; }
  try { await fn(q, r); } catch (e) { console.error(e); r.status(500).json({ err: 'Server sedang bermasalah. Coba lagi.' }); }
};
app.post('/api/guest', route(30, (q, r) => {
  const name = cleanName(q.body?.name) ?? 'Murid ' + (100 + Math.floor(Math.random() * 900));
  r.json({ token: signToken(createGuest(name).id) });
}));
app.post('/api/register', route(10, async (q, r) => {
  const { username, password } = q.body ?? {};
  const err = badCreds(username, password);
  if (err) return r.status(400).json({ err });
  if (usernameTaken(username)) return r.status(409).json({ err: 'Nama akun itu sudah dipakai.' });
  const p = createGuest(username);
  const recovery = await setCredentials(p, username, password);
  r.json({ token: signToken(p.id), recovery });
}));
app.post('/api/login', route(12, async (q, r) => {
  const id = await login(String(q.body?.username ?? ''), String(q.body?.password ?? ''));
  if (!id) return r.status(401).json({ err: 'Nama akun atau password salah.' });
  r.json({ token: signToken(id) });
}));
app.post('/api/reset', route(6, async (q, r) => {
  const { username, code, password } = q.body ?? {};
  const err = badCreds(username, password);
  if (err) return r.status(400).json({ err });
  const id = await resetPassword(username, String(code ?? ''), password);
  if (!id) return r.status(401).json({ err: 'Nama akun atau kode pemulihan salah.' });
  r.json({ token: signToken(id) });
}));
/** Alamat Wi-Fi komputer ini, hanya diberitahukan ke browser di komputer yang sama. */
app.get('/api/alamat', (q, r) => {
  const lokal = /^(::1|127\.|::ffff:127\.)/.test(q.socket.remoteAddress ?? '') && !q.headers['x-forwarded-for'];
  r.json({ url: lokal ? lan()[0] ?? null : null });
});
/** Dipakai tools/layanan.mjs untuk mengenali server ini; rinciannya hanya untuk komputer yang sama. */
app.get('/api/sehat', (q, r) => {
  const lokal = /^(::1|127\.|::ffff:127\.)/.test(q.socket.remoteAddress ?? '') && !q.headers['x-forwarded-for'];
  r.json({ game: 'velmoria', ...(lokal ? { pid: process.pid, pemain: [...online.values()].filter(p => p.sock).length, detik: Math.round(process.uptime()) } : {}) });
});
app.get('/api/room/:code', route(60, (q, r) => {
  const p = codes.get(String(q.params.code));
  if (!p) return r.json({ status: 'bubar' });
  r.json({ status: p.locked ? 'terkunci' : p.members.length >= 4 ? 'penuh' : 'buka', host: p.host.p.name, house: p.host.p.house, n: p.members.length });
}));

// ---------- Pemain online ----------
const online = new Map<string, Player>();

function leaveForGood(pl: Player) {
  online.delete(pl.id);
  pl.party.remove(pl);
}
function newHub(pl: Player, map: MapId) {
  new Party(io, pl, map);
  pl.send('party', pl.party.dto());
}
function joinRoom(pl: Player, code: string): string | null {
  const t = codes.get(code);
  if (!t) return 'Room itu tidak ada atau sudah bubar.';
  if (t === pl.party) return null;
  if (t.kicked.has(pl.id)) return 'Kamu tidak bisa masuk ke room ini lagi.';
  if (t.locked) return 'Room sedang dikunci host.';
  if (t.members.length >= 4) return 'Room sudah penuh (4/4).';
  if (t.world.mode === 'pvp') return 'Room sedang duel. Coba lagi setelah selesai.';
  if (!pl.p.house) return 'Pilih asrama dulu.';
  pl.party.remove(pl);
  t.add(pl);
  for (const m of t.members) if (m !== pl) m.toast(`${pl.p.name} masuk ke room.`);
  return null;
}

io.use((s, next) => {
  const id = readToken(s.handshake.auth?.token);
  if (!id) return next(new Error('sesi'));
  const p = online.get(id)?.p ?? loadProfile(id);
  if (!p) return next(new Error('sesi'));
  s.data.id = id;
  next();
});

io.on('connection', (sock: Socket) => {
  const id = sock.data.id as string;
  let pl = online.get(id);
  if (pl) {
    // Tab lama digantikan, atau pemain kembali dalam masa tenggang 30 detik.
    if (pl.sock && pl.sock !== sock) { pl.sock.emit('replaced'); pl.sock.disconnect(true); }
    pl.sock = sock; pl.offAt = 0;
    sock.join(pl.party.id);
    pl.party.dirty = true;
  } else {
    const prof = loadProfile(id);
    if (!prof) { sock.disconnect(true); return; }
    pl = new Player(prof);
    pl.sock = sock; online.set(id, pl);
    pl.daily();
    new Party(io, pl, prof.house && prof.tut >= 1 && prof.tut < 4 ? '00_aula_akademi' : '00a_mansion_gerbang');
  }
  const me = pl;
  sock.emit('welcome', { profile: me.p, party: me.party.dto(), world: me.party.world.dto(me), cds: me.party.world.cdLeft(me), cup: cup() });
  saveProfile(me.p);

  /** Bungkus handler: abaikan soket basi, batasi laju, tangkap error, balas ack. */
  const on = (ev: string, perSec: number, fn: (d: any) => unknown) => {
    sock.on(ev, (d: unknown, ack?: (r: Ack) => void) => {
      if (typeof d === 'function') { ack = d as (r: Ack) => void; d = undefined; }
      if (me.sock !== sock) return;
      if (limited(ev + id, perSec * 5, 5000)) { ack?.({ ok: false, err: 'Terlalu cepat. Tunggu sebentar.' }); return; }
      Promise.resolve().then(() => fn(d ?? {})).then(
        r => ack?.(typeof r === 'string' ? { ok: false, err: r } : { ok: true, ...(r as object) }),
        e => { console.error(ev, e); ack?.({ ok: false, err: 'Terjadi kesalahan di server.' }); });
    });
  };

  // ----- Gerak & tempur -----
  sock.on('mv', (d: unknown) => {
    if (me.sock !== sock || !Array.isArray(d) || d.length < 5 || !d.every(Number.isFinite)) return;
    const [x, z, yaw, moving, seq] = d as number[];
    const s = me.s, w = me.party.world;
    if (seq !== w.seq) return;
    me.loadTill = 0;
    const now = Date.now(), el = Math.min(1, (now - s.lastMv) / 1000);
    s.lastMv = now;
    if (s.down || w.frozen) return;
    const stuck = s.bindT > w.t;
    const v = MOVE_SPEED * (s.slowT > w.t ? 0.8 : 1.3);
    const max = (stuck ? 0.15 : v * el + 0.5) + s.dash, d2 = Math.hypot(x - s.x, z - s.z);
    const [cx, cz] = collide(MAPS[w.map], x, z, 0.4);
    if (d2 > max || blocked(MAPS[w.map], cx, cz)) { sock.emit('pos', [s.x, s.z, s.yaw]); return; }
    s.dash = Math.max(0, s.dash - Math.max(0, d2 - v * el));
    s.x = cx; s.z = cz; s.yaw = yaw; s.moving = !!moving;
  });
  on('cast', 8, d => {
    if (!(d.s in SPELLS) || !validStroke(d.pts)) return 'Gestur tidak sah.';
    me.party.world.cast(me, d.s as SpellId, d.pts as Pt[], Number(d.ms) || 9999, d.to ?? null, Number.isFinite(d.a) ? d.a : me.s.yaw);
  });
  on('use', 4, d => { me.party.world.useItem(me, Number(d.i), d.to ?? null); });
  on('say', 1, d => { if (Number.isInteger(d.i) && d.i >= 0 && d.i < QUICK_CHAT.length + STIKER.length) me.party.world.ev.push({ k: 'say', id, i: Number(d.i) }); });
  sock.on('lat', (cb: unknown) => { if (typeof cb === 'function') cb(); });

  // ----- Asrama & profil -----
  on('house', 1, d => {
    const h = d.house as HouseId;
    if (!HOUSE_IDS.includes(h)) return 'Asrama tidak dikenal.';
    if (me.p.house === h) return;
    if (me.p.house) {
      if (me.p.houseMoves >= 1) return 'Jatah pindah asrama sudah terpakai.';
      if (weekEnd() - Date.now() < 86_400_000) return 'Pindah asrama dikunci 24 jam sebelum Piala Asrama ditutup.';
      me.p.houseMoves++; me.p.pending = 0;
    }
    me.setHouse(h);
  });
  on('name', 1, d => { const n = cleanName(d.name); if (!n) return 'Nama 3-16 karakter, tanpa kata kasar.'; me.p.name = n; me.touch(); me.party.dirty = true; });
  on('look', 4, d => { me.p.look = cleanLook(d.look); me.touch(); me.party.dirty = true; });
  on('equip', 6, d => {
    const slot = d.slot as EquipSlot;
    if (!EQUIP_SLOTS.includes(slot) || gearSlot(d.id) !== slot) return 'Perlengkapan tidak dikenal.';
    if (!me.p.owned.includes(d.id)) return 'Perlengkapan ini belum kamu miliki.';
    if (me.party.world.mode === 'pvp') return 'Tidak bisa ganti perlengkapan saat duel.';
    me.p.equip[slot] = d.id;
    me.s.def = armorDef(me.p.equip.pakaian); me.s.mag = wandMag(me.p.equip.tongkat);
    me.touch(); me.party.dirty = true;
  });
  on('slot', 4, d => {
    const i = Number(d.i);
    if (![0, 1, 2].includes(i) || (d.item !== null && !ITEM_IDS.includes(d.item))) return 'Slot tidak sah.';
    me.p.slots = me.p.slots.map((s, j) => (j === i ? (d.item as ItemId | null) : s === d.item ? null : s));
    me.touch();
  });
  on('title', 2, d => { if (!(d.id in TITLES) || !me.p.titles.includes(d.id)) return 'Gelar belum dimiliki.'; me.p.title = d.id; me.touch(); me.party.dirty = true; });
  on('bind', 3, d => {
    const sp = d.spell as SpellId;
    if (!me.p.spells.includes(sp)) return 'Mantra ini belum terbuka.';
    if (!Array.isArray(d.samples) || d.samples.length !== 3 || !d.samples.every(validStroke)) return 'Rekaman gestur tidak lengkap.';
    const norm = (d.samples as Pt[][]).map(s => normalize(s).map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000] as Pt));
    const { [sp]: _, ...others } = me.p.gestures;
    const c = checkBinding(norm, others);
    if (!c.ok) return c.reason === 'beda' ? 'Ketiga goresan kurang mirip. Ulangi dengan bentuk yang konsisten.' : `Terlalu mirip dengan ${SPELLS[c.with as SpellId].nama}. Pilih bentuk lain.`;
    me.p.gestures[sp] = norm;
    if (me.p.tut === 2 && sp === 'aegis_ward') me.p.tut = 3;
    me.touch();
  });
  on('quest', 2, d => {
    const q = QUESTS.find(x => x.id === d.id);
    if (!q) return 'Quest tidak dikenal.';
    if (me.p.cleared < q.tier - 1) return 'Taklukkan map sebelumnya dulu.';
    if (!me.p.quests[q.id]) { me.p.quests[q.id] = { n: 0, done: false }; me.touch(); }
  });
  on('buy', 4, d => {
    const it = String(d.id), price = SHOP_GEAR[it] ?? ITEMS[it as ItemId]?.harga;
    if (!Object.hasOwn(SHOP_GEAR, it) && !Object.hasOwn(ITEMS, it)) return 'Barang tidak ada.';
    if (me.p.owned.includes(it)) return 'Sudah kamu miliki.';
    if (me.p.ink < price) return 'Astral Ink belum cukup.';
    me.p.ink -= price;
    if (Object.hasOwn(SHOP_GEAR, it)) me.p.owned.push(it); else me.addItem(it as ItemId);
    me.touch();
  });
  on('cup', 1, () => ({ cup: cup() }));
  on('upgrade', 1, async d => {
    if (!me.p.guest) return 'Kamu sudah punya akun.';
    const err = badCreds(d.username, d.password);
    if (err) return err;
    if (usernameTaken(d.username)) return 'Nama akun itu sudah dipakai.';
    let recovery: string;
    try { recovery = await setCredentials(me.p, d.username, d.password); } catch (e) { return (e as Error).message; }
    // Poin Tertahan langsung masuk papan skor asrama.
    const points = me.p.pending;
    if (me.p.house) addCup(me.p.house, points);
    me.p.pending = 0; me.touch();
    return { recovery, points, cup: cup() };
  });

  // ----- Room -----
  on('travel', 1, d => {
    const map = d.map as MapId;
    if (!Object.hasOwn(MAPS, map)) return 'Map tidak dikenal.';
    if (!me.p.house && map !== '00a_mansion_gerbang') return 'Pilih asrama dulu.';
    const why = me.party.canTravel(me, map);
    if (why) return why;
    for (const m of [...me.party.members]) if (!m.sock) leaveForGood(m);
    me.party.travel(map, map === '05_arena_duel' ? 'pvp' : MAPS[map].tier ? 'coop' : 'hub');
  });
  on('room:create', 1, () => {
    if (!me.p.house) return 'Pilih asrama dulu.';
    if (!me.party.code && limited('room' + id, 6, 60_000)) return 'Terlalu sering membuat room. Tunggu sebentar.';
    const code = me.party.open();
    if (me.party.world.mode === 'hub' && me.party.world.map !== '06_common_room') me.party.travel('06_common_room', 'hub');
    return { code };
  });
  on('room:join', 2, d => {
    if (limited('join' + id, 15, 60_000)) return 'Terlalu banyak percobaan. Tunggu sebentar.';
    return joinRoom(me, String(d.code)) ?? {};
  });
  on('room:leave', 1, () => {
    if (!me.party.code) return;
    me.party.remove(me); newHub(me, '00_aula_akademi');
  });
  on('room:lock', 2, () => { if (me.party.host !== me) return 'Hanya host yang bisa mengunci room.'; me.party.locked = !me.party.locked; me.party.dirty = true; });
  on('room:kick', 2, d => {
    const t = me.party.members.find(m => m.id === d.id);
    if (me.party.host !== me || !t || t === me) return 'Tidak bisa mengeluarkan pemain itu.';
    me.party.kicked.add(t.id); me.party.remove(t);
    if (t.sock) { newHub(t, '00_aula_akademi'); t.toast('Kamu dikeluarkan dari room oleh host.', 'buruk'); } else online.delete(t.id);
  });

  sock.on('disconnect', () => {
    if (me.sock !== sock) return;
    me.sock = null; me.offAt = Date.now(); me.party.dirty = true;
    saveProfile(me.p, me.p.guest ? Date.now() + GUEST_TTL : null);
    if (me.party.members.length > 1) for (const m of me.party.members) m.toast(`${me.p.name} terputus. Menunggu 30 detik.`);
  });
});

// ---------- Loop 20 Hz ----------
let last = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min(0.15, (now - last) / 1000);
  last = now;
  for (const p of [...parties]) {
    try { p.step(dt); } catch (e) { console.error('world', p.world.map, e); }
  }
  for (const pl of [...online.values()]) if (!pl.sock && Date.now() - pl.offAt > RECONNECT_MS) leaveForGood(pl);
}, 50);

// ---------- Berkas klien ----------
if (dev) {
  const vite = await import('vite');
  const v = await vite.createServer({ root: path.join(import.meta.dirname, '..'), server: { middlewareMode: true, hmr: { server: http } }, appType: 'spa' });
  app.use(v.middlewares);
} else {
  const dist = path.join(import.meta.dirname, '..', 'dist');
  // halaman utama selalu diperiksa ulang supaya hasil build baru langsung terpakai; berkas di assets/ namanya berganti tiap build
  app.use(express.static(dist, { setHeaders: (r, f) => { r.setHeader('Cache-Control', f.endsWith('.html') ? 'no-cache' : /[\\/]assets[\\/]/.test(f) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'); } }));
  app.use((q, r, next) => { if (q.method === 'GET' && !/^\/(api|socket\.io|assets)\b/.test(q.path)) r.sendFile(path.join(dist, 'index.html'), { headers: { 'Cache-Control': 'no-cache' }, cacheControl: false }); else next(); });
}
http.on('error', (e: NodeJS.ErrnoException) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} sedang dipakai. Mungkin game sudah berjalan di jendela lain: buka http://localhost:${PORT}` : e);
  process.exit(e.code === 'EADDRINUSE' ? 98 : 1);
});
/** Berhenti dengan rapi: simpan progres semua pemain dulu. */
let tutup = false;
function berhenti() {
  if (tutup) return; tutup = true;
  for (const pl of online.values()) try { saveProfile(pl.p, pl.p.guest ? Date.now() + GUEST_TTL : null); } catch (e) { console.error('simpan', pl.id, e); }
  console.log('Server berhenti, progres pemain tersimpan.');
  io.close(); setTimeout(() => process.exit(0), 300);
}
process.on('SIGTERM', berhenti); process.on('SIGINT', berhenti);
if (process.send) { process.on('message', m => { if (m === 'berhenti') berhenti(); }); process.on('disconnect', berhenti); }
http.listen(PORT, () => {
  console.log(`Akademi Sihir Velmoria berjalan di http://localhost:${PORT}`);
  for (const u of lan()) console.log(`  HP di Wi-Fi yang sama: ${u}`);
});
/** Alamat jaringan lokal; adaptor virtual (Hyper-V, WSL, VirtualBox) ditaruh belakangan. */
function lan(): string[] {
  const all = Object.entries(networkInterfaces()).flatMap(([nama, l]) => (l ?? []).filter(n => n.family === 'IPv4' && !n.internal && !n.address.startsWith('169.254.')).map(n => ({ v: /virtual|vethernet|wsl|vmware|docker|loopback|vpn|tailscale/i.test(nama) ? 1 : 0, a: n.address })));
  return all.sort((x, y) => x.v - y.v).map(n => `http://${n.a}:${PORT}`);
}
