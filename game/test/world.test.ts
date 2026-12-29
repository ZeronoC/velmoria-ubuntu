import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocked, collide, db, give, got, io, MAPS, mk, Party, V } from './bot.ts';
const { createGuest, cup, setCredentials, login, resetPassword } = db;

test('titik mulai & boss tidak terjebak di dalam penghalang', () => {
  for (const m of Object.values(MAPS)) for (const [x, z] of [...m.spawns, ...(m.boss ? [m.boss] : [])]) {
    const [a, b] = collide(m, x, z, 0.4);
    assert.ok(Math.hypot(a - x, b - z) < 0.01 && !blocked(m, x, z), `${m.id} ${x},${z}`);
  }
});
test('cooldown, mana, dan mantra terkunci ditegakkan server', () => {
  const p = mk(), party = new Party(io, p, '01_hutan_kabut'), w = party.world;
  w.cast(p, 'lumen_bolt', V, 300, null, 0); w.cast(p, 'lumen_bolt', V, 300, null, 0);
  assert.equal(w.projs.length, 1); assert.match(got(p, 'fail')[0], /Cooldown/);
  w.cast(p, 'astral_nova', V, 300, null, 0); assert.equal(got(p, 'fail').length, 2);
  p.s.cds = {}; p.s.mp = 1; w.cast(p, 'lumen_bolt', V, 300, null, 0); assert.equal(got(p, 'fail')[2], 'Mana kurang');
  p.s.mp = 100; w.cast(p, 'lumen_bolt', [[0, 0], [1, 0]], 300, null, 0); assert.equal(got(p, 'fail')[3], 'Gestur tak dikenali');
  party.close();
});
test('kombo Umbra Bind + Ignis Flare memicu Ledakan Bayangan', () => {
  const p = mk(); give(p, ['umbra_bind', 'ignis_flare']);
  const party = new Party(io, p, '06_common_room'); party.travel('01_hutan_kabut', 'coop'); p.loadTill = 0;
  const w = party.world, e = w.addEnemy('penjaga_lumut', 0, 6);
  w.cast(p, 'umbra_bind', V, 2000, e.id, 0); w.cast(p, 'ignis_flare', V, 2000, e.id, 0);
  let combo = false; const push = w.ev.push.bind(w.ev);
  for (let i = 0; i < 30; i++) { w.step(0.05); }
  void push; combo = e.maxHp - e.hp > 34 * 1.15 * 1.5;
  assert.ok(combo, `luka ${e.maxHp - e.hp}`);
  party.close();
});
test('teman menolong pemain pingsan, tim kalah bila semua tumbang', () => {
  const a = mk(), b = mk('aetheris'), party = new Party(io, a, '06_common_room'); party.add(b); party.travel('01_hutan_kabut', 'coop'); a.loadTill = b.loadTill = 0;
  const w = party.world; w.delayed = [];
  w.hurtPlayer(b, 9999); assert.ok(b.s.down);
  b.s.x = a.s.x + 1; b.s.z = a.s.z;
  for (let i = 0; i < 60; i++) w.step(0.05);
  assert.ok(!b.s.down); assert.equal(a.p.stats.revive, 1);
  b.s.inv = 0; w.hurtPlayer(a, 9999); w.hurtPlayer(b, 9999);
  for (let i = 0; i < 50; i++) w.step(0.05);
  assert.equal(got(a, 'result')[0].win, false);
  party.close();
});
test('duel: statistik disamakan, dua ronde menang, poin masuk', () => {
  const a = mk('pyrendor', { level: 20, equip: { pakaian: 'eclipse_archmage', jubah: 'jubah_akademi', sepatu: 'sepatu_akademi', topi: 'tanpa_topi', tongkat: 'eclipse_staff' } }), b = mk('aetheris');
  const party = new Party(io, a, '06_common_room'); party.add(b); party.travel('05_arena_duel', 'pvp'); a.loadTill = b.loadTill = 0;
  const w = party.world;
  assert.deepEqual([a.s.maxHp, a.s.def, a.s.mag], [b.s.maxHp, b.s.def, b.s.mag]);
  assert.equal(w.stage.tajuk, 'Pyrendor vs Aetheris');
  w.hurtPlayer(b, 9999); assert.ok(!b.s.down, 'belum mulai: kebal');
  for (let r = 0; r < 2; r++) { for (let i = 0; i < 65; i++) w.step(0.05); w.hurtPlayer(b, 9999); for (let i = 0; i < 60; i++) w.step(0.05); }
  const res = got(a, 'result')[0];
  assert.ok(res.win); assert.deepEqual(res.score, [2, 0]); assert.equal(a.p.pending, res.points + 5);
  assert.equal(got(b, 'result')[0].win, false);
  party.close();
});
test('host migrasi saat host keluar', () => {
  const a = mk(), b = mk(); const party = new Party(io, a, '06_common_room'); const code = party.open(); party.add(b);
  assert.match(code, /^[1-9]\d{3}$/); party.remove(a); assert.equal(party.host, b); party.close();
});
test('akun: daftar, login, dan reset password', async () => {
  const p = createGuest('Tamu'); const rec = await setCredentials(p, 'rahasia_1', 'kata123');
  assert.equal(await login('RAHASIA_1', 'kata123'), p.id); assert.equal(await login('rahasia_1', 'salah'), null);
  assert.equal(await resetPassword('rahasia_1', 'SALAH-00000', 'baru123'), null);
  assert.equal(await resetPassword('rahasia_1', rec, 'baru123'), p.id); assert.equal(await login('rahasia_1', 'baru123'), p.id);
  await assert.rejects(setCredentials(createGuest('Lain'), 'rahasia_1', 'kata123'));
  assert.equal(cup().points.pyrendor, 0);
});
