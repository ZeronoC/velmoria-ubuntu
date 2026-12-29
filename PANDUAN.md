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

**1. Pasang Node.js 24** (bawaan Ubuntu terlalu lama):

```bash
sudo apt-get update && sudo apt-get install -y curl
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version
```

**2. Buat paket di Windows, lalu kirim.** Ganti `nama` dan `alamat-ubuntu`. Bisa juga dipindah dengan flashdisk.

```bat
D:\GameSihir\velmoria.bat paket
scp D:\GameSihir\velmoria-ubuntu.tar.gz nama@alamat-ubuntu:~
```

**3. Buka paket dan pasang.** Jalankan tanpa `sudo`; skrip akan meminta password sendiri.

```bash
mkdir -p ~/velmoria && tar -xzf ~/velmoria-ubuntu.tar.gz -C ~/velmoria
cd ~/velmoria
bash velmoria.sh pasang
```

Selesai. Server berjalan di latar belakang dan menyala sendiri setiap Ubuntu dihidupkan.

**4. Buka port** bila firewall Ubuntu aktif atau pemain bergabung dari perangkat lain:

```bash
sudo ufw allow 3000/tcp
```

Lalu buka `http://alamat-ubuntu:3000`. Pada VPS, buka juga port 3000 di panel penyedianya.

| Perintah | Gunanya |
|---|---|
| `bash velmoria.sh start` / `stop` / `restart` | Nyalakan, hentikan, atau ulang |
| `bash velmoria.sh status` | Lihat keadaan dan alamat |
| `bash velmoria.sh log` | Lihat catatan server |
| `bash velmoria.sh build` | Susun ulang setelah kode diubah |
| `bash velmoria.sh copot` | Batalkan nyala otomatis |

**Memperbarui game di Ubuntu:** ulangi langkah 2 dan 3. Akun dan progres pemain tidak tertimpa karena tidak ikut di dalam paket.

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

## Data dan pengaturan

- **Akun dan progres** ada di `game/data`. Salin folder itu untuk cadangan, setelah server dihentikan.
- **Ganti port:** buat berkas `game/.env` berisi `PORT=8080`, lalu `restart`.
