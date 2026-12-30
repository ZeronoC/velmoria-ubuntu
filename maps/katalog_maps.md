# Katalog Desain & Kriteria Maps — **Akademi Sihir Velmoria**

Dokumen ini merinci seluruh **8 Map utama** (dimulai dari **Mansion Velmoria dengan 4 Pintu Besar Asrama** saat pemain baru login/datang, Aula Besar, 4 Map Petualangan Bertingkat, Arena Duel PvP, serta **4 variasi Ruang Rekreasi Asrama**) yang dibutuhkan untuk **Akademi Sihir Velmoria**, lengkap dengan kriteria **HD Texture**, **Benda-Benda Lingkungan**, **Bayangan**, **Pantulan**, serta penerapan **3 Mode Grafik (Ringan, Sedang, Tinggi)** agar berjalan mulus di browser **Android, iPhone, dan PC**.

> **Cara membuka Studio Preview Maps 3D & Denah Taktis:**  
> Buka file [index.html](file:///d:/GameSihir/maps/index.html) langsung di browser. Saat baru dibuka akan muncul **pilihan 3 Mode Grafik (Ringan / Sedang / Tinggi)** persis seperti konsep game, lalu kamu bisa menjelajahi seluruh map secara **3D HD** (termasuk mencoba langsung jalan dengan **Analog Kiri / `WASD` + Kamera Hybrid**) maupun melihat **Denah 2D Taktis & Kriterianya**!

---

## 1. Kriteria Teknis 3 Mode Grafik di Seluruh Map

| Kriteria | Mode Ringan *(HP Standar)* | Mode Sedang *(HP Menengah / Laptop)* | Mode Tinggi *(PC / HP Flagship)* |
| :--- | :--- | :--- | :--- |
| **Resolusi (DPR)** | `1.0x` tajam, ringan di GPU | Hingga `1.5x` + *Anti-Aliasing* | Penuh hingga `2.0x` (Retina HD) + *Anti-Aliasing* |
| **Tekstur & Arsitektur Map** | Bangunan arsitektur realistis versi hemat poligon + tekstur HD diffuse tetap tampil jelas di semua map | Arsitektur realistis penuh + tekstur HD **Normal/Bump Map** (permukaan batu, kayu, marmer timbul) | Arsitektur realistis detail maksimal + tekstur HD **PBR lengkap** (*Albedo + Normal + Roughness + Metalness + AO*) |
| **Pencahayaan & Kilauan Matahari** | Pencahayaan hangat + kilau matahari ringan | Pencahayaan dinamis + *rim light* + **berkas cahaya matahari (*God Rays*) ringan** & *specular glint* | **Pencahayaan sinematik RPG penuh**: *Volumetric God Rays / Sunbeams* menembus jendela kaca patri & pepohonan, *sun lens flare* halus, & pendar cahaya senjata/mantra (*Bloom*) |
| **Benda Lingkungan** | Semua benda utama & pelindung (*cover*) tetap ada (*Instanced*) | Benda lengkap + properti detail (kuali, rak, lentera, kristal) | Benda lengkap + dekorasi atmosfer ekstra (lilin melayang, abu bara, debu cahaya) |
| **Bayangan (*Shadows*)** | Bayangan lembut ringan di bawah objek utama | **Bayangan dinamis real-time** (`1024px PCFShadowMap`) | **Bayangan halus resolusi tinggi** (`2048px PCFSoftShadowMap`) |
| **Pantulan (*Reflections*)** | Kilau ringan (*specular*) pada marmer, air, lava, & logam | **Pantulan PBR mengkilap** & refleksi lembut pada lantai/kolam | **Pantulan cermin real-time (*Planar Mirror Reflection*)** pada lantai marmer, kolam air, lava, & obsidian |

---

## 2. Daftar Lengkap 8 Map yang Dibutuhkan

| Kode | Nama Map | Kategori & Tingkat | Tekstur, Benda, Bayangan & Pantulan Utama | Musuh / Boss & Hadiah Utama |
| :-: | :--- | :--- | :--- | :--- |
| **MAP-00A** | **Mansion Velmoria — Gerbang 4 Pintu Asrama** | Mansion Masuk (Saat Login / Datang) | Foyer mansion megah berlantai **marmer cermin penuh**, lampu gantung kristal, tangga kembar balkon, Segel Ritual di tengah, & **4 Pintu Besar Asrama** raksasa (Pyrendor, Vesperyn, Aetheris, Alderhart) yang membuka otomatis saat didekati. | Gerbang kedatangan pertama saat Login / Masuk Tanpa Daftar → Memilih/Ritual Asrama, menerima Seragam Default, dan masuk ke Ruang Rekreasi Asrama atau Aula Besar. |
| **MAP-00** | **Aula Besar & Halaman Akademi Velmoria** | Hub Utama (Lv 1+) | Lantai marmer hitam-emas **berpantulan**, 8 pilar berobor, lilin melayang, 4 spanduk asrama, Podium Piala Asrama, 4 Pos Mentor, & **Waystone Room 4 Digit**. | Zona Aman + Boneka Target Latihan → Buka *Lumen Bolt* & *Aegis Ward*, ambil Quest Mentor, buat Room 4 Digit. |
| **MAP-01** | **Hutan Kabut Velmoria** *(Whispering Woods)* | Petualangan Tingkat 1 (Lv 1–5) | Jalan batu berlumut & rumput gelap, 22+ pohon kabut, gerbang reruntuhan, 6 lentera hangat, & **Kolam Mata Air berpantulan**. | *Wisp Kabut, Serigala Bayangan*, Boss **Penjaga Akar Kuno** → Buka *Ignis Flare / Umbra Step*, Zirah Tier 1 (*Mantle Penjaga Hutan*), Tongkat *Ek Kuno Inti Amber*. |
| **MAP-02** | **Menara Kristal & Pustaka Kuno** *(Arcane Spire)* | Petualangan Tingkat 2 (Lv 5–10) | Ubin safir-emas **berpantulan**, 8 rak buku raksasa, 4 meja alkimia berkuali menyala, astrolabe berputar, & Kristal Aether melayang. | *Grimoire Hidup, Golem Kristal*, Boss **Arsiparis Gerhana** → Buka *Verdant Bloom / Chrono Pulse / Tempest Arc*, Zirah Tier 2 (*Jubah Rune Aetheris / Shadow Alchemist*), Tongkat *Aether/Serpent Willow*. |
| **MAP-03** | **Katakomba Bara** *(Cinder Catacombs)* | Petualangan Tingkat 3 (Lv 10–15) | Batu basal vulkanik retak, jembatan batu, 8 pilar berkuali api raksasa, & **sungai lava berpendar berpantulan merah-emas**. | *Roh Bara, Ksatria Abu*, Boss **Ifrit Penjaga Gerbang** → Buka *Umbra Bind*, Zirah Tier 3 (*Plat Ksatria Pyrenguard*), Tongkat *Phoenix Ebony Bara*. |
| **MAP-04** | **Benteng Gerhana** *(Eclipse Citadel)* | Raid Boss Tingkat 4 (Lv 15–20) | **Lantai marmer obsidian cermin penuh**, Cincin Gerhana ungu-merah raksasa di langit, 8 pilar obsidian retak, & Tahta **Lord Malrik**. | *Pengawal Ordo Gerhana*, Boss Utama **Lord Malrik** → Buka *Astral Nova*, Zirah Tier 4 (*Archmage Gerhana*), Tongkat Legendaris (*Relik Bintang Utara / Staf Gerhana*), **Bonus Aliansi Lintas Asrama +15% Astral Ink**. |
| **MAP-05** | **Arena Duel Agung Velmoria** | Arena PvP 1v1 & 2v2 | Panggung bundar marmer **berpantulan** 100% simetris, 4 pilar *cover* adil, tribun melingkar, & 4 spanduk asrama (tajuk *"Pyrendor vs Aetheris"*). | Duel murni adu gestur (100% adil) → Sumbang **Poin Piala Asrama** (atau *Pending* untuk Guest) & *Astral Ink*. |
| **MAP-06** | **Ruang Rekreasi 4 Asrama** *(Common Rooms)* | Lobi Room 4 Digit Tematik | Berubah dinamis sesuai asrama pembuat room: **Pyrendor** (Menara Perapian), **Vesperyn** (Pustaka Bawah Danau), **Aetheris** (Observatorium Bintang), **Alderhart** (Rumah Kaca Hangat). | Lobi persiapan mabar 1–4 pemain, latihan gestur santai, & cermin kustomisasi karakter. |

---

## 3. Prinsip Desain Layout untuk Kontrol Multi-Touch & Kamera Hybrid
1. **Ruang Gerak Luas & Bebas Macet:** Setiap map memiliki lebar arena minimal `24–40 meter` dengan jarak antar pilar/benda cukup lega agar karakter mudah menghindar memakai **Analog Kiri**.
2. **Zona Pelindung (*Cover*) Jelas:** Benda lingkungan (pilar, rak buku, gerbang batu) ditempatkan dengan jarak terukur sehingga berguna untuk taktik berlindung saat merapal gestur mantra di **Pad Kanan**.
3. **Landmark & Orientasi Visual:** Setiap map punya titik pusat (*focal point* seperti Waystone, Kristal Aether, Cincin Gerhana, atau Perapian) agar pemain tidak pernah bingung arah saat memutar **Kamera Hybrid 360°**.
4. **Siap Mabar 4 Pemain:** Setiap map memiliki 4 titik *spawn* formasi tim yang jelas di [data_maps.json](file:///d:/GameSihir/maps/data_maps.json).
