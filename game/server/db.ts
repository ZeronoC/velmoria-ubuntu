import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { DEFAULT_EQUIP, DEFAULT_LOOK, DEFAULT_OWNED, HOUSE_IDS, type HouseId } from '../shared/data.ts';
import { LUMEN_TEMPLATE } from '../shared/gesture.ts';
import type { CupDTO, Profile } from '../shared/protocol.ts';

export const GUEST_TTL = 5 * 60_000;
const DAY = 86_400_000;

const dir = process.env.VELMORIA_DATA ?? path.join(import.meta.dirname, '..', 'data');
const mem = dir === ':memory:';
if (!mem) mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(mem ? ':memory:' : path.join(dir, 'velmoria.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY, username TEXT UNIQUE COLLATE NOCASE, password_hash TEXT, recovery_hash TEXT,
    is_guest INTEGER NOT NULL, guest_expires_at INTEGER, house_id TEXT, level INTEGER, xp INTEGER,
    astral_ink INTEGER, pending_house_points INTEGER, data_json TEXT NOT NULL, created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS house_cup_weekly (
    week_key TEXT, house_id TEXT, total_points INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (week_key, house_id)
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
    level: 1, xp: 0, ink: 40, pending: 0, houseMoves: 0,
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
  return JSON.parse(r.data_json) as Profile;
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
