import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { DEFAULT_EQUIP, DEFAULT_LOOK, DEFAULT_OWNED, HOUSE_IDS, type HouseId } from '../shared/data.ts';
import { LUMEN_TEMPLATE } from '../shared/gesture.ts';
import type { CupDTO, Profile, SiapaDTO } from '../shared/protocol.ts';

export const GUEST_TTL = 5 * 60_000;
const DAY = 86_400_000;

const dir = process.env.VELMORIA_DATA ?? path.join(import.meta.dirname, '..', 'data');
const mem = dir === ':memory:';
if (!mem) mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(mem ? ':memory:' : path.join(dir, 'velmoria.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY, username TEXT UNIQUE COLLATE NOCASE, password_hash TEXT, recovery_hash TEXT,
    is_guest INTEGER NOT NULL, guest_expires_at INTEGER, house_id TEXT, level INTEGER, xp INTEGER,
    astral_ink INTEGER, pending_house_points INTEGER, data_json TEXT NOT NULL, created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS house_cup_weekly (
    week_key TEXT, house_id TEXT, total_points INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (week_key, house_id)
  );
  CREATE TABLE IF NOT EXISTS friends (
    a TEXT NOT NULL, b TEXT NOT NULL, jadi INTEGER NOT NULL DEFAULT 0, dibuat INTEGER NOT NULL, PRIMARY KEY (a, b)
  );
  CREATE INDEX IF NOT EXISTS friends_b ON friends (b);
  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY, dibuat INTEGER NOT NULL, pelapor TEXT NOT NULL, pelapor_nama TEXT NOT NULL,
    terlapor TEXT NOT NULL, terlapor_nama TEXT NOT NULL, alasan TEXT NOT NULL, chat_json TEXT NOT NULL
  );
`);

function secret(): string {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (mem) return randomBytes(32).toString('hex');
  const f = path.join(dir, 'jwt.secret');
  if (!existsSync(f)) writeFileSync(f, randomBytes(32).toString('hex'), { mode: 0o600 });
  return readFileSync(f, 'utf8');
}
const SECRET = secret();
export const signToken = (id: string) => jwt.sign({ id }, SECRET, { expiresIn: '60d' });
export function readToken(t: unknown): string | null {
  try { return (jwt.verify(String(t), SECRET) as { id: string }).id; } catch { return null; }
}

export const today = () => new Date().toISOString().slice(0, 10);
export const freshDaily = (): Profile['daily'] => ({ day: today(), perfect: 0, coop: 0, duel: 0, claimed: [], duelPts: 0 });

function newProfile(id: string, name: string): Profile {
  return {
    id, name, guest: true, username: null, house: null, look: { ...DEFAULT_LOOK }, equip: { ...DEFAULT_EQUIP }, owned: [...DEFAULT_OWNED],
    spells: ['lumen_bolt'], gestures: { lumen_bolt: LUMEN_TEMPLATE }, mastery: {},
    items: { crimson_elixir: 2, aether_draught: 1 }, slots: ['crimson_elixir', 'aether_draught', null],
    quests: {}, cleared: 0, tut: 0, titles: ['murid_baru'], title: 'murid_baru',
    stats: { perfect: 0, revive: 0, duelWin: 0, boss: 0 }, daily: freshDaily(),
    level: 1, xp: 0, ink: 40, pending: 0, houseMoves: 0, sosial: { undang: 'semua', bisu: [] },
  };
}

const qGet = db.prepare('SELECT * FROM accounts WHERE id = ?');
const qByName = db.prepare('SELECT * FROM accounts WHERE username = ?');
const qPut = db.prepare(`INSERT INTO accounts (id, username, is_guest, guest_expires_at, house_id, level, xp, astral_ink, pending_house_points, data_json, created_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET username=excluded.username, is_guest=excluded.is_guest, guest_expires_at=excluded.guest_expires_at,
  house_id=excluded.house_id, level=excluded.level, xp=excluded.xp, astral_ink=excluded.astral_ink, pending_house_points=excluded.pending_house_points, data_json=excluded.data_json`);
const qCreds = db.prepare('UPDATE accounts SET password_hash = ?, recovery_hash = ? WHERE id = ?');
const qPurge = db.prepare('DELETE FROM accounts WHERE is_guest = 1 AND guest_expires_at < ?');

type Row = { id: string; password_hash: string | null; recovery_hash: string | null; is_guest: number; guest_expires_at: number | null; data_json: string };

/** expiresAt hanya untuk tamu: null = sedang bermain (diperpanjang selama tersambung). */
export function saveProfile(p: Profile, expiresAt: number | null = null) {
  qPut.run(p.id, p.username, p.guest ? 1 : 0, p.guest ? (expiresAt ?? Date.now() + DAY) : null, p.house, p.level, p.xp, p.ink, p.pending, JSON.stringify(p), Date.now());
}
export function loadProfile(id: string): Profile | null {
  const r = qGet.get(id) as Row | undefined;
  if (!r) return null;
  if (r.is_guest && (r.guest_expires_at ?? 0) < Date.now()) return null;
  const p = JSON.parse(r.data_json) as Profile;
  p.sosial ??= { undang: 'semua', bisu: [] }; // akun yang dibuat sebelum ada dunia bersama
  return p;
}
export function createGuest(name: string): Profile {
  const p = newProfile(randomUUID(), name);
  saveProfile(p, Date.now() + GUEST_TTL);
  return p;
}
export const purgeGuests = () => qPurge.run(Date.now());

export const usernameTaken = (u: string) => !!qByName.get(u);
export async function setCredentials(p: Profile, username: string, password: string): Promise<string> {
  const recovery = randomBytes(5).toString('hex').toUpperCase().replace(/(.{5})/, '$1-');
  const [ph, rh] = await Promise.all([bcrypt.hash(password, 10), bcrypt.hash(recovery, 10)]);
  if (usernameTaken(username)) throw new Error('Nama akun itu sudah dipakai.');
  p.guest = false; p.username = username;
  saveProfile(p);
  qCreds.run(ph, rh, p.id);
  return recovery;
}
// Hash umpan agar waktu respons sama untuk nama akun yang tidak ada.
const DUMMY = bcrypt.hashSync('x', 10);
export async function login(username: string, password: string): Promise<string | null> {
  const r = qByName.get(username) as Row | undefined;
  const ok = await bcrypt.compare(password, r?.password_hash ?? DUMMY);
  return ok && r ? r.id : null;
}
export async function resetPassword(username: string, code: string, password: string): Promise<string | null> {
  const r = qByName.get(username) as Row | undefined;
  const ok = await bcrypt.compare(code.trim().toUpperCase(), r?.recovery_hash ?? DUMMY);
  if (!ok || !r) return null;
  qCreds.run(await bcrypt.hash(password, 10), r.recovery_hash, r.id);
  return r.id;
}

// ---------- Piala Asrama mingguan (Senin 00:00 UTC) ----------
export function weekKey(t = Date.now()): string {
  const d = new Date(t);
  const day = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10);
}
export const weekEnd = () => Date.parse(weekKey() + 'T00:00:00Z') + 7 * DAY;
const qCupAdd = db.prepare('INSERT INTO house_cup_weekly VALUES (?,?,?) ON CONFLICT(week_key, house_id) DO UPDATE SET total_points = total_points + excluded.total_points');
const qCup = db.prepare('SELECT house_id, total_points FROM house_cup_weekly WHERE week_key = ?');
export const addCup = (h: HouseId, n: number) => { if (n > 0) qCupAdd.run(weekKey(), h, n); };
function cupOf(week: string): Record<HouseId, number> {
  const out = Object.fromEntries(HOUSE_IDS.map(h => [h, 0])) as Record<HouseId, number>;
  for (const r of qCup.all(week) as { house_id: HouseId; total_points: number }[]) out[r.house_id] = r.total_points;
  return out;
}
export function cup(): CupDTO {
  const last = cupOf(weekKey(Date.now() - 7 * DAY));
  const top = HOUSE_IDS.reduce((a, b) => (last[b] > last[a] ? b : a));
  return { week: weekKey(), endsAt: weekEnd(), points: cupOf(weekKey()), lastWinner: last[top] > 0 ? top : null };
}

// ---------- Pertemanan & laporan ----------
/** Satu baris per pasangan: a yang meminta, b yang diminta, jadi = 1 kalau sudah diterima. */
export const TEMAN_MAKS = 100;
const qTeman = db.prepare('SELECT b AS id FROM friends WHERE a = ? AND jadi = 1 UNION SELECT a AS id FROM friends WHERE b = ? AND jadi = 1');
const qMinta = db.prepare('SELECT a AS id FROM friends WHERE b = ? AND jadi = 0 ORDER BY dibuat DESC LIMIT 50');
const qPasang = db.prepare('SELECT a, b, jadi FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)');
const qMintaBaru = db.prepare('INSERT OR IGNORE INTO friends (a, b, jadi, dibuat) VALUES (?,?,0,?)');
const qJadi = db.prepare('UPDATE friends SET jadi = 1 WHERE a = ? AND b = ?');
const qPutus = db.prepare('DELETE FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)');
const qSiapa = db.prepare("SELECT id, json_extract(data_json, '$.name') AS name, house_id AS house, level FROM accounts WHERE id = ?");
const ids = (r: unknown) => (r as { id: string }[]).map(x => x.id);
export const temanDari = (id: string) => ids(qTeman.all(id, id));
export const permintaan = (id: string) => ids(qMinta.all(id));
export const siapaIni = (id: string) => { const r = qSiapa.get(id) as unknown as SiapaDTO | undefined; return r ? { id: r.id, name: r.name, house: r.house, level: r.level } : null; };
export function mintaTeman(a: string, b: string): 'jadi' | 'sudah' | 'menunggu' | 'terkirim' {
  const r = qPasang.get(a, b, b, a) as { a: string; jadi: number } | undefined;
  if (r?.jadi) return 'sudah';
  if (r?.a === a) return 'menunggu';
  if (r) { qJadi.run(b, a); return 'jadi'; } // keduanya sama-sama meminta
  qMintaBaru.run(a, b, Date.now()); return 'terkirim';
}
export const terimaTeman = (dari: string, untuk: string) => qJadi.run(dari, untuk).changes > 0;
export const putusTeman = (a: string, b: string) => { qPutus.run(a, b, b, a); };

const qLapor = db.prepare('INSERT INTO reports (dibuat, pelapor, pelapor_nama, terlapor, terlapor_nama, alasan, chat_json) VALUES (?,?,?,?,?,?,?)');
export const simpanLaporan = (oleh: SiapaDTO, t: SiapaDTO, alasan: string, chat: string[]) => { qLapor.run(Date.now(), oleh.id, oleh.name, t.id, t.name, alasan, JSON.stringify(chat)); };
