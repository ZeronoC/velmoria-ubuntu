import { io, type Socket } from 'socket.io-client';
import type { Ack } from '../shared/protocol.ts';
import { emit, S, setToken } from './store.ts';

export async function api<T>(path: string, body?: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined); }
  catch { throw new Error('Server tidak terjangkau. Periksa koneksi internetmu.'); }
  const d = await r.json().catch(() => ({ err: 'Server sedang bermasalah. Coba lagi.' }));
  if (!r.ok) throw new Error(d.err);
  return d as T;
}

let sock: Socket | null = null;
export const send = (ev: string, d?: unknown) => { sock?.connected && sock.emit(ev, d); };
export const sendFast = (ev: string, d: unknown) => { sock?.connected && sock.volatile.emit(ev, d); };
/** Permintaan berbalas; melempar pesan yang siap ditampilkan. */
export function ask<T = object>(ev: string, d?: unknown): Promise<T> {
  return new Promise((ok, no) => {
    if (!sock?.connected) return no(new Error('Koneksi terputus. Tunggu sebentar.'));
    sock.timeout(8000).emit(ev, d ?? {}, (e: Error | null, r: Ack<object>) => { if (e) no(new Error('Server tidak menjawab. Coba lagi.')); else if (r.ok) ok(r as T); else no(new Error(r.err)); });
  });
}

const EVENTS = ['profile', 'party', 'world', 'warga', 's', 'ev', 'cds', 'fail', 'toast', 'unlock', 'title', 'tutdone', 'result', 'pos', 'jumlah', 'kartu', 'kartu:hapus', 'tunggu', 'tunggu:hapus', 'chat', 'teman'];
export function connect(): Promise<void> {
  sock?.disconnect();
  return new Promise((ok, no) => {
    const s = (sock = io({ auth: { token: S.token }, transports: ['websocket', 'polling'], reconnectionDelay: 500, reconnectionDelayMax: 3000 }));
    let first = true;
    s.on('welcome', d => {
      Object.assign(S, { p: d.profile, party: d.party, cup: d.cup, jumlah: d.jumlah, teman: new Set(d.teman) }); emit('cds', d.cds); emit('welcome', d); emit('world', d.world); emit('net', 'on');
      if (first) { first = false; ok(); }
    });
    for (const e of EVENTS) s.on(e, d => emit(e, d));
    s.on('connect_error', e => { if (e.message === 'sesi') { s.disconnect(); setToken(null); if (first) no(new Error('sesi')); else emit('net', 'sesi'); } });
    s.on('replaced', () => { s.disconnect(); emit('net', 'ganti'); });
    s.on('disconnect', r => { if (r !== 'io client disconnect' && r !== 'io server disconnect') emit('net', 'off'); });
  });
}
export function disconnect() { sock?.disconnect(); sock = null; }
setInterval(() => { if (!sock?.connected) return; const t = performance.now(); sock.volatile.emit('lat', () => { const d = performance.now() - t; S.ping = Math.round(S.ping ? S.ping * 0.6 + d * 0.4 : d); emit('ping'); }); }, 2000);
