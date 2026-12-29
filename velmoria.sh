#!/usr/bin/env bash
# Akademi Sihir Velmoria di Ubuntu: bash velmoria.sh pasang|start|stop|restart|status|log|build|copot
set -euo pipefail
akar="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"; game="$akar/game"; unit=velmoria; berkas="/etc/systemd/system/$unit.service"
gagal() { echo "$*" >&2; exit 1; }
if [ "$(id -u)" = 0 ] && [ -n "${SUDO_USER:-}" ]; then gagal "Jalankan tanpa sudo: bash velmoria.sh ${1:-}. Skrip ini meminta sudo sendiri saat perlu."; fi
command -v node >/dev/null || gagal "Node.js belum terpasang. Langkahnya ada di PANDUAN.md bagian Ubuntu."
layanan() { node "$game/tools/layanan.mjs" "$@"; }
terpasang() { [ -f "$berkas" ]; }
akar_() { if [ "$(id -u)" = 0 ]; then "$@"; else sudo "$@"; fi; }
tunggu() { for _ in $(seq 40); do if layanan status | grep -q BERJALAN; then layanan status; return; fi; sleep 0.5; done; echo "Server belum menjawab. Catatan terakhir:"; akar_ journalctl -u "$unit" -n 20 --no-pager; exit 1; }

case "${1:-}" in
  pasang)
    command -v systemctl >/dev/null || gagal "systemd tidak ditemukan. Pakai: bash velmoria.sh start"
    layanan siap; if terpasang; then akar_ systemctl stop "$unit"; else layanan stop; fi
    akar_ tee "$berkas" >/dev/null <<UNIT
[Unit]
Description=Akademi Sihir Velmoria
After=network-online.target
Wants=network-online.target

[Service]
User=$(id -un)
WorkingDirectory=$game
ExecStart="$(readlink -f "$(command -v node)")" --env-file-if-exists=.env server/index.ts
Restart=always
RestartSec=3
TimeoutStopSec=15
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT
    akar_ systemctl daemon-reload; akar_ systemctl enable "$unit"; akar_ systemctl restart "$unit"; tunggu
    echo "Terpasang: Velmoria menyala sendiri setiap Ubuntu dihidupkan." ;;
  start|restart) if terpasang; then layanan siap; akar_ systemctl "$1" "$unit"; tunggu; else layanan "$1"; fi ;;
  stop) if terpasang; then akar_ systemctl stop "$unit"; echo "Velmoria dihentikan. Progres pemain tersimpan."; else layanan stop; fi ;;
  status) layanan status; if terpasang; then echo "  Nyala otomatis        : $(systemctl is-enabled "$unit" 2>/dev/null || true)"; else echo "  Nyala otomatis        : belum terpasang (bash velmoria.sh pasang)"; fi ;;
  log) if terpasang; then akar_ journalctl -u "$unit" -n 60 --no-pager; else layanan log; fi ;;
  build) if terpasang; then layanan siap; (cd "$game" && npm run build); akar_ systemctl restart "$unit"; tunggu; else layanan build; fi ;;
  copot)
    if terpasang; then akar_ systemctl disable --now "$unit"; akar_ rm -f "$berkas"; akar_ systemctl daemon-reload; echo "Nyala otomatis dicopot. Akun dan progres pemain tidak dihapus."; else echo "Nyala otomatis memang belum terpasang."; fi ;;
  *) echo "Perintah: bash velmoria.sh pasang | start | stop | restart | status | log | build | copot"; exit 1 ;;
esac
