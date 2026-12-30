# Master Desain Game — **Akademi Sihir Velmoria**

Dokumen ini menjadi panduan utama (*Single Source of Truth*) bagi seluruh pengembangan game browser 3D lintas platform (**Android, iPhone, dan PC**) **Akademi Sihir Velmoria**.

---

## 1. Pilar Inti Permainan
- **Platform:** Browser Cross-Platform (Android, iPhone Safari, PC) tanpa install aplikasi.
- **3 Mode Grafik Saat Pertama Kali Dibuka:** **Ringan** (HP standar), **Sedang** (HP menengah/laptop — bayangan dinamis & pantulan PBR), dan **Tinggi** (PC/HP flagship — Full HD, *Soft Shadows*, pantulan marmer/air, & efek pendar *bloom*). Semua mode tetap menampilkan tekstur map HD dan benda-benda lingkungan.
- **Gaya Visual:** **Anime Fantasy × Akademi Sihir Klasik (Harry Potter)** dalam **3D Stylized PBR + Toon-Lit**, lengkap dengan efek visual bercahaya pada tongkat sihir, zirah pelindung, jubah, dan goresan mantra.
- **Sistem Login & Guest Seamless Upgrade:**
  - Halaman Login utama memiliki opsi **Login**, **Daftar Akun**, dan tombol **"Masuk Tanpa Daftar"** (Guest Mode).
  - Selama Guest belum mendaftar, progres hanya bertahan selama sesi berjalan, dan seluruh **Poin Asrama** yang dikumpulkan berstatus **Tertahan (*Pending*)**.
  - Begitu pemain mendaftar akun kapan pun di tengah permainan, seluruh progres (level, mantra, gestur kustom, zirah, tongkat) langsung tersimpan permanen **dan seluruh Poin Asrama Tertahan langsung masuk menyumbang ke papan skor Piala Asrama**!
- **Multiplayer Online Kode Room 4 Digit:** Cukup 4 digit angka saja (contoh: `4829`) melalui *Waystone* untuk mabar Ekspedisi Co-op (2–4 pemain) atau Duel PvP (1v1 / 2v2) tanpa memisahkan teman beda asrama.

---

## 2. Kontrol Multi-Touch & Mekanik Gestur Sihir Kustom
- **Android & iPhone (Landscape Multi-Touch):**
  - **Sisi Kiri:** Analog gerak virtual untuk berlari & menghindar.
  - **Sisi Kanan:** Kanvas bebas menggambar **gestur sihir** (tanpa tombol skill). Kiri & kanan bekerja bersamaan secara *multi-touch*.
- **PC:** `WASD` untuk bergerak + klik-tahan & geser **Mouse** untuk menggambar gestur sihir.
- **Bidikan Pintar (*Smart Soft-Lock*):** Mantra serangan otomatis mengarah ke target musuh terdekat / arah pandang agar jari kanan fokus menggambar gestur dengan akurat.
- **Mulai 1 Mantra Dasar → Buka 8 Mantra Lain → Simpan dengan Gestur Bebas:**
  - Awal permainan pemain hanya punya **1 mantra dasar (1 gestur)**.
  - Seluruh **9 mantra** dapat dipelajari oleh semua asrama melalui **Latihan Sihir** dan **Quest Petualangan**.
  - Setiap kali membuka mantra baru, pemain **bebas menggambar dan mengikat pola gestur pilihan sendiri** (kalibrasi 3x tarikan + cek bentrok otomatis + animasi pengingat di **Kodeks Velmoria**).

