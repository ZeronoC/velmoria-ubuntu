/** Bot & alat bantu simulasi untuk uji dunia dan keseimbangan. */
process.env.VELMORIA_DATA = ':memory:';
export const db = await import('../server/db.ts');
const { createGuest } = db;
export const { Party } = await import('../server/party.ts');
const { Player } = await import('../server/player.ts');
const { inZone } = await import('../shared/enemies.ts');
export const { collide, EXPEDITIONS, MAPS, blocked } = await import('../shared/maps.ts');
const { normalize } = await import('../shared/gesture.ts');
const { SPELLS } = await import('../shared/spells.ts');
import type { SpellId } from '../shared/spells.ts';
import type { Zone } from '../shared/enemies.ts';

type P = InstanceType<typeof Player>; type W = InstanceType<typeof Party>['world'];
export const io = { to: () => ({ emit() {}, volatile: { emit() {} } }) } as never;
export const V: [number, number][] = [[0, 0], [0.5, 1], [1, 0]];
export function mk(house = 'pyrendor', over: object = {}): P {
  const pl = new Player(createGuest('Uji'));
  Object.assign(pl.p, { house, tut: 4 }, over);
  const log: [string, any][] = [];
  pl.sock = { emit: (e: string, d: any) => log.push([e, d]), join() {}, leave() {} } as never;
  (pl as any).log = log;
  return pl;
}
export const got = (p: P, ev: string) => ((p as any).log as [string, any][]).filter(l => l[0] === ev).map(l => l[1]);
export const give = (p: P, s: SpellId[]) => { for (const x of s) { p.p.spells.push(x); p.p.gestures[x] = [normalize(V)]; } };

/** Bot: jaga jarak, hindari zona merah dengan reaksi 0,35 detik, rapal mantra yang siap. */
export function play(party: InstanceType<typeof Party>, maxT: number) {
  const w: W = party.world, seen = new Map<Zone, number>();
  while (w.t < maxT && !(w.over && party.members.every(p => got(p, 'result').length))) {
    const zones = w.enemies.flatMap(e => e.zones);
    for (const z of zones) if (!seen.has(z)) seen.set(z, w.t);
    for (const p of party.members) {
      const s = p.s; if (s.down) continue;
      const e = [...w.enemies].sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0];
      const danger = zones.filter(z => w.t - seen.get(z)! > 0.35 && inZone(z, s.x, s.z, 0.6));
      let best = [s.x, s.z], score = -1e9;
      const down = party.members.find(o => o.s.down);
      for (let a = 0; a < 12; a++) {
        const [x, z] = collide(MAPS[w.map], s.x + Math.sin(a * 0.52) * 0.3, s.z + Math.cos(a * 0.52) * 0.3, 0.4);
        let v = danger.length ? -danger.filter(q => inZone(q, s.x + Math.sin(a * 0.52) * 2.2, s.z + Math.cos(a * 0.52) * 2.2, 0.6)).length * 50 : 0;
        if (e) v -= Math.abs(Math.hypot(e.x - x, e.z - z) - 9);
        if (down && !danger.length) v -= Math.hypot(down.s.x - x, down.s.z - z) * 6;
        v -= Math.hypot(x, z) * 0.15 + Math.random() * 0.2;
        if (v > score) { score = v; best = [x, z]; }
      }
      [s.x, s.z] = best;
      if (w.over || !e) continue;
      const lat = (p as any).next ?? 0;
      if (w.t > lat) {
        const ready = (id: SpellId) => p.p.spells.includes(id) && (s.cds[id] ?? 0) <= w.t && s.mp >= SPELLS[id].mp;
        const order: SpellId[] = ['astral_nova', 'umbra_bind', 'tempest_arc', 'ignis_flare', 'chrono_pulse', 'lumen_bolt'];
        const id = s.hp < s.maxHp * 0.65 && ready('verdant_bloom') ? 'verdant_bloom' : danger.length && ready('aegis_ward') ? 'aegis_ward' : order.find(ready);
        if (id) { w.cast(p, id, V, 2000, e.id, 0); (p as any).next = w.t + 0.95; }
        if (s.hp < s.maxHp * 0.4 && p.p.items.crimson_elixir > 0) w.useItem(p, 0, null);
      }
    }
    party.step(0.05);
  }
  return w;
}


const TIER: [number, object, SpellId[]][] = [
  [1, {}, ['aegis_ward']],
  [4, { pakaian: 'forest_mantle', tongkat: 'oak_amber' }, ['aegis_ward', 'ignis_flare', 'umbra_step']],
  [8, { pakaian: 'aetheris_runebound', tongkat: 'aether_willow' }, ['aegis_ward', 'ignis_flare', 'umbra_step', 'verdant_bloom', 'chrono_pulse', 'tempest_arc']],
  [12, { pakaian: 'pyrenguard_plate', tongkat: 'phoenix_ebony' }, ['aegis_ward', 'ignis_flare', 'umbra_step', 'verdant_bloom', 'chrono_pulse', 'tempest_arc', 'umbra_bind']],
];
/** Jalankan satu ekspedisi N kali dengan perlengkapan wajar untuk tingkat itu. */
export function trial(i: number, n: number, N: number) {
  let wins = 0, time = 0; const lostAt: number[] = []; const runs: { res: any; ps: P[] }[] = [];
  for (let r = 0; r < N; r++) {
    const [level, eq, sp] = TIER[i], hs = ['pyrendor', 'vesperyn', 'aetheris', 'alderhart'];
    const ps = Array.from({ length: n }, (_, k) => { const p = mk(hs[k], { level, cleared: i }); Object.assign(p.p.equip, eq); give(p, sp); return p; });
    const party = new Party(io, ps[0], '06_common_room');
    ps.slice(1).forEach(p => party.add(p));
    party.travel(EXPEDITIONS[i], 'coop');
    for (const p of ps) p.loadTill = 0;
    play(party, 420);
    const res = got(ps[0], 'result')[0];
    if (res?.win) { wins++; time += party.world.t; } else { const e = party.world.enemies.find(x => x.def.boss); lostAt.push(e ? party.world.stage.wave + 1 - e.hp / e.maxHp : party.world.stage.wave); }
    runs.push({ res, ps });
    party.close();
  }
  return { wins, avg: Math.round(time / Math.max(1, wins)), lostAt: lostAt.map(x => +x.toFixed(1)), runs };
}
