import type { Server } from 'socket.io';
import type { PartyDTO } from '../shared/protocol.ts';
import type { Player } from './player.ts';

export const parties = new Set<Party>();
export const codes = new Map<string, Party>();
export const TIM_MAKS = 4;
let seq = 0;

/** Tim: siapa bersama siapa. Anggotanya boleh berada di tempat berbeda; tempat adalah urusan world.ts. Setiap pemain selalu punya tim, walau hanya berisi dirinya. */
export class Party {
  id = 'tim' + ++seq;
  /** Kode 4 angka untuk mengundang teman dari luar game. */
  code: string | null = null;
  host: Player;
  members: Player[] = [];
  locked = false;
  dirty = false;
  kicked = new Set<string>();
  io: Server;

  constructor(io: Server, host: Player) {
    this.io = io; this.host = host;
    this.members = [host]; host.party = this;
    host.sock?.join(this.id); this.dirty = true;
    parties.add(this);
  }

  emit(ev: string, d: unknown) { this.io.to(this.id).emit(ev, d); }
  dto(): PartyDTO {
    const w = this.members.find(m => m.world?.mode === 'coop' && !m.world.over)?.world;
    return {
      code: this.code, host: this.host.id, locked: this.locked, members: this.members.map(m => ({ ...m.member(), di: m.tempat() })),
      misi: w ? { map: w.map, susul: w.bisaSusul, ikut: w.members.map(m => m.id) } : null,
    };
  }

  open(): string {
    if (this.code) return this.code;
    if (codes.size >= 8000) throw new Error('Semua kode tim sedang terpakai. Coba lagi sebentar.');
    let c: string;
    do c = String(1000 + Math.floor(Math.random() * 9000)); while (codes.has(c));
    this.code = c; codes.set(c, this); this.dirty = true;
    return c;
  }

  get penuh() { return this.members.length >= TIM_MAKS; }
  /** Pemain meninggalkan tim lamanya dan masuk ke sini. */
  add(pl: Player) {
    pl.party?.remove(pl);
    this.members.push(pl); pl.party = this;
    pl.sock?.join(this.id);
    for (const m of this.members) if (m !== pl) m.toast(`${pl.name} masuk ke tim.`, 'baik');
    this.dirty = true;
  }

  remove(pl: Player) {
    if (!this.members.includes(pl)) return;
    this.members = this.members.filter(m => m !== pl);
    pl.sock?.leave(this.id);
    if (!this.members.length) { this.close(); return; }
    if (this.host === pl) {
      this.host = this.members.find(m => m.sock) ?? this.members[0];
      if (this.members.length > 1) this.host.toast('Kamu sekarang menjadi ketua tim.');
    }
    this.dirty = true;
  }

  close() { parties.delete(this); if (this.code) codes.delete(this.code); }

  step() { if (this.dirty) { this.dirty = false; this.emit('party', this.dto()); } }
}
