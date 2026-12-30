// Data karakter & katalog kustomisasi modular Akademi Sihir Velmoria
window.VELMORIA_CHARACTER_DATA = {
  "game": "Akademi Sihir Velmoria",
  "gayaVisual": "Anime Fantasy x Akademi Sihir Klasik (3D Stylized PBR + Toon-Lit)",
  "asrama": {
    "pyrendor": {
      "nama": "Pyrendor",
      "lambang": "Phoenix",
      "elemen": "Api & Serangan Area",
      "mentor": "Profesor Gideon Hale",
      "commonRoom": "Menara Batu Berperapian",
      "temaGestur": "Bara merah-emas menyala",
      "affinity": "Progres Mastery lebih cepat pada quest mantra serangan area (misal Ignis Flare)",
      "warnaUtama": "#b91c1c",
      "warnaAksen": "#f59e0b",
      "warnaCahaya": "#ff6b2b"
    },
    "vesperyn": {
      "nama": "Vesperyn",
      "lambang": "Wyrm (Ular Naga)",
      "elemen": "Bayangan, Kelincahan & Taktik",
      "mentor": "Madam Selene Vane",
      "commonRoom": "Perpustakaan Bawah Danau",
      "temaGestur": "Kabut zamrud-perak misterius",
      "affinity": "Jalur awal lebih dekat ke quest kelincahan dan taktik (misal Umbra Step)",
      "warnaUtama": "#047857",
      "warnaAksen": "#cbd5e1",
      "warnaCahaya": "#10b981"
    },
    "aetheris": {
      "nama": "Aetheris",
      "lambang": "Burung Hantu Bintang",
      "elemen": "Petir, Waktu & Pola Rune",
      "mentor": "Profesor Thaddeus Mercer",
      "commonRoom": "Observatorium Bintang",
      "temaGestur": "Garis bintang safir berkilau",
      "affinity": "Kemudahan tipis pada quest pola rune (Chrono Pulse) & petunjuk lebih cepat di Kodeks",
      "warnaUtama": "#1d4ed8",
      "warnaAksen": "#d97706",
      "warnaCahaya": "#38bdf8"
    },
    "alderhart": {
      "nama": "Alderhart",
      "lambang": "Rusa Tanduk Emas",
      "elemen": "Alam, Perisai & Pemulihan",
      "mentor": "Profesor Brielle Oakhart",
      "commonRoom": "Rumah Kaca Hangat",
      "temaGestur": "Cahaya amber dengan percikan daun & rune alam",
      "affinity": "Perolehan esensi/ramuan & Astral Ink lebih ramah di mode Co-op & quest pemulihan (Verdant Bloom)",
      "warnaUtama": "#b45309",
      "warnaAksen": "#fde047",
      "warnaCahaya": "#facc15"
    },
    "akademi": {
      "nama": "Pimpinan Akademi",
      "lambang": "Bintang Utara",
      "elemen": "Sihir Agung Aether",
      "mentor": "Archmage Alaric Vance",
      "commonRoom": "Aula Besar Velmoria",
      "temaGestur": "Cahaya emas-safir agung",
      "affinity": "Penjaga Keseimbangan 4 Asrama",
      "warnaUtama": "#1e3a8a",
      "warnaAksen": "#fbbf24",
      "warnaCahaya": "#93c5fd"
    },
    "gerhana": {
      "nama": "Ordo Gerhana",
      "lambang": "Cincin Gerhana",
      "elemen": "Sihir Gelap & Gerhana",
      "mentor": "Lord Malrik",
      "commonRoom": "Benteng Gerhana",
      "temaGestur": "Bara ungu-merah gerhana",
      "affinity": "Boss Utama Ekspedisi & Aliansi Lintas Asrama",
      "warnaUtama": "#3b0764",
      "warnaAksen": "#e11d48",
      "warnaCahaya": "#c026d3"
    }
  },
  "karakter": [
    {
      "id": "01_kaelen_ashford",
      "nomor": 1,
      "nama": "Kaelen Ashford",
      "julukan": "Murid Baru Pyrendor",
      "gender": "Pria",
      "peran": "Protagonis Pria / Referensi Seragam Default Akademi",
      "asrama": "pyrendor",
      "tingkatPerlengkapan": "Dasar (Seragam Default)",
      "gambar3Sisi": "konsep_3_sisi/01_kaelen_ashford.jpg",
      "deskripsiSisi": {
        "depan": "Seragam blazer hitam-crimson Velmoria dengan dasi garis merah-emas Pyrendor, lambang Phoenix kecil di dada, rambut runcing cokelat-merah, dan tongkat Ashwood Spark berpendar hangat.",
        "samping": "Siluet rambut anime dinamis dengan jubah akademi melayang ringan dan sabuk kulit berpelat kuningan.",
        "belakang": "Jubah hitam berlining merah delima dengan bordir garis rune emas di bagian bawah dan sepatu bot kulit cokelat tua."
      },
      "preset3D": {
        "asrama": "pyrendor",
        "gayaRambut": "spiky_hero",
        "warnaRambut": "#6b231b",
        "bentukMuka": "tegas_ksatria",
        "gayaMata": "tajam_berani",
        "warnaMata": "#f59e0b",
        "warnaKulit": "#f7d7c4",
        "aksesorisMuka": "none",
        "pakaian": "seragam_default",
        "jubah": "jubah_akademi",
        "sepatu": "sepatu_akademi",
        "topi": "tanpa_topi",
        "tongkat": "ashwood_spark"
      }
    },
    {
      "id": "02_lyra_solenne",
      "nomor": 2,
      "nama": "Lyra Solenne",
      "julukan": "Ksatria Api Pyrendor",
      "gender": "Wanita",
      "peran": "Protagonis Wanita / Referensi Zirah Pyrenguard Plate",
      "asrama": "pyrendor",
      "tingkatPerlengkapan": "Tingkat 3 (Pyrenguard Plate)",
      "gambar3Sisi": "konsep_3_sisi/02_lyra_solenne.jpg",
      "deskripsiSisi": {
        "depan": "Tunik tempur merah-hitam dengan pelindung bahu zirah emas berukir rune api menyala, rok akademi berpelindung, dan kuncir kuda pirang tinggi.",
        "samping": "Jubah bahu asimetris merah berkibar dengan jepit rambut Phoenix emas dan tongkat Phoenix Ebony memancarkan bara.",
        "belakang": "Kuncir kuda panjang pirang keemasan, jubah bahu bersulam kobaran api emas, serta bot zirah selutut berpelat emas."
      },
      "preset3D": {
        "asrama": "pyrendor",
        "gayaRambut": "high_ponytail",
        "warnaRambut": "#e8b954",
        "bentukMuka": "tirus_anime",
        "gayaMata": "berbinar_heroik",
        "warnaMata": "#f59e0b",
        "warnaKulit": "#fbe0cf",
        "aksesorisMuka": "none",
        "pakaian": "pyrenguard_plate",
        "jubah": "jubah_bahu_api",
        "sepatu": "bot_zirah_api",
        "topi": "jepit_phoenix",
        "tongkat": "phoenix_ebony"
      }
    },
    {
      "id": "03_damien_vex",
      "nomor": 3,
      "nama": "Damien Vex",
      "julukan": "Pewaris Bayangan Vesperyn",
      "gender": "Pria",
      "peran": "Rival & Penyihir Taktis / Jubah Panjang Vesperyn",
      "asrama": "vesperyn",
      "tingkatPerlengkapan": "Tingkat 1â€“2 (Mantel Vesperyn)",
      "gambar3Sisi": "konsep_3_sisi/03_damien_vex.jpg",
      "deskripsiSisi": {
        "depan": "Mantel akademi hitam berkerah tinggi berkancing perak Wyrm, dasi zamrud-perak, rambut perak-hitam sebahu menyapu satu mata.",
        "samping": "Postur ramping elegan dengan jubah zamrud panjang menjuntai dan tongkat Serpent Willow berkabut hijau.",
        "belakang": "Jubah panjang hijau tua-hitam dengan ukiran rune sisik naga perak bercahaya dan sepatu bot hitam ramping."
      },
      "preset3D": {
        "asrama": "vesperyn",
        "gayaRambut": "sleek_rival",
        "warnaRambut": "#3b4252",
        "bentukMuka": "tajam_misterius",
        "gayaMata": "dingin_sipit",
        "warnaMata": "#10b981",
        "warnaKulit": "#f2d8cb",
        "aksesorisMuka": "none",
        "pakaian": "vesperyn_coat",
        "jubah": "jubah_panjang_vesperyn",
        "sepatu": "bot_ramping_perak",
        "topi": "tanpa_topi",
        "tongkat": "serpent_willow"
      }
    },
    {
      "id": "04_selene_noctis",
      "nomor": 4,
      "nama": "Selene Noctis",
      "julukan": "Ahli Alkimia Vesperyn",
      "gender": "Wanita",
      "peran": "Penyihir Alkimia & Kelincahan / Zirah Shadow Alchemist",
      "asrama": "vesperyn",
      "tingkatPerlengkapan": "Tingkat 2 (Shadow Alchemist)",
      "gambar3Sisi": "konsep_3_sisi/04_selene_noctis.jpg",
      "deskripsiSisi": {
        "depan": "Gaun-mantel akademi gotik hitam-zamrud berkorset kulit perak dengan botol ramuan bercahaya di pinggang, rambut bob bergelombang ungu gelap.",
        "samping": "Pelindung bahu perak gelap berukir rune, jubah belah tipis, dan sepatu bot bertali tinggi berujung rune.",
        "belakang": "Jubah ekor walet hijau bayangan beraksen bulan sabit perak dan potongan rambut bob berlapis."
      },
      "preset3D": {
        "asrama": "vesperyn",
        "gayaRambut": "wavy_bob",
        "warnaRambut": "#2e1a47",
        "bentukMuka": "tajam_misterius",
        "gayaMata": "kucing_misterius",
        "warnaMata": "#34d399",
        "warnaKulit": "#f3ddd5",
        "aksesorisMuka": "rune_pipi",
        "pakaian": "shadow_alchemist",
        "jubah": "jubah_panjang_vesperyn",
        "sepatu": "bot_bertali_tinggi",
        "topi": "tanpa_topi",
        "tongkat": "serpent_willow"
      }
    },
    {
      "id": "05_orion_sterling",
      "nomor": 5,
      "nama": "Orion Sterling",
      "julukan": "Cendekia Rune Aetheris",
      "gender": "Pria",
      "peran": "Penyihir Strategi & Rune / Jubah Rune Aetheris",
      "asrama": "aetheris",
      "tingkatPerlengkapan": "Tingkat 2 (Aetheris Runebound Coat)",
      "gambar3Sisi": "konsep_3_sisi/05_orion_sterling.jpg",
      "deskripsiSisi": {
        "depan": "Mantel panjang biru safir-perunggu berukir rune bintang-petir menyala, syal akademi Aetheris, kacamata bulat tipis perunggu, dan Kodeks di sabuk.",
        "samping": "Rambut biru gelap agak acak, jubah bahu cendekiawan berlapis, serta tongkat Aether Willow dengan kristal melayang.",
        "belakang": "Jubah pendek biru malam dengan lambang Burung Hantu Bintang perunggu dan ekor mantel panjang."
      },
      "preset3D": {
        "asrama": "aetheris",
        "gayaRambut": "scholar_tousled",
        "warnaRambut": "#1e3a5f",
        "bentukMuka": "tirus_anime",
        "gayaMata": "tenang_cerdas",
        "warnaMata": "#38bdf8",
        "warnaKulit": "#f6d8c6",
        "aksesorisMuka": "kacamata_bulat",
        "pakaian": "aetheris_runebound",
        "jubah": "jubah_bintang",
        "sepatu": "sepatu_akademi",
        "topi": "tanpa_topi",
        "tongkat": "aether_willow"
      }
    },
    {
      "id": "06_aria_celestia",
      "nomor": 6,
      "nama": "Aria Celestia",
      "julukan": "Penyihir Bintang Aetheris",
      "gender": "Wanita",
      "peran": "Penyihir Observatorium & Waktu / Gaya Topi Penyihir Klasik",
      "asrama": "aetheris",
      "tingkatPerlengkapan": "Tingkat 2 (Starlight Scholar)",
      "gambar3Sisi": "konsep_3_sisi/06_aria_celestia.jpg",
      "deskripsiSisi": {
        "depan": "Topi penyihir runcing biru beludru berhias pita bintang perunggu, tunik safir-putih bertabur bordir rasi bintang, rambut perak-putih panjang.",
        "samping": "Siluet topi runcing anggun, rambut bergelombang ujung kebiruan, dan tongkat bulan sabit bercahaya.",
        "belakang": "Jubah rasi bintang biru malam yang memendarkan titik cahaya kecil serta rambut panjang bergelombang."
      },
      "preset3D": {
        "asrama": "aetheris",
        "gayaRambut": "long_flowing",
        "warnaRambut": "#dbeafe",
        "bentukMuka": "lembut_bulat",
        "gayaMata": "lembut_bercahaya",
        "warnaMata": "#818cf8",
        "warnaKulit": "#fce5da",
        "aksesorisMuka": "none",
        "pakaian": "starlight_tunic",
        "jubah": "jubah_bintang",
        "sepatu": "bot_ramping_perak",
        "topi": "topi_penyihir_klasik",
        "tongkat": "starlight_crescent"
      }
    },
    {
      "id": "07_rowan_greymane",
      "nomor": 7,
      "nama": "Rowan Greymane",
      "julukan": "Penjaga Rimba Alderhart",
      "gender": "Pria",
      "peran": "Penyihir Perisai & Alam / Mantle Penjaga Hutan",
      "asrama": "alderhart",
      "tingkatPerlengkapan": "Tingkat 1 (Mantle Penjaga Hutan)",
      "gambar3Sisi": "konsep_3_sisi/07_rowan_greymane.jpg",
      "deskripsiSisi": {
        "depan": "Rompi kulit petualang cokelat-amber di atas kemeja akademi, pelindung bahu kayu-emas berukir daun rune, syal Alderhart, rambut ikal hangat.",
        "samping": "Jubah bertudung hijau-amber petualang, sabuk kantong bahan ramuan, dan tongkat Ek Kuno berpermata amber.",
        "belakang": "Tudung jubah hutan yang terlipat rapi dengan lambang Rusa Tanduk Emas dan sepatu bot petualang kokoh."
      },
      "preset3D": {
        "asrama": "alderhart",
        "gayaRambut": "curly_warm",
        "warnaRambut": "#7c4a2d",
        "bentukMuka": "tegas_ksatria",
        "gayaMata": "berbinar_heroik",
        "warnaMata": "#84cc16",
        "warnaKulit": "#e8be9e",
        "aksesorisMuka": "none",
        "pakaian": "forest_mantle",
        "jubah": "jubah_tudung_hutan",
        "sepatu": "bot_petualang_hutan",
        "topi": "tanpa_topi",
        "tongkat": "oak_amber"
      }
    },
    {
      "id": "08_freya_meadow",
      "nomor": 8,
      "nama": "Freya Meadow",
      "julukan": "Tabib Cahaya Alderhart",
      "gender": "Wanita",
      "peran": "Penyihir Pemulihan & Co-op / Sylvan Healer",
      "asrama": "alderhart",
      "tingkatPerlengkapan": "Tingkat 1 (Sylvan Healer)",
      "gambar3Sisi": "konsep_3_sisi/08_freya_meadow.jpg",
      "deskripsiSisi": {
        "depan": "Tunik akademi krem-amber lembut berpita emas, rambut madu berkepang dua berhias daun emas, tas ramuan herbal di pinggang.",
        "samping": "Jubah bahu pendek gading-amber berbingkai kelopak, tongkat bunga kristal emas memancarkan cahaya pemulih.",
        "belakang": "Kepang dua simetris, jubah bahu bersulam rune bunga emas, dan bot akademi cokelat muda berkancing emas."
      },
      "preset3D": {
        "asrama": "alderhart",
        "gayaRambut": "twin_braids",
        "warnaRambut": "#c68b3e",
        "bentukMuka": "lembut_bulat",
        "gayaMata": "lembut_bercahaya",
        "warnaMata": "#d97706",
        "warnaKulit": "#fae0ce",
        "aksesorisMuka": "none",
        "pakaian": "starlight_tunic",
        "jubah": "jubah_tudung_hutan",
        "sepatu": "sepatu_akademi",
        "topi": "jepit_phoenix",
        "tongkat": "oak_amber"
      }
    },
    {
      "id": "09_archmage_alaric",
      "nomor": 9,
      "nama": "Archmage Alaric Vance",
      "julukan": "Kepala Akademi Velmoria",
      "gender": "Pria",
      "peran": "Kepala Sekolah / Pemegang Relik Bintang Utara",
      "asrama": "akademi",
      "tingkatPerlengkapan": "Legendaris (Regalia Kepala Akademi)",
      "gambar3Sisi": "konsep_3_sisi/09_archmage_alaric.jpg",
      "deskripsiSisi": {
        "depan": "Jubah kebesaran biru tua-gading-emas berlapis dengan bahu zirah bersayap tipis, kacamata setengah bingkai emas, rambut perak panjang rapi & janggut elegan.",
        "samping": "Siluet bangsawan agung dengan staf-tongkat Relik Bintang Utara yang memutar kristal cahaya biru-emas.",
        "belakang": "Mantel upacara gading-biru menjuntai megah berhias lambang Bintang Utara bercahaya emas."
      },
      "preset3D": {
        "asrama": "akademi",
        "gayaRambut": "archmage_long",
        "warnaRambut": "#e2e8f0",
        "bentukMuka": "berwibawa",
        "gayaMata": "tenang_cerdas",
        "warnaMata": "#60a5fa",
        "warnaKulit": "#f2d4c2",
        "aksesorisMuka": "kacamata_setengah",
        "pakaian": "aetheris_runebound",
        "jubah": "jubah_bintang",
        "sepatu": "bot_zirah_api",
        "topi": "mahkota_rune",
        "tongkat": "northstar_relic"
      }
    },
    {
      "id": "10_lord_malrik",
      "nomor": 10,
      "nama": "Lord Malrik",
      "julukan": "Penguasa Ordo Gerhana",
      "gender": "Pria",
      "peran": "Boss Utama / Referensi Zirah Archmage Gerhana",
      "asrama": "gerhana",
      "tingkatPerlengkapan": "Tingkat 4 (Zirah Archmage Gerhana)",
      "gambar3Sisi": "konsep_3_sisi/10_lord_malakor.jpg",
      "deskripsiSisi": {
        "depan": "Zirah obsidian penuh berpadu jubah gelap ungu-merah, pelindung bahu runcing berukir rune gerhana menyala, mahkota gerhana emas-hitam.",
        "samping": "Rambut hitam panjang berkibar, pelindung lengan zirah gelap, dan tongkat Gerhana dengan cincin ungu-merah melayang.",
        "belakang": "Jubah hitam obsidian bertepi energi bara ungu dengan segel Cincin Gerhana raksasa dan bot zirah obsidian."
      },
      "preset3D": {
        "asrama": "gerhana",
        "gayaRambut": "eclipse_wild",
        "warnaRambut": "#111827",
        "bentukMuka": "tajam_misterius",
        "gayaMata": "dingin_sipit",
        "warnaMata": "#e11d48",
        "warnaKulit": "#e5d5d2",
        "aksesorisMuka": "topeng_gerhana",
        "pakaian": "eclipse_archmage",
        "jubah": "jubah_gerhana",
        "sepatu": "bot_obsidian_rune",
        "topi": "mahkota_gerhana",
        "tongkat": "eclipse_staff"
      }
    }
  ],
  "kustomisasi": {
    "lembarReferensi": [
      {
        "id": "rambut_wajah",
        "judul": "Referensi Gaya Rambut & Bentuk Wajah Anime",
        "file": "kustomisasi/kustom_rambut_wajah.jpg"
      },
      {
        "id": "pakaian_gear",
        "judul": "Referensi Pakaian, Zirah, Jubah, Sepatu & Tongkat",
        "file": "kustomisasi/kustom_pakaian_jubah_sepatu.jpg"
      }
    ],
    "gayaRambut": [
      { "id": "spiky_hero", "nama": "Runcing Protagonis", "kategori": "Pendek" },
      { "id": "high_ponytail", "nama": "Kuncir Kuda Tinggi", "kategori": "Panjang" },
      { "id": "sleek_rival", "nama": "Lurus Sebahu Rival", "kategori": "Sedang" },
      { "id": "wavy_bob", "nama": "Bob Bergelombang", "kategori": "Sedang" },
      { "id": "scholar_tousled", "nama": "Acak Cendekiawan", "kategori": "Pendek" },
      { "id": "long_flowing", "nama": "Panjang Terurai", "kategori": "Panjang" },
      { "id": "curly_warm", "nama": "Ikal Petualang", "kategori": "Pendek" },
      { "id": "twin_braids", "nama": "Kepang Dua Akademi", "kategori": "Panjang" },
      { "id": "archmage_long", "nama": "Panjang Agung Rapi", "kategori": "Panjang" },
      { "id": "eclipse_wild", "nama": "Gondrong Gerhana", "kategori": "Panjang" }
    ],
    "warnaRambut": [
      { "nama": "Cokelat Api", "hex": "#6b231b" },
      { "nama": "Pirang Emas", "hex": "#e8b954" },
      { "nama": "Hitam Perak", "hex": "#3b4252" },
      { "nama": "Ungu Malam", "hex": "#2e1a47" },
      { "nama": "Biru Safir Gelap", "hex": "#1e3a5f" },
      { "nama": "Perak Bintang", "hex": "#dbeafe" },
      { "nama": "Cokelat Kastanye", "hex": "#7c4a2d" },
      { "nama": "Madu Hangat", "hex": "#c68b3e" },
      { "nama": "Putih Salju", "hex": "#e2e8f0" },
      { "nama": "Hitam Obsidian", "hex": "#111827" },
      { "nama": "Merah Delima", "hex": "#991b1b" },
      { "nama": "Zamrud Gelap", "hex": "#065f46" }
    ],
    "bentukMuka": [
      { "id": "tirus_anime", "nama": "Tirus Anime Klasik", "scaleX": 0.96, "scaleY": 1.03, "scaleZ": 0.96, "chin": 0.88 },
      { "id": "tegas_ksatria", "nama": "Tegas Ksatria", "scaleX": 1.02, "scaleY": 1.0, "scaleZ": 1.0, "chin": 0.98 },
      { "id": "lembut_bulat", "nama": "Lembut & Manis", "scaleX": 1.04, "scaleY": 0.96, "scaleZ": 1.02, "chin": 0.94 },
      { "id": "tajam_misterius", "nama": "Tajam Misterius", "scaleX": 0.92, "scaleY": 1.06, "scaleZ": 0.95, "chin": 0.82 },
      { "id": "berwibawa", "nama": "Berwibawa Dewasa", "scaleX": 1.0, "scaleY": 1.08, "scaleZ": 1.0, "chin": 0.95 },
      { "id": "ramping_elf", "nama": "Ramping Bangsawan", "scaleX": 0.93, "scaleY": 1.05, "scaleZ": 0.94, "chin": 0.84 }
    ],
    "gayaMata": [
      { "id": "tajam_berani", "nama": "Tajam Berani", "scaleX": 1.05, "scaleY": 0.88, "tilt": 0.14 },
      { "id": "berbinar_heroik", "nama": "Berbinar Heroik", "scaleX": 1.12, "scaleY": 1.12, "tilt": 0.04 },
      { "id": "dingin_sipit", "nama": "Dingin & Taktis", "scaleX": 1.18, "scaleY": 0.68, "tilt": 0.18 },
      { "id": "kucing_misterius", "nama": "Misterius Tajam", "scaleX": 1.15, "scaleY": 0.84, "tilt": 0.24 },
      { "id": "tenang_cerdas", "nama": "Tenang Cendekia", "scaleX": 1.0, "scaleY": 0.82, "tilt": 0.0 },
      { "id": "lembut_bercahaya", "nama": "Lembut Bercahaya", "scaleX": 1.15, "scaleY": 1.18, "tilt": -0.06 }
    ],
    "warnaMata": [
      { "nama": "Amber Api", "hex": "#f59e0b" },
      { "nama": "Zamrud", "hex": "#10b981" },
      { "nama": "Safir Petir", "hex": "#38bdf8" },
      { "nama": "Violet Bintang", "hex": "#818cf8" },
      { "nama": "Hijau Rimba", "hex": "#84cc16" },
      { "nama": "Merah Gerhana", "hex": "#e11d48" },
      { "nama": "Emas Murni", "hex": "#fbbf24" },
      { "nama": "Biru Es", "hex": "#60a5fa" }
    ],
    "warnaKulit": [
      { "nama": "Porselen Cerah", "hex": "#fce5da" },
      { "nama": "Krem Hangat", "hex": "#f7d7c4" },
      { "nama": "Gading Alami", "hex": "#f2d4c2" },
      { "nama": "Sawo Muda", "hex": "#e8be9e" },
      { "nama": "Sawo Matang", "hex": "#c9926b" },
      { "nama": "Pucat Gerhana", "hex": "#e5d5d2" }
    ],
    "aksesorisMuka": [
      { "id": "none", "nama": "Polos" },
      { "id": "kacamata_bulat", "nama": "Kacamata Bulat Perunggu" },
      { "id": "kacamata_setengah", "nama": "Kacamata Setengah Emas" },
      { "id": "rune_pipi", "nama": "Ukiran Rune Bercahaya di Pipi" },
      { "id": "topeng_gerhana", "nama": "Topeng Setengah Gerhana" }
    ],
    "pakaian": [
      { "id": "seragam_default", "nama": "Seragam Default Akademi Velmoria", "tier": 0, "def": 10, "efek": "Blazer akademi + dasi warna asrama" },
      { "id": "forest_mantle", "nama": "Mantle Penjaga Hutan", "tier": 1, "def": 24, "efek": "Rompi kulit + pelindung bahu kayu-rune" },
      { "id": "vesperyn_coat", "nama": "Mantel Akademi Vesperyn", "tier": 1, "def": 26, "efek": "Mantel kerah tinggi + kancing perak" },
      { "id": "shadow_alchemist", "nama": "Zirah Shadow Alchemist", "tier": 2, "def": 40, "efek": "Korset tempur + botol ramuan berpendar" },
      { "id": "aetheris_runebound", "nama": "Jubah Rune Aetheris", "tier": 2, "def": 42, "efek": "Mantel panjang berukir rune bintang menyala" },
      { "id": "starlight_tunic", "nama": "Tunik Cendekia Bintang", "tier": 2, "def": 38, "efek": "Tunik akademi berlapis bordir cahaya" },
      { "id": "pyrenguard_plate", "nama": "Plat Ksatria Pyrenguard", "tier": 3, "def": 65, "efek": "Zirah pelindung bahu & dada rune api menyala" },
      { "id": "eclipse_archmage", "nama": "Zirah Archmage Gerhana", "tier": 4, "def": 95, "efek": "Zirah obsidian penuh + aura & rune gerhana" }
    ],
    "jubah": [
      { "id": "tanpa_jubah", "nama": "Tanpa Jubah" },
      { "id": "jubah_akademi", "nama": "Jubah Akademi Klasik" },
      { "id": "jubah_bahu_api", "nama": "Jubah Bahu Ksatria Asimetris" },
      { "id": "jubah_panjang_vesperyn", "nama": "Jubah Panjang Sisik Perak" },
      { "id": "jubah_bintang", "nama": "Jubah Rasi Bintang Berkilau" },
      { "id": "jubah_tudung_hutan", "nama": "Jubah Bertudung Rimba" },
      { "id": "jubah_gerhana", "nama": "Jubah Obsidian Gerhana Bercahaya" }
    ],
    "sepatu": [
      { "id": "sepatu_akademi", "nama": "Sepatu Bot Akademi Klasik" },
      { "id": "bot_zirah_api", "nama": "Bot Zirah Pelindung Emas" },
      { "id": "bot_ramping_perak", "nama": "Bot Penyihir Ramping Perak" },
      { "id": "bot_bertali_tinggi", "nama": "Bot Alkimia Bertali Tinggi" },
      { "id": "bot_petualang_hutan", "nama": "Bot Petualang Rimba" },
      { "id": "bot_obsidian_rune", "nama": "Bot Zirah Obsidian Ber-rune" }
    ],
    "topi": [
      { "id": "tanpa_topi", "nama": "Tanpa Topi" },
      { "id": "topi_penyihir_klasik", "nama": "Topi Penyihir Runcing Klasik" },
      { "id": "mahkota_rune", "nama": "Mahkota Rune Bintang" },
      { "id": "jepit_phoenix", "nama": "Hiasan Rambut Emas Akademi" },
      { "id": "mahkota_gerhana", "nama": "Mahkota Tanduk Gerhana" }
    ],
    "tongkat": [
      { "id": "ashwood_spark", "nama": "Ashwood Spark (Dasar)", "magic": 15, "warna": "#ff9f43", "kayu": "#6b4423" },
      { "id": "oak_amber", "nama": "Ek Kuno Inti Amber", "magic": 28, "warna": "#facc15", "kayu": "#5c4028" },
      { "id": "serpent_willow", "nama": "Serpent Willow Zamrud", "magic": 42, "warna": "#10b981", "kayu": "#273733" },
      { "id": "aether_willow", "nama": "Aether Willow Petir", "magic": 48, "warna": "#38bdf8", "kayu": "#334155" },
      { "id": "starlight_crescent", "nama": "Tongkat Sabit Bintang", "magic": 52, "warna": "#a78bfa", "kayu": "#cbd5e1" },
      { "id": "phoenix_ebony", "nama": "Phoenix Eboni Bara", "magic": 72, "warna": "#ff4d1a", "kayu": "#1c1917" },
      { "id": "northstar_relic", "nama": "Relik Bintang Utara", "magic": 90, "warna": "#60a5fa", "kayu": "#e2e8f0" },
      { "id": "eclipse_staff", "nama": "Staf Penguasa Gerhana", "magic": 100, "warna": "#d946ef", "kayu": "#0f172a" }
    ]
  }
};
