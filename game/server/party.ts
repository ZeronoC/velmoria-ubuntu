import type { Server } from 'socket.io';
import { EXPEDITIONS, isHub, type MapId } from '../shared/maps.ts';
import type { Mode, PartyDTO } from '../shared/protocol.ts';
import type { Player } from './player.ts';
import { World } from './world.ts';

export const parties = new Set<Party>();
export const codes = new Map<string, Party>();
let seq = 0;

export class Party {
  id = 'party' + ++seq;
  code: string | null = null;
  host: Player;
  members: Player[] = [];
  locked = false;
  dirty = false;
  kicked = new Set<string>();
  world: World;
  io: Server;

  constructor(io: Server, host: Player, map: MapId) {
    this.io = io; this.host = host;
    this.members = [host]; host.party = this;
    host.sock?.join(this.id);
    this.world = new World(this, map, 'hub');
    parties.add(this);
    this.world.placeAll();
  }

  emit(ev: string, d: unknown) { this.io.to(this.id).emit(ev, d); }
  dto(): PartyDTO { return { code: this.code, host: this.host.id, locked: this.locked, members: this.members.map(m => m.member()) }; }

  open(): string {
    if (this.code) return this.code;
    if (codes.size >= 8000) throw new Error('Semua room sedang penuh. Coba lagi sebentar.');
    let c: string;
    do c = String(1000 + Math.floor(Math.random() * 9000)); while (codes.has(c));
    this.code = c; codes.set(c, this); this.dirty = true;
    return c;
  }

  add(pl: Player) {
    this.members.push(pl); pl.party = this;
    pl.sock?.join(this.id);
    pl.spawn(this.world.map, this.members.length - 1, this.world.mode === 'pvp');
    pl.send('party', this.dto());
    pl.loadTill = Date.now() + 15_000;
    pl.send('world', this.world.dto(pl));
    this.dirty = true;
  }

  remove(pl: Player) {
    this.members = this.members.filter(m => m !== pl);
    pl.sock?.leave(this.id);
    if (!this.members.length) { this.close(); return; }
    if (this.host === pl) {
      this.host = this.members.find(m => m.sock) ?? this.members[0];
      this.host.toast('Kamu sekarang menjadi host room.');
    }
    this.world.onLeave(pl);
    this.dirty = true;
  }

  close() { parties.delete(this); if (this.code) codes.delete(this.code); }

  travel(map: MapId, mode: Mode) {
    this.world = new World(this, map, mode);
    for (const m of this.members) m.loadTill = Date.now() + 15_000;
    this.world.placeAll();
    this.dirty = true;
  }

  canTravel(pl: Player, map: MapId): string | null {
    if (pl !== this.host) return 'Hanya host yang bisa memindahkan tim.';
    if (map === '05_arena_duel') {
      const on = this.members.filter(m => m.sock).length;
      return on === 2 || on === 4 ? null : 'Duel butuh tepat 2 atau 4 pemain di room.';
    }
    if (!isHub(map)) {
      if (!this.code && pl.p.tut < 4) return 'Selesaikan latihan pertama di Aula Besar dulu.';
      const i = EXPEDITIONS.indexOf(map);
      if (i > pl.p.cleared) return 'Taklukkan boss tingkat sebelumnya untuk membuka map ini.';
    }
    return null;
  }

  step(dt: number) {
    // Gelombang & ronde baru berjalan setelah semua orang selesai memuat map.
    if (this.world.mode !== 'hub' && this.world.t === 0 && this.members.some(m => m.loading)) this.world.broadcast(); else this.world.step(dt);
    if (this.dirty) { this.dirty = false; this.emit('party', this.dto()); }
    for (const m of this.members) m.flush();
  }
}
