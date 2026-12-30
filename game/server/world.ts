import type { Server } from 'socket.io';
import { HOUSES, type HouseId } from '../shared/data.ts';
import { ATK_GAP, ENEMIES, inZone, LOOT, SCALING, WAVES, type Atk, type EnemyDef, type Zone } from '../shared/enemies.ts';
import { bestScore, normalize, PERFECT_MS, PERFECT_SCORE, TOLERANCE, type Pt } from '../shared/gesture.ts';
import { blocked, collide, DUMMIES, EXPEDITIONS, MAPS, PRACTICE, type MapDef, type MapId } from '../shared/maps.ts';
import { BOSS_SPELL } from '../shared/quests.ts';
import { F, type BRow, type ERow, type GameEvent, type Mode, type PRow, type ResultDTO, type StageDTO, type WargaDTO, type WorldDTO } from '../shared/protocol.ts';
import { DASH_DIST, ITEM_IDS, masteryLevel, LUMEN_REFUND, MP_REGEN, REVIVE_RANGE, REVIVE_TIME, SPELLS, TARGET_RANGE, type ItemId, type SpellId } from '../shared/spells.ts';
import type { Player, Titik } from './player.ts';

interface Enemy {
  kind: 'e'; id: number; type: string; def: EnemyDef; x: number; z: number; yaw: number; hp: number; maxHp: number; dead: boolean;
  st: 0 | 1 | 2 | 3; t: number; atk: Atk | null; zones: Zone[]; cds: number[]; phase: number; target: Player | null;
  vx: number; vz: number; vT: number; slowT: number; bindT: number; burnT: number; burnD: number; poisonT: number; poisonD: number; strafe: number;
}
interface Proj { id: number; kind: string; x: number; z: number; vx: number; vz: number; ttl: number; dmg: number; r: number; own: Player | null; perfect: boolean; to: Unit | null; aoe: number; burn: number }
interface Heal { x: number; z: number; r: number; until: number; next: number; own: Player; amt: number }
interface Drop { id: number; item: ItemId; x: number; z: number }
type Unit = Enemy | Player;

/** Kabar akademi untuk chat global; disambungkan oleh sosial.ts. Kunci yang sama tidak diulang dalam waktu dekat. */
export const siaran: { kabar: (teks: string, kunci: string) => void } = { kabar: () => {} };
/** "Aria, Bima, dan Citra" */
export const daftar = (n: string[]) => (n.length < 2 ? n[0] ?? '' : n.length === 2 ? n.join(' dan ') : n.slice(0, -1).join(', ') + ', dan ' + n.at(-1));
let worldSeq = 0;
const isEnemy = (u: Unit): u is Enemy => (u as Enemy).kind === 'e';
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Satu tempat: Mansion, Aula, ruang rekreasi (bersama), atau ekspedisi dan duel (khusus pesertanya). Timnya urusan party.ts. */
export class World {
  seq = ++worldSeq;
  /** Nama saluran soket untuk semua orang di tempat ini. */
  id = 'tempat' + this.seq;
  io: Server; map: MapId; m: MapDef; mode: Mode;
  /** Asrama pemilik ruang rekreasi; null untuk tempat lain. */
  rumah: HouseId | null; theme: HouseId;
  /** Lebih dari 1 kalau tempat bersama ini penuh dan dibuka lagi. */
  salinan = 1;
  members: Player[] = []; penonton: Player[] = [];
  /** Nomor tempat mulai. Di arena: genap tim Selatan, ganjil tim Utara, dan tidak berubah walau ada yang keluar. */
  slot = new Map<Player, number>();
  /** Susunan duel, untuk tajuk dan tanding ulang. */
  tim: Player[][] = [];
  ubah = new Set<Player>(); hapus = new Set<string>();
  /** Setelah laga usai, semua dipulangkan pada waktu ini. */
  tutupPada = 0; private tik = 0;
  t = 0; ids = 0;
  enemies: Enemy[] = []; projs: Proj[] = []; heals: Heal[] = []; drops: Drop[] = [];
  delayed: { at: number; fn: () => void }[] = [];
  ev: GameEvent[] = [];
  stage: StageDTO = { wave: 0, waves: 0, boss: null, text: '' };
  over = false; frozen = false; failAt = 0; score: [number, number] = [0, 0]; ptsGiven = new Map<string, number>();

  constructor(io: Server, map: MapId, mode: Mode, rumah: HouseId | null = null) {
    this.io = io; this.map = map; this.m = MAPS[map]; this.mode = mode;
    this.rumah = rumah; this.theme = rumah ?? 'pyrendor';
    if (map === '00_aula_akademi') for (const [x, z] of DUMMIES) this.addEnemy('boneka', x, z);
    if (mode === 'coop') {
      this.stage = { wave: 0, waves: WAVES[map]!.waves.length + 1, boss: null, text: 'Bersiap' };
      this.after(2.2, () => this.nextWave());
    }
    if (mode === 'pvp') this.stage = { wave: 1, waves: 3, boss: null, text: 'Bersiap', score: this.score };
  }