### Daftar 9 Mantra Akademi Sihir Velmoria
| No | Nama Mantra | Peran & Efek | Jalur Pembuka (Latihan / Quest) |
| :-: | :--- | :--- | :--- |
| 1 | **Lumen Bolt** *(Awal)* | Tembakan energi sihir cepat (1 mantra awal pemain) | Terbuka sejak tutorial awal |
| 2 | **Aegis Ward** | Perisai cahaya penahan serangan | Latihan Pertahanan Dasar |
| 3 | **Ignis Flare** | Bola api ledakan area *(Mastery lebih cepat: Pyrendor)* | Quest *Prof. Gideon Hale* / Map Tingkat 1 |
| 4 | **Umbra Step** | Langkah bayangan cepat / *dash* taktis *(Jalur awal: Vesperyn)* | Quest *Madam Selene Vane* / Map Tingkat 1 |
| 5 | **Verdant Bloom** | Lingkaran pemulihan HP tim *(Ramah bahan Co-op: Alderhart)* | Quest *Prof. Brielle Oakhart* / Map Tingkat 2 |
| 6 | **Chrono Pulse** | Gelombang perlambat musuh & potong cooldown *(Hint cepat: Aetheris)* | Quest *Prof. Thaddeus Mercer* / Map Tingkat 2 |
| 7 | **Tempest Arc** | Sambaran petir berantai ke beberapa musuh | Quest Menara Kristal (Map Tingkat 2) |
| 8 | **Umbra Bind** | Rantai bayangan pengikat musuh/Boss | Quest Katakomba Bara (Map Tingkat 3) |
| 9 | **Astral Nova** | Mantra pamungkas ledakan bintang-gerhana | Tantangan Benteng Gerhana / Boss **Lord Malrik** (Map Tingkat 4) |

---

## 3. Sistem 4 Asrama — 4 Pilar Hidup & Adil

| Asrama | Lambang | Mentor Pertama | Ruang Rekreasi (*Common Room*) | Tema Goresan Gestur & *Perfect Cast* | Affinity Progres (PvE/Quest Only) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Pyrendor** | Phoenix | **Prof. Gideon Hale** | Menara Batu Berperapian | Bara merah-emas menyala | Mastery lebih cepat di quest serangan area (*Ignis Flare*) |
| **Vesperyn** | Wyrm | **Madam Selene Vane** | Perpustakaan Bawah Danau | Kabut zamrud-perak | Jalur awal lebih dekat ke quest kelincahan/taktik (*Umbra Step*) |
| **Aetheris** | Burung Hantu Bintang | **Prof. Thaddeus Mercer** | Observatorium Bintang | Garis bintang safir berkilau | Kemudahan tipis quest pola rune (*Chrono Pulse*) & hint Kodeks lebih cepat |
| **Alderhart** | Rusa Tanduk Emas | **Prof. Brielle Oakhart** | Rumah Kaca Hangat | Cahaya amber & percikan daun/rune alam | Bahan esensi/ramuan & *Astral Ink* lebih ramah di Co-op & *Verdant Bloom* |

### 4 Pilar Utama Asrama
1. **Piala Asrama (*House Cup*) Mingguan:**
   - Menang duel, mengalahkan **Lord Malrik**, menyelesaikan quest mentor, dan rentetan **Perfect Cast** saat menggambar gestur menyumbang Poin Asrama ke papan skor mingguan global.
   - Hadiah bersifat **prestise (non pay-to-win)**: spanduk asrama juara berkibar di Aula Tengah, efek aura khusus di ujung tongkat, dan gelar *"Penjaga Piala"*.
   - **Poin Tertahan (*Pending*):** Pemain *Guest* mengumpulkan Poin Asrama dalam status *Tertahan*—begitu mendaftar akun di tengah game, seluruh poin langsung meledak masuk menyumbang skor asrama!
2. **Identitas Langsung di Kanvas Gestur & Lobi:**
   - Warna & partikel jejak goresan gestur kanan, efek *Perfect Cast*, jubah, lencana, bingkai nama, serta tema latar *Common Room* saat membuat Room 4 digit mengikuti asrama pemain.
3. **Pembeda Awal Quest & Affinity Tanpa Mengunci Mantra:**
   - Keempat asrama tetap bisa membuka seluruh 9 mantra.
   - Mode **PvP 1v1 / 2v2 tetap 100% adil** (murni adu cepat & akurat menggambar gestur—bonus asrama dibatasi pada progres PvE/quest).
