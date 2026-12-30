/** Lewat soket sungguhan: bertemu di Mansion, latihan, kode tim, tombol Siap, sambung ulang, akun, duel, chat, dan laporan. */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { io, type Socket } from 'socket.io-client';
const PORT = 3917, URL = `http://localhost:${PORT}`;
let srv: ReturnType<typeof spawn>; const AKAR = path.join(import.meta.dirname, '..'), DATA = mkdtempSync(path.join(tmpdir(), 'velmoria-uji-'));
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const post = async (u: string, b: object) => { const r = await fetch(URL + u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...(await r.json() as any) }; };
interface C { s: Socket; prof: any; party: any; world: any; snap: any; evs: any[]; welcome: any; warga: Map<string, any>; kartu: any[]; chat: any[]; toast: string[]; hasil: any; jumlah: number; call: (e: string, d?: object) => Promise<any> }
async function client(token: string): Promise<C> {
  const s = io(URL, { auth: { token }, transports: ['websocket'], forceNew: true, reconnection: false });
  const c = { s, evs: [] as any[], warga: new Map(), kartu: [] as any[], chat: [] as any[], toast: [] as string[], hasil: null, jumlah: 0 } as unknown as C, dunia = (d: any) => { c.world = d; c.warga = new Map(d.warga.map((m: any) => [m.id, m])); };
  c.call = (e, d = {}) => s.timeout(4000).emitWithAck(e, d);
  s.on('profile', d => (c.prof = { ...c.prof, ...d })).on('party', d => (c.party = d)).on('world', dunia).on('warga', d => { for (const i of d.hapus) c.warga.delete(i); for (const m of d.ubah) c.warga.set(m.id, m); }).on('jumlah', d => (c.jumlah = d)).on('kartu', d => c.kartu.push(d)).on('kartu:hapus', i => (c.kartu = c.kartu.filter(k => k.id !== i))).on('chat', d => c.chat.push(d)).on('toast', d => c.toast.push(d.teks)).on('result', d => (c.hasil = d)).on('s', d => (c.snap = d)).on('ev', d => c.evs.push(...d.e));
  await new Promise<void>((ok, no) => { s.on('welcome', d => { c.welcome = d; c.prof = d.profile; c.party = d.party; dunia(d.world); ok(); }); s.on('connect_error', no); });
  return c;
}
const until = async (fn: () => unknown, what: string, ms = 5000) => { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error('timeout: ' + what); await sleep(20); } };
const V = [[0, 0], [50, 100], [100, 0]], O = Array.from({ length: 20 }, (_, i) => [50 + 50 * Math.sin(i / 3), 50 - 50 * Math.cos(i / 3)]);