  // ================= DATANG & PERGI =================
  /** Titik kosong di sekitar (x, z): tidak menembus benda dan tidak menumpuk dengan orang lain. */
  titikDekat(x: number, z: number, r0 = 1.5): [number, number] {
    const q = Math.random() * 6.28;
    for (let r = r0; r < r0 + 6; r += 0.8) for (let i = 0; i < 10; i++) {
      const a = q + i * 0.628 + r, [px, pz] = collide(this.m, x + Math.sin(a) * r, z + Math.cos(a) * r, 0.5);
      if (Math.hypot(px - x, pz - z) < r + 0.5 && !blocked(this.m, px, pz) && this.members.every(o => Math.hypot(o.s.x - px, o.s.z - pz) > 1.1)) return [px, pz];
    }
    return collide(this.m, x, z, 0.5);
  }
  /** Tempat bersama: tersebar di sekitar gerbang. Laga: titik mulai masing-masing. */
  masuk(p: Player, at: Titik | null = null, kabari = true) {
    let n = 0; const dipakai = new Set(this.slot.values()); while (dipakai.has(n)) n++;
    if (this.mode === 'hub') { const [x, z] = at ?? this.m.spawns[0], [a, b] = this.titikDekat(x, z, 0); at = [a, b, at?.[2]]; }
    this.members.push(p); this.slot.set(p, n); p.world = this; p.menonton = false;
    p.spawn(this.map, n, this.mode === 'pvp', at);
    p.sock?.join(this.id); p.loadTill = Date.now() + 15_000;
    this.hapus.delete(p.id); this.ubah.add(p);
    if (kabari) p.send('world', this.dto(p));
  }
  /** Duduk di tribun: melihat laga tanpa ikut serta. */
  duduk(p: Player) {
    this.penonton.push(p); p.world = this; p.menonton = true; p.spawn(this.map, 0, false);
    p.sock?.join(this.id); this.hitungPenonton(); p.send('world', this.dto(p));
  }
  hitungPenonton() { this.setStage({ penonton: this.penonton.length }); }
  keluar(p: Player) {
    p.sock?.leave(this.id);
    if (this.penonton.includes(p)) { this.penonton = this.penonton.filter(o => o !== p); this.hitungPenonton(); return; }
    this.members = this.members.filter(o => o !== p); this.slot.delete(p); this.ubah.delete(p); this.hapus.add(p.id);
    for (const e of this.enemies) if (e.target === p) e.target = null;
    this.projs = this.projs.filter(q => q.own !== p); for (const q of this.projs) if (q.to === p) q.to = null;
    this.heals = this.heals.filter(h => h.own !== p);
  }
  /** Semua peserta laga sudah di tempat. */
  mulai() {
    if (this.mode === 'pvp') { this.stage.tajuk = this.tajuk(); this.startRound(); }
    for (const p of this.members) p.send('world', this.dto(p));
  }
  /** Teman satu tim masih boleh menyusul selama boss belum muncul. */
  get bisaSusul() { return this.mode === 'coop' && !this.over && this.stage.boss === null && this.members.length < 4; }

  tajuk(): string {
    const side = (t: number) => {
      const hs = [...new Set(this.members.filter(p => p.s.team === t).map(p => HOUSES[p.p.house ?? 'pyrendor'].nama))];
      return hs.join(' & ');
    };
    const a = side(0), b = side(1);
    return a === b ? `Duel Saudara ${a}` : `${a} vs ${b}`;
  }

  dto(p: Player): WorldDTO {
    return { seq: this.seq, map: this.map, mode: this.mode, theme: this.theme, salinan: this.salinan, tonton: p.menonton, stage: this.stage, drops: this.drops.map(d => [d.id, d.item, d.x, d.z]), you: [p.s.x, p.s.z, p.s.yaw], warga: this.members.map(m => m.member()), titik: Object.fromEntries(this.members.map(m => [m.id, [r2(m.s.x), r2(m.s.z), r2(m.s.yaw)]])) };
  }

  after(sec: number, fn: () => void) { this.delayed.push({ at: this.t + sec, fn }); }
  setStage(s: Partial<StageDTO>) { Object.assign(this.stage, s); this.ev.push({ k: 'stage', s: { ...this.stage } }); }
  get alive() { return this.members.filter(p => !p.s.down && p.sock); }

  // ================= MUSUH =================
  addEnemy(type: string, x: number, z: number): Enemy {
    const def = ENEMIES[type];
    const k = def.tier ? SCALING[Math.min(4, this.members.length)] : 1;
    // Gerombolan biasa hanya ikut separuh penskalaan karena bisa diserang bergantian.
    const hp = Math.round(def.hp * (def.boss ? k : 1 + (k - 1) * 0.6));
    const e: Enemy = {
      kind: 'e', id: ++this.ids, type, def, x, z, yaw: 0, hp, maxHp: hp, dead: false, st: 0, t: 0, atk: null, zones: [],
      cds: def.atk.map(a => this.t + 0.8 + Math.random() * a.cd * 0.6), phase: 0, target: null, vx: 0, vz: 0, vT: 0,
      slowT: 0, bindT: 0, burnT: 0, burnD: 0, poisonT: 0, poisonD: 0, strafe: Math.random() < 0.5 ? 1 : -1,
    };
    this.enemies.push(e);
    if (def.tier) this.ev.push({ k: 'spawn', id: e.id, type, x: r2(x), z: r2(z) });
    return e;
  }

