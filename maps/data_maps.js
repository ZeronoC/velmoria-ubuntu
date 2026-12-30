// Data Maps & Kriteria Akademi Sihir Velmoria
window.VELMORIA_MAPS_DATA = {
  "game": "Akademi Sihir Velmoria",
  "versiSkema": "1.0",
  "modeGrafik": {
    "ringan": {
      "nama": "Ringan",
      "target": "HP Android / iPhone Standar (Hemat Baterai & FPS Stabil)",
      "dprMax": 1.0,
      "antialias": false,
      "bayangan": "Bayangan lembut ringan di bawah objek utama (hemat GPU)",
      "pantulan": "Kilau cahaya PBR ringan pada lantai marmer, air, & logam",
      "tekstur": "Tekstur HD diffuse (512px prosedural ringan)",
      "bendaEkstra": false,
      "partikelSkala": 0.45
    },
    "sedang": {
      "nama": "Sedang",
      "target": "HP Menengah & Laptop (Seimbang HD)",
      "dprMax": 1.5,
      "antialias": true,
      "bayangan": "Bayangan dinamis real-time (1024px PCFShadowMap)",
      "pantulan": "Pantulan PBR mengkilap & refleksi lembut pada lantai/kolam",
      "tekstur": "Tekstur HD + Bump/Normal Map timbul",
      "bendaEkstra": true,
      "partikelSkala": 0.8
    },
    "tinggi": {
      "nama": "Tinggi",
      "target": "PC & HP Flagship (Full HD Maksimal)",
      "dprMax": 2.0,
      "antialias": true,
      "bayangan": "Bayangan halus resolusi tinggi (2048px PCFSoftShadowMap)",
      "pantulan": "Pantulan cermin real-time (Planar Mirror Reflection) di lantai marmer/air/obsidian + PBR penuh",
      "tekstur": "Tekstur HD PBR lengkap (Diffuse + Bump + Roughness/Metalness)",
      "bendaEkstra": true,
      "partikelSkala": 1.35
    }
  },
  "maps": [
    {
      "id": "00a_mansion_gerbang",
      "kode": "MAP-00A",
      "nama": "Mansion Velmoria â€” Gerbang 4 Pintu Asrama",
      "subjudul": "Lobi Kedatangan Pertama Saat Login / Masuk Tanpa Daftar",
      "kategori": "Mansion Masuk",
      "tingkat": 0,
      "levelRekomendasi": "Gerbang Utama (Saat Login / Datang)",
      "kapasitasPemain": "Solo & Lobi Kedatangan Pemain Online",
      "ukuranArena": { "lebar": 38, "panjang": 32, "bentuk": "Foyer Mansion Megah" },
      "suasana": {
        "langit": "#13101d",
        "kabut": "#1a1529",
        "kepadatanKabut": 0.013,
        "cahayaUtama": "#ffe8bc",
        "cahayaAksen": "#eab308",
        "deskripsi": "Lobi foyer mansion sihir megah berlantai marmer cermin, lampu gantung kristal emas, tangga kembar bangsawan, dan 4 Pintu Besar Asrama (Pyrendor, Vesperyn, Aetheris, Alderhart) yang berdiri megah di hadapan pemain begitu login atau datang."
      },
      "kriteriaVisual": {
        "teksturMap": "Lantai marmer krem-gelap berurat emas sangat mengkilap, 4 jalur karpet penuntun warna asrama, dinding batu mansion klasik, dan kusen kayu-logam berukir.",
        "bendaLingkungan": [
          "4 Pintu Besar Asrama raksasa (tinggi 6.5m) dengan bingkai, aura, & lambang menyala khas Pyrendor, Vesperyn, Aetheris, dan Alderhart",
          "Lampu gantung kristal emas (Chandelier) raksasa melayang di langit-langit foyer",
          "Tangga kembar mansion & balkon lantai atas tempat berkibarnya spanduk Juara Piala Asrama",
          "Segel Ritual Penentuan Asrama berputar di tengah lantai marmer",
          "8 Obor pilar klasik & cermin kustomisasi karakter di sisi kiri-kanan foyer"
        ],
        "bayangan": "Bayangan hangat lampu gantung kristal, pilar tangga, dan bingkai 4 pintu besar jatuh dramatis ke lantai marmer.",
        "pantulan": "Lantai marmer foyer memantulkan cahaya 4 pintu besar asrama (merah, zamrud, safir, amber), lampu gantung kristal, dan karakter yang berjalan mendekat."
      },
      "gameplay": {
        "fungsi": "Ruang kedatangan pertama setelah Login / Masuk Tanpa Daftar. Pemain baru bisa menghampiri & melihat aura ke-4 Pintu Besar Asrama (atau pakai Segel Ritual 15 detik di tengah lantai) lalu melangkah masuk untuk memilih asrama. Pemain lama bisa langsung masuk ke pintu asramanya atau naik ke Aula Besar & Ekspedisi.",
        "musuh": ["Tidak ada (Zona Kedatangan Aman)"],
        "boss": "Tidak ada",
        "hadiah": ["Pemilihan / Ritual Penentuan Asrama", "Seragam Default Akademi sesuai Pintu Asrama", "Akses ke Common Room & Aula Besar Velmoria"]
      },
      "titikDenah": {
        "spawnPemain": [[0, 11], [-2, 12], [2, 12], [0, 13.5]],
        "interaksi": [
          { "nama": "Pintu Pyrendor", "x": -11.5, "z": -9.5, "tipe": "lava" },
          { "nama": "Pintu Vesperyn", "x": -4.0, "z": -11.5, "tipe": "water" },
          { "nama": "Pintu Aetheris", "x": 4.0, "z": -11.5, "tipe": "portal" },
          { "nama": "Pintu Alderhart", "x": 11.5, "z": -9.5, "tipe": "trophy" },
          { "nama": "Segel Penentuan", "x": 0, "z": 1.5, "tipe": "target" },
          { "nama": "Akses Aula Besar", "x": 0, "z": 13, "tipe": "mentor" }
        ],
        "zonaPantulan": "Seluruh lantai marmer utama foyer mansion & depan 4 pintu asrama"
      }
    },
    {
      "id": "00_aula_akademi",
      "kode": "MAP-00",
      "nama": "Aula Besar & Halaman Akademi Velmoria",
      "subjudul": "Hub Utama â€¢ Lobi Sosial â€¢ Portal Waystone 4 Digit",
      "kategori": "Hub Utama",
      "tingkat": 0,
      "levelRekomendasi": "Semua Level (Lv 1+)",
      "kapasitasPemain": "Solo & Lobi Online (Room 4 Digit)",
      "ukuranArena": { "lebar": 34, "panjang": 34, "bentuk": "Persegi Kastil" },
      "suasana": {
        "langit": "#0e1528",
        "kabut": "#131c33",
        "kepadatanKabut": 0.014,
        "cahayaUtama": "#ffe9be",
        "cahayaAksen": "#60a5fa",
        "deskripsi": "Aula megah bergaya kastil sihir hangat dengan lantai marmer hitam-emas berpantulan, lilin melayang, obor dinding, dan spanduk 4 asrama."
      },
      "kriteriaVisual": {
        "teksturMap": "Ubin marmer gelap berurat emas, karpet merah-biru aula tengah, dan dinding batu kastil berukir rune.",
        "bendaLingkungan": [
          "8 Pilar batu kastil berbingkai emas & obor menyala",
          "Portal Waystone Kristal (Kode Room 4 Digit) berputar di tengah",
          "4 Spanduk Asrama (Pyrendor, Vesperyn, Aetheris, Alderhart) + Podium Piala Asrama",
          "4 Pos Mentor Awal (Prof. Gideon, Madam Selene, Prof. Thaddeus, Prof. Brielle)",
          "Lilin melayang & rak buku kuno di sisi aula",
          "Lingkaran Latihan Sihir Dasar & Boneka Target Latihan"
        ],
        "bayangan": "Bayangan pilar, karakter, Waystone, dan podium jatuh memanjang dari cahaya jendela tinggi & obor hangat.",
        "pantulan": "Lantai marmer aula mengkilap memantulkan pilar, cahaya Waystone, spanduk asrama, dan bayangan karakter."
      },
      "gameplay": {
        "fungsi": "Ambil Quest Mentor, Latihan Sihir & Rekam Gestur Kustom, Kustomisasi Karakter/Zirah/Tongkat, cek Papan Skor Piala Asrama, serta Buat/Gabung Room 4 Digit.",
        "musuh": ["Boneka Latihan Sihir (Target uji gestur & Perfect Cast)"],
        "boss": "Tidak ada (Zona Aman)",
        "hadiah": ["Mantra Dasar: Lumen Bolt", "Mantra Latihan: Aegis Ward", "Akses Quest 4 Mentor"]
      },
      "titikDenah": {
        "spawnPemain": [[0, 11], [-2, 11], [2, 11], [0, 13]],
        "interaksi": [
          { "nama": "Waystone 4 Digit", "x": 0, "z": 0, "tipe": "portal" },
          { "nama": "Piala Asrama", "x": 0, "z": -11, "tipe": "trophy" },
          { "nama": "Mentor Pyrendor", "x": -10, "z": -7, "tipe": "mentor" },
          { "nama": "Mentor Vesperyn", "x": 10, "z": -7, "tipe": "mentor" },
          { "nama": "Mentor Aetheris", "x": -10, "z": 6, "tipe": "mentor" },
          { "nama": "Mentor Alderhart", "x": 10, "z": 6, "tipe": "mentor" },
          { "nama": "Target Latihan", "x": 0, "z": 6, "tipe": "target" }
        ],
        "zonaPantulan": "Seluruh lantai marmer utama aula tengah"
      }
    },
    {
      "id": "01_hutan_kabut",
      "kode": "MAP-01",
      "nama": "Hutan Kabut Velmoria",
      "subjudul": "Whispering Woods â€¢ Petualangan Tingkat 1",
      "kategori": "Petualangan",
      "tingkat": 1,
      "levelRekomendasi": "Lv 1 â€“ 5 (Pemula)",
      "kapasitasPemain": "Solo atau Co-op 2â€“4 Pemain (Room 4 Digit)",
      "ukuranArena": { "lebar": 38, "panjang": 38, "bentuk": "Lembah Hutan Terbuka" },
      "suasana": {
        "langit": "#0d1f22",
        "kabut": "#143033",
        "kepadatanKabut": 0.022,
        "cahayaUtama": "#c7f9e5",
        "cahayaAksen": "#34d399",
        "deskripsi": "Hutan sihir malam berkabut hijau kebiruan dengan jalan batu berlumut, lentera tua hangat, gerbang reruntuhan, dan kolam air berpendar."
      },
      "kriteriaVisual": {
        "teksturMap": "Tanah lumut hutan gelap, jalan setapak batu kuno bertekstur, dan permukaan kolam air jernih berpendar.",
        "bendaLingkungan": [
          "22+ Pohon hutan kuno (instanced) dengan kanopi berlapis",
          "Gerbang batu reruntuhan berukir rune alam",
          "6 Lentera gantung cahaya hangat di sepanjang jalan batu",
          "Kolam Mata Air Sihir di sisi timur dengan teratai bercahaya",
          "Batu altar kuno, semak berpendar, & peti harta kayu-emas"
        ],
        "bayangan": "Bayangan tajuk pohon, gerbang reruntuhan, dan karakter jatuh lembut di atas rumput & jalan batu.",
        "pantulan": "Kolam Mata Air Sihir memantulkan cahaya lentera, gerbang batu, bulan, dan proyektil mantra yang melintas."
      },
      "gameplay": {
        "fungsi": "Map petualangan pertama untuk melatih gerak analog kiri + gestur kanan, berburu bahan esensi awal, dan membuka sihir tingkat 1.",
        "musuh": ["Wisp Kabut", "Serigala Bayangan", "Penjaga Lumut"],
        "boss": "Penjaga Akar Kuno (Mini-Boss Tingkat 1)",
        "hadiah": ["Sihir Baru: Ignis Flare / Umbra Step", "Zirah Tier 1: Mantle Penjaga Hutan (+24 DEF)", "Tongkat: Ek Kuno Inti Amber (+28 MAG)", "Astral Ink & Esensi Hutan"]
      },
      "titikDenah": {
        "spawnPemain": [[0, 14], [-2.5, 14], [2.5, 14], [0, 16]],
        "interaksi": [
          { "nama": "Gerbang Masuk", "x": 0, "z": 12, "tipe": "portal" },
          { "nama": "Kolam Pantulan", "x": 8, "z": 1, "tipe": "water" },
          { "nama": "Altar Quest", "x": -9, "z": -1, "tipe": "mentor" },
          { "nama": "Boss Akar Kuno", "x": 0, "z": -11, "tipe": "boss" }
        ],
        "zonaPantulan": "Kolam Mata Air Sihir & genangan batu basah di tengah jalur"
      }
    },
    {
      "id": "02_menara_kristal",
      "kode": "MAP-02",
      "nama": "Menara Kristal & Pustaka Kuno",
      "subjudul": "Arcane Spire â€¢ Petualangan Tingkat 2",
      "kategori": "Petualangan",
      "tingkat": 2,
      "levelRekomendasi": "Lv 5 â€“ 10 (Menengah)",
      "kapasitasPemain": "Solo atau Co-op 2â€“4 Pemain (Room 4 Digit)",
      "ukuranArena": { "lebar": 34, "panjang": 34, "bentuk": "Ruang Menara Oktagonal" },
      "suasana": {
        "langit": "#0c1433",
        "kabut": "#131e4a",
        "kepadatanKabut": 0.016,
        "cahayaUtama": "#bfdbfe",
        "cahayaAksen": "#38bdf8",
        "deskripsi": "Lantai atas menara pustaka sihir dengan ubin batu safir-emas mengkilap, rak buku raksasa melingkar, kristal biru melayang, dan meja alkimia."
      },
      "kriteriaVisual": {
        "teksturMap": "Ubin batu safir geometris berbingkai perunggu-emas mengkilap dan dinding batu biru tua berukir rasi bintang.",
        "bendaLingkungan": [
          "8 Rak buku raksasa bertingkat di keliling ruang menara",
          "Kristal Aether besar berputar & melayang di tengah ruangan",
          "4 Meja Alkimia lengkap dengan kuali ramuan berpendar zamrud-ungu",
          "Cincin astrolabe perunggu raksasa melayang di atas langit-langit",
          "Jendela kaca patri tinggi & lembaran buku melayang"
        ],
        "bayangan": "Bayangan rak buku tinggi, meja alkimia, dan kristal melayang terproyeksi tajam di atas lantai safir.",
        "pantulan": "Seluruh lantai ubin safir-kristal memantulkan cahaya kristal biru, kuali alkimia, dan jejak sihir pemain."
      },
      "gameplay": {
        "fungsi": "Pertarungan taktis memanfaatkan rak buku & meja sebagai pelindung (cover), ujian akurasi pola rune, dan berburu perlengkapan Tier 2.",
        "musuh": ["Grimoire Hidup", "Golem Kristal", "Pencuri Rune"],
        "boss": "Arsiparis Gerhana (Boss Tingkat 2)",
        "hadiah": ["Sihir Baru: Verdant Bloom / Chrono Pulse / Tempest Arc", "Zirah Tier 2: Jubah Rune Aetheris (+42 DEF) / Shadow Alchemist (+40 DEF)", "Tongkat: Aether Willow (+48 MAG) / Serpent Willow (+42 MAG)", "Astral Ink Menengah"]
      },
      "titikDenah": {
        "spawnPemain": [[0, 12], [-2.5, 12], [2.5, 12], [0, 14]],
        "interaksi": [
          { "nama": "Portal Menara", "x": 0, "z": 10, "tipe": "portal" },
          { "nama": "Kristal Aether", "x": 0, "z": 0, "tipe": "target" },
          { "nama": "Meja Alkimia", "x": -8, "z": 3, "tipe": "mentor" },
          { "nama": "Boss Arsiparis", "x": 0, "z": -10, "tipe": "boss" }
        ],
        "zonaPantulan": "Seluruh lantai marmer-kristal safir bagian tengah & lingkaran rune"
      }
    },
    {
      "id": "03_katakomba_bara",
      "kode": "MAP-03",
      "nama": "Katakomba Bara",
      "subjudul": "Cinder Catacombs â€¢ Petualangan Tingkat 3",
      "kategori": "Petualangan",
      "tingkat": 3,
      "levelRekomendasi": "Lv 10 â€“ 15 (Lanjut)",
      "kapasitasPemain": "Solo atau Co-op 2â€“4 Pemain (Room 4 Digit)",
      "ukuranArena": { "lebar": 36, "panjang": 38, "bentuk": "Jembatan & Ruang Vulkanik" },
      "suasana": {
        "langit": "#1c0a08",
        "kabut": "#2b100b",
        "kepadatanKabut": 0.019,
        "cahayaUtama": "#ff9e5e",
        "cahayaAksen": "#ef4444",
        "deskripsi": "Ruang bawah tanah batu vulkanik retak yang dibelah aliran sungai lava berpendar merah-emas, dihubungkan jembatan batu kokoh dan sangkar obor raksasa."
      },
      "kriteriaVisual": {
        "teksturMap": "Batu basal vulkanik gelap dengan retakan bara menyala, jembatan batu pahat, dan permukaan lava cair bercahaya.",
        "bendaLingkungan": [
          "Sungai lava berpendar di sisi kiri & kanan bawah arena",
          "Jembatan batu kuno & panggung altar tengah",
          "8 Pilar batu retak dengan sangkar kuali api raksasa (braziers)",
          "Rantai besi kuno, peti zirah besi-emas, & batu rune api",
          "Partikel abu bara terbang naik ke udara"
        ],
        "bayangan": "Bayangan dramatis kontras tinggi dari cahaya api lava bawah dan kuali obor besar.",
        "pantulan": "Lantai batu obsidian basah-panas dan permukaan lava memantulkan kilau oranye-emas dan ledakan sihir."
      },
      "gameplay": {
        "fungsi": "Ujian kelincahan menghindar serangan area api (memaksimalkan analog kiri + gestur kanan cepat) & kerja sama Co-op lintas asrama.",
        "musuh": ["Roh Bara", "Ksatria Abu", "Anjing Neraka Bayangan"],
        "boss": "Ifrit Penjaga Gerbang (Boss Tingkat 3)",
        "hadiah": ["Sihir Baru: Umbra Bind", "Zirah Tier 3: Plat Ksatria Pyrenguard (+65 DEF)", "Tongkat: Phoenix Ebony Bara (+72 MAG)", "Astral Ink Tinggi & Inti Bara"]
      },
      "titikDenah": {
        "spawnPemain": [[0, 14], [-2, 14], [2, 14], [0, 16]],
        "interaksi": [
          { "nama": "Jembatan Masuk", "x": 0, "z": 10, "tipe": "portal" },
          { "nama": "Aliran Lava", "x": -11, "z": 0, "tipe": "lava" },
          { "nama": "Aliran Lava", "x": 11, "z": 0, "tipe": "lava" },
          { "nama": "Boss Ifrit", "x": 0, "z": -11, "tipe": "boss" }
        ],
        "zonaPantulan": "Aliran lava cair berpendar & batu obsidian mengkilap di altar tengah"
      }
    },
    {
      "id": "04_benteng_gerhana",
      "kode": "MAP-04",
      "nama": "Benteng Gerhana",
      "subjudul": "Eclipse Citadel â€¢ Raid Boss Lord Malrik (Tingkat 4)",
      "kategori": "Raid Boss",
      "tingkat": 4,
      "levelRekomendasi": "Lv 15 â€“ 20 (Puncak â€¢ Bonus Aliansi Lintas Asrama +15% Astral Ink)",
      "kapasitasPemain": "Solo Tantangan atau Co-op 2â€“4 Pemain (Room 4 Digit)",
      "ukuranArena": { "lebar": 40, "panjang": 40, "bentuk": "Panggung Benteng Melingkar" },
      "suasana": {
        "langit": "#0a0614",
        "kabut": "#180b2b",
        "kepadatanKabut": 0.015,
        "cahayaUtama": "#e9d5ff",
        "cahayaAksen": "#d946ef",
        "deskripsi": "Puncak benteng obsidian di bawah langit Gerhana Ungu-Merah raksasa dengan lantai marmer hitam bagai cermin penuh dan patung ksatria gelap."
      },
      "kriteriaVisual": {
        "teksturMap": "Marmer obsidian hitam-ungu sangat mengkilap dengan ukiran lingkaran gerhana emas-magenta di tengah arena.",
        "bendaLingkungan": [
          "Cincin Gerhana raksasa berpendar ungu-merah di langit belakang tahta",
          "8 Pilar obsidian retak melayang sebagian dengan urat cahaya ungu",
          "4 Patung Ksatria Gerhana & Tahta Obsidian Lord Malrik",
          "Lingkaran sihir raksasa berputar di lantai tengah",
          "Kristal gerhana melayang & bara energi ungu"
        ],
        "bayangan": "Bayangan tajam memanjang dari sinar gerhana di belakang tahta Lord Malrik.",
        "pantulan": "Lantai marmer obsidian seperti cermin penuhâ€”memantulkan cincin gerhana, pilar, dan seluruh efek sihir 4 pemain!"
      },
      "gameplay": {
        "fungsi": "Pertempuran puncak melawan Lord Malrik! Tim 3â€“4 pemain dari asrama berbeda memperoleh Bonus Aliansi Lintas Asrama (+15% Astral Ink) dan menyumbang Poin Piala Asrama terbesar.",
        "musuh": ["Pengawal Ordo Gerhana", "Bayangan Malrik"],
        "boss": "Lord Malrik, Penguasa Ordo Gerhana (Boss Utama)",
        "hadiah": ["Sihir Pamungkas: Astral Nova", "Zirah Tier 4: Zirah Archmage Gerhana (+95 DEF)", "Tongkat Legendaris: Relik Bintang Utara (+90 MAG) / Staf Gerhana (+100 MAG)", "Poin Piala Asrama Besar + Bonus Aliansi +15% Astral Ink"]
      },
      "titikDenah": {
        "spawnPemain": [[0, 14], [-3, 14], [3, 14], [0, 16.5]],
        "interaksi": [
          { "nama": "Gerbang Raid", "x": 0, "z": 12, "tipe": "portal" },
          { "nama": "Lingkaran Gerhana", "x": 0, "z": 0, "tipe": "target" },
          { "nama": "Lord Malrik", "x": 0, "z": -12, "tipe": "boss" }
        ],
        "zonaPantulan": "Seluruh panggung marmer obsidian cermin penuh"
      }
    },
    {
      "id": "05_arena_duel",
      "kode": "MAP-05",
      "nama": "Arena Duel Agung Velmoria",
      "subjudul": "PvP Simetris 1v1 & 2v2 â€¢ Duel Antar-Asrama",
      "kategori": "Arena PvP",
      "tingkat": 0,
      "levelRekomendasi": "Semua Level (Seimbang & Adil 100%)",
      "kapasitasPemain": "PvP 1v1 atau 2v2 (Room 4 Digit)",
      "ukuranArena": { "lebar": 30, "panjang": 30, "bentuk": "Lingkaran Simetris" },
      "suasana": {
        "langit": "#11182c",
        "kabut": "#172038",
        "kepadatanKabut": 0.012,
        "cahayaUtama": "#fff7df",
        "cahayaAksen": "#eab308",
        "deskripsi": "Panggung duel marmer bundar yang 100% simetris dikelilingi tribun penonton dan spanduk 4 asramaâ€”menampilkan tajuk laga seperti 'Pyrendor vs Aetheris'."
      },
      "kriteriaVisual": {
        "teksturMap": "Lantai marmer duel putih-abu berurat emas dengan garis batas arena menyala simetris.",
        "bendaLingkungan": [
          "4 Pilar pelindung (cover) simetris di empat kuadran untuk adu taktik",
          "Dinding tribun melingkar bertingkat & 8 obor sorot arena",
          "4 Spanduk besar Pyrendor, Vesperyn, Aetheris, Alderhart",
          "Lingkaran tengah menyala emas-biru penanda pusat duel"
        ],
        "bayangan": "Bayangan seimbang dari lampu sorot atas agar kedua kubu punya visibilitas 100% setara.",
        "pantulan": "Panggung marmer duel memantulkan jejak cahaya gestur kedua penyihir secara dramatis."
      },
      "gameplay": {
        "fungsi": "Adu murni kecepatan & akurasi menggambar gestur sihir (bonus PvE asrama nonaktif agar adil!). Pemenang menyumbang Poin Piala Asrama & gelar Duelist.",
        "musuh": ["Pemain Lawan (1v1 / 2v2)"],
        "boss": "Tidak ada (Mode Kompetitif PvP)",
        "hadiah": ["Poin Piala Asrama (Langsung / Pending untuk Guest)", "Astral Ink Duel", "Lencana Menang Antar-Asrama"]
      },
      "titikDenah": {
        "spawnPemain": [[0, 10], [-2.5, 10], [0, -10], [2.5, -10]],
        "interaksi": [
          { "nama": "Tim A (Selatan)", "x": 0, "z": 10, "tipe": "portal" },
          { "nama": "Tim B (Utara)", "x": 0, "z": -10, "tipe": "boss" },
          { "nama": "Pusat Duel", "x": 0, "z": 0, "tipe": "target" }
        ],
        "zonaPantulan": "Seluruh panggung bundar marmer duel"
      }
    },
    {
      "id": "06_common_room",
      "kode": "MAP-06",
      "nama": "Ruang Rekreasi 4 Asrama (Common Room)",
      "subjudul": "Lobi Room 4 Digit Adaptif Sesuai Asrama Pembuat Room",
      "kategori": "Common Room",
      "tingkat": 0,
      "levelRekomendasi": "Semua Level (Sosial & Persiapan Mabar)",
      "kapasitasPemain": "1â€“4 Pemain dalam Room 4 Digit",
      "ukuranArena": { "lebar": 24, "panjang": 24, "bentuk": "Ruang Santai Tematik" },
      "suasana": {
        "langit": "#1c1210",
        "kabut": "#241612",
        "kepadatanKabut": 0.02,
        "cahayaUtama": "#ffd8a8",
        "cahayaAksen": "#f59e0b",
        "deskripsi": "Ruang nongkrong eksklusif yang otomatis berubah wujud sesuai 4 asrama: Menara Batu Berperapian (Pyrendor), Perpustakaan Bawah Danau (Vesperyn), Observatorium Bintang (Aetheris), atau Rumah Kaca Hangat (Alderhart)."
      },
      "kriteriaVisual": {
        "teksturMap": "Berubah dinamis: lantai batu hangat & karpet merah (Pyrendor), marmer hijau-hitam lembap (Vesperyn), marmer biru rasi bintang (Aetheris), kayu hangat & taman bunga (Alderhart).",
        "bendaLingkungan": [
          "Pyrendor: Perapian batu menyala besar, sofa beludru crimson, & piala api",
          "Vesperyn: Jendela kubah kaca bawah danau zamrud, rak buku kuno, & meja zamrud",
          "Aetheris: Teleskop raksasa, bola langit (astrolabe) berputar, & bintang melayang",
          "Alderhart: Kubah kaca tanaman, pohon bonsai bercahaya, & meja teh herbal hangat",
          "Meja Waystone 4 Digit di tengah ruangan untuk mulai ekspedisi"
        ],
        "bayangan": "Bayangan hangat intim dari perapian, sinar air danau, cahaya bintang, atau sinar matahari kaca.",
        "pantulan": "Lantai kayu/marmer & kaca kubah memantulkan suasana khas masing-masing asrama."
      },
      "gameplay": {
        "fungsi": "Tempat berkumpul teman satu Room 4 digit sebelum berangkat raid, latihan gestur santai, ganti zirah/tongkat, dan menampilkan tema asrama host room.",
        "musuh": ["Tidak ada (Ruang Santai Asrama)"],
        "boss": "Tidak ada",
        "hadiah": ["Identitas Asrama & Tempat Latihan Gestur Santai"]
      },
      "titikDenah": {
        "spawnPemain": [[0, 6], [-2.5, 6], [2.5, 6], [0, 8]],
        "interaksi": [
          { "nama": "Meja Waystone", "x": 0, "z": 0, "tipe": "portal" },
          { "nama": "Pusat Tema Asrama", "x": 0, "z": -7, "tipe": "trophy" },
          { "nama": "Cermin Kustomisasi", "x": -7, "z": 0, "tipe": "mentor" },
          { "nama": "Kodeks Latihan", "x": 7, "z": 0, "tipe": "target" }
        ],
        "zonaPantulan": "Lantai tengah ruangan & kaca/air tematik asrama"
      }
    }
  ]
};
