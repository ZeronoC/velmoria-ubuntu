# Memasang / mencopot nyala otomatis lewat Task Scheduler. Dipanggil oleh layanan.mjs dengan hak administrator.
param([string]$Aksi, [string]$Tugas, [string]$Node, [string]$Game, [string]$Pengguna, [string]$Hasil)
$ErrorActionPreference = 'Stop'
try {
  if ($Aksi -eq 'copot') { Unregister-ScheduledTask -TaskName $Tugas -Confirm:$false; exit 0 }
  $jalan = New-ScheduledTaskAction -Execute "`"$Node`"" -Argument "`"$Game\tools\layanan.mjs`" penjaga" -WorkingDirectory $Game
  # Saat boot (sebelum login), dan saat login sebagai cadangan; bila sudah berjalan, pemicu kedua diabaikan.
  $pemicu = @((New-ScheduledTaskTrigger -AtStartup), (New-ScheduledTaskTrigger -AtLogOn))
  $atur = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -Priority 5
  # Berjalan sebagai pengguna biasa tanpa menyimpan password dan tanpa hak administrator.
  $siapa = New-ScheduledTaskPrincipal -UserId $Pengguna -LogonType S4U -RunLevel Limited
  Register-ScheduledTask -TaskName $Tugas -Action $jalan -Trigger $pemicu -Settings $atur -Principal $siapa -Description 'Server game Akademi Sihir Velmoria' -Force | Out-Null
  # Izinkan pengguna itu menyalakan tugasnya lagi tanpa persetujuan administrator.
  $sid = (New-Object System.Security.Principal.NTAccount($Pengguna)).Translate([System.Security.Principal.SecurityIdentifier]).Value
  $s = New-Object -ComObject Schedule.Service; $s.Connect(); $s.GetFolder('\').GetTask($Tugas).SetSecurityDescriptor("D:(A;;FA;;;BA)(A;;FA;;;SY)(A;;FRFX;;;$sid)", 0)
  exit 0
} catch { $_.Exception.Message | Out-File -FilePath $Hasil -Encoding utf8; exit 1 }
