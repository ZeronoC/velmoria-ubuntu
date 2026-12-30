# Akademi Sihir Velmoria (MVP Tahap 1)

Game sihir 3D di browser untuk PC dan HP, dengan dunia yang dipakai bersama. Konsepnya ada di `../PRD.md`, `../DESAIN_GAME.md`, dan `../KONSEP_MULTIPLAYER.md`.

## Bermain

Klik dua kali `MAINKAN.bat` di folder `D:\GameSihir`. Cara menjalankan di latar belakang, nyala otomatis, dan pemasangan di Ubuntu ada di [PANDUAN.md](../PANDUAN.md).

Atau dari terminal di folder ini:

```
npm install
npm run build
npm start
```

Buka http://localhost:3000. Butuh Node.js 24 atau lebih baru.

**Dari HP di Wi-Fi yang sama:** buka alamat `http://192.168.x.x:3000` yang tertulis di `velmoria.bat status`. Bila Windows Firewall bertanya, izinkan untuk jaringan privat. Tombol "Salin tautan" di menu Tim sudah memakai alamat itu.

**Bersama teman di luar rumah:** server harus dipasang di hosting yang mendukung Node.js, WebSocket, HTTPS, dan penyimpanan file tetap (untuk folder `data`). Alamatnya otomatis dipakai di tautan undangan.

## Kontrol

| | PC | HP |
|---|---|---|
| Bergerak | WASD | Analog kiri bawah |
| Menggambar mantra | Tahan klik kiri lalu gambar | Pad kanan bawah |
| Memutar kamera | Klik kanan atau Q/E | Geser area kosong |
| Berinteraksi atau menyapa | F, G untuk menyapa saja | Tombol di tengah bawah |
| Ramuan | 1, 2, 3 | Tombol ramuan |
| Kunci target | Tab (ganti), R (kunci) | Ketuk musuh atau tombol mata |
| Contekan gestur | V | Tombol buku kecil |
| Kodeks, Tas, Tim | C, I, T | Tombol kanan atas |
| Pemain online, chat | O, Enter | Tombol kanan atas |
| Jawab undangan | Y terima, N tolak | Tombol di kartunya |

Cara mengundang, mabar, duel, dan menonton ada di [PANDUAN.md](../PANDUAN.md#bermain-bersama).

Mantra pertama, Lumen Bolt, digambar seperti huruf V. Mantra lain memakai gestur yang direkam sendiri.

## Untuk pengembangan

- `npm run dev` menjalankan server dengan muat ulang otomatis.
- `npm test` menjalankan semua tes, termasuk aturan main bersama, alur jaringan beberapa pemain, dan simulasi keseimbangan tiap map.
- Main bersama di server: `tempat.ts` (tempat bersama dan salinannya), `undangan.ts` (kartu undangan, Siap, duel), `sosial.ts` (chat, teman, bisukan, laporan), `batas.ts` (batas laju dan penyaring kata). Di layar: `src/ui/sosial.ts` dan `src/ui/obrolan.ts`; orang yang jauh digambar ringan oleh `src/render/ringkas.ts`.
- `tools/layanan.mjs` menjalankan dan mengawasi server di latar belakang (dipakai `velmoria.bat` dan `velmoria.sh`), `tools/tugas.ps1` memasang tugas Windows.
- `shared/` berisi angka mantra, musuh, quest, dan map; `server/` simulasi yang menentukan hasil; `src/` tampilan dan kontrol.
- Kaelen Ashford memakai model `.glb` berangka Mixamo (`src/render/model.ts`). Geraknya dari rumus yang sama dengan karakter lain (`src/render/gerak.ts`). Kalau rambut, baju, atau asramanya diganti, yang tampil karakter rakitan.
- Karakter, perlengkapan, dan suasana map dibaca langsung dari `../karakter/data_karakter.json` dan `../maps/data_maps.json`.
- Gambar, ikon, huruf, dan musik dibuat oleh skrip di `tools/`, jadi bisa diubah lalu dibuat ulang:

  | Perintah | Membuat |
  |---|---|
  | `node tools/ikon.mjs` | 86 ikon dan hiasan bingkai (`src/ikon.ts`, `src/hiasan.css`, `public/ikon.svg`) |
  | `node tools/huruf.mjs` | Tiga berkas huruf di `public/huruf/` |
  | `node tools/tekstur.mjs` | Potongan kain dari lembar konsep Anda (`public/tex/`), daftarnya di `tools/potongan.mjs` |
  | `node tools/mini.mjs` | Gambar kecil barang (`public/tex/mini.webp`) |
  | `npm run model` | Menyiapkan karakter `.glb` dari `../karakter/model_3d/` ke `public/model/`: jubah dilepas dari tulang lengan dan diberi tulang sendiri. Berkas asli tidak diubah |
  | `npm run musik` atau `node tools/musik.mjs hutan` | Semua lagu atau satu lagu (`public/musik/`). Perlu ffmpeg. Partiturnya di `tools/musik/lagu.mjs` |

- Sumber dan alasan di balik desainnya ada di [REFERENSI.md](REFERENSI.md).
- Akun dan progres tersimpan di `data/velmoria.db`. Cadangkan folder `data` sebelum memindahkan server.
- `http://localhost:3000/pratinjau.html?set=boss` (hanya di mode dev) menampilkan model satu per satu.
