# Konsep Multiplayer: Dunia Bersama, Undangan, Mabar, dan Duel

**Status:** disetujui dan **selesai dibangun** 30 Desember 2026, kelima tahap sekaligus. Cara memakainya ada di [PANDUAN.md](PANDUAN.md#bermain-bersama).

## Masalah sebelumnya

- Setiap pemain yang masuk dibuatkan Gerbang Mansion pribadi (`game/server/index.ts`, saat `connection`), jadi pemain tidak pernah bertemu kecuali lewat kode room, maksimal 4 orang.
- Ketua room bisa langsung membawa semua anggota ke ekspedisi atau duel tanpa persetujuan mereka.

## Prinsip

Undangan yang diterima adalah pintu masuk bermain bersama. **Tidak ada yang dimulai tanpa persetujuan.**

## 1. Tempat bersama

- Semua yang login, daftar baru, atau masuk sebagai tamu muncul di Mansion yang sama sebelum memilih asrama. Aula Besar juga tempat bersama.
- Ruang rekreasi dipakai bersama oleh murid seasrama. Murid asrama lain bisa masuk kalau diundang.
- Ekspedisi dan duel tetap khusus tim, maksimal 4 orang.
- Kalau satu tempat penuh (perkiraan awal 20 orang), server membuka salinan kedua.
- Di Mansion dan Aula, mantra tidak melukai pemain lain.

## 2. Pemain online di pojok kanan atas

- Angkanya mencakup semua asrama. Kalau diklik, muncul daftar nama, asrama, dan lokasi tiap pemain.
- Dari daftar itu bisa langsung mengundang, menantang duel, berteman, atau mengirim pesan.
- Pemain yang sedang ekspedisi atau duel berstatus "Sedang bertarung" dan tidak bisa ditantang.

## 3. Nama di atas karakter

- Isinya nama, asrama, dan level, dengan warna asramanya. Yang belum memilih asrama tertulis "Murid baru".
- Saat didekati muncul tombol **Sapa**: undang, tambah teman, ajak duel, atau lambaikan tangan.

## 4. Chat

| Kolom | Siapa yang membaca |
|---|---|
| Global | Semua yang online |
| Sekitar | Yang ada di tempat yang sama, muncul juga sebagai balon di atas kepala |
| Tim | Anggota tim |
| Teman | Pesan pribadi |

- Di HP, chat dibuka lewat tombol supaya tidak menutupi area menggambar mantra.
- Keamanan: filter kata kasar, batas kecepatan kirim, tombol bisukan dan laporkan.

## 5. Undangan dan teleportasi

- Kartu undangan muncul di kanan atas selama 30 detik dengan tombol **Terima** dan **Tolak**.
- Kalau diterima, pemain berpindah ke samping pengundang dan masuk timnya kalau masih ada tempat.
- Kalau pengundang sedang duel, perpindahan menunggu duelnya selesai.
- Pengaturan: terima undangan dari semua orang, teman saja, atau tidak sama sekali.

## 6. Mabar melawan monster (2-4 orang)

- **Berangkat:** ketua memilih map, lalu tiap anggota menjawab **Siap** atau **Nanti** dalam 20 detik. Yang menjawab Nanti atau diam tetap di tempatnya dan tidak keluar dari tim.
- **Menyusul:** boleh selama boss belum muncul.
- **Kekuatan monster** mengikuti jumlah pemain yang ikut.
- **Kerja sama:** kombo mantra antar pemain, dan teman yang pingsan bisa ditolong.
- **Hadiah:** setiap orang mendapat bagiannya sendiri.
- **Beda tingkat:** pemain baru boleh ikut ke map temannya dan tetap dapat hadiah, tetapi map untuk dirinya sendiri tetap terbuka berurutan.

## 7. Duel

- **Menantang:** lewat tombol Sapa atau daftar online. Tidak harus satu tim.
- **Persetujuan:** kartu **Terima** atau **Tolak** selama 30 detik. Menolak tidak ada hukumannya. Orang yang sama baru bisa menantang lagi sesudah 1 menit.
- **1 lawan 1:** mulai setelah lawan menerima.
- **2 lawan 2:** dua tim berisi dua orang, atau satu tim berempat yang dibagi dua. Semua pemain harus menerima.
- **Pertandingan:** yang lebih dulu menang 2 ronde. Perlengkapan disetarakan.
- **Hadiah (seperti sekarang):** pemenang 35 Astral Ink dan 20 poin asrama, yang kalah 15 Astral Ink. Poin asrama dari duel dibatasi 100 per hari.
- **Tanding ulang:** kedua pihak harus setuju lagi.
- **Keluar di tengah duel** dihitung kalah.
- Setelah selesai, pemain kembali ke tempat semula dan timnya tidak bubar.

## 8. Tambahan

- Pemberitahuan saat teman online.
- Kabar akademi di chat global, misalnya "Aria mengalahkan Lord Malrik".
- Hanya pemain terdekat yang digambar penuh supaya tetap lancar. Batasnya diukur dulu di laptop dan HP.

## Contoh alur

1. Bima baru daftar, muncul di Mansion, dan melihat Aria di sana.
2. Aria menekan **Sapa**, lalu **Undang**. Bima menerima, dan keduanya jadi satu tim.
3. Aria memilih Hutan Kabut. Di layar Bima muncul **Siap** atau **Nanti**.
4. Bima menekan Siap, lalu mereka berangkat dan melawan monster bersama.
5. Setelah selesai, Bima menantang Aria duel. Aria menerima, dan keduanya pindah ke Arena.
6. Selesai duel, mereka kembali ke tempat semula dan tetap satu tim.

## Urutan pengerjaan

1. Tempat bersama, nama di atas karakter, dan daftar online
2. Undangan, teleportasi, dan tim
3. Mabar dengan tombol Siap, serta tantangan duel
4. Chat dan keamanannya
5. Teman, pesan pribadi, dan menonton duel dari tribun

## Saran yang dipakai sebagai dasar (sudah berlaku di game, masih bisa diubah)

1. Tamu bisa membaca chat global, tetapi hanya menulis di Sekitar dan Tim.
2. Menerima undangan otomatis masuk tim pengundang.
3. Ruang rekreasi khusus murid seasrama dan tamu undangan.
