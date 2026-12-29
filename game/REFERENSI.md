# Referensi

Daftar sumber yang dipakai saat merancang karakter, tampilan, ikon, dan musik Velmoria, beserta apa yang diambil dari masing-masing. Yang diambil adalah cara kerja dan prinsipnya. Gambar, rekaman, dan melodi milik orang lain tidak disalin.

## Acuan utama: konsep Anda sendiri

| Berkas | Dipakai untuk |
|---|---|
| `karakter/konsep_3_sisi/*.jpg` | Proporsi tubuh, siluet rambut, potongan baju, warna, dan perlengkapan 10 tokoh |
| `karakter/kustomisasi/*.jpg` | Pilihan rambut, wajah, jubah, topi, tongkat, dan gaya bingkai seluruh UI (latar biru gelap, garis emas tipis, sudut berlekuk) |
| `maps/` dan `DESAIN_GAME.md` | Suasana, cahaya, dan warna tiap map, yang juga menentukan musiknya |
| `PRD.md` | Aturan main dan syarat tiap fitur, termasuk FR-11 untuk musik |

## Karakter

- [GG Toonline, presentasi teknik anime 3D](https://www.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng) dan [Guilty Gear Xrd's Art Style (GDC)](https://gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The): bayangan dua nada dengan batas tegas, garis tepi berwarna turunan warna bahan (bukan hitam rata), arah permukaan wajah diatur tangan supaya bayangannya bersih.
- [Stylized Facial Shadow Workflow](https://sydianandrewchen.github.io/projects/3-stylized-facial-shadow-workflow): bayangan wajah mengikuti bentuk yang digambar, bukan hasil hitungan cahaya mentah.
- [URP Simple Genshin Shaders](https://github.com/NoiRC256/URPSimpleGenshinShaders): bayangan hangat di kulit, kilau rambut berupa pita, cahaya tepi tipis.

## Tampilan dan alur

- [Interface In Game](https://interfaceingame.com/games/): Genshin Impact (sedikit kotak, navigasi kiri dengan penanda belah ketupat), Hades (ikon berbingkai belah ketupat emas), Armello (laci dari tepi layar), Child of Light (judul serif besar), God of War (deretan tab dan slot).
- [Wawancara menu Metaphor: ReFantazio dan Persona 5](https://kotaku.com/metaphor-refantazio-persona-5-menu-ui-hashino-1851667088): menu ikut bercerita. Karena itu tokoh 3D tetap terlihat di layar judul, dialog mentor, toko, cermin, dan hasil ekspedisi.
- [Kritik ukuran teks Fire Emblem: Three Houses](https://kotaku.com/the-text-in-fire-emblem-three-houses-is-too-damn-small-1836822715): ukuran huruf terkecil dijaga tetap terbaca di HP.
- [Perjalanan UX Hogwarts Legacy](https://medium.com/@game_interfaces/hogwarts-legacy-from-sorting-hat-to-final-battle-game-ux-journey-482d008b727e): urutan perkenalan dari memilih asrama sampai pertarungan pertama.
- [Neurosains dan UX di game](https://www.creativebloq.com/features/how-neuroscience-and-ux-impacts-video-game-design) dan [The UX of Fortnite, Celia Hodent](https://interaction19.ixda.org/download/talk-the-ux-of-fortnite-celia-hodent.pdf): satu hal baru pada satu waktu, tanda tujuan yang jelas, umpan balik di setiap aksi.
- [Kuas langit Okami](https://sourcegaming.info/2017/08/28/holism-the-celestial-brush-of-okami/) dan [paten menggambar mantra](https://www.google.ca/patents/US20090191968): menggambar adalah aksinya sendiri, jadi pad dan jejak goresan dibuat menonjol dan contoh bentuk selalu bisa dibuka.
- Daftar ciri "AI slop" yang dihindari: [60 Signs of AI Slop in UI Design](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design) dan [Spot the Slop](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c). Contohnya: tidak ada gradasi ungu, kartu kaca buram, emoji sebagai ikon, atau semua hal dibungkus kotak bersudut bulat.

## Ikon

- [Cara merancang ikon game (Pixune)](https://pixune.com/blog/how-to-design-game-icons/) dan [catatan Lorc tentang ikon](https://lorcblog.blogspot.com/2009/05/talking-about-icons.html): satu siluet yang terbaca di ukuran kecil, satu gagasan untuk satu ikon.
- [Arsir dalam lambang keluarga (hatching)](https://en.wikipedia.org/wiki/Hatching_(heraldry)): tiap perisai asrama punya arah arsir sesuai warnanya (merah tegak, biru mendatar, hijau miring, emas titik), jadi asrama tetap bisa dibedakan tanpa melihat warna.
- 86 ikon digambar sebagai kode di `tools/ikon.mjs`. 77 gambar kecil barang berasal dari lembar kustomisasi Anda dan dari model 3D game ini (`tools/mini.mjs`).

## Makhluk dan boss

- [15 kiat merancang makhluk (Creative Bloq)](https://www.creativebloq.com/features/15-tips-for-better-creature-design) dan [bahasa bentuk (80 Level)](https://80.lv/articles/character-design-shape-language-and-readability/): tiap makhluk punya siluet sendiri dan berangkat dari benda atau hewan nyata.
- [Seni Diablo III, GDC 2012](https://gameranx.com/features/id/5666/article/gdc-2012-the-art-of-diablo-iii/): musuh harus terbaca jelas dari kamera yang jauh.
- [Asal-usul para Colossus](https://www.siliconera.com/how-shadow-of-the-colossus-colossi-came-to-life/): tubuh dari batu, lumut, dan bangunan, dasar untuk golem dan Penjaga Lumut.
- [Leshy](https://www.historicmysteries.com/myths-legends/leshy/23217/): penjaga hutan Slavia, dasar Akar Kuno.
- [Ifrit](https://en.wikipedia.org/wiki/Ifrit) dan [mitologinya](https://atlasobscura.com/articles/monster-mythology-ifrit): dasar boss Katakomba Bara.
- [Anatomi serigala](https://design.tutsplus.com/articles/how-to-draw-animals-dogs-and-wolves-and-their-anatomy--vector-18350): sendi kaki dan bentuk dada serigala serta anjing api.

## Musik

Semua lagu ditulis sendiri di `tools/musik/lagu.mjs` dan semua bunyinya dihitung di `tools/musik/mesin.mjs`. Tidak ada rekaman, sampel, atau musik dari luar.

- [Film Music Notes](https://filmmusicnotes.com/?p=1989): satu tema pendek yang berubah warna sesuai adegan. Tema Velmoria (derajat 1 5 4 5 7 6 3 5) dipakai di hampir semua lagu dengan tangga nada berbeda.
- [Mode lydian (Splice)](https://splice.com/blog/music-modes-lydian): nada keempat yang dinaikkan untuk rasa takjub di Gerbang Mansion.
- [Lost Woods](https://hooktheory.com/theorytab/view/legend-of-zelda---ocarina-of-time/lost-woods-theme) dan [Great Fairy's Fountain](https://www.hooktheory.com/theorytab/view/koji-kondo/great-fairys-fountain): dipelajari untuk cara petikan yang terus bergerak membuat tempat terasa hidup. Melodinya tidak dipakai.
- [Bedah Dancing Mad](https://www.destructoid.com/final-fantasy-vis-dancing-mad-a-critical-analysis/) dan [cerita di balik One-Winged Angel](https://automaton-media.com/en/news/final-fantasy-vii-devs-initially-disliked-one-winged-angel-reveals-composer-nobuo-uematsu/): organ pipa dan paduan suara untuk musuh terakhir, di sini untuk Lord Malrik.
- [Pure Vertical Layering (GDC 2021)](https://www.gamedeveloper.com/blogs/pure-vertical-layering-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-): lapis menjelajah dan lapis bertarung ditulis sebagai satu lagu dan berjalan serentak, jadi pergantiannya tidak terputus.
- [Karplus-Strong (CCRMA Stanford)](https://ccrma.stanford.edu/~jos/pasp/Karplus_Strong_Algorithms.html): cara menghitung bunyi dawai petik untuk harpa, lute, pizzicato, dan harpsichord.

| Map | Tangga nada dan birama | Alat utama | Alasan |
|---|---|---|---|
| Gerbang Mansion | D lydian, 3/4 | Celesta, harpa, dawai, horn | Serambi marmer dan lampu kristal, rasa takjub saat baru tiba |
| Aula Besar | G mixolydian, 6/8 | Lute, rekorder, rebana, klarinet | Balai batu berlilin yang ramai murid |
| Hutan Kabut | E dorian, 5/4 | Suling alto, marimba, gelas, jangkrik | Birama ganjil membuat langkah terasa tidak pasti di dalam kabut |
| Menara Kristal | B minor, 7/8 | Kotak musik, detak jam, celesta; harpsichord saat bertarung | Perpustakaan dan alkimia, lalu sang arsiparis |
| Katakomba Bara | E frigia dominan, 12/8 | Duduk, paduan suara rendah, landasan besi, rantai | Gua lava dan bekas tempat tempa |
| Benteng Gerhana | C minor harmonis, 4/4 | Organ pipa, paduan suara, lonceng, tiup logam | Lord Malrik di bawah gerhana |
| Arena Duel | A mixolydian, 4/4 | Trompet, genderang barisan, sorak penonton | Pertandingan di koloseum marmer |
| Common Room Pyrendor | F mayor, 3/4 | Lute, klarinet, selo, api tungku | Menara dengan perapian |
| Common Room Vesperyn | D dorian, 4/4 | Vibrafon, gelas, harpa, tetes air | Perpustakaan di bawah danau |
| Common Room Aetheris | A lydian, 6/8 | Kotak musik, celesta, paduan suara lembut | Observatorium bintang |
| Common Room Alderhart | G mayor, 4/4 | Rekorder, marimba, pizzicato, kicau burung | Rumah kaca yang ceria |