before(async () => {
  srv = spawn(process.execPath, ['server/index.ts'], { cwd: AKAR, env: { ...process.env, PORT: String(PORT), VELMORIA_DATA: DATA }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise<void>(r => srv.stdout!.on('data', d => String(d).includes('berjalan') && r()));
});
after(async () => { const mati = new Promise(r => srv.on('exit', r)); srv.kill(); await mati; rmSync(DATA, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });

test('alur lengkap dua pemain', async () => {
  const a = await client((await post('/api/guest', { name: 'Kaelen' })).token);
  assert.equal(a.world.map, '00a_mansion_gerbang');
  // Orang lain yang baru masuk langsung terlihat, sebelum siapa pun memilih asrama
  const tokB = (await post('/api/guest', { name: 'Orion' })).token; let b = await client(tokB);
  assert.equal(b.world.seq, a.world.seq, 'satu Mansion'); assert.ok(b.warga.has(a.prof.id)); await until(() => a.warga.get(b.prof.id)?.name === 'Orion' && a.jumlah === 2, 'A melihat B datang'); await until(() => a.snap?.p.some((p: any) => p[0] === b.prof.id), 'letak B terkirim');
  assert.deepEqual((await a.call('orang')).orang.map((o: any) => [o.name, o.house, o.di.map]), [['Orion', null, '00a_mansion_gerbang']]);
  assert.equal((await a.call('travel', { map: '00_aula_akademi' })).ok, false, 'wajib pilih asrama dulu');
  assert.ok((await a.call('house', { house: 'pyrendor' })).ok); await until(() => b.warga.get(a.prof.id)?.house === 'pyrendor', 'papan nama A berubah di layar B');
  assert.ok((await a.call('travel', { map: '00_aula_akademi' })).ok);
  await until(() => a.world.map === '00_aula_akademi' && !b.warga.has(a.prof.id), 'pindah ke aula');
  assert.equal((await a.call('travel', { map: '01_hutan_kabut' })).ok, false, 'tutorial wajib');
  // Tutorial: kenai boneka 3x, rekam gestur, rapal
  await until(() => a.snap?.e.some((e: any) => e[1] === 'boneka'), 'boneka latihan terlihat');
  for (let i = 0; i < 3; i++) { await a.call('cast', { s: 'lumen_bolt', pts: V, ms: 400, to: a.snap?.e[0][0], a: 0 }); await sleep(1000); }
  await until(() => a.prof.spells.includes('aegis_ward'), 'Aegis terbuka');
  assert.match((await a.call('bind', { spell: 'aegis_ward', samples: [V, V, V] })).err, /Terlalu mirip dengan Lumen/);
  assert.ok((await a.call('bind', { spell: 'aegis_ward', samples: [O, O, O] })).ok);
  await a.call('cast', { s: 'aegis_ward', pts: O, ms: 500, a: 0 });
  await until(() => a.prof.tut === 4, 'tutorial selesai');

  // Kode tim: membuat kode tidak memindahkan siapa pun, yang masuk lewat kode muncul di samping ketuanya
  const { code } = await a.call('room:create');
  assert.match(code, /^\d{4}$/); assert.equal(a.world.map, '00_aula_akademi');
  assert.equal((await (await fetch(`${URL}/api/room/${code}`)).json()).status, 'buka');
  assert.equal((await b.call('room:join', { code })).ok, false, 'butuh asrama');
  await b.call('house', { house: 'aetheris' });
  assert.ok((await b.call('room:join', { code })).ok);
  await until(() => a.party.members.length === 2 && b.world.seq === a.world.seq, 'berdua di Aula'); assert.ok(Math.hypot(b.world.you[0] - a.world.you[0], b.world.you[1] - a.world.you[1]) < 4, 'di sampingnya');
  assert.equal((await b.call('travel', { map: '01_hutan_kabut' })).ok, false, 'hanya ketua');
  assert.equal((await a.call('travel', { map: '02_menara_kristal' })).ok, false, 'map terkunci');

  // Gerak tersinkron, teleport ditolak
  const [x, z] = a.world.you;
  a.s.emit('mv', [x + 0.3, z, 1, 1, a.world.seq]);
  await until(() => Math.abs((b.snap?.p.find((p: any) => p[0] === a.prof.id)?.[1] ?? 0) - x - 0.3) < 0.02, 'gerak A terlihat oleh B');
  let fixed = false; a.s.on('pos', () => (fixed = true));
  a.s.emit('mv', [x - 9, z, 1, 1, a.world.seq]); await until(() => fixed, 'teleport ditolak');

  // Ekspedisi menunggu jawaban Siap dari B
  assert.ok((await a.call('travel', { map: '01_hutan_kabut' })).ok); await until(() => b.kartu.some(k => k.jenis === 'siap'), 'kartu Siap'); assert.equal(a.world.map, '00_aula_akademi');
  assert.ok((await b.call('kartu:jawab', { id: b.kartu[0].id, ya: true })).ok);
  // Gelombang menunggu sampai kedua pemain selesai memuat map.
  await until(() => a.world.map === '01_hutan_kabut' && b.world.map === '01_hutan_kabut', 'pindah ke hutan');
  a.s.emit('mv', [...a.world.you, 0, a.world.seq]); await sleep(2800);
  assert.equal(a.snap.t, 0, 'dunia menunggu B selesai memuat');
  b.s.emit('mv', [...b.world.you, 0, b.world.seq]);
  await until(() => a.snap?.e.length >= 4, 'gelombang 1 muncul', 6000);
  // B putus lalu tersambung lagi ke ekspedisi yang sama
  b.s.disconnect();
  await until(() => a.party.members.some((m: any) => !m.online), 'A melihat B terputus');
  b = await client(tokB);
  assert.equal(b.party.code, code); assert.equal(b.world.map, '01_hutan_kabut'); assert.equal(b.prof.house, 'aetheris');

  // Upgrade tamu di tengah permainan
  const before = a.prof.id;
  const up = await a.call('upgrade', { username: 'kaelen_uji', password: 'mantra99' });
  assert.ok(up.ok, up.err); assert.match(up.recovery, /^[0-9A-F]{5}-[0-9A-F]{5}$/);
  await until(() => !a.prof.guest, 'jadi akun');
  assert.equal(a.prof.id, before); assert.ok(a.prof.gestures.aegis_ward); assert.equal(a.party.code, code, 'tetap di tim');
  const again = await client((await post('/api/login', { username: 'kaelen_uji', password: 'mantra99' })).token);
  assert.equal(again.prof.id, before);
  assert.equal((await post('/api/login', { username: 'kaelen_uji', password: 'x' })).status, 401);

  // Kunci & keluarkan
  assert.ok((await again.call('room:lock')).ok);
  const d = await client((await post('/api/guest', {})).token); await d.call('house', { house: 'alderhart' });
  assert.match((await d.call('room:join', { code })).err, /dikunci/);
  assert.ok((await again.call('room:kick', { id: b.prof.id })).ok);
  await until(() => b.party.code === null && b.world.map === '00_aula_akademi', 'B dikeluarkan dan pulang ke Aula');

  // Duel lewat undangan, ditonton orang ketiga, lalu ditinggal di tengah jalan
  b.kartu = []; assert.ok((await b.call('duel', { id: d.prof.id })).ok); await until(() => d.kartu.some(k => k.jenis === 'duel'), 'tantangan sampai'); assert.equal(b.world.mode, 'hub'); assert.ok((await d.call('kartu:jawab', { id: d.kartu.at(-1).id, ya: true })).ok);
  await until(() => b.world.mode === 'pvp' && d.world.seq === b.world.seq, 'berdua di arena'); for (const c of [b, d]) c.s.emit('mv', [...c.world.you, 0, c.world.seq]);
  const n = await client((await post('/api/guest', { name: 'Penonton' })).token); assert.ok((await n.call('tonton', { id: b.prof.id })).ok); await until(() => n.world.tonton && n.world.seq === b.world.seq && n.snap?.p.length === 2, 'penonton melihat kedua petarung'); assert.ok(!b.warga.has(n.prof.id));
  await until(() => b.world.stage && b.snap?.t > 3.2, 'ronde berjalan', 9000); assert.ok((await d.call('pulang')).ok); await until(() => b.hasil?.win === true, 'yang ditinggal menang'); assert.ok(d.toast.some(t => /dihitung kalah/.test(t))); assert.equal(d.world.map, '00a_mansion_gerbang');
  assert.ok((await b.call('pulang')).ok); await until(() => b.world.map === '00_aula_akademi' && n.world.mode === 'hub', 'semua pulang');

  // Chat dan laporan
  assert.match((await d.call('chat', { ke: 'global', teks: 'halo' })).err, /Tamu/); assert.ok((await d.call('chat', { ke: 'sekitar', teks: 'dasar goblok' })).ok); await until(() => n.chat.some(m => m.teks === 'dasar ******'), 'kata kasar disamarkan');
  assert.ok(b.chat.some(m => m.dari === null && /memenangkan duel/.test(m.teks)), 'kabar akademi'); const { alasan } = { alasan: (await import('../shared/protocol.ts')).ALASAN_LAPOR[0] }; assert.ok((await n.call('lapor', { id: d.prof.id, alasan })).ok);
  const baca = execFileSync(process.execPath, ['tools/laporan.mjs'], { cwd: AKAR, env: { ...process.env, VELMORIA_DATA: DATA }, encoding: 'utf8' }); assert.ok(baca.includes(alasan) && baca.includes('sekitar > dasar ******') && baca.includes('Penonton'), baca);
  for (const c of [a, b, d, n, again]) c.s.disconnect();
});
