import type { Socket } from 'socket.io';
import { armorDef, wandMag, type HouseId } from '../shared/data.ts';
import { DAILIES, QUESTS, questGoal } from '../shared/quests.ts';
import { MAX_LEVEL, maxHpAt, xpNeed, type ItemId, type SpellId } from '../shared/spells.ts';
import { MAPS, type MapId } from '../shared/maps.ts';
import type { MemberDTO, Profile, SiapaDTO, TempatDTO } from '../shared/protocol.ts';
import { addCup, freshDaily, saveProfile, temanDari, today } from './db.ts';
import type { Party } from './party.ts';
import type { World } from './world.ts';

/** x, z, dan arah hadap (boleh kosong). */
export type Titik = [number, number, number?];

export interface PState {
  x: number; z: number; yaw: number; moving: boolean; hp: number; maxHp: number; mp: number; def: number; mag: number;
  shield: number; shieldT: number; inv: number; wardT: number; down: boolean; rev: number; team: number;
  cds: Partial<Record<SpellId, number>>; slowT: number; bindT: number; burnT: number; burnD: number; poisonT: number; poisonD: number;
  dash: number; lastMv: number; streak: number; streakPts: number; hurtT: number;
}

export class Player {
  id: string;
  p: Profile;
  sock: Socket | null = null;
  party!: Party;
  world!: World;
  s!: PState;
  offAt = 0;
  dirty = false;
  /** Duduk di tribun: ada di tempat itu tanpa badan. */
  menonton = false;
  /** Tempat & titik terakhir di dunia bersama, untuk pulang dari ekspedisi atau duel. */
  balik: { w: World; at: Titik } | null = null;
  /** Orang yang undangannya sudah diterima tetapi masih bertarung; dipindahkan begitu ia selesai. */
  tunggu: Player | null = null;
  /** Susunan tim duel terakhir, untuk tanding ulang. */
  duelTadi: Player[][] | null = null;
  teman = new Set<string>();
  bisu = new Set<string>();
  /** Beberapa pesan terakhir dan siapa yang membacanya (null = semua orang), disertakan kalau dilaporkan. */
  ucap: { teks: string; siapa: Set<string> | null }[] = [];
  private simpanPada = 0;
  private gestur = '';
  /** Selama masih memuat map (sampai waktu ini) pemain tidak bisa diserang. */
  loadTill = 0;
  get loading() { return !!this.sock && this.loadTill > Date.now(); }

  constructor(p: Profile) { this.id = p.id; this.p = p; this.bisu = new Set(p.sosial.bisu.map(b => b.id)); this.teman = new Set(temanDari(p.id)); }
  get name() { return this.p.name; }
  /** Sedang ekspedisi atau duel yang belum selesai. */
  get tarung() { return this.world.mode !== 'hub' && !this.world.over && !this.menonton; }

  send(ev: string, data?: unknown) { this.sock?.emit(ev, data); }
  toast(teks: string, jenis: 'info' | 'baik' | 'buruk' = 'info') { this.send('toast', { teks, jenis }); }
  /** Kirim profil terbaru sekali per tick & tandai untuk disimpan. */
  touch() { this.dirty = true; }
  /** Nama, rupa, level, atau statusnya berubah: beri tahu tim dan orang di tempat yang sama. */
  segar() { this.party.dirty = true; if (!this.menonton) this.world?.ubah.add(this); }

  member(): MemberDTO {
    const { id, name, house, level, title, look, equip } = this.p;
    return { id, name, house, level, title, look, equip, online: !!this.sock, team: this.s?.team ?? 0 };
  }

  siapa(): SiapaDTO { const { id, name, house, level } = this.p; return { id, name, house, level }; }
  tempat(): TempatDTO { const w = this.world; return { map: w.map, mode: w.mode, rumah: w.rumah, salinan: w.salinan, usai: w.over, tonton: this.menonton }; }