  spawnPoint(): [number, number] {
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2, r = 7 + Math.random() * 6;
      const q = collide(this.m, Math.cos(a) * r, Math.sin(a) * r - 3, 1);
      if (this.members.every(p => Math.hypot(p.s.x - q[0], p.s.z - q[1]) > 7)) return q;
    }
    return this.m.boss ?? [0, 0];
  }

  nextWave() {
    if (this.over) return;
    const w = WAVES[this.map]!;
    const n = this.stage.wave;
    if (n < w.waves.length) {
      const list = [...w.waves[n]];
      const extra = Math.floor((this.members.length - 1) * 1);
      for (let i = 0; i < extra; i++) list.push(pick(w.waves[n]));
      for (const t of list) this.addEnemy(t, ...this.spawnPoint());
      this.setStage({ wave: n + 1, boss: null, text: `Gelombang ${n + 1}` });
    } else {
      const b = this.addEnemy(w.boss, ...this.m.boss!);
      b.cds = b.cds.map((_, i) => this.t + 2 + i * 1.1);
      this.setStage({ wave: n + 1, boss: b.id, text: b.def.nama });
      for (const p of this.members) p.party.dirty = true; // tidak bisa disusul lagi
    }
  }

  // ================= SERANG & LUKA =================
  hurtEnemy(e: Enemy, dmg: number, by: Player | null, c: 'hit' | 'perfect' | 'poison' | 'combo' = 'hit') {
    if (e.dead) return;
    const n = Math.max(1, Math.round(dmg * (e.poisonT > this.t ? 1.15 : 1)));
    if (e.def.tier) e.hp -= n;
    this.ev.push({ k: 'dmg', on: e.id, x: r2(e.x), z: r2(e.z), n, c, h: e.def.h });
    if (e.type === 'boneka') return;
    if (e.def.boss) {
      const ph = e.hp < e.maxHp * 0.35 ? 2 : e.hp < e.maxHp * 0.68 ? 1 : 0;
      if (ph > e.phase) { e.phase = ph; this.ev.push({ k: 'boom', x: e.x, z: e.z, r: 5, c: '#c026d3' }); }
    }
    if (e.hp <= 0) this.killEnemy(e);
  }

  killEnemy(e: Enemy) {
    e.dead = true;
    this.ev.push({ k: 'die', id: e.id, type: e.type, x: r2(e.x), z: r2(e.z) });
    for (const p of this.members) {
      if (!p.sock) continue;
      if (!e.def.boss) { p.addXp(e.def.xp); }
      p.quest('kill', this.m.tier);
    }
    if (!e.def.boss && Math.random() < 0.3) this.drop(e.x, e.z);
    if (e.def.boss) {
      for (const o of this.enemies) if (!o.dead) { o.dead = true; this.ev.push({ k: 'die', id: o.id, type: o.type, x: r2(o.x), z: r2(o.z) }); }
      this.projs = this.projs.filter(q => q.own);
      this.usai();
      this.after(2.4, () => this.victory());
    } else if (this.enemies.every(o => o.dead)) {
      this.setStage({ text: 'Gelombang bersih' });
      this.after(3, () => this.nextWave());
    }
  }

  drop(x: number, z: number) {
    const roll = Math.random();
    const item: ItemId = roll < 0.4 ? 'crimson_elixir' : roll < 0.68 ? 'aether_draught' : roll < 0.86 ? 'poison_vial' : roll < 0.96 ? 'ward_tonic' : 'phoenix_tear';
    const d = { id: ++this.ids, item, x: r2(x), z: r2(z) };
    this.drops.push(d);
    this.ev.push({ k: 'drop', ...d });
  }

  hurtPlayer(p: Player, raw: number, o: { clang?: boolean; burn?: number; by?: Player | null; pure?: boolean } = {}) {
    const s = p.s;
    if (s.down || this.over || this.frozen || p.loading || (!p.sock && this.mode !== 'pvp') || (!o.pure && s.inv > this.t)) return;
    let n = o.pure ? raw : raw * (100 / (100 + s.def)) * (s.wardT > this.t ? 0.6 : 1);
    if (!o.pure && s.shield > 0 && s.shieldT > this.t) {
      const a = Math.min(s.shield, n); s.shield -= a; n -= a;
      this.ev.push({ k: 'dmg', on: p.id, x: r2(s.x), z: r2(s.z), n: Math.round(a), c: 'block' });
      if (n < 1) return;
    }
    n = Math.max(1, Math.round(n));
    s.hp -= n; s.hurtT = this.t;
    if (o.burn) { s.burnT = this.t + 3; s.burnD = o.burn; }
    this.ev.push({ k: 'dmg', on: p.id, x: r2(s.x), z: r2(s.z), n, c: o.pure ? 'poison' : 'hurt' });
    if (s.hp <= 0) {
      s.hp = 0; s.down = true; s.rev = 0; s.shield = 0; s.streak = 0;
      this.ev.push({ k: 'down', id: p.id });
    }
  }

  heal(p: Player, n: number) {
    if (p.s.down) return;
    const a = Math.min(n, p.s.maxHp - p.s.hp);
    if (a < 1) return;
    p.s.hp += a;
    this.ev.push({ k: 'dmg', on: p.id, x: r2(p.s.x), z: r2(p.s.z), n: Math.round(a), c: 'heal' });
  }

  up(p: Player, frac: number) {
    p.s.down = false; p.s.rev = 0; p.s.hp = Math.round(p.s.maxHp * frac); p.s.inv = this.t + 2;
    this.failAt = 0;
    this.ev.push({ k: 'up', id: p.id });
  }

  // ================= MANTRA =================
  foes(p: Player): Unit[] {
    if (this.mode === 'pvp') return this.members.includes(p) ? this.members.filter(o => o.s.team !== p.s.team && !o.s.down) : [];
    return this.enemies.filter(e => !e.dead);
  }
  pos(u: Unit): [number, number, number] { return isEnemy(u) ? [u.x, u.z, u.def.r] : [u.s.x, u.s.z, 0.45]; }
  hit(u: Unit, dmg: number, by: Player, c: 'hit' | 'perfect' | 'combo' = 'hit') {
    if (isEnemy(u)) this.hurtEnemy(u, dmg, by, c); else this.hurtPlayer(u, dmg, { by });
    if (isEnemy(u) && u.type === 'boneka') this.onDummy(by);
  }
  status(u: Unit, k: 'slowT' | 'bindT' | 'burnT' | 'poisonT', sec: number, d = 0) {
    const s = isEnemy(u) ? u : u.s;
    if (isEnemy(u) && u.type === 'boneka') return;
    if (k === 'bindT' && isEnemy(u)) {
      if (u.def.boss) sec *= 0.5;
      else if (u.st === 2) { u.st = 0; u.zones = []; u.atk = null; }
    }
    s[k] = this.t + sec;
    if (k === 'burnT') s.burnD = d;
    if (k === 'poisonT') s.poisonD = d;
  }

  inSandbox(p: Player) { return this.map === '00_aula_akademi' && Math.hypot(p.s.x - PRACTICE.x, p.s.z - PRACTICE.z) < PRACTICE.r; }

  cast(p: Player, id: SpellId, pts: Pt[], ms: number, targetId: string | number | null, dir: number) {
    const s = p.s, sp = SPELLS[id], tpl = p.p.gestures[id];
    const fail = (r: string) => p.send('fail', r);
    if (s.down || this.frozen || !sp || !p.p.spells.includes(id) || !tpl) return fail('Gestur tak dikenali');
    const score = bestScore(normalize(pts), tpl);
    if (score < TOLERANCE.santai - 0.01) return fail('Gestur tak dikenali');
    if (s.bindT > this.t && id !== 'aegis_ward' && id !== 'lumen_bolt') return fail('Terikat');
    const sand = this.inSandbox(p);
    const ready = s.cds[id] ?? 0;
    if (!sand && ready > this.t + 0.05) return fail(`Cooldown ${(ready - this.t).toFixed(1)} dtk`);
    const perfect = score >= PERFECT_SCORE && ms <= PERFECT_MS;
    const cost = sp.mp * (perfect ? 0.85 : 1);
    if (!sand && s.mp < cost) return fail('Mana kurang');
    if (!sand) { s.mp -= cost; s.cds[id] = this.t + sp.cd; }

    const pve = this.mode !== 'pvp';
    const mast = pve ? masteryLevel(p.p.mastery[id] ?? 0) * 0.03 : 0;
    const pow = (1 + s.mag / 100) * (perfect ? 1.1 : 1) * (1 + mast) * (pve ? 1 + (p.p.level - 1) * 0.03 : 1);
    const foes = this.foes(p);
    const dist = (u: Unit) => { const [x, z] = this.pos(u); return Math.hypot(x - s.x, z - s.z); };
    let tgt = foes.find(u => (isEnemy(u) ? u.id : u.id) === targetId && dist(u) < TARGET_RANGE + 2) ?? null;
    if (!tgt) tgt = foes.filter(u => dist(u) < TARGET_RANGE).sort((a, b) => dist(a) - dist(b))[0] ?? null;
    const a = tgt ? Math.atan2(this.pos(tgt)[0] - s.x, this.pos(tgt)[1] - s.z) : dir;
    if (id !== 'umbra_step') s.yaw = a;
    const e: Extract<GameEvent, { k: 'cast' }> = { k: 'cast', id: p.id, s: id, perfect, x: r2(s.x), z: r2(s.z), a: r2(a) };
    const c = perfect ? 'perfect' : 'hit';
    const shoot = (speed: number, dmg: number, aoe: number) => this.projs.push({
      id: ++this.ids, kind: id, x: s.x + Math.sin(a) * 0.7, z: s.z + Math.cos(a) * 0.7, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed,
      ttl: 1.6, dmg, r: 0.35, own: p, perfect, to: tgt, aoe, burn: 0,
    });

    switch (id) {
      case 'lumen_bolt': shoot(23, sp.dmg * pow, 0); break;
      case 'ignis_flare': shoot(15, sp.dmg * pow, 3.3); break;
      case 'aegis_ward': s.shield = pve ? 35 + s.mag * 0.9 + p.p.level * 4 : 45; if (perfect) s.shield *= 1.1; s.shieldT = this.t + 4; break;
      case 'umbra_step': {
        s.inv = this.t + 0.4; s.dash = DASH_DIST + 1; e.a = r2(dir); break;
      }
      case 'verdant_bloom':
        this.heals.push({ x: s.x, z: s.z, r: 4, until: this.t + 5, next: this.t, own: p, amt: s.maxHp * (pve ? 0.055 : 0.03) * (perfect ? 1.1 : 1) });
        e.r = 4; e.ms = 5000; break;
      case 'chrono_pulse':
        for (const u of foes) if (dist(u) < 8.5) { this.hit(u, sp.dmg * pow, p, c); this.status(u, 'slowT', pve ? 4.5 : 2.5); }
        for (const k of Object.keys(s.cds) as SpellId[]) if (k !== id) s.cds[k]! -= 2;
        e.r = 8.5; break;
      case 'tempest_arc': {
        if (!tgt) { e.to = [[r2(s.x + Math.sin(a) * 8), r2(s.z + Math.cos(a) * 8)]]; break; }
        const chain: Unit[] = [tgt];
        // Kombo Badai Waktu: sasaran yang diperlambat menambah 2 pantulan.
        const slowed = (isEnemy(tgt) ? tgt : tgt.s).slowT > this.t;
        while (chain.length < (slowed ? 5 : 3)) {
          const [lx, lz] = this.pos(chain[chain.length - 1]);
          const nx = foes.filter(u => !chain.includes(u)).map(u => ({ u, d: Math.hypot(this.pos(u)[0] - lx, this.pos(u)[1] - lz) })).filter(o => o.d < 7).sort((q, w) => q.d - w.d)[0];
          if (!nx) break; chain.push(nx.u);
        }
        e.to = chain.map(u => { const [x, z] = this.pos(u); return [r2(x), r2(z)]; });
        if (slowed) { this.combo(...this.pos(tgt), 'Badai Waktu'); }
        chain.forEach((u, i) => this.hit(u, sp.dmg * pow * (slowed ? 1.25 : 1) * 0.85 ** i, p, slowed ? 'combo' : c));
        break;
      }
      case 'umbra_bind':
        if (tgt) { const [x, z] = this.pos(tgt); e.to = [[r2(x), r2(z)]]; this.hit(tgt, sp.dmg * pow, p, c); this.status(tgt, 'bindT', pve ? 3 : 1.4); }
        break;
      case 'astral_nova': {
        const [x, z] = tgt ? this.pos(tgt) : [s.x + Math.sin(a) * 6, s.z + Math.cos(a) * 6];
        e.to = [[r2(x), r2(z)]]; e.r = 6.5; e.ms = 700;
        this.after(0.7, () => {
          this.ev.push({ k: 'boom', x: r2(x), z: r2(z), r: 6.5, c: '#ff8ae2' });
          for (const u of this.foes(p)) { const [ux, uz, ur] = this.pos(u); if (Math.hypot(ux - x, uz - z) < 6.5 + ur) this.hit(u, sp.dmg * pow * (pve ? 1 : 0.55), p, c); }
        });
      }
    }
    this.ev.push(e);
    p.send('cds', this.cdLeft(p));

    // Penguasaan & Perfect Cast
    const affinity = (p.p.house === 'pyrendor' && (id === 'ignis_flare' || id === 'astral_nova')) || (p.p.house === 'aetheris' && id === 'chrono_pulse') || (p.p.house === 'vesperyn' && id === 'umbra_step') || (p.p.house === 'alderhart' && id === 'verdant_bloom');
    p.p.mastery[id] = (p.p.mastery[id] ?? 0) + (affinity ? 1.5 : 1) * (sand ? 0.25 : 1);
    if (p.p.tut === 3 && id === 'aegis_ward') {
      p.p.tut = 4; p.p.ink += 60; p.addItem('crimson_elixir', 2); p.addXp(60);
      p.send('tutdone');
    }
    if (perfect) {
      p.p.stats.perfect++;
      if (!sand) p.bumpDaily('perfect');
      if (p.p.stats.perfect >= 100) p.title('ahli_perfect');
      if (this.mode === 'coop') p.quest('perfect', this.m.tier);
      if (++s.streak % 3 === 0 && this.mode !== 'hub' && s.streakPts < 15) { s.streakPts++; p.addPoints(1); p.toast('3 Perfect Cast beruntun: +1 Poin Asrama', 'baik'); }
    } else s.streak = 0;
    p.touch();
  }

  cdLeft(p: Player) {
    return Object.fromEntries(Object.entries(p.s.cds).map(([k, v]) => [k, Math.max(0, Math.round((v! - this.t) * 1000))]));
  }

  combo(x: number, z: number, _r: number, name: string) { this.ev.push({ k: 'combo', x: r2(x), z: r2(z), name }); }

  onDummy(p: Player) {
    if (p.p.tut !== 1) return;
    const n = (p.p.quests._latihan ??= { n: 0, done: false });
    if (++n.n >= 3) { n.done = true; p.p.tut = 2; p.unlock('aegis_ward'); }
    p.touch();
  }

  useItem(p: Player, slot: number, targetId: string | number | null) {
    const id = p.p.slots[slot];
    const s = p.s;
    if (!id || !(p.p.items[id] > 0)) return p.send('fail', 'Slot kosong');
    if (this.mode === 'pvp') return p.send('fail', 'Ramuan tidak berlaku di duel');
    if (s.down !== (id === 'phoenix_tear')) return p.send('fail', s.down ? 'Kamu pingsan' : 'Hanya untuk saat pingsan');
    if (id === 'crimson_elixir' && s.hp >= s.maxHp) return p.send('fail', 'HP sudah penuh');
    if (id === 'aether_draught' && s.mp >= 100) return p.send('fail', 'Mana sudah penuh');
    let to: [number, number] | undefined;
    if (id === 'poison_vial') {
      const es = this.enemies.filter(e => !e.dead && Math.hypot(e.x - s.x, e.z - s.z) < TARGET_RANGE);
      const e = es.find(x => x.id === targetId) ?? es[0];
      if (!e) return p.send('fail', 'Tidak ada target');
      to = [r2(e.x), r2(e.z)];
      this.after(0.45, () => { if (!e.dead) { this.status(e, 'poisonT', 6, e.def.boss ? 8 + p.p.level * 2 : 6 + p.p.level); this.hurtEnemy(e, 10, p, 'poison'); } });
    }
    p.p.items[id]--; p.touch();
    if (id === 'crimson_elixir') this.heal(p, s.maxHp * 0.45);
    if (id === 'aether_draught') s.mp = Math.min(100, s.mp + 60);
    if (id === 'ward_tonic') s.wardT = this.t + 10;
    if (id === 'phoenix_tear') this.up(p, 0.6);
    this.ev.push({ k: 'item', id: p.id, item: id, to });
  }

  // ================= TICK =================
  step(dt: number) {
    // Gelombang & ronde baru berjalan setelah semua peserta selesai memuat map.
    if (this.mode !== 'hub' && this.t === 0 && this.members.some(m => m.loading)) { this.broadcast(); return; }
    this.t += dt;
    const due = this.delayed.filter(d => d.at <= this.t);
    if (due.length) { this.delayed = this.delayed.filter(d => d.at > this.t); for (const d of due) d.fn(); }
    this.stepPlayers(dt);
    if (!this.over && !this.frozen) for (const e of [...this.enemies]) if (!e.dead && e.def.tier) this.stepEnemy(e, dt);
    this.enemies = this.enemies.filter(e => !e.dead);
    this.stepProjs(dt);
    for (const h of this.heals) if (this.t >= h.next) {
      h.next = this.t + 0.5;
      for (const p of this.members) if (p.s.team === h.own.s.team && Math.hypot(p.s.x - h.x, p.s.z - h.z) < h.r) this.heal(p, h.amt);
    }
    this.heals = this.heals.filter(h => h.until > this.t);
    this.stepDrops();
    this.checkEnd();
    this.broadcast();
  }

  dot(o: { burnT: number; burnD: number; poisonT: number; poisonD: number }, dt: number, fn: (n: number) => void) {
    // Tik DoT tiap 0,6 detik, dihitung dari batas waktu yang terlewati.
    const tick = Math.floor(this.t / 0.6) !== Math.floor((this.t - dt) / 0.6);
    if (!tick) return;
    if (o.burnT > this.t) fn(o.burnD * 0.6);
    if (o.poisonT > this.t) fn(o.poisonD * 0.6);
  }

  stepPlayers(dt: number) {
    for (const p of this.members) {
      const s = p.s;
      if (s.down) {
        if (this.mode !== 'coop') continue;
        const helper = this.members.find(o => o !== p && !o.s.down && o.sock && Math.hypot(o.s.x - s.x, o.s.z - s.z) < REVIVE_RANGE);
        const bloom = this.heals.some(h => Math.hypot(s.x - h.x, s.z - h.z) < h.r);
        if (helper) {
          s.rev += (dt / REVIVE_TIME) * (bloom ? 2 : 1);
          if (s.rev >= 1) { this.up(p, 0.5); helper.p.stats.revive++; if (helper.p.stats.revive >= 5) helper.title('penyelamat'); helper.touch(); }
        } else s.rev = Math.max(0, s.rev - dt * 0.3);
        continue;
      }
      s.mp = Math.min(100, s.mp + dt * (this.mode === 'hub' ? 25 : MP_REGEN));
      if (this.mode === 'hub') s.hp = Math.min(s.maxHp, s.hp + dt * 20);
      this.dot(s, dt, n => this.hurtPlayer(p, n, { pure: true }));
    }
  }

  stepEnemy(e: Enemy, dt: number) {
    this.dot(e, dt, n => this.hurtEnemy(e, n, null, 'poison'));
    if (e.dead) return;
    if (e.vT > 0) {
      e.vT -= dt;
      [e.x, e.z] = collide(this.m, e.x + e.vx * dt, e.z + e.vz * dt, e.def.r * 0.7);
      return;
    }
    if (e.bindT > this.t) { e.st = 0; return; }
    const k = e.slowT > this.t ? 0.5 : 1;
    const live = this.alive.filter(p => !p.loading);
    if (!live.length) { e.st = 0; return; }
    if (!e.target || !live.includes(e.target) || Math.random() < dt * 0.25)
      e.target = live.reduce((a, b) => (Math.hypot(b.s.x - e.x, b.s.z - e.z) < Math.hypot(a.s.x - e.x, a.s.z - e.z) ? b : a));
    const tp = e.target.s;
    const dx = tp.x - e.x, dz = tp.z - e.z, d = Math.hypot(dx, dz) || 1;

    if (e.st === 2) { e.t -= dt * k; if (e.t <= 0) this.strike(e); return; }
    if (e.st === 3) { e.t -= dt * k; if (e.t <= 0) e.st = 0; return; }
    e.yaw = Math.atan2(dx, dz);

    const opts = e.def.atk.map((a, i) => ({ a, i })).filter(({ a, i }) => e.cds[i] <= this.t && d <= a.range + e.def.r && (a.phase ?? 0) <= e.phase);
    if (opts.length) {
      const { a, i } = pick(opts);
      e.cds[i] = this.t + a.cd * (0.85 + Math.random() * 0.3) * (e.phase === 2 ? 0.8 : 1) * ATK_GAP[Math.min(4, this.members.length)];
      // Jeda napas antar-serangan supaya boss tidak merapal beruntun ke satu orang.
      if (e.def.boss) for (let j = 0; j < e.cds.length; j++) e.cds[j] = Math.max(e.cds[j], this.t + a.wind + ATK_GAP[Math.min(4, this.members.length)] * 0.9);
      this.windup(e, a, tp.x, tp.z);
      return;
    }
    // Bergerak: jaga jarak ideal, saling menjauh, sedikit menyamping.
    let mx = 0, mz = 0;
    if (d > e.def.keep + 0.4) { mx = dx / d; mz = dz / d; }
    else if (d < e.def.keep - 1.5) { mx = -dx / d; mz = -dz / d; }
    else if (e.def.keep > 5) { mx = (-dz / d) * 0.5 * e.strafe; mz = (dx / d) * 0.5 * e.strafe; }
    for (const o of this.enemies) if (o !== e && !o.dead) {
      const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz), mn = e.def.r + o.def.r + 0.5;
      if (od < mn && od > 0.01) { mx += (ox / od) * 0.9; mz += (oz / od) * 0.9; }
    }
    const l = Math.hypot(mx, mz);
    if (l < 0.1) { e.st = 0; return; }
    const v = e.def.speed * k * Math.min(1, l);
    const wx = e.x + (mx / l) * v * dt, wz = e.z + (mz / l) * v * dt;
    const [nx, nz] = collide(this.m, wx, wz, e.def.r * 0.7);
    // Terhalang: geser menyamping agar tidak macet di balik pilar.
    if (Math.hypot(nx - wx, nz - wz) > v * dt * 0.5) {
      const [sx, sz] = collide(this.m, nx + (-mz / l) * v * dt * e.strafe, nz + (mx / l) * v * dt * e.strafe, e.def.r * 0.7);
      e.x = sx; e.z = sz;
      if (Math.random() < dt * 0.6) e.strafe *= -1;
    } else { e.x = nx; e.z = nz; }
    e.st = 1;
  }

  windup(e: Enemy, a: Atk, tx: number, tz: number) {
    e.st = 2; e.t = a.wind; e.atk = a; e.zones = [];
    const yaw = e.yaw, z = e.zones;
    switch (a.k) {
      case 'melee': z.push({ k: 'cone', x: e.x, z: e.z, a: yaw, r: a.r!, half: 0.95 }); break;
      case 'cone': z.push({ k: 'cone', x: e.x, z: e.z, a: yaw, r: a.r!, half: 0.6 }); break;
      case 'slam': z.push({ k: 'circle', x: e.x, z: e.z, r: a.r! }); break;
      case 'lunge': z.push({ k: 'line', x: e.x, z: e.z, a: yaw, len: Math.min(a.range + 1.5, Math.hypot(tx - e.x, tz - e.z) + 2), w: a.r! * 1.6 }); break;
      case 'line': z.push({ k: 'line', x: e.x, z: e.z, a: yaw, len: a.range, w: a.r! * 2 }); break;
      case 'ring': z.push({ k: 'ring', x: e.x, z: e.z, r0: 3.4, r: a.r! }); break;
      case 'cross': {
        const off = Math.random() * Math.PI;
        for (let i = 0; i < a.n!; i++) z.push({ k: 'line', x: e.x, z: e.z, a: off + (i / a.n!) * Math.PI * 2, len: a.range, w: a.r! * 2 });
        break;
      }
      case 'rain':
        for (const p of this.alive) z.push({ k: 'circle', x: p.s.x, z: p.s.z, r: a.r! });
        while (z.length < a.n!) {
          const [x, y] = collide(this.m, tx + (Math.random() - 0.5) * 13, tz + (Math.random() - 0.5) * 13, 1);
          z.push({ k: 'circle', x, z: y, r: a.r! });
        }
    }
    const c = e.def.tier === 4 || e.type === 'arsiparis' ? '#c04dff' : '#ff4433';
    for (const q of z) this.ev.push({ k: 'zone', id: e.id, z: q, ms: Math.round((a.wind * 1000) / (e.slowT > this.t ? 0.5 : 1)), c, clang: a.clang });
  }

  strike(e: Enemy) {
    const a = e.atk!;
    e.st = 3; e.t = 0.45;
    this.ev.push({ k: 'swing', id: e.id, clang: a.clang });
    const aim = () => { const t = e.target?.s; return t ? Math.atan2(t.x - e.x, t.z - e.z) : e.yaw; };
    if (a.k === 'shot' || a.k === 'fan') {
      const n = a.n ?? 1; e.yaw = aim();
      for (let i = 0; i < n; i++) {
        const an = e.yaw + (i - (n - 1) / 2) * 0.24;
        this.projs.push({ id: ++this.ids, kind: 'm:' + e.type, x: e.x + Math.sin(an) * e.def.r, z: e.z + Math.cos(an) * e.def.r, vx: Math.sin(an) * a.spd!, vz: Math.cos(an) * a.spd!, ttl: 2.4, dmg: a.dmg, r: e.def.boss ? 0.45 : 0.3, own: null, perfect: false, to: null, aoe: 0, burn: a.burn ?? 0 });
      }
    } else if (a.k === 'summon') {
      if (this.enemies.length < 7) for (let i = 0; i < a.n!; i++) this.addEnemy(a.add!, ...collide(this.m, e.x + (i ? 3 : -3), e.z + 2, 1));
    } else if (a.k === 'blink') {
      const [x, z] = this.spawnPoint();
      e.x = x; e.z = z; this.ev.push({ k: 'dash', id: e.id, x: r2(x), z: r2(z) });
    } else {
      for (const p of this.members) if (e.zones.some(q => inZone(q, p.s.x, p.s.z))) this.hurtPlayer(p, a.dmg, { clang: a.clang, burn: a.burn });
      if (a.k === 'lunge') { const q = e.zones[0] as Extract<Zone, { k: 'line' }>; e.vT = 0.24; e.vx = (Math.sin(q.a) * (q.len - 1)) / 0.24; e.vz = (Math.cos(q.a) * (q.len - 1)) / 0.24; }
    }
    e.zones = []; e.atk = null;
  }

  stepProjs(dt: number) {
    for (const q of this.projs) {
      q.ttl -= dt;
      if (q.to && q.own) {
        const dead = isEnemy(q.to) ? q.to.dead : q.to.s.down;
        if (dead) q.to = null;
        else {
          const [tx, tz] = this.pos(q.to), v = Math.hypot(q.vx, q.vz);
          const want = Math.atan2(tx - q.x, tz - q.z), cur = Math.atan2(q.vx, q.vz);
          const da = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
          // Bidikan pintar: membelok lembut, lebih lemah di PvP agar bisa dihindari.
          const na = cur + Math.max(-1, Math.min(1, da)) * dt * (this.mode === 'pvp' ? 1.6 : 7);
          q.vx = Math.sin(na) * v; q.vz = Math.cos(na) * v;
        }
      }
      const sub = Math.max(1, Math.ceil((Math.hypot(q.vx, q.vz) * dt) / 0.5));
      for (let i = 0; i < sub && q.ttl > 0; i++) {
        q.x += (q.vx * dt) / sub; q.z += (q.vz * dt) / sub;
        const us: Unit[] = q.own ? this.foes(q.own) : this.members.filter(p => !p.s.down);
        const u = us.find(o => { const [x, z, r] = this.pos(o); return Math.hypot(x - q.x, z - q.z) < r + q.r + 0.15; });
        if (u && !isEnemy(u) && u.s.inv > this.t) continue;
        if (u || blocked(this.m, q.x, q.z)) { q.ttl = 0; this.impact(q, u ?? null); }
      }
    }
    this.projs = this.projs.filter(q => q.ttl > 0);
  }

  impact(q: Proj, u: Unit | null) {
    if (!q.own) { if (u && !isEnemy(u)) this.hurtPlayer(u, q.dmg, { burn: q.burn }); this.ev.push({ k: 'boom', x: r2(q.x), z: r2(q.z), r: 0.6, c: '#ff5a4d' }); return; }
    const c = q.perfect ? 'perfect' : 'hit';
    if (!q.aoe) { if (u) { this.hit(u, q.dmg, q.own, c); q.own.s.mp = Math.min(100, q.own.s.mp + LUMEN_REFUND); } this.ev.push({ k: 'boom', x: r2(q.x), z: r2(q.z), r: 0.7, c: SPELLS.lumen_bolt.warna }); return; }
    const hits = this.foes(q.own).filter(o => { const [x, z, r] = this.pos(o); return Math.hypot(x - q.x, z - q.z) < q.aoe + r; });
    // Kombo Ledakan Bayangan: Ignis Flare mengenai sasaran yang terikat Umbra Bind.
    const bound = hits.some(o => (isEnemy(o) ? o : o.s).bindT > this.t);
    if (bound) this.combo(q.x, q.z, 0, 'Ledakan Bayangan');
    this.ev.push({ k: 'boom', x: r2(q.x), z: r2(q.z), r: bound ? q.aoe * 1.4 : q.aoe, c: bound ? '#b04dff' : '#ff6b2b' });
    for (const o of hits) {
      this.hit(o, q.dmg * (bound ? 1.6 : 1), q.own, bound ? 'combo' : c);
      this.status(o, 'burnT', 3, this.mode === 'pvp' ? 4 : 5 + q.own.p.level);
    }
  }

  stepDrops() {
    for (const d of [...this.drops]) {
      const by = this.alive.find(p => Math.hypot(p.s.x - d.x, p.s.z - d.z) < 1.5);
      if (!by) continue;
      this.drops.splice(this.drops.indexOf(d), 1);
      this.ev.push({ k: 'take', id: d.id, by: by.id });
      // Semua anggota tim yang tersambung ikut mendapat barangnya.
      for (const p of this.members) if (p.sock) p.addItem(d.item);
    }
  }

  // ================= AKHIR LAGA =================
  /** Laga berakhir. Tim yang melihat dari luar ikut dikabari, supaya tombol Susul dan keterangan tempatnya tidak basi. */
  usai() { this.over = true; for (const p of this.members) p.party.dirty = true; }
  checkEnd() {
    if (this.over || this.frozen) return;
    if (this.mode === 'coop') {
      const on = this.members.filter(p => p.sock);
      if (on.length && on.every(p => p.s.down)) {
        if (!this.failAt) this.failAt = this.t + (on.some(p => p.p.items.phoenix_tear > 0 && p.p.slots.includes('phoenix_tear')) ? 6 : 1.8);
        if (this.t >= this.failAt) { this.usai(); this.tutupPada = this.t + 90; for (const p of on) this.result(p, { win: false }); }
      }
    } else if (this.mode === 'pvp') {
      const up = [0, 1].map(t => this.members.some(p => p.s.team === t && !p.s.down));
      const has = [0, 1].map(t => this.members.some(p => p.s.team === t));
      if (!has[0] || !has[1]) return this.duelEnd(has[0] ? 0 : 1);
      if (up[0] && up[1]) return;
      const w = up[0] ? 0 : 1;
      this.score[w]++;
      this.frozen = true;
      if (this.score[w] >= 2) { this.setStage({ text: 'Duel selesai', score: this.score }); this.after(1.8, () => this.duelEnd(w)); }
      else { this.setStage({ text: `Ronde untuk Tim ${w ? 'Utara' : 'Selatan'}`, score: this.score }); this.after(2.6, () => { this.stage.wave++; this.startRound(); }); }
    }
  }

  startRound() {
    this.frozen = true;
    for (const p of this.members) { p.spawn(this.map, this.slot.get(p)!, true); p.send('pos', [p.s.x, p.s.z, p.s.yaw]); }
    this.projs = []; this.heals = [];
    this.setStage({ text: `Ronde ${this.stage.wave}`, score: this.score });
    this.after(3, () => { this.frozen = false; this.setStage({ text: 'Mulai!' }); });
  }

  result(p: Player, r: Partial<ResultDTO>) {
    p.send('result', { win: true, mode: this.mode, map: this.map, xp: 0, ink: 0, points: 0, pending: p.p.guest, gear: [], spells: [], levelUp: null, alliance: false, ...r } satisfies ResultDTO);
  }

  duelEnd(w: number) {
    if (this.over) return;
    this.usai(); this.tutupPada = this.t + 15; this.setStage({ text: 'Duel selesai', score: this.score });
    for (const p of this.tim.flat()) p.duelTadi = this.tim;
    const [m, k] = [w, 1 - w].map(t => daftar((this.tim[t] ?? []).map(p => p.name))), [a, b] = [this.score[w], this.score[1 - w]];
    if (m && k) siaran.kabar(a >= 2 ? `${m} menang duel ${a}-${b} melawan ${k}.` : `${m} memenangkan duel melawan ${k}.`, [m, k].sort().join());
    for (const p of this.penonton) p.toast(`${m} menang. Kamu kembali otomatis dalam 15 detik.`, 'baik');
    for (const p of this.members) {
      const win = p.s.team === w, d = p.daily();
      // Batasi poin duel per hari supaya tidak bisa dipanen berdua.
      const pts = win && d.duelPts < 100 ? 20 : 0;
      d.duelPts += pts;
      const ink = win ? 35 : 15;
      p.p.ink += ink; p.addPoints(pts); p.bumpDaily('duel');
      if (win) { p.p.stats.duelWin++; p.title('duelis'); }
      this.result(p, { win, xp: 0, ink, points: pts, tajuk: this.stage.tajuk, score: this.score });
    }
    // laga usai: yang tumbang berdiri lagi dan semua bebas bergerak sampai dipulangkan
    this.frozen = false; for (const p of this.members) if (p.s.down) this.up(p, 1);
  }

  victory() {
    const tier = this.m.tier, loot = LOOT[tier], on = this.members.filter(p => p.sock);
    const houses = new Set(on.map(p => p.p.house));
    const alliance = tier === 4 && on.length >= 3 && houses.size >= 3;
    const boss = ENEMIES[WAVES[this.map]!.boss], bossXp = boss.xp;
    this.tutupPada = this.t + 90;
    if (on.length) siaran.kabar(`${daftar(on.map(p => p.name))} mengalahkan ${boss.nama}${tier === 4 ? '!' : ' di ' + this.m.nama + '.'}`, on.map(p => p.id).sort().join() + tier);
    for (const p of on) {
      const first = p.p.cleared < tier && EXPEDITIONS.indexOf(this.map) === p.p.cleared;
      const gear: string[] = [];
      const want = (pool: string[]) => { const left = pool.filter(g => !p.p.owned.includes(g) && !gear.includes(g)); if (left.length) gear.push(pick(left)); };
      if (first) { want(loot.armor); want(loot.wand); } else want([...loot.armor, ...loot.wand, ...loot.other]);
      p.p.owned.push(...gear);
      let ink = loot.ink * (gear.length ? 1 : 1.5);
      if (p.p.house === 'alderhart' && on.length > 1) ink *= 1.1;
      if (alliance) ink *= 1.15;
      ink = Math.round(ink);
      p.p.ink += ink;
      const points = tier === 4 ? 60 : tier * 10;
      p.addPoints(points);
      p.p.stats.boss++;
      if (first) p.p.cleared = tier;
      const before = [...p.p.spells];
      p.quest('boss', tier);
      const bs = BOSS_SPELL[tier]; if (bs) p.unlock(bs);
      if (tier === 4) p.title('penakluk_gerhana');
      if (on.length > 1) p.bumpDaily('coop');
      const extra = p.p.house === 'alderhart' && on.length > 1 ? 2 : 1;
      for (let i = 0; i < extra; i++) p.addItem(pick(ITEM_IDS));
      const levelUp = p.addXp(bossXp);
      this.result(p, { win: true, xp: bossXp, ink, points, gear, spells: p.p.spells.filter(s => !before.includes(s)), levelUp, alliance });
    }
  }

  // ================= KIRIM =================
  broadcast() {
    const t = this.t, ke = this.io.to(this.id);
    if (this.ubah.size || this.hapus.size) { ke.emit('warga', { ubah: [...this.ubah].map(p => p.member()), hapus: [...this.hapus] } satisfies WargaDTO); this.ubah.clear(); this.hapus.clear(); }
    if (this.ev.length) { ke.emit('ev', { q: this.seq, e: this.ev }); this.ev = []; }
    if (this.mode === 'hub' && ++this.tik % 2) return; // tempat bersama cukup 10 kali per detik
    const p: PRow[] = this.members.map(({ id, sock, s }) => [
      id, r2(s.x), r2(s.z), r2(s.yaw), Math.ceil(s.hp), s.maxHp, Math.floor(s.mp),
      (s.down ? F.down : 0) | (s.shield > 0 && s.shieldT > t ? F.shield : 0) | (s.slowT > t ? F.slow : 0) | (s.bindT > t ? F.bind : 0) | (s.burnT > t ? F.burn : 0) |
      (s.poisonT > t ? F.poison : 0) | (sock ? 0 : F.off) | (s.inv > t ? F.inv : 0) | (s.wardT > t ? F.ward : 0) | (s.moving && Date.now() - s.lastMv < 400 ? F.moving : 0),
      Math.round(s.rev * 100),
    ]);
    const e: ERow[] = this.enemies.map(o => [o.id, o.type, r2(o.x), r2(o.z), r2(o.yaw), Math.ceil(o.hp), o.maxHp, o.st,
      (o.slowT > t ? F.slow : 0) | (o.bindT > t ? F.bind : 0) | (o.burnT > t ? F.burn : 0) | (o.poisonT > t ? F.poison : 0)]);
    const b: BRow[] = this.projs.map(q => [q.id, q.kind, r2(q.x), r2(q.z), r2(q.vx), r2(q.vz)]);
    this.io.to(this.id).volatile.emit('s', { t: r2(t), p, e, b });
  }
}
