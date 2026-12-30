/**
 * Menjalankan server di latar belakang. Dipanggil oleh velmoria.bat (Windows) dan velmoria.sh (Linux):
 *   node tools/layanan.mjs start | stop | restart | status | log | build | siap | buka | pasang | copot | paket
 * "penjaga" adalah proses pengawas yang menghidupkan server lagi bila mati; dijalankan otomatis, bukan dengan tangan.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const GAME = path.join(import.meta.dirname, '..'), AKAR = path.join(GAME, '..'), WIN = process.platform === 'win32', TUGAS = 'Velmoria';
if (existsSync(path.join(GAME, '.env'))) process.loadEnvFile(path.join(GAME, '.env'));
const PORT = Number(process.env.PORT ?? 3000), DATA = process.env.VELMORIA_DATA ?? path.join(GAME, 'data'), LOG = path.join(DATA, 'server.log'), HENTI = path.join(DATA, 'berhenti'), DIST = path.join(GAME, 'dist', 'index.html');
const tidur = ms => new Promise(r => setTimeout(r, ms)), jam = () => new Date().toLocaleString('sv-SE');
const gagal = pesan => { console.error(pesan); process.exit(1); };

/** Server Velmoria yang sedang menjawab di port ini, atau null. */
async function sehat() {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/api/sehat`, { signal: AbortSignal.timeout(2500) }), d = await r.json(); return d.game === 'velmoria' ? d : null; } catch { return null; }
}
async function alamat() {
  console.log(`  Di komputer ini       : http://localhost:${PORT}`);
  try { const { url } = await (await fetch(`http://127.0.0.1:${PORT}/api/alamat`)).json(); if (url) console.log(`  HP di Wi-Fi yang sama : ${url}`); } catch { /* server baru saja berhenti */ }
}
const npm = perintah => spawnSync(`npm ${perintah}`, { cwd: GAME, shell: true, stdio: 'inherit' }).status === 0;
const tugasAda = () => WIN && spawnSync('schtasks', ['/query', '/tn', TUGAS], { stdio: 'ignore', windowsHide: true }).status === 0;
const akhirLog = n => (existsSync(LOG) ? readFileSync(LOG, 'utf8').trimEnd().split('\n').slice(-n).join('\n') : '(belum ada catatan)');

/** Pastikan pustaka dan hasil build siap. Pustaka dipasang ulang bila berasal dari sistem operasi lain atau daftarnya berubah. */
function siap() {
  if (Number(process.versions.node.split('.')[0]) < 24) gagal(`Node.js ${process.version} terlalu lama. Game ini butuh versi 24 atau lebih baru.`);
  const cap = path.join(GAME, 'node_modules', '.velmoria'), ini = `${process.platform}-${process.arch}-${createHash('sha1').update(readFileSync(path.join(GAME, 'package-lock.json'), 'utf8').replaceAll('\r', '')).digest('hex').slice(0, 12)}`, isi = existsSync(cap) ? readFileSync(cap, 'utf8') : existsSync(path.join(GAME, 'node_modules')) && WIN ? ini : '';
  if (isi !== ini) { console.log('Memasang pustaka (butuh internet)...'); if (!npm('ci --no-fund --no-audit')) gagal('Gagal memasang pustaka. Periksa sambungan internet, lalu coba lagi.'); }
  writeFileSync(cap, ini);
  if (!existsSync(DIST)) build();
}
function build() { console.log('Menyusun game...'); if (!npm('run build')) gagal(`Gagal menyusun game. Rinciannya ada di atas.${existsSync(DIST) ? ' Hasil build sebelumnya tetap dipakai.' : ''}`); }

async function start() {
  if (await sehat()) { console.log('Velmoria sudah berjalan di latar belakang.'); return alamat(); }
  siap(); mkdirSync(DATA, { recursive: true }); rmSync(HENTI, { force: true });
  if (!(tugasAda() && spawnSync('schtasks', ['/run', '/tn', TUGAS], { stdio: 'ignore', windowsHide: true }).status === 0)) spawn(process.execPath, [import.meta.filename, 'penjaga'], { cwd: GAME, detached: true, stdio: 'ignore', windowsHide: true }).unref();
  for (let i = 0; i < 50; i++) { await tidur(500); if (await sehat()) { console.log('Velmoria berjalan di latar belakang. Jendela ini boleh ditutup.'); return alamat(); } }
  gagal(`Server belum menjawab. Catatan terakhir:\n${akhirLog(12)}`);
}
async function stop() {
  const hidup = await sehat(); mkdirSync(DATA, { recursive: true }); writeFileSync(HENTI, '');
  for (let i = 0; i < (hidup ? 48 : 8) && existsSync(HENTI); i++) await tidur(250);
  if (!existsSync(HENTI)) { console.log('Velmoria dihentikan. Progres pemain tersimpan.'); return; }
  rmSync(HENTI, { force: true });
  if (await sehat()) gagal('Server ini dijalankan langsung dari sebuah jendela terminal. Hentikan dengan Ctrl+C di jendela itu.');
  console.log('Velmoria memang tidak sedang berjalan.');
}
async function status() {
  const d = await sehat(), m = d ? Math.floor(d.detik / 60) : 0;
  console.log(d ? `Velmoria: BERJALAN, ${d.pemain} pemain online, sudah ${Math.floor(m / 60)} jam ${m % 60} menit.` : 'Velmoria: BERHENTI.'); if (d) await alamat();
  if (WIN) console.log(`  Nyala otomatis        : ${tugasAda() ? 'terpasang' : 'belum terpasang (velmoria.bat pasang)'}`);
}

