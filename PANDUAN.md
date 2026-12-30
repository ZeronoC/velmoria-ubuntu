# Menjalankan Akademi Sihir Velmoria

Server berjalan di latar belakang tanpa jendela. Bila mati karena galat, ia menyala lagi sendiri dalam beberapa detik.

## Windows

Butuh [Node.js](https://nodejs.org) versi 24 atau lebih baru.

**Paling mudah:** klik dua kali `velmoria.bat`, lalu pilih angka di menu. `MAINKAN.bat` langsung menyalakan server dan membuka game di browser.

**Lewat cmd:**

```bat
D:\GameSihir\velmoria.bat start
```

| Perintah | Gunanya |
|---|---|
| `velmoria.bat start` | Nyalakan di latar belakang. Jendela cmd boleh ditutup |
| `velmoria.bat stop` | Hentikan. Progres pemain disimpan dulu |
| `velmoria.bat restart` | Hentikan lalu nyalakan lagi |
| `velmoria.bat status` | Lihat apakah berjalan, jumlah pemain, dan alamat untuk HP |
| `velmoria.bat log` | Lihat catatan server |
| `velmoria.bat laporan` | Baca laporan pemain beserta chat terakhir yang dilaporkan |
| `velmoria.bat buka` | Nyalakan bila perlu, lalu buka game di browser |
| `velmoria.bat build` | Susun ulang game setelah kodenya diubah |
| `velmoria.bat pasang` | Nyala otomatis setiap komputer dihidupkan |
| `velmoria.bat copot` | Batalkan nyala otomatis |
| `velmoria.bat paket` | Buat `velmoria-ubuntu.tar.gz` untuk dipindah ke Ubuntu |

### Nyala otomatis saat komputer hidup

Cukup sekali:

```bat
D:\GameSihir\velmoria.bat pasang
```

Klik **Yes** saat Windows meminta persetujuan administrator. Setelah itu server menyala setiap komputer dihidupkan, bahkan sebelum Anda login. Tugasnya bernama `Velmoria` di Task Scheduler dan berjalan dengan akun Anda tanpa hak administrator.

- `stop` berlaku sampai komputer dihidupkan ulang atau Anda login lagi. Untuk seterusnya, pakai `copot`.
- Saat laptop tidur (sleep), server ikut berhenti sementara dan lanjut ketika laptop bangun.
- Bila folder `GameSihir` dipindah atau Node.js dipasang di tempat lain, jalankan `pasang` lagi.

## Ubuntu

Untuk Ubuntu 22.04 atau lebih baru.

**1. Pasang Git dan Node.js 24** (Node.js bawaan Ubuntu terlalu lama):

```bash
sudo apt-get update && sudo apt-get install -y curl git
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version
```

**2. Ambil game dari GitHub dan pasang.** Ganti `ALAMAT-REPO` dengan alamat repo Anda. Jalankan tanpa `sudo`; skrip akan meminta password sendiri.

```bash
git clone ALAMAT-REPO ~/velmoria
cd ~/velmoria
bash velmoria.sh pasang
```

Selesai. Server berjalan di latar belakang dan menyala sendiri setiap Ubuntu dihidupkan.

**3. Buka port** bila firewall Ubuntu aktif atau pemain bergabung dari perangkat lain:

```bash
sudo ufw allow 3000/tcp
```

Lalu buka `http://alamat-ubuntu:3000`. Pada VPS, buka juga port 3000 di panel penyedianya.

| Perintah | Gunanya |
|---|---|
| `bash velmoria.sh perbarui` | Ambil versi terbaru dari GitHub, susun, lalu nyalakan ulang |
| `bash velmoria.sh start` / `stop` / `restart` | Nyalakan, hentikan, atau ulang |
| `bash velmoria.sh status` | Lihat keadaan dan alamat |
| `bash velmoria.sh log` | Lihat catatan server |
| `bash velmoria.sh laporan` | Baca laporan pemain beserta chat terakhir yang dilaporkan |
| `bash velmoria.sh build` | Susun ulang setelah kode diubah |
| `bash velmoria.sh copot` | Batalkan nyala otomatis |

### Memperbarui game di Ubuntu

**1. Di Windows,** unggah perubahan ke GitHub:

```powershell
cd D:\GameSihir
git add -A
git commit -m "Tulis perubahannya di sini"
git push
```

**2. Di Ubuntu,** ambil dan jalankan versi barunya:

```bash
cd ~/velmoria
bash velmoria.sh perbarui
```

Akun dan progres pemain (`game/data`) serta pengaturan (`game/.env`) tidak ikut ke GitHub dan tidak tertimpa. Bila penyusunan gagal, game versi lama tetap berjalan.

**Folder `~/velmoria` berasal dari paket `.tar.gz`?** Sambungkan ke GitHub sekali saja. Setelah itu cukup `perbarui`.

```bash
cd ~/velmoria
bash velmoria.sh stop
cp -a game/data ~/cadangan-velmoria
git init -b main
git remote add origin ALAMAT-REPO
git fetch origin
git checkout -f -B main origin/main
bash velmoria.sh perbarui
```

**Repo bersifat privat?** Beri server kunci khusus baca, sekali saja, sebelum `git clone` atau `git fetch`:

```bash
ssh-keygen -t ed25519 -N "" -f ~/.ssh/id_ed25519
cat ~/.ssh/id_ed25519.pub
```

Salin baris yang muncul ke GitHub: buka repo, **Settings**, **Deploy keys**, **Add deploy key**, biarkan **Allow write access** kosong. Lalu pakai alamat berbentuk `git@github.com:NAMA/REPO.git`.

**Tanpa GitHub:** jalankan `velmoria.bat paket` di Windows, kirim `velmoria-ubuntu.tar.gz` ke Ubuntu, lalu:

```bash
mkdir -p ~/velmoria && tar -xzf ~/velmoria-ubuntu.tar.gz -C ~/velmoria
cd ~/velmoria
bash velmoria.sh pasang
```

**Bila pemasangan pustaka bermasalah** (misalnya internet terputus di tengah jalan), pasang ulang dari awal. Akun pemain tidak terpengaruh:

```bash
cd ~/velmoria
rm -rf game/node_modules
bash velmoria.sh pasang
```

### Dibuka untuk umum lewat internet

Pakai HTTPS supaya password pemain tidak terkirim terbuka. Cara termudah dengan [Caddy](https://caddyserver.com/docs/install) dan sebuah domain. Isi `/etc/caddy/Caddyfile`:

```
game.domain-anda.com {
  reverse_proxy localhost:3000
}
```

Lalu `sudo systemctl reload caddy`, buka port 80 dan 443, dan port 3000 tidak perlu dibuka.

## Bermain bersama

Semua yang masuk, termasuk tamu, langsung muncul di Mansion yang sama. Jumlah pemain online ada di kanan atas.

| Ingin | Di PC | Di HP |
|---|---|---|
| Menyapa orang di dekatmu | **F** atau **G**, atau klik orangnya | Tombol Sapa, atau ketuk orangnya |
| Melihat siapa yang online | **O** | Ketuk "N online" |
| Menulis chat | **Enter** | Ikon chat di kanan atas |
| Kalimat cepat dan stiker | **B** | Di dalam chat |
| Menjawab undangan | **Y** terima, **N** tolak | Tombol di kartunya |
| Mengatur tim dan memilih map | **T** | Ikon tim |

- **Undang ke tim** lewat Sapa atau daftar online. Yang menerima dipindahkan ke samping pengundang dan masuk ke timnya, maksimal 4 orang. Kartu berlaku 30 detik.
- **Berangkat melawan monster:** ketua tim memilih map, lalu anggota menekan **Siap** atau **Nanti** dalam 20 detik. Yang belum ikut boleh **Susul** sampai boss muncul.
- **Duel** 1 lawan 1 atau 2 lawan 2 baru dimulai setelah semua menerima. Yang menang mendapat 35 Astral Ink dan 20 poin asrama, yang kalah 15 Astral Ink. Setelah selesai, semua kembali ke tempat semula.
- **Menonton duel:** pilih petarungnya di daftar online, lalu **Tonton duelnya**.
- **Chat Global dan teman** perlu akun. Tamu bisa membaca Global dan menulis di Sekitar dan Tim.
- **Tidak ingin diundang?** Pengaturan, Pertemanan: semua, teman saja, atau tidak ada. Pemain yang mengganggu bisa dibisukan atau dilaporkan lewat Sapa.

## Data dan pengaturan

- **Akun dan progres** ada di `game/data`. Salin folder itu untuk cadangan, setelah server dihentikan.
- **Ganti port:** buat berkas `game/.env` berisi `PORT=8080`, lalu `restart`.
- **Batas orang per tempat:** 20. Lebih dari itu, server membuka salinan kedua. Ubah dengan `VELMORIA_PENUH=30` di `game/.env`, lalu `restart`.
