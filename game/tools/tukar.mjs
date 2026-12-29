/** Langkah terakhir "npm run build": hasil baru (dist-baru) menggantikan dist. Build yang gagal tidak pernah sampai ke sini, jadi hasil lama tetap utuh. */
import { existsSync, renameSync, rmSync } from 'node:fs';
import path from 'node:path';

const [dist, baru, lama] = ['dist', 'dist-baru', 'dist-lama'].map(n => path.join(import.meta.dirname, '..', n));
const hapus = d => rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
if (!existsSync(path.join(baru, 'index.html'))) { console.error('Hasil build tidak lengkap, dist lama tetap dipakai.'); process.exit(1); }
if (existsSync(dist)) { hapus(lama); renameSync(dist, lama); }
try { renameSync(baru, dist); } catch (e) { if (existsSync(lama)) renameSync(lama, dist); throw e; }
hapus(lama);
