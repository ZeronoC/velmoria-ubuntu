/** Laporan dari pemain (tombol "Laporkan" di dalam game), terbaru di atas. Pakai: velmoria laporan [jumlah] */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const berkas = path.join(process.env.VELMORIA_DATA ?? path.join(import.meta.dirname, '..', 'data'), 'velmoria.db'), n = Math.min(500, Number(process.argv[2]) || 20);
if (!existsSync(berkas)) { console.log('Belum ada data pemain.'); process.exit(0); }
const db = new DatabaseSync(berkas, { readOnly: true });
let baris = [];
try { baris = db.prepare('SELECT * FROM reports ORDER BY id DESC LIMIT ?').all(n); } catch { /* tabelnya dibuat saat server versi ini pertama kali berjalan */ }
if (!baris.length) console.log('Tidak ada laporan.');
for (const r of baris) {
  console.log(`\n#${r.id}  ${new Date(r.dibuat).toLocaleString('id-ID')}\n  Dilaporkan : ${r.terlapor_nama}  (${r.terlapor})\n  Oleh       : ${r.pelapor_nama}\n  Alasan     : ${r.alasan}`);
  const chat = JSON.parse(r.chat_json); if (chat.length) console.log('  Pesan terakhirnya:\n' + chat.map(c => '    ' + c.replace(':', ' > ')).join('\n'));
}