// ---------- Pengawas ----------
async function penjaga() {
  mkdirSync(DATA, { recursive: true }); rmSync(HENTI, { force: true });
  let anak = null, henti = false, jeda = 2000; const minta = () => { if (henti) return; henti = true; if (anak?.connected) anak.send('berhenti'); setTimeout(() => anak?.kill('SIGKILL'), 8000).unref(); };
  setInterval(() => { if (existsSync(HENTI)) minta(); }, 400).unref(); process.on('SIGTERM', minta); process.on('SIGINT', minta);
  while (!henti) {
    if (existsSync(LOG) && statSync(LOG).size > 5e6) renameSync(LOG, LOG + '.lama');
    const f = openSync(LOG, 'a'), mulai = Date.now(); writeFileSync(f, `\n[${jam()}] Menyalakan server\n`);
    const kode = await new Promise(r => { anak = spawn(process.execPath, ['server/index.ts'], { cwd: GAME, env: process.env, stdio: ['ignore', f, f, 'ipc'], windowsHide: true }); anak.on('error', e => { writeFileSync(f, String(e) + '\n'); r(1); }); anak.on('exit', c => r(c ?? 1)); }); anak = null;
    writeFileSync(f, `[${jam()}] Server mati (kode ${kode})\n`); closeSync(f); if (henti) break;
    if (kode === 98 && await sehat()) return; // sudah ada server Velmoria lain
    jeda = Date.now() - mulai > 60_000 ? 2000 : Math.min(60_000, jeda * 2); for (let t = 0; t < jeda && !henti; t += 400) await tidur(400);
  }
  rmSync(HENTI, { force: true });
}

// ---------- Nyala otomatis di Windows ----------
/** Jalankan tools/tugas.ps1 dengan hak administrator (muncul jendela persetujuan Windows). */
function admin(aksi) {
  const hasil = path.join(DATA, 'tugas.log'), q = s => `"${s}"`, ps = s => `'${s.replaceAll("'", "''")}'`; mkdirSync(DATA, { recursive: true }); rmSync(hasil, { force: true });
  const arg = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', q(path.join(import.meta.dirname, 'tugas.ps1')), aksi, '-Tugas', TUGAS, '-Node', q(process.execPath), '-Game', q(path.resolve(GAME)), '-Pengguna', q(`${process.env.USERDOMAIN}\\${process.env.USERNAME}`), '-Hasil', q(hasil)].join(' ');
  const r = spawnSync('powershell', ['-NoProfile', '-Command', `try { $p = Start-Process powershell -Verb RunAs -Wait -PassThru -WindowStyle Hidden -ArgumentList ${ps(arg)}; exit $p.ExitCode } catch { exit 223 }`], { stdio: 'ignore', windowsHide: true });
  if (r.status === 223) gagal('Dibatalkan: persetujuan administrator tidak diberikan. Tidak ada yang diubah.');
  if (r.status !== 0) gagal('Gagal. ' + (existsSync(hasil) ? readFileSync(hasil, 'utf8').trim() : `Kode ${r.status}.`));
}
async function pasang() {
  if (!WIN) gagal('Di Linux pakai: bash velmoria.sh pasang');
  siap(); if (await sehat()) await stop();
  console.log('Windows akan meminta persetujuan administrator. Klik Yes.'); admin('pasang');
  console.log('Terpasang: Velmoria menyala sendiri setiap komputer dihidupkan, bahkan sebelum login.'); await start();
}
async function copot() {
  if (!WIN) gagal('Di Linux pakai: bash velmoria.sh copot');
  if (!tugasAda()) { console.log('Nyala otomatis memang belum terpasang.'); return; }
  await stop(); console.log('Windows akan meminta persetujuan administrator. Klik Yes.'); admin('copot'); console.log('Nyala otomatis dicopot. Akun dan progres pemain tidak dihapus.');
}

/** Satu berkas untuk dipindahkan ke Ubuntu: kode, hasil build, dan data konsep yang dibaca server. Tanpa akun pemain dan tanpa .env. */
function paket() {
  siap(); const keluar = path.join(AKAR, 'velmoria-ubuntu.tar.gz'), tar = WIN ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
  const r = spawnSync(tar, ['-czf', keluar, '--exclude=game/node_modules', '--exclude=game/data', '--exclude=game/dist-baru', '--exclude=game/dist-lama', '--exclude=game/.env', 'velmoria.sh', 'PANDUAN.md', 'karakter/data_karakter.json', 'maps/data_maps.json', 'game'], { cwd: AKAR, stdio: 'inherit' });
  if (r.status !== 0) gagal('Gagal membuat paket.'); console.log(`Paket siap: ${path.resolve(keluar)} (${(statSync(keluar).size / 1e6).toFixed(1)} MB)`);
}

const PERINTAH = {
  start, stop, status, penjaga, pasang, copot, paket, siap,
  restart: async () => { if (await sehat()) await stop(); await start(); },
  build: async () => { siap(); build(); if (await sehat()) { await stop(); await start(); } },
  log: () => console.log(akhirLog(40)),
  laporan: () => { spawnSync(process.execPath, [path.join(import.meta.dirname, 'laporan.mjs'), ...process.argv.slice(3)], { stdio: 'inherit', windowsHide: true }); },
  buka: async () => { await start(); if (WIN) spawn('explorer', [`http://localhost:${PORT}`], { detached: true, stdio: 'ignore' }).unref(); },
};
const pilih = PERINTAH[process.argv[2]]; if (!pilih) gagal(`Perintah: ${Object.keys(PERINTAH).filter(k => k !== 'penjaga' && k !== 'siap').join(', ')}`);
await pilih();
