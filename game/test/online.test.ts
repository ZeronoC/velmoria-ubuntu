/** Kriteria selesai MVP lewat soket sungguhan: 2 pemain, link room, tutorial, reconnect, upgrade akun. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { io, type Socket } from 'socket.io-client';
const PORT = 3917, URL = `http://localhost:${PORT}`;
let srv: ReturnType<typeof spawn>;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const post = async (u: string, b: object) => { const r = await fetch(URL + u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...(await r.json() as any) }; };
interface C { s: Socket; prof: any; party: any; world: any; snap: any; evs: any[]; welcome: any; call: (e: string, d?: object) => Promise<any> }
async function client(token: string): Promise<C> {
  const s = io(URL, { auth: { token }, transports: ['websocket'], forceNew: true, reconnection: false });
  const c = { s, evs: [] as any[] } as C;
  c.call = (e, d = {}) => s.timeout(4000).emitWithAck(e, d);
  s.on('profile', d => (c.prof = d)).on('party', d => (c.party = d)).on('world', d => (c.world = d)).on('s', d => (c.snap = d)).on('ev', d => c.evs.push(...d.e));
  await new Promise<void>((ok, no) => { s.on('welcome', d => { c.welcome = d; c.prof = d.profile; c.party = d.party; c.world = d.world; ok(); }); s.on('connect_error', no); });
  return c;
}
const until = async (fn: () => unknown, what: string, ms = 5000) => { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error('timeout: ' + what); await sleep(20); } };
const V = [[0, 0], [50, 100], [100, 0]], O = Array.from({ length: 20 }, (_, i) => [50 + 50 * Math.sin(i / 3), 50 - 50 * Math.cos(i / 3)]);

before(async () => {
  srv = spawn(process.execPath, ['server/index.ts'], { cwd: path.join(import.meta.dirname, '..'), env: { ...process.env, PORT: String(PORT), VELMORIA_DATA: ':memory:' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise<void>(r => srv.stdout!.on('data', d => String(d).includes('berjalan') && r()));
});
after(() => { srv.kill(); });

test('alur lengkap dua pemain', async () => {
  const a = await client((await post('/api/guest', { name: 'Kaelen' })).token);
  assert.equal(a.world.map, '00a_mansion_gerbang');
  assert.equal((await a.call('travel', { map: '00_aula_akademi' })).ok, false, 'wajib pilih asrama dulu');
  assert.ok((await a.call('house', { house: 'pyrendor' })).ok);
  assert.ok((await a.call('travel', { map: '00_aula_akademi' })).ok);
  await until(() => a.world.map === '00_aula_akademi', 'pindah ke aula');
  assert.equal((await a.call('travel', { map: '01_hutan_kabut' })).ok, false, 'tutorial wajib');
  // Tutorial: kenai boneka 3x, rekam gestur, rapal
  await until(() => a.snap?.e.some((e: any) => e[1] === 'boneka'), 'boneka latihan terlihat');
  for (let i = 0; i < 3; i++) { await a.call('cast', { s: 'lumen_bolt', pts: V, ms: 400, to: a.snap?.e[0][0], a: 0 }); await sleep(1000); }
  await until(() => a.prof.spells.includes('aegis_ward'), 'Aegis terbuka');
  assert.match((await a.call('bind', { spell: 'aegis_ward', samples: [V, V, V] })).err, /Terlalu mirip dengan Lumen/);
  assert.ok((await a.call('bind', { spell: 'aegis_ward', samples: [O, O, O] })).ok);
  await a.call('cast', { s: 'aegis_ward', pts: O, ms: 500, a: 0 });
  await until(() => a.prof.tut === 4, 'tutorial selesai');

  // Room + gabung lewat kode
  const { code } = await a.call('room:create');
  assert.match(code, /^\d{4}$/);
  assert.equal((await (await fetch(`${URL}/api/room/${code}`)).json()).status, 'buka');
  const tokB = (await post('/api/guest', { name: 'Orion' })).token;
  let b = await client(tokB);
  assert.equal((await b.call('room:join', { code })).ok, false, 'butuh asrama');
  await b.call('house', { house: 'aetheris' });
  assert.ok((await b.call('room:join', { code })).ok);
  await until(() => a.party.members.length === 2 && b.world.map === '06_common_room', 'berdua di room');
  assert.equal((await b.call('travel', { map: '01_hutan_kabut' })).ok, false, 'hanya host');
  assert.equal((await a.call('travel', { map: '02_menara_kristal' })).ok, false, 'map terkunci');

  // Gerak tersinkron, teleport ditolak
  const [x, z] = a.world.you;
  a.s.emit('mv', [x + 0.3, z, 1, 1, a.world.seq]);
  await until(() => Math.abs((b.snap?.p.find((p: any) => p[0] === a.prof.id)?.[1] ?? 0) - x - 0.3) < 0.02, 'gerak A terlihat oleh B');
  let fixed = false; a.s.on('pos', () => (fixed = true));
  a.s.emit('mv', [x - 9, z, 1, 1, a.world.seq]); await until(() => fixed, 'teleport ditolak');

  // Ekspedisi: B putus lalu tersambung lagi ke room yang sama
  assert.ok((await a.call('travel', { map: '01_hutan_kabut' })).ok);
  // Gelombang menunggu sampai kedua pemain selesai memuat map.
  await until(() => a.world.map === '01_hutan_kabut' && b.world.map === '01_hutan_kabut', 'pindah ke hutan');
  a.s.emit('mv', [...a.world.you, 0, a.world.seq]); await sleep(2800);
  assert.equal(a.snap.t, 0, 'dunia menunggu B selesai memuat');
  b.s.emit('mv', [...b.world.you, 0, b.world.seq]);
  await until(() => a.snap?.e.length >= 4, 'gelombang 1 muncul', 6000);
  b.s.disconnect();
  await until(() => a.party.members.some((m: any) => !m.online), 'A melihat B terputus');
  b = await client(tokB);
  assert.equal(b.party.code, code); assert.equal(b.world.map, '01_hutan_kabut'); assert.equal(b.prof.house, 'aetheris');

  // Upgrade tamu di tengah permainan
  const before = a.prof.id;
  const up = await a.call('upgrade', { username: 'kaelen_uji', password: 'mantra99' });
  assert.ok(up.ok, up.err); assert.match(up.recovery, /^[0-9A-F]{5}-[0-9A-F]{5}$/);
  await until(() => !a.prof.guest, 'jadi akun');
  assert.equal(a.prof.id, before); assert.ok(a.prof.gestures.aegis_ward); assert.equal(a.party.code, code, 'tetap di room');
  const again = await client((await post('/api/login', { username: 'kaelen_uji', password: 'mantra99' })).token);
  assert.equal(again.prof.id, before);
  assert.equal((await post('/api/login', { username: 'kaelen_uji', password: 'x' })).status, 401);

  // Kunci & keluarkan
  assert.ok((await again.call('room:lock')).ok);
  const d = await client((await post('/api/guest', {})).token); await d.call('house', { house: 'alderhart' });
  assert.match((await d.call('room:join', { code })).err, /dikunci/);
  assert.ok((await again.call('room:kick', { id: b.prof.id })).ok);
  await until(() => b.party.code === null, 'B dikeluarkan');
  for (const c of [a, b, d, again]) c.s.disconnect();
});