4. **Bumbu Seru Room 4 Digit:**
   - Teman beda asrama **bebas masuk satu Room 4 digit yang sama**.
   - **Bonus Aliansi Lintas Asrama (Co-op):** Tim berisi 3–4 pemain dari asrama berbeda melawan **Lord Malrik** mendapat **+15% Astral Ink**.
   - **Label Duel Antar-Asrama (PvP):** Otomatis menampilkan tajuk gengsi seperti *"Pyrendor vs Aetheris"*.
- **Ritual Penentuan Asrama (15 Detik):** Mini-interaksi 2–3 pertanyaan situasi singkat atau **1 goresan spontan di kanvas kanan** yang merekomendasikan asrama paling cocok (tetap ada tombol *"Pilih Asrama Lain"*).

---

## 4. Karakter Modular, Perlengkapan, & Map Bertingkat
- **Desain 10 Karakter 3 Sisi & Studio Kustomisasi 3D:** Tersimpan lengkap di folder [karakter/](file:///d:/GameSihir/karakter/index.html) (`konsep_3_sisi/`, `kustomisasi/`, `data_karakter.json`).
- **Progresi Perlengkapan Nyata:** Mulai dari **Seragam Default Akademi Velmoria** & **Tongkat Ashwood Spark** → berpetualang membuka **Zirah Pelindung** (Tier 1–4) dan **Tongkat Sihir** baru dengan efek rune & partikel 3D makin megah.
- **Map Bertingkat (HD Texture + Benda Lingkungan + Bayangan + Pantulan):**
  - **Gerbang Kedatangan (MAP-00A):** **Mansion Velmoria — Lobi 4 Pintu Besar Asrama** *(tempat pemain langsung masuk begitu Login atau klik Masuk Tanpa Daftar, disambut foyer megah & 4 pintu besar milik Pyrendor, Vesperyn, Aetheris, dan Alderhart)*
  - **Hub Utama (MAP-00):** Aula Besar Akademi Velmoria (+ 4 *Common Room* Asrama di balik tiap pintu)
  - **Tingkat 1:** Hutan Kabut Velmoria (*Whispering Woods*)
  - **Tingkat 2:** Menara Kristal & Pustaka Kuno (*Arcane Spire*)
  - **Tingkat 3:** Katakomba Bara (*Cinder Catacombs*)
  - **Tingkat 4:** Benteng Gerhana (*Eclipse Citadel* — Boss **Lord Malrik**)

---

## 5. Urutan Pembuatan Realistis (Roadmap 3 Tahap)

1. **Tahap 1 — MVP Playable (Prioritas Sekarang):**
   - Layar pilih **3 Mode Grafik (Ringan / Sedang / Tinggi)** + Halaman Login & **Masuk Tanpa Daftar** (upgrade akun kapan saja di tengah game).
   - Kustomisasi karakter 3D (Seragam Default, Zirah, Jubah, Sepatu, Rambut, Muka, Tongkat) + identitas warna gestur & tag asrama.
   - Multi-Touch **Analog Kiri + Kanvas Gestur Kanan** (`WASD` + Mouse di PC), deteksi *Perfect Cast*, 1 mantra awal + Latihan/Quest buka mantra baru & **simpan dengan gestur bebas buatan sendiri** di Kodeks Velmoria.
   - Map 3D bertingkat (Tekstur HD, benda lingkungan, bayangan, pantulan) + papan info Mentor awal + **Multiplayer Room 4 Digit** (Co-op & Duel PvP berlabel *"Asrama vs Asrama"* + bonus Aliansi Lintas Asrama).
2. **Tahap 2 — Backend Aktif & Piala Asrama:**
   - Database persisten akun & penyimpanan pola gestur kustom permanen.
   - Hitungan global **Piala Asrama (*House Cup*) mingguan** + mekanik animasi **Poin Tertahan (*Pending*)** meledak masuk saat Guest mendaftar akun.
3. **Tahap 3 — Lanjutan & Event Sosial:**
   - **4 Ruang Rekreasi (*Common Room*)** interaktif berbeda tiap asrama.
   - **Ritual Penentuan Asrama 15 detik** berbasis goresan spontan di kanvas gestur.
   - Event **Derby Antar-Asrama** akhir pekan & kosmetik juara mingguan *"Penjaga Piala"*.
