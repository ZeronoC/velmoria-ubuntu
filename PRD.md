# Product Requirements Document (PRD)
# **Akademi Sihir Velmoria**

| Informasi Dokumen | Keterangan |
| :--- | :--- |
| **Nama Produk** | **Akademi Sihir Velmoria** |
| **Versi Dokumen** | `v1.3` (Master Konsep & PRD Final — Siap Handoff ke AI / Tim Pengembang) |
| **Platform Target** | Browser Web Lintas Perangkat (**Android, iPhone / iOS Safari, dan PC**) — *Zero-Install* |
| **Genre & Gaya Visual** | 3D Magic Action RPG & Multiplayer Duel — **Anime Fantasy × Akademi Sihir Klasik (Harry Potter)** |
| **Status Aset Awal** | Desain 10 Karakter 3 Sisi + Studio Kustomisasi 3D ([karakter/index.html](file:///d:/GameSihir/karakter/index.html)) & 8 Map 3D HD ([maps/index.html](file:///d:/GameSihir/maps/index.html)) telah tersedia |

---

## 1. Ringkasan Eksekutif & Visi Produk

**Akademi Sihir Velmoria** adalah game aksi-petualangan penyihir 3D berbasis browser yang dirancang agar dapat langsung dimainkan bersama teman secara online di **Android, iPhone, maupun PC** tanpa perlu mengunduh aplikasi besar.

### Nilai Jual Utama (*Unique Selling Propositions*)
1. **Kontrol Multi-Touch Tanpa Tombol Skill + Kamera Hybrid:** Sisi kiri layar untuk **Analog gerak**, sisi kanan untuk **Kanvas Gestur Sihir** (mengayunkan/menggambar mantra dengan jari/mouse), dan area tengah-atas untuk memutar **Kamera 3D Hybrid 360°** secara bebas.
2. **Mulai 1 Sihir Dasar → Usaha Buka Mantra → Simpan Gestur Bebas Sendiri:** Pemain hanya dibekali **1 mantra dasar (1 gestur)** di awal. Seluruh 8 mantra lainnya harus diperjuangkan lewat **Latihan Sihir & Quest Petualangan**, dan pemain **bebas menggambar serta menyimpan pola gestur pilihannya sendiri** di *Kodeks Velmoria*.
3. **Halaman Login + "Masuk Tanpa Daftar" (*Guest Seamless Upgrade*):** Pemain baru bisa langsung bermain tanpa mendaftar (progres reset jika keluar), namun kapan pun mereka mendaftar akun di tengah permainan, **seluruh progres, perlengkapan, pola gestur kustom, serta Poin Asrama Tertahan (*Pending*) langsung tersimpan permanen** tanpa mengulang.
4. **Mansion Kedatangan Ber-4 Pintu Besar Asrama & 4 Pilar Asrama Hidup:** Begitu login/masuk, pemain langsung disambut di **Mansion Velmoria** dengan **4 Pintu Besar Asrama** (**Pyrendor, Vesperyn, Aetheris, Alderhart**) yang terhubung ke sistem **Piala Asrama mingguan**, identitas goresan gestur, mentor awal, dan bonus mabar **Kode Room 4 Digit**.
5. **Visual 3D HD Realistis-Fantasi & 3 Mode Grafik:** Lingkungan memiliki **bangunan bergaya arsitektur realistis** (lengkungan gotik, relief batu, tangga marmer, jendela kaca patri), **tekstur PBR HD**, **bayangan real-time**, **pantulan cermin/PBR**, **pencahayaan sinematik & kilauan sinar matahari (*God Rays / Sunbeams / Specular Glint*)**, serta **efek senjata & zirah bercahaya ala game RPG petualangan**, dengan 3 Mode Grafik (**Ringan, Sedang, Tinggi**) agar tetap ringan di HP.

---

## 2. Alur Pengguna Menyeluruh (*End-to-End User Flow*)

```mermaid
flowchart TD
    A["Buka Link Game di Browser (Android / iPhone / PC)"] --> A2{"Datang via Link Undangan ?room=XXXX?"}
    A2 -- "Ya (Instant Invite Join)" --> A3["Layar Gabung Cepat Room #XXXX: Pilih Karakter, Asrama & Isi Nama (Guest)"]
    A3 --> K2["Langsung Masuk ke Room 4 Digit Bersama Teman!"]
    A2 -- "Tidak (Masuk Normal)" --> B["Layar Pilih 3 Mode Grafik: Ringan / Sedang / Tinggi"]
    B --> C["Halaman Login Resmi"]
    C --> C1["Login / Daftar Akun"]
    C --> C2["Tombol: Masuk Tanpa Daftar (Guest Mode)"]
    C1 --> D["Masuk ke MAP-00A: Mansion Velmoria (4 Pintu Besar Asrama)"]
    C2 --> D
    D --> E{"Sudah Punya Asrama?"}
    E -- "Belum (Pemain Baru)" --> F["Hampiri 4 Pintu Besar Asrama / Segel Ritual 15 Detik"]
    F --> G["Pilih Pintu Asrama & Terima Seragam Default Akademi"]
    E -- "Sudah (Pemain Lama)" --> H["Masuk Pintu Asrama (Common Room) atau Aula Besar (MAP-00)"]
    G --> H
    H --> I["Latihan Sihir, Sandbox & Quest Mentor"]
    H --> J["Kustomisasi Karakter 3D, Zirah & Tongkat"]
    H --> K["Waystone: Buat / Gabung Kode Room 4 Digit / Bagikan Link"]
    I --> L["Buka Mantra Baru -> Kalibrasi & Simpan Gestur Sendiri (3x)"]
    K --> K2
    K2 --> M["Petualangan Map Tingkat 1-4 (Solo / Co-op vs Boss Lord Malrik)"]
    K2 --> N["Arena Duel Agung PvP (1v1 / 2v2 Antar-Asrama)"]
    M --> O["Dapat Sihir, Zirah Pelindung, Tongkat, Astral Ink & Poin Asrama"]
    N --> O
    O --> P{"Sedang Mode Guest?"}
    P -- "Ya (Poin Asrama Tertahan / Pending)" --> Q["Daftar Akun di Tengah Game -> Progres & Poin Tertahan Langsung Tersimpan Permanen!"]
    P -- "Tidak (Akun Terdaftar)" --> R["Progres Tersimpan Otomatis & Masuk Skor Piala Asrama Global"]
```

---

## 3. Persyaratan Fungsional (*Functional Requirements*)

### FR-01: Layar Pemilihan 3 Mode Grafik & Standar Visual RPG HD Realistis
Saat game pertama kali dibuka, tampil modal pemilihan **3 Mode Grafik** dengan label *(Disarankan)* otomatis berdasarkan deteksi perangkat, tersimpan di browser, dan dapat diganti kapan saja di menu Pengaturan tanpa keluar dari permainan atau Room.

#### Standar Kualitas Visual Wajib (Gaya Game RPG Petualangan)
- **Bangunan & Arsitektur Realistis:** Seluruh bangunan di map (Mansion Velmoria, Aula Besar, Menara Kristal, reruntuhan Hutan Kabut, jembatan Katakomba, Benteng Gerhana, dan Arena Duel) harus memiliki **detail arsitektur realistis & berdimensi**—bukan balok polos—meliputi lengkungan gotik (*gothic arches*), ukiran relief batu kastil, kusen 4 pintu besar berukir, tangga marmer berpagar langkan, jendela kaca patri (*stained glass*), patung, dan ornamen logam emas/perak.
- **Pencahayaan Sinematik (*Lighting*) & Kilauan Matahari (*Sunlight / God Rays*):** Menggunakan perpaduan pencahayaan global hangat, *directional sunlight* dengan **kilauan cahaya matahari (*Sunbeams / Volumetric God Rays*)** menembus jendela kaca patri tinggi & celah pepohonan hutan, *specular sun glints* pada logam/marmer/air, *lens flare* halus, *rim lighting* di tepi rambut/jubah karakter anime, serta cahaya dinamis lokal dari obor, perapian, lava, dan proyektil mantra.
- **Tekstur PBR HD, Bayangan, & Pantulan:** Permukaan batu, marmer, kayu tua, logam zirah, rumput, air, dan obsidian wajib bertekstur HD (*Albedo + Normal/Bump + Roughness + Metalness*), memiliki bayangan akurat, dan memantulkan cahaya/lingkungan.

| Kriteria Visual | Mode Ringan *(HP Standar)* | Mode Sedang *(HP Menengah / Laptop)* | Mode Tinggi *(PC / HP Flagship)* |
| :--- | :--- | :--- | :--- |
| **Resolusi (DPR)** | `1.0x` tajam, hemat baterai | Hingga `1.5x` + *Anti-Aliasing* | Full HD / Retina hingga `2.0x` + *Anti-Aliasing* penuh |
| **Bangunan & Tekstur Map** | Arsitektur realistis versi hemat poligon (*LOD*) + tekstur HD diffuse di semua map | Arsitektur realistis penuh + tekstur HD **Normal/Bump Map** (batu, kayu, marmer timbul) | Arsitektur realistis detail maksimal + **PBR penuh** (*Albedo, Normal, Roughness, Metalness, AO*) |
| **Benda Lingkungan** | Semua benda utama & pelindung (*cover*) tampil via *Instancing* | Benda lengkap + properti detail (kuali, rak buku, lentera, patung, kristal) | Benda lengkap + dekorasi atmosfer ekstra (lilin melayang, abu bara, debu cahaya menari di sinar matahari) |
| **Pencahayaan & Kilauan Matahari** | Pencahayaan hangat + *sunlight tint* & kilau matahari ringan (*fake sunbeam sprite*) | Pencahayaan dinamis + *rim light* + **berkas cahaya matahari (*God Rays*) ringan** & *specular glint* | **Pencahayaan sinematik penuh**: *Volumetric God Rays / Sunbeams* menembus jendela & pepohonan, *sun lens flare* halus, *bloom*, & cahaya dinamis per mantra/obor |
| **Bayangan (*Shadows*)** | Bayangan kontak lembut ringan di bawah karakter & objek utama | **Bayangan dinamis real-time** (`1024px PCFShadowMap`) dari bangunan, pohon & karakter | **Bayangan halus resolusi tinggi** (`2048px PCFSoftShadowMap`) dengan jangkauan luas |
| **Pantulan (*Reflections*)** | Kilau cahaya ringan (*specular*) pada marmer, air, lava & logam | **Pantulan PBR mengkilap** (*Environment Reflection Map*) pada lantai, air & zirah | **Pantulan cermin real-time (*Planar Mirror Reflection*)** pada lantai marmer, kolam air, lava & obsidian + PBR penuh |
| **Efek Senjata, Sihir & Zirah** | Ujung senjata bercahaya + partikel hemat & pendar ringan | Aura senjata mengalir, jejak ayunan cahaya (*swing trail*) & rune zirah menyala | **Efek RPG Penuh (*Full Bloom/Glow*)**: ukiran rune senjata & zirah menyala intens, jejak cahaya melengkung saat diayun, percikan benturan pedang/sihir, & pantulan cahaya senjata ke lantai |

---

### FR-02: Sistem Login, "Masuk Tanpa Daftar" (*Guest*), & *Seamless Upgrade*
1. **Halaman Login Utama:** Menyediakan form **Masuk (Login)**, **Daftar Akun Baru**, serta tombol menonjol **"Masuk Tanpa Daftar"**.
2. **Perilaku Mode Tamu (*Guest*) & Masa Tenggang 5 Menit:**
   - Server membuat `guest_session_id` sementara dengan **TTL (masa berlaku) 5 menit** saat tab ditutup atau tidak aktif; pemain langsung bisa masuk ke **Mansion Velmoria**, memilih asrama, berpetualang, membuka mantra baru, merekam gestur sendiri, memakai zirah/tongkat/ramuan, dan mabar di Room 4 digit.
   - **Anti-Hilang Karena Tidak Sengaja *Refresh* / Tutup Tab:** Jika pemain Guest tidak sengaja me-*refresh* atau menutup tab lalu membukanya kembali dalam waktu **≤ 5 menit**, sesi dan seluruh progres sementara masih dipulihkan otomatis. **Jika lewat dari 5 menit setelah tab ditutup tanpa mendaftar akun**, sesi Guest otomatis kedaluwarsa dan progresnya di-reset.
   - Seluruh **Poin Piala Asrama** yang dikumpulkan selama *Guest* berstatus **"Tertahan (*Pending*)"** (terlihat di HUD).
3. **Konversi Akun di Tengah Permainan (*Seamless Upgrade*) & Sinkronisasi Lintas Perangkat:**
   - Tombol **"Daftar & Simpan Progres"** selalu tersedia di HUD/Pengaturan, serta ditawarkan halus pada momen penting (selesai membuka mantra baru, mendapat zirah/tongkat/ramuan langka, atau mengalahkan Boss).
   - Begitu pemain melengkapi username/email & password di tengah permainan, server langsung mengikat `guest_session_id` ke akun permanen **tanpa *reload*, tanpa keluar room, dan tanpa mengulang progres**.
   - **Efek Sosial:** Seluruh **Poin Asrama Tertahan (*Pending*)** langsung meledak masuk menyumbang papan skor mingguan asrama mereka!
- **Sinkronisasi Lintas Perangkat & Pemulihan Akun:** Pemain terdaftar yang login dari HP lalu berpindah ke PC (atau sebaliknya) otomatis mendapatkan sinkronisasi penuh level, inventaris, zirah/tongkat, dan **seluruh template gestur kustom** dari server. Tersedia pula fitur ganti password dan email opsional / kode pemulihan singkat jika lupa password.

---

### FR-03: Dunia Sihir & 4 Pilar Sistem Asrama

#### Identitas 4 Asrama Akademi Sihir Velmoria
| Asrama | Lambang | Warna & Aksen | Mentor Pertama | Ruang Rekreasi (*Common Room*) | Tema Goresan Gestur & *Perfect Cast* | Affinity Progres *(PvE / Quest Only)* |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Pyrendor** | Phoenix | Merah Delima & Emas | **Prof. Gideon Hale** | Menara Batu Berperapian | Bara merah-emas menyala | Progres Mastery lebih cepat pada quest serangan area (*Ignis Flare*) |
| **Vesperyn** | Wyrm (Ular Naga) | Hijau Zamrud & Perak | **Madam Selene Vane** | Perpustakaan Bawah Danau | Kabut zamrud-perak | Jalur awal lebih dekat ke quest kelincahan & taktik (*Umbra Step*) |
| **Aetheris** | Burung Hantu Bintang | Biru Safir & Perunggu | **Prof. Thaddeus Mercer** | Observatorium Bintang | Garis bintang safir berkilau | Kemudahan tipis quest pola rune (*Chrono Pulse*) & petunjuk lebih cepat di Kodeks |
| **Alderhart** | Rusa Tanduk Emas | Kuning Amber & Arang | **Prof. Brielle Oakhart** | Rumah Kaca Hangat | Cahaya amber dengan percikan daun/rune alam | Perolehan esensi/ramuan & *Astral Ink* lebih ramah di Co-op & *Verdant Bloom* |

*Tokoh Kunci Tambahan:* **Archmage Alaric Vance** (Kepala Akademi Velmoria), **Tuan Garrick Hollow** (Pengrajin Tongkat & Zirah), dan **Lord Malrik** (Pemimpin *Ordo Gerhana*, Boss Utama Raid Tingkat 4).

#### 4 Pilar Fungsi Asrama
1. **Mesin Persaingan Sosial — Piala Asrama (*House Cup*) Mingguan:**
   - Aksi menang duel, mengalahkan **Lord Malrik**, menuntaskan quest mentor, dan rentetan **Perfect Cast** menyumbang Poin Asrama global.
   - Hadiah murni prestise (*non pay-to-win*): spanduk asrama juara berkibar di Aula Tengah & Balkon Mansion, aura khusus pada tongkat, dan gelar profil sementara *"Penjaga Piala"*.
   - Terhubung langsung dengan mekanik **Poin Tertahan (*Pending*)** untuk memicu konversi *Guest* menjadi akun terdaftar.
2. **Identitas Langsung di Kanvas Gestur & Lobi:**
   - Goresan cahaya jari/mouse di kanvas kanan, ledakan *Perfect Cast*, jubah, lencana, bingkai nama di Room 4 digit, dan latar *Common Room* mengikuti asrama pemain/host room.
3. **Pembeda Awal Quest & Gaya Main Tanpa Mengunci Mantra:**
   - Seluruh **9 mantra** terbuka untuk dipelajari oleh semua 4 asrama.
   - **Keseimbangan PvP Mutlak:** Di mode Duel PvP 1v1 / 2v2, bonus asrama PvE dinonaktifkan (murni adu cepat & akurat menggambar gestur).
4. **Bumbu Seru Mabar Room 4 Digit:**
   - Tidak pernah memisahkan teman beda asrama dalam satu room.
   - **Bonus Aliansi Lintas Asrama (Co-op):** Tim berisi 3–4 pemain dari asrama berbeda melawan **Lord Malrik** mendapat **+15% Astral Ink**.
   - **Label Duel Antar-Asrama (PvP):** Otomatis menampilkan tajuk gengsi seperti *"Pyrendor vs Aetheris"*.
- **Ritual Penentuan Asrama (15 Detik):** Mini-interaksi di Segel tengah Mansion (2–3 pertanyaan singkat atau 1 goresan spontan di kanvas kanan) yang menyalakan petunjuk menuju Pintu Asrama rekomendasi, tetap menyediakan kebebasan memilih pintu asrama mana saja.

#### Batasan Desain Asrama
| Sebaiknya Terikat Asrama *(Aman & Seru)* | Jangan Diikat Asrama *(Mencegah Frustrasi)* |
| :--- | :--- |
| Warna jejak gestur, efek *Perfect Cast*, jubah & bingkai nama | Daftar 9 mantra yang boleh dipelajari (semua terbuka) |
| Papan skor Piala Asrama & lencana juara mingguan | Akses masuk Kode Room 4 Digit bersama teman beda asrama |
| Mentor pertama & urutan awal quest petualangan | Bonus damage besar di PvP yang bikin 1 asrama OP |
| Tema Ruang Rekreasi (*Common Room*), spanduk aula & kosmetik | Kemungkinan ganti asrama (disediakan 1x pindah gratis / event musim, **dikunci pada 24 jam terakhir sebelum penutupan Piala Asrama mingguan** sebagai aturan anti-curang) |

---

### FR-04: Kontrol Multi-Touch, Kamera Hybrid, & Sistem Gestur Sihir Kustom

#### 1. Tata Letak Layar & Kamera Hybrid (Anti-Bentrok di HP & PC)
```text
+------------------------------------------------------+
| [HP/MP • Asrama]    AREA GESER KAMERA     [Kodeks]   |
|                                                      |
|            Geser jari di area tengah/atas            |
|              untuk memutar kamera 360°               |
|                                                      |
|   (  ANALOG  )                   +----------------+  |
|   (  GERAK   )                   |   PAD GESTUR   |  |
|   (   KIRI   )                   |  SIHIR KANAN   |  |
+------------------------------------------------------+
```
- **Android & iPhone (Mode *Landscape*, Multi-Touch via Pointer Events):**
  - **Kiri-Bawah:** Analog gerak virtual (`PointerId A`).
  - **Kanan-Bawah:** **Pad Gestur Sihir** (`PointerId B`) untuk menggambar mantra tanpa tombol skill, bekerja bersamaan dengan analog kiri.
  - **Area Tengah/Atas:** Geser jari bebas untuk memutar kamera 360°, didukung tombol pengubah jarak kamera (**Dekat / Sedang / Luas**) dan **Kunci Target / Reset Kamera**.
  - **Kamera Otomatis Saat Bertarung:** Sudut 3D miring (*Angled Follow Camera*) yang otomatis mengikuti karakter dan mengarah lembut ke target (*Smart Soft-Lock*), sehingga saat panik pemain tidak wajib menggeser kamera.
- **PC:** `WASD` untuk bergerak, **Klik Kiri tahan + geser** untuk menggambar gestur sihir, **Klik Kanan tahan + geser** (atau `Q`/`E`) untuk putar kamera 360°, **Scroll** untuk *zoom*.

#### 2. Mekanik Rekam Gestur Sihir Pilihan Sendiri (*Custom Gesture Binding*)
- **Awal Permainan:** Pemain hanya memiliki **1 mantra dasar (1 gestur)** yaitu **Lumen Bolt**.
- **Pengenalan Pola (*$1 Unistroke Recognizer*):** Single-stroke (1 tarikan garis tanpa angkat jari) agar respons instan di 60 FPS saat bertempur.
- **Ritual Ikat Gestur (Kalibrasi 3x):** Setiap kali membuka mantra baru dari Latihan Sihir atau Quest, pemain menggambar pola pilihannya sendiri **3 kali berturut-turut** untuk memastikan konsistensi dan akurasi tangan.
- **Cek Bentrok Otomatis:** Jika pola baru terlalu mirip (>80%) dengan mantra yang sudah disimpan pemain, sistem memberi peringatan agar memilih bentuk lain supaya tidak tertukar saat duel.
- **Deteksi *Perfect Cast*:** Jika akurasi goresan terhadap template pribadi sangat tinggi & cepat, memicu efek visual *Perfect Cast* (warna asrama menyala ekstra, bonus kecil kecepatan/efek, dan menyumbang Poin Asrama!).
- **Kodeks Velmoria & Contekan Cepat 1 Ketuk:** Buku mantra pribadi yang memutar ulang animasi jejak gestur buatan pemain (jika lupa) dan memungkinkan ubah ulang gestur (*Re-bind*) kapan saja di area aman. Di tengah pertarungan, tersedia tombol mini yang memunculkan *overlay* transparan daftar gestur buatan sendiri (intip cepat 1 detik tanpa keluar arena).
- **Umpan Balik Kegagalan Gestur & Slider Toleransi:** Jika goresan gagal dikenali, Mana kurang, atau masih *Cooldown*, sistem langsung memberi percikan halus + teks singkat (*"Gestur tak dikenali"*, *"Mana kurang"*, *"Cooldown 2.1 dtk"*). Tersedia pengaturan **Toleransi Gestur (*Santai / Normal / Ketat*)** untuk kenyamanan berbagai ukuran layar HP.
- **Zona Latihan Bebas (*Sandbox*):** Area latihan di Aula Besar dengan **Mana tak terbatas & tanpa cooldown** khusus untuk melatih serta menyempurnakan ke-9 gestur buatan sendiri sebelum masuk Duel PvP atau Raid Boss.

#### 3. Daftar Lengkap 9 Mantra Akademi Sihir Velmoria (Beserta Biaya Mana & Cooldown)
Semua mantra menggunakan **Mana (MP)** (dengan regenerasi alami + bisa diisi ramuan) dan memiliki **Cooldown** agar pertarungan strategis dan mendorong variasi gestur:

| No | Mantra | Tipe & Fungsi | Biaya MP | Cooldown | Jalur Pembuka (Usaha Pemain) |
| :-: | :--- | :--- | :-: | :-: | :--- |
| 1 | **Lumen Bolt** *(Awal)* | Proyektil energi cepat (1 mantra awal pemain) | 8 MP | 0.8 dtk | Terbuka otomatis di tutorial awal |
| 2 | **Aegis Ward** | Perisai cahaya penahan serangan & benturan senjata di sekitar tubuh | 18 MP | 6.0 dtk | Latihan Pertahanan Dasar di Aula Besar |
| 3 | **Ignis Flare** | Bola api ledakan area *(Affinity Mastery: Pyrendor)* | 22 MP | 5.0 dtk | Quest *Prof. Gideon Hale* / Map Tingkat 1 |
| 4 | **Umbra Step** | *Dash* bayangan cepat untuk menghindar *(Jalur awal: Vesperyn)* | 15 MP | 4.5 dtk | Quest *Madam Selene Vane* / Map Tingkat 1 |
| 5 | **Verdant Bloom** | Lingkaran pemulih HP diri & tim + mempercepat *revive* *(Ramah bahan Co-op: Alderhart)* | 28 MP | 10.0 dtk | Quest *Prof. Brielle Oakhart* / Map Tingkat 2 |
| 6 | **Chrono Pulse** | Gelombang perlambat musuh & potong cooldown *(Hint cepat: Aetheris)* | 25 MP | 9.0 dtk | Quest *Prof. Thaddeus Mercer* / Map Tingkat 2 |
| 7 | **Tempest Arc** | Petir berantai memantul ke 3 musuh | 26 MP | 6.5 dtk | Quest Menara Kristal (Map Tingkat 2) |
| 8 | **Umbra Bind** | Rantai bayangan pengikat musuh/Boss | 24 MP | 8.5 dtk | Quest Katakomba Bara (Map Tingkat 3) |
| 9 | **Astral Nova** | Ledakan bintang-gerhana pamungkas | 45 MP | 16.0 dtk | Tantangan Benteng Gerhana / **Lord Malrik** (Map Tingkat 4) |

*(Efek **Perfect Cast**: Mengurangi biaya Mana sebesar 15% atau memberi dorongan efektivitas ~10% saat goresan sangat akurat, plus menyumbang Poin Asrama!)*

---

### FR-05: Desain Karakter 3D Modular (Anime Fantasy × Harry Potter) & Perlengkapan
Seluruh aset desain 10 karakter 3 sisi & Studio Kustomisasi 3D sudah terdokumentasi di [karakter/katalog_karakter.md](file:///d:/GameSihir/karakter/katalog_karakter.md) dan [karakter/data_karakter.json](file:///d:/GameSihir/karakter/data_karakter.json):

- **10 Desain Karakter Utama (3 Sisi: Depan, Samping, Belakang):**
  1. *Kaelen Ashford* (Pyrendor — Seragam Default Akademi)
  2. *Lyra Solenne* (Pyrendor — Zirah Plat Pyrenguard Tier 3)
  3. *Damien Vex* (Vesperyn — Mantel Panjang Vesperyn)
  4. *Selene Noctis* (Vesperyn — Zirah Shadow Alchemist Tier 2)
  5. *Orion Sterling* (Aetheris — Jubah Rune Aetheris Tier 2)
  6. *Aria Celestia* (Aetheris — Topi Klasik & Jubah Rasi Bintang)
  7. *Rowan Greymane* (Alderhart — Mantle Penjaga Hutan Tier 1)
  8. *Freya Meadow* (Alderhart — Sylvan Healer)
  9. *Archmage Alaric Vance* (Kepala Akademi — Relik Bintang Utara)
  10. *Lord Malrik* (Boss Utama Ordo Gerhana — Zirah Archmage Gerhana Tier 4)
- **Komponen Kustomisasi Bebas & Efek 3D Nyata:**
  - **Rambut & Muka:** 10 Gaya Rambut Anime + 12 Warna, 6 Bentuk Muka, 6 Gaya Mata Anime + 8 Warna, 6 Warna Kulit, 5 Aksesoris Muka (kacamata bulat/setengah, rune pipi bercahaya, topeng gerhana).
  - **Pakaian & Zirah Pelindung (Tier 0–4):** Mulai dari **Seragam Default Akademi Velmoria** (+10 DEF) → naik bertahap hingga **Zirah Archmage Gerhana** (+95 DEF) dengan perubahan bentuk 3D pelindung bahu, ukiran rune menyala, dan aura tubuh yang terlihat oleh semua pemain di Room 4 digit.
  - **Jubah (7 Model), Sepatu/Bot (6 Model), Topi/Mahkota (5 Model), & Tongkat Sihir / Senjata (8+ Model):** Dari *Ashwood Spark* (+15 MAG) hingga *Relik Bintang Utara* (+90 MAG) & *Staf Gerhana* (+100 MAG).
- **Efek Senjata & Zirah Bercahaya Ala Game RPG Petualangan (*Glowing RPG Weapon & Armor VFX*):**
  - **Cahaya & Ukiran Rune Senjata:** Setiap tongkat sihir, staf agung, senjata sihir (*Spellblade*), hingga pedang musuh ksatria memiliki **ukiran rune menyala (*emissive glowing runes*)**, kristal inti berputar, dan aura elemen mengalir (bara api, percikan petir, kabut zamrud, debu bintang, energi gerhana).
  - **Jejak Ayunan Cahaya (*Weapon Swing Trail*):** Setiap ayunan tongkat saat merapal mantra atau tebasan pedang musuh meninggalkan pita cahaya melengkung (*ribbon trail*) + kilauan percikan baja/energi saat bertabrakan dengan *Aegis Ward*!
  - **Interaksi Cahaya dengan Lingkungan:** Senjata dan zirah tingkat tinggi memancarkan cahaya dinamis (*point light*) yang turut memantul di permukaan lantai marmer, dinding batu, dan air di sekitar karakter.

---

### FR-06: Arsitektur 8 Map Utama (Mansion Kedatangan → Petualangan Tingkat 1–4 → PvP & Common Room)
Seluruh spesifikasi & preview 3D tersedia di [maps/katalog_maps.md](file:///d:/GameSihir/maps/katalog_maps.md) dan [maps/data_maps.json](file:///d:/GameSihir/maps/data_maps.json):

| Kode | Nama Map | Fungsi & Tingkatan | Arsitektur Realistis, Tekstur, Pencahayaan Matahari, Bayangan & Pantulan | Hadiah / Tujuan Utama |
| :-: | :--- | :--- | :--- | :--- |
| **MAP-00A** | **Mansion Velmoria — Gerbang 4 Pintu Asrama** | **Lobi Kedatangan Pertama** saat Login / Guest | Arsitektur mansion gotik-klasik realistis, tangga kembar berpagar ukir, jendela kaca patri tinggi dengan **berkas sinar & kilauan matahari keemasan (*God Rays*)** jatuh ke lantai **marmer cermin penuh**, lampu gantung kristal, Segel Ritual, & **4 Pintu Besar Asrama** berukir megah yang membuka otomatis | Pilih / Ritual Asrama, terima Seragam Default, masuk Ruang Asrama atau Aula Besar |
| **MAP-00** | **Aula Besar & Halaman Akademi** | Hub Utama (Lv 1+) | Kastil batu realistis berlengkungan gotik, **kilauan sinar matahari menembus jendela tinggi** + lilin melayang, lantai marmer berpantulan, 8 pilar berobor, Podium Piala Asrama, 4 Pos Mentor, & **Waystone 4 Digit** | Ambil Quest Mentor, Latihan Sihir & Sandbox, Rekam Gestur, Buat/Gabung Room 4 Digit |
| **MAP-01** | **Hutan Kabut Velmoria** | Petualangan Tingkat 1 (Lv 1–5) | Reruntuhan gerbang batu kuno berlumut realistis, jalan setapak batu, 22+ pohon tinggi dengan **berkas sinar matahari (*sunbeams*) menerobos celah kanopi kabut**, lentera hangat, & **Kolam Mata Air berkilau berpantulan** | Boss *Penjaga Akar Kuno* → *Ignis Flare / Umbra Step*, Zirah Tier 1, Tongkat *Ek Kuno Amber* |
| **MAP-02** | **Menara Kristal & Pustaka Kuno** | Petualangan Tingkat 2 (Lv 5–10) | Menara batu oktagonal bergaya perpustakaan klasik, rak buku kayu bertingkat realistis, jendela kaca patri membiaskan **kilauan cahaya langit/matahari berwarna** ke ubin safir-emas berpantulan, meja alkimia berkuali, & **Kristal Aether** | Boss *Arsiparis Gerhana* → *Verdant Bloom / Chrono Pulse / Tempest Arc*, Zirah & Tongkat Tier 2 |
| **MAP-03** | **Katakomba Bara** | Petualangan Tingkat 3 (Lv 10–15) | Arsitektur gua & jembatan batu vulkanik pahat realistis, pilar retak berkuali api raksasa, **pencahayaan dramatis kontras bara merah-emas** dari celah langit gua & sungai lava berpendar yang memantul di batu obsidian | Boss *Ifrit Penjaga Gerbang* → *Umbra Bind*, Zirah *Pyrenguard* Tier 3, Tongkat *Phoenix Ebony* |
| **MAP-04** | **Benteng Gerhana** | Raid Boss Tingkat 4 (Lv 15–20) | Benteng kastil obsidian realistis menjulang megah, **lantai marmer obsidian cermin penuh**, pilar retak melayang, Tahta **Lord Malrik**, & **Cincin Gerhana Matahari-Ungu raksasa** yang memancarkan korona cahaya & bayangan panjang | Boss **Lord Malrik** → *Astral Nova*, Zirah Tier 4, Tongkat Legendaris, **Bonus Aliansi +15% Astral Ink** |
| **MAP-05** | **Arena Duel Agung Velmoria** | Arena PvP 1v1 & 2v2 | Koloseum akademi terbuka realistis dengan tribun batu bertingkat, **cahaya matahari senja keemasan + sorot obor** menyinari panggung marmer bundar berpantulan simetris, 4 pilar *cover*, & 4 spanduk asrama | Duel adil antar-asrama (*"Pyrendor vs Aetheris"*), Poin Piala Asrama & *Astral Ink* |
| **MAP-06** | **Ruang Rekreasi 4 Asrama** | Lobi Room 4 Digit Tematik | Interior realistis adaptif sesuai asrama host: Menara Batu Berperapian (**Pyrendor**), Pustaka Kaca Bawah Danau (**Vesperyn**), Observatorium Bintang (**Aetheris**), & Rumah Kaca Bermandikan **Kilauan Sinar Matahari Hangat** (**Alderhart**) | Ruang kumpul 1–4 teman sebelum raid/duel, cermin kustomisasi, latihan gestur santai |

---

### FR-07: Sistem Multiplayer Online Kode Room 4 Digit & Bagikan Link Instan
1. **Kode Room 4 Digit Angka Saja:** Sistem menghasilkan 4 angka unik (`1000`–`9999`) yang sedang aktif. Tersedia keypad angka besar khusus HP & tombol salin sekali klik.
2. **Bagikan Link Undangan Publik (`?room=XXXX`) & *Instant Join* Tanpa Login:**
   - Di dalam Room tersedia tombol **Salin Link** (`https://<domain>/?room=4829`) dan tombol **Bagikan ke...** yang membuka pilihan media sosial (**WhatsApp, Telegram, X/Twitter, Facebook, Discord**, serta **Web Share API** bawaan Android & iPhone) lengkap dengan teks undangan otomatis.
   - **Alur Klik Link (Tanpa Login — Langsung Masuk Room sebagai Tamu):** Siapa pun yang mengklik link undangan langsung diarahkan ke layar **Gabung Cepat Room #XXXX**—cukup **pilih karakter/asrama dan isi nama panggilan** (otomatis sebagai *Guest* dengan masa tenggang 5 menit, plus opsi kecil *"Login akun lama"* jika sudah punya), lalu langsung masuk ke dalam Room bersama pembuat room!
   - **Penanganan Link Publik & Kontrol Host:** Jika room sudah penuh (4/4) atau bubar, pengguna yang mengklik link mendapat pesan ramah dengan tombol *"Masuk ke Mansion Velmoria"* atau *"Buat Room Baru"*. Host memiliki tombol **Kunci Room** (menutup slot tambahan) dan **Keluarkan (*Kick*)** untuk menjaga kenyamanan jika link dibagikan ke publik.
3. **Mode Mabar & *Dynamic Scaling*:**
   - **Ekspedisi Co-op (1–4 Pemain):** Menjalankan Map Tingkat 1–4 solo maupun bersama teman lintas asrama, mendukung **Kombo Mantra antar pemain** (contoh: *Umbra Bind* + *Ignis Flare* memicu ledakan bayangan) dan **Bonus Aliansi Lintas Asrama (+15% Astral Ink)** melawan **Lord Malrik**.
   - **Penyesuaian Kesulitan Otomatis (*Dynamic Scaling*):** HP dan agresivitas monster/Boss otomatis menyesuaikan jumlah pemain di room (1 pemain = `1.0x`, 2 pemain = `1.6x`, 3 pemain = `2.2x`, 4 pemain = `2.8x`) agar adil untuk Solo maupun seru untuk 4 orang.
   - **Arena Duel PvP (1v1 / 2v2):** Pertandingan *real-time* simetris dengan tajuk duel antar-asrama otomatis dan pencatatan Poin Piala Asrama.
4. **Sinkronisasi Real-Time, Sosial Cepat, Radar, & Stabilitas Jaringan:**
   - Posisi karakter 3D, arah hadap, penampilan modular (rambut, zirah, jubah, tongkat), jejak warna gestur asrama, proyektil mantra, HP/MP, status *Downed/Revive*, dan status Boss disinkronkan *real-time* melalui WebSocket.
   - **Minimap / Radar Teman & Indikator Ping:** Radar bulat mini di pojok HUD menunjukkan posisi teman satu tim (berkedip merah bila ada teman **Pingsan / *Downed*** butuh di-*revive*), posisi Boss, dan *drop* peti/ramuan, disertai ikon sinyal **Ping (ms)** (Hijau/Kuning/Merah).
   - **Quick-Chat & Emote Instan:** 6–8 tombol pesan cepat (*"Ayo Kombo!"*, *"Tolong Revive!"*, *"Butuh Heal!"*, *"Awas Boss!"*, *"Siap!"*, *"GG!"*) + stiker lambang asrama agar komunikasi mabar di HP tetap praktis tanpa keyboard menutupi layar.
   - **Reconnect & Host Migration:** Jika jaringan HP terputus/beralih Wi-Fi ↔ 4G/5G, pemain mendapat waktu **30 detik untuk *reconnect*** ke Room 4 digit yang sama. Jika pembuat room keluar permanen, peran Host otomatis berpindah ke pemain berikutnya.
   - **Anti-Spam & Moderasi Ringan:** Validasi panjang & karakter nama panggilan, filter kata kasar, serta *rate-limit* pada pembuatan Room 4 digit dan pengiriman Quick-Chat.

---

### FR-08: Aturan Tempur, Indikator Boss (*Telegraph*), & Mekanik *Revive* Tim
1. **Sistem HP, Mana (MP), & Cooldown:** Setiap pemain memiliki HP (diperkuat oleh `DEF` Zirah) dan Mana (regenerasi bertahap tiap detik + dapat dipulihkan dengan ramuan). Setiap mantra membutuhkan MP dan jeda *cooldown* sesuai tabel `FR-04`.
2. **Indikator Serangan Boss & Musuh (*Telegraphing*):** Sebelum serangan besar Boss (seperti tebasan pedang ksatria abu, ledakan bara Ifrit, atau hujan gerhana **Lord Malrik**) mengenai arena, muncul **zona peringatan bercahaya (merah/ungu) di lantai** lengkap dengan pengisian durasi agar pemain sempat menghindar lewat Analog Kiri / *Umbra Step* atau menangkis pakai *Aegis Ward*.
3. **Jatuh Pingsan (*Downed*) & *Revive* Co-op:**
   - Saat HP pemain mencapai 0 di mode Co-op (2–4 pemain), karakter masuk status **Pingsan (*Downed*)** dengan penanda penolong di atas kepala dan kedipan merah pada Minimap Radar.
   - Teman satu tim dapat mendekat untuk **menolong (*Revive*)** selama ~2.5 detik (lebih cepat jika berada di dalam area *Verdant Bloom* atau memakai ramuan *Revive*).
   - **Game Over** hanya terjadi jika **seluruh anggota tim tumbang bersamaan** (di mode Solo, langsung gagal/ulang stage).
4. ***Game Feel* Tempur, Animasi, & Efek Status:**
   - **Animasi Minimum Karakter & Musuh:** *Idle, Run, Ayun Tongkat (Cast), Dash (Umbra Step), Kena Pukul (Hit), Pingsan (Downed), Revive*, dan *Victory*.
   - **Angka *Damage* & *Heal* Melayang:** Warna berbeda untuk serangan biasa (putih), **Perfect Cast** (emas besar), efek **Poison DoT** (hijau), dan **Heal** (hijau terang).
   - **Ikon Efek Status & *Hit Feedback*:** Penanda visual untuk *Poison*, *Burn*, *Bind*, *Slow*, dan *Shield*, plus *hit flash* singkat pada musuh dan goyangan kamera halus (*screen shake*) saat benturan pedang/ledakan Boss.

---

### FR-09: Inventaris, *Drop* Ramuan & Racun (*Potions & Poisons*), & Pelacak Quest
1. **Menu Inventaris & Lemari Perlengkapan:**
   - **Tab Perlengkapan:** Menyimpan dan mengganti Zirah Pelindung, Jubah, Sepatu, Topi, dan Tongkat Sihir hasil petualangan (perubahan 3D dan status `DEF`/`MAG` berlaku seketika).
   - **Tab Konsumabel (Ramuan & Racun *Drop*):** Monster, peti harta, dan Boss di Map Tingkat 1–4 dapat menjatuhkan item *drop* ramuan & racun yang masuk ke inventaris dan bisa dipasang ke **Slot Cepat Konsumabel (2–3 tombol mini di tepi HUD)** untuk dipakai di tengah pertempuran:
     - **Ramuan Pemulih (*Crimson Elixir*):** Memulihkan HP seketika.
     - **Ramuan Mana (*Aether Draught*):** Mengisi ulang Mana (MP) secara instan.
     - **Botol Racun (*Vesperyn Poison Vial* / *Venom Flask*):** *Drop* racun yang dapat dipakai/dilempar ke musuh untuk menimbulkan efek **Racun (*Damage over Time*)** serta menurunkan pertahanan lawan/Boss!
     - **Ramuan Pelindung / Bangkit (*Ward Tonic / Phoenix Tear*):** Memberi ketahanan sementara atau mempercepat *revive* rekan tim.
2. **Pelacak Quest (*Quest Tracker*):** Widget ringkas di pojok kiri-atas layar yang menampilkan progres quest Mentor / latihan sihir aktif serta hadiah (Sihir Baru, Zirah, Tongkat, *Astral Ink*).
3. **Ekonomi Anti Pay-to-Win, *Daily Quest*, & Gelar (*Achievements*):**
   - Sumber daya utama adalah **Astral Ink**, Bahan Esensi Map, XP/Level, & **Poin Piala Asrama**—seluruh sihir, zirah, dan tongkat terkuat diperoleh murni dari usaha petualangan, latihan, dan mabar.
   - **3 Misi Harian (*Daily Quest*) Ringkas:** Memberi alasan kembali bermain setiap hari (misal *"5x Perfect Cast"*, *"1x Ekspedisi Co-op"*, *"1x Duel Antar-Asrama"*) berhadiah *Astral Ink* & Poin Asrama.
   - **Gelar Profil (*Achievement Titles*):** Penghargaan prestise seperti *"Penakluk Gerhana"*, *"Ahli Perfect Cast"*, *"Penyelamat Tim"*, dan *"Penjaga Piala"*.

---

### FR-10: Pengalaman 2 Menit Pertama (*Onboarding / FTUE*)
Alur *onboarding* terpandu singkat (< 2 menit) bagi pemain yang baru pertama kali masuk agar langsung menguasai kontrol unik game ini:
1. **Detik 0–25 (Mansion Kedatangan):** Masuk ke **MAP-00A Mansion Velmoria**, diarahkan berjalan dengan **Analog Kiri / `WASD`** menghampiri **4 Pintu Besar Asrama** (atau Segel Ritual) untuk memilih Asrama dan menerima Seragam Default.
2. **Detik 25–60 (Uji Mantra Pertama):** Masuk ke Aula Besar, muncul boneka latihan + panduan visual menggambar **1 mantra dasar (*Lumen Bolt*)** di Pad Gestur Kanan hingga mengenai target (termasuk pengenalan efek *Perfect Cast*).
3. **Detik 60–120 (Rekam Gestur Sendiri Pertama):** Mentor Asrama langsung memberikan mini-ujian cepat membuka mantra ke-2 (*Aegis Ward* atau mantra khas awal), lalu memandu pemain **menggambar & menyimpan pola gestur pilihannya sendiri (3x kalibrasi)** ke *Kodeks Velmoria*—selesai dan langsung bebas berpetualang ke Map Tingkat 1 atau buat Room 4 Digit!

---

### FR-11: Audio, Efek Suara (SFX), Dentingan Pedang, & *Haptic Feedback*
1. **Efek Suara Pertempuran & Dunia (SFX):**
   - **Benturan Senjata & Pedang (*Sword Clash & Steel Impact*):** Efek suara pedang bertempur/beradu baja untuk musuh ksatria bersenjata pedang (*Ksatria Abu*, *Pengawal Ordo Gerhana*), benturan serangan fisik yang ditangkis *Aegis Ward*, maupun efek tebasan energi senjata sihir.
   - **Suara Gestur & Mantra:** Desiran cahaya saat jari menggambar di kanvas, *chime* magis renyah untuk **Perfect Cast**, dentuman api (*Ignis Flare*), sambaran petir (*Tempest Arc*), angin bayangan (*Umbra Step*), dan gemerincing cahaya pemulihan (*Verdant Bloom*).
   - **Suara Lingkungan & UI:** Derit megah **4 Pintu Besar Mansion** saat mengayun terbuka, gemericik kolam/api obor, bunyi kaca botol saat *drop*/memakai ramuan & racun, serta ledakan fanfare saat **Poin Asrama Tertahan** masuk ke papan skor.
2. **Musik Latar (BGM) Dinamis:** Musik tematik ringan untuk Mansion/Aula, ketegangan eksplorasi di Hutan/Menara/Katakomba, dan orkestra fantasi epik saat melawan **Lord Malrik** atau Duel PvP.
3. **Kontrol Audio & Getar HP (*Haptic*):**
   - Pengaturan terpisah: slider volume **BGM**, **SFX**, serta tombol **Mute** cepat.
   - Implementasi *Web Audio API Unlock* pada sentuhan pertama agar suara berjalan mulus di **Safari iPhone (iOS)**.
   - Getaran lembut (*Haptic* via `navigator.vibrate`) di HP yang mendukung saat *Perfect Cast*, benturan pedang/perisai, atau terkena serangan Boss (dapat dimatikan di Pengaturan).

---

### FR-12: Penanganan Khusus Layar HP (*Portrait* → *Landscape*, Notch iPhone, & Kidal)
1. **Transisi Orientasi Cerdas:**
   - **Halaman Awal (Pilih Grafik & Halaman Login / Daftar):** Mendukung tampilan **Portrait (tegak) maupun Landscape** agar pemain HP mudah mengetik login/daftar dengan nyaman.
   - **Saat Masuk Permainan (3D Mansion / Petualangan / Duel):** Menggunakan mode **Landscape (mendatar)**; jika perangkat masih tegak (*portrait*), muncul layar peringatan ramah *"Putar HP ke posisi mendatar (Landscape) untuk bermain"* beserta tombol **Layar Penuh (*Fullscreen*)**.
2. **Safe Area iPhone & Android:** Seluruh elemen HUD, Analog Kiri, Pad Gestur Kanan, dan Slot Ramuan menggunakan padding aman (`env(safe-area-inset-*)`) agar tidak tertutup *Notch / Dynamic Island* dan tidak bentrok dengan *Home Bar* swipe iOS.
3. **Mode Kidal (*Left-Handed Swap*):** Tersedia opsi di Pengaturan untuk menukar posisi Analog gerak ke sisi kanan dan Pad Gestur Sihir ke sisi kiri.

---

## 4. Arsitektur Teknis & Persyaratan Non-Fungsional (NFR)

### 4.1 Rekomendasi Tech Stack
| Lapisan | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Frontend 3D & UI** | **Three.js + TypeScript + Vite** | Ringan dimuat di Chrome Android, Safari iOS, dan PC; kontrol penuh atas 3 mode grafik, shader rune, *InstancedMesh*, & pantulan |
| **Input & Gestur** | **Pointer Events API + `$1 Unistroke Recognizer`** | Multi-touch independen per `pointerId` (analog kiri + pad gestur kanan + kamera atas), `touch-action: none` anti-scroll Safari iOS |
| **Multiplayer Server** | **Node.js + Express + Socket.IO** | Sinkronisasi state 3D *real-time* (20 Hz), manajemen Room 4 digit angka, matchmaking duel, & kalkulasi Poin Asrama |
| **Database & Auth** | **SQLite** *(MVP)* → **PostgreSQL** *(Produksi)* + **JWT / bcrypt** | Menyimpan akun permanen, migrasi mulus *Guest → User*, preset kustomisasi karakter, pola koordinat gestur kustom, & papan skor Piala Asrama |

### 4.2 Skema Data Inti
- **`accounts`:** `id`, `username`, `password_hash`, `is_guest`, `guest_expires_at` *(TTL 5 menit saat tab ditutup/idle)*, `house_id` (`pyrendor|vesperyn|aetheris|alderhart`), `last_house_change_at`, `level`, `xp`, `astral_ink`, `pending_house_points`, `created_at`.
- **`character_loadouts`:** `account_id`, `gaya_rambut`, `warna_rambut`, `bentuk_muka`, `gaya_mata`, `warna_mata`, `warna_kulit`, `aksesoris_muka`, `pakaian_id`, `jubah_id`, `sepatu_id`, `topi_id`, `tongkat_id`, `unlocked_items_json`.
- **`inventory_consumables`:** `account_id`, `item_id` *(crimson_elixir, aether_draught, poison_vial, phoenix_tear, dll.)*, `qty`, `quick_slot_index`.
- **`custom_gestures`:** `account_id`, `spell_id`, `mastery_xp`, `templates_json` *(3 sampel koordinat titik ter-normalisasi untuk `$1 Recognizer`)*.
- **`house_cup_weekly`:** `week_key`, `house_id`, `total_points`, `winner_announced`.
- **`active_rooms` (In-Memory Redis/Node):** `room_code_4digit`, `host_id`, `host_house`, `mode` (`coop|pvp`), `map_id`, `players[]`, `disconnected_grace_map` *(30 detik)*, `status`.

### 4.3 Target Performa & Keamanan (NFR)
- **Target Frame Rate:** Minimal **30–60 FPS stabil** di HP kelas menengah (Mode Sedang) dan HP standar (Mode Ringan), serta **60 FPS Full HD** di PC (Mode Tinggi).
- **Optimasi Browser Mobile:** Ukuran unduhan awal < 10 MB berkat tekstur PBR prosedural/ringan & *InstancedMesh*; menonaktifkan *pinch-zoom*, *pull-to-refresh*, dan *text-selection* pada iOS Safari & Android Chrome.
- **Keamanan, *Deployment* Online (`HTTPS/WSS`), & Anti-Cheat Dasar:** Produksi wajib berjalan di atas **`HTTPS` + `WSS` (WebSocket Aman)** agar *Fullscreen*, audio Safari iOS, salin/bagikan link room (`Web Share API`), dan koneksi multiplayer lancar di semua browser HP & PC. Validasi kode room 4 digit, kunci room/kick, *cooldown* mantra, perhitungan hadiah *Astral Ink* & *Poin Asrama*, serta konversi *Pending Points* dilakukan di sisi server (*server-authoritative*).

### 4.4 Target Metrik Keberhasilan Produk (*Key Performance Indicators / KPI*)
| Metrik (KPI) | Target Awal | Tujuan Pengukuran |
| :--- | :---: | :--- |
| **Penyelesaian Tutorial 2 Menit (FTUE)** | ≥ 75% pemain baru | Memastikan alur Mansion 4 Pintu + Analog/Gestur + Rekam Gestur mudah dipahami |
| **Konversi Guest → Akun Terdaftar** | ≥ 30% pemain Guest | Mengukur efektivitas mekanik *Poin Asrama Tertahan (Pending)* & *Custom Gesture* |
| **Stabilitas FPS di Perangkat HP** | ≥ 30 FPS (Ringan/Sedang), ≥ 55 FPS (PC) | Memvalidasi optimasi 3 Mode Grafik, bayangan, & pantulan |
| **Rasio Sesi Mabar Room 4 Digit** | ≥ 40% total sesi main | Mengukur kemudahan mabar lintas perangkat (HP ↔ PC) & daya tarik Bonus Aliansi |
| **Retensi Mingguan (Piala Asrama)** | ≥ 25% balik di minggu ke-2 | Mengukur efektivitas persaingan mingguan 4 Asrama |

---

## 5. Inventaris Aset Workspace & Roadmap 3 Tahap

### Aset yang Sudah Tersedia di `d:\GameSihir`
- **Master PRD:** [PRD.md](file:///d:/GameSihir/PRD.md) & [DESAIN_GAME.md](file:///d:/GameSihir/DESAIN_GAME.md)
- **Folder Karakter (`karakter/`):** [index.html](file:///d:/GameSihir/karakter/index.html) (Studio 3D 3 Sisi & Galeri), 10 lembar konsep 3 sisi HD (`konsep_3_sisi/01_kaelen_ashford.jpg` s.d. `10_lord_malakor.jpg`), 2 lembar referensi modular (`kustomisasi/`), [data_karakter.json](file:///d:/GameSihir/karakter/data_karakter.json), dan [katalog_karakter.md](file:///d:/GameSihir/karakter/katalog_karakter.md).
- **Folder Maps (`maps/`):** [index.html](file:///d:/GameSihir/maps/index.html) (Studio 3D 8 Map + Modal 3 Mode Grafik + Uji Jalan Kamera Hybrid + Denah 2D), [data_maps.json](file:///d:/GameSihir/maps/data_maps.json), dan [katalog_maps.md](file:///d:/GameSihir/maps/katalog_maps.md).

### Roadmap Pengembangan 3 Tahap Realistis

#### Tahap 1 — **MVP Playable (Prioritas Eksekusi Pertama)**
- Layar pilih **3 Mode Grafik (Ringan / Sedang / Tinggi)** saat game dibuka (boleh *Portrait* di layar awal/login, lalu arahan otomatis ke **Landscape** saat masuk 3D + dukungan *Safe Area iPhone* & opsi *Mode Kidal*).
- Halaman **Login + Daftar + "Masuk Tanpa Daftar"** (dengan **masa tenggang Guest 5 menit** jika tab ditutup/refresh, status *Pending Points*, & upgrade akun di tengah permainan).
- Alur kedatangan langsung di **MAP-00A Mansion Velmoria (4 Pintu Besar Asrama)** + **Tutorial 2 Menit Pertama (FTUE)** → masuk **Aula Besar (MAP-00)** & **Map Petualangan Tingkat 1–4** + **Arena Duel PvP**.
- Karakter 3D Anime-Fantasy modular (Seragam Default → Zirah & Tongkat berefek) + papan info Mentor awal + **Menu Inventaris (Perlengkapan + *Drop* Ramuan & Racun pakai di Slot Cepat)** + Pelacak Quest.
- Kontrol **Multi-Touch Analog Kiri + Pad Gestur Kanan** (`WASD` + Mouse di PC) + **Kamera Hybrid 360°** + warna goresan & *Perfect Cast* sesuai asrama + sistem **Mana (MP), Cooldown, Indikator Serangan Boss (*Telegraph*), & *Revive* rekan tim** (Game Over jika seluruh tim tumbang).
- Sistem **1 mantra awal (*Lumen Bolt*) → Latihan/Quest buka mantra baru → Kalibrasi 3x & simpan gestur buatan sendiri** di *Kodeks Velmoria*.
- **Audio SFX & BGM** (termasuk suara **benturan pedang/senjata**, sihir, pintu Mansion, ramuan, *Perfect Cast*) + *Haptic* HP + **Minimap Radar & Indikator Ping** + **Quick-Chat**, **Bagikan Link Room (`?room=XXXX`, Salin Link + Pilihan Sosmed, *Instant Join* Tanpa Login pilih karakter & nama saja)**, **Reconnect 30 detik**, *Dynamic Scaling* 1–4 pemain, & anti-spam pada **Multiplayer Room 4 Digit**.
- *Kriteria Selesai MVP:* Dua perangkat (misal PC + HP) dapat membuka game, memilih mode grafik, masuk lewat Mansion 4 Pintu atau langsung **klik link undangan Room (`?room=XXXX`) sebagai Guest (pilih karakter & nama tanpa login)**, menyelesaikan tutorial 2 menit & merekam gestur mantra baru, bergabung di 1 Room 4 Digit, memakai ramuan/racun & saling *revive* melawan Boss, lalu mendaftar akun di tengah permainan tanpa kehilangan progres.

#### Tahap 2 — **Backend Aktif, Persisten, & Piala Asrama Global**
- Database persisten penuh untuk akun, kustomisasi karakter, inventaris zirah/tongkat, dan template gestur kustom antar sesi.
- Papan skor **Piala Asrama (*House Cup*) mingguan** global dengan animasi **Poin Tertahan (*Pending*)** meledak masuk saat *Guest* mendaftar akun.
- Sistem quest lengkap untuk seluruh **9 mantra** dan 4 jalur affinity Mentor Asrama.

#### Tahap 3 — **Pengalaman Sosial Lanjutan & Event Musiman**
- **4 Ruang Rekreasi (*Common Room*)** interaktif penuh sebagai lobi sosial Room 4 Digit sesuai asrama pembuat room.
- **Ritual Penentuan Asrama 15 detik** interaktif berbasis goresan spontan di kanvas gestur kanan.
- Event **Derby Antar-Asrama** akhir pekan, spanduk juara otomatis di Aula & Mansion, aura tongkat juara, serta gelar profil *"Penjaga Piala"*.

---

## 6. Panduan Handoff untuk AI / Tim Pengembang

Dokumen [PRD.md](file:///d:/GameSihir/PRD.md) ini dirancang sebagai **spesifikasi konsep lengkap siap implementasi**. Saat menyerahkan proyek ini ke AI atau tim pengembang untuk tahap *coding* produksi, sertakan seluruh paket konsep di `d:\GameSihir\`:
1. **Master PRD:** `PRD.md` (aturan main, UX multi-touch & kamera hybrid, 4 pilar asrama, 9 mantra & custom gesture, sistem login/guest 5 menit, link room 4 digit, audio pedang/sihir, visual RPG realistis + kilauan matahari + senjata bercahaya, & skema teknis).
2. **Paket Desain Karakter (`karakter/`):** 10 gambar konsep HD 3 sisi (`konsep_3_sisi/*.jpg`), 2 lembar referensi modular (`kustomisasi/*.jpg`), `data_karakter.json`, dan preview interaktif `karakter/index.html`.
3. **Paket Desain Maps (`maps/`):** `data_maps.json`, `katalog_maps.md`, dan preview 3D/Denah 2D `maps/index.html` sebagai acuan layout 8 map (dimulai dari `MAP-00A` Mansion 4 Pintu Asrama) beserta standar arsitektur realistis, tekstur PBR, bayangan, pantulan, dan pencahayaan sinar matahari (*God Rays*).
