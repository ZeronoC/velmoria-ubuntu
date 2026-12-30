/** Pembatas laju: paling banyak `max` kali tiap `ms` untuk satu kunci. */
const hits = new Map<string, { n: number; t: number }>();
export function limited(key: string, max: number, ms: number): boolean {
  const now = Date.now(), h = hits.get(key);
  if (!h || now - h.t > ms) { hits.set(key, { n: 1, t: now }); return false; }
  return ++h.n > max;
}
export function sapuBatas() { const n = Date.now(); for (const [k, h] of hits) if (n - h.t > 600_000) hits.delete(k); }

/** Kata kasar. Yang bisa jadi bagian kata biasa ("memekik", "perekat", "asuransi") hanya dihitung kalau berdiri sendiri. */
const BEBAS = ['anjing', 'bangsat', 'bajingan', 'kontol', 'ngentot', 'entot', 'jancok', 'jancuk', 'goblok', 'tolol', 'pepek', 'jembut', 'ngewe', 'lonte', 'fuck', 'bitch', 'nigger', 'nigga', 'asshole', 'motherf'];
const UTUH = ['memek', 'asu', 'perek', 'shit', 'shitty', 'bullshit', 'cunt', 'dick', 'pussy', 'whore', 'slut'];
const MIRIP: Record<string, string> = { a: 'a4@', e: 'e3', i: 'i1!', o: 'o0', s: 's5$', t: 't7', g: 'g9' };
const huruf = (c: string) => `[${MIRIP[c] ?? c}]`;
/** "k0nt0l", "koontol", dan ejaan berjarak "k o n t o l" ikut tertangkap. */
const rapat = (w: string) => [...w].map(c => huruf(c) + '+').join(''), renggang = (w: string) => [...w].map(huruf).join('[\\s._*-]{1,2}');
const TEPI = ['(?<![\\p{L}\\p{N}])', '(?![\\p{L}\\p{N}])'];
const KASAR = new RegExp([...BEBAS.map(rapat), ...UTUH.map(w => TEPI[0] + rapat(w) + TEPI[1]), ...[...BEBAS, ...UTUH.filter(w => w.length > 3)].map(w => TEPI[0] + renggang(w) + TEPI[1])].join('|'), 'giu');
export const kasar = (s: string) => s.search(KASAR) >= 0;
export const sensor = (s: string) => s.replace(KASAR, k => '*'.repeat(k.length));

export function cleanName(raw: unknown): string | null {
  const s = String(raw ?? '').replace(/\s+/g, ' ').trim();
  return /^[\p{L}\p{N} _.'-]{3,16}$/u.test(s) && !kasar(s) ? s : null;
}