  spawn(map: MapId, i: number, pvp: boolean, at: Titik | null = null) {
    const m = MAPS[map];
    const [x, z] = at ?? m.spawns[i % m.spawns.length];
    const maxHp = pvp ? 160 : maxHpAt(this.p.level);
    this.s = {
      x, z, yaw: at?.[2] ?? (pvp && z < 0 ? 0 : m.yaw), moving: false, hp: maxHp, maxHp, mp: 100,
      def: pvp ? 25 : armorDef(this.p.equip.pakaian), mag: pvp ? 30 : wandMag(this.p.equip.tongkat),
      shield: 0, shieldT: 0, inv: 0, wardT: 0, down: false, rev: 0, team: pvp ? i % 2 : 0, cds: {},
      slowT: 0, bindT: 0, burnT: 0, burnD: 0, poisonT: 0, poisonD: 0, dash: 0, lastMv: Date.now(), streak: 0, streakPts: 0, hurtT: 0,
    };
  }

  daily() { if (this.p.daily.day !== today()) this.p.daily = freshDaily(); return this.p.daily; }

  bumpDaily(id: 'perfect' | 'coop' | 'duel') {
    const d = this.daily(), def = DAILIES.find(x => x.id === id)!;
    d[id]++;
    if (d[id] >= def.n && !d.claimed.includes(id)) {
      d.claimed.push(id); this.p.ink += def.ink; this.addPoints(5);
      this.toast(`Misi harian selesai: ${def.teks}. +${def.ink} Astral Ink`, 'baik');
    }
    this.touch();
  }

  addPoints(n: number) {
    if (!this.p.house || n <= 0) return;
    if (this.p.guest) this.p.pending += n; else addCup(this.p.house, n);
    this.touch();
  }

  addXp(n: number): number | null {
    const before = this.p.level;
    this.p.xp += n;
    while (this.p.level < MAX_LEVEL && this.p.xp >= xpNeed(this.p.level)) { this.p.xp -= xpNeed(this.p.level); this.p.level++; }
    if (this.p.level === MAX_LEVEL) this.p.xp = 0;
    this.touch();
    if (this.p.level === before) return null;
    this.segar(); return this.p.level;
  }

  addItem(id: ItemId, n = 1) {
    this.p.items[id] = (this.p.items[id] ?? 0) + n;
    if (!this.p.slots.includes(id)) { const f = this.p.slots.indexOf(null); if (f >= 0) this.p.slots[f] = id; }
    this.touch();
  }

  unlock(s: SpellId): boolean {
    if (this.p.spells.includes(s)) return false;
    this.p.spells.push(s); this.touch();
    this.send('unlock', s);
    return true;
  }

  title(id: string) {
    if (this.p.titles.includes(id)) return;
    this.p.titles.push(id); this.p.title = id; this.touch(); this.segar();
    this.send('title', id);
  }

  setHouse(h: HouseId) {
    this.p.house = h;
    if (this.p.tut === 0) this.p.tut = 1;
    this.touch(); this.segar();
  }

  /** Kemajuan quest mentor yang sedang aktif. Mengembalikan mantra yang baru terbuka. */
  quest(tipe: 'kill' | 'boss' | 'perfect', tier: number): SpellId | null {
    let won: SpellId | null = null;
    for (const q of QUESTS) {
      const st = this.p.quests[q.id];
      if (!st || st.done || q.tier !== tier) continue;
      const g = questGoal(q, this.p.house);
      if (g.tipe !== tipe) continue;
      st.n = Math.min(g.n, st.n + 1);
      if (st.n >= g.n) {
        st.done = true; this.p.ink += 40; this.addPoints(15);
        this.toast(`Quest "${q.judul}" selesai! +40 Astral Ink`, 'baik');
        this.unlock(q.spell); won = q.spell;
      }
      this.touch();
    }
    return won;
  }

  /** Dipanggil tiap tick. Rekaman gestur (bagian terbesar profil) hanya dikirim kalau berubah, dan simpan ke disk paling sering tiap 2 detik. */
  flush() {
    const now = Date.now();
    if (this.dirty) {
      this.dirty = false; this.simpanPada ||= now + 2000;
      const g = JSON.stringify(this.p.gestures), sama = g === this.gestur; this.gestur = g;
      this.send('profile', sama ? { ...this.p, gestures: undefined } : this.p);
    }
    if (this.simpanPada && now >= this.simpanPada && this.sock) { this.simpanPada = 0; saveProfile(this.p); }
  }
  /** Profil lengkap baru saja terkirim lewat "welcome". */
  terkirim() { this.gestur = JSON.stringify(this.p.gestures); }
}
