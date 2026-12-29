/** Dibuat oleh tools/musik.mjs. detik = panjang satu putaran; tarung = punya lapis pertarungan "<nama>_b". */
export const SAMBUNG = 0.25;
export const MUSIK: Record<string, { detik: number; tarung?: boolean; sekali?: boolean }> = {
  mansion: { detik: 90.44746 },
  aula: { detik: 80.17478 },
  hutan: { detik: 81.81819, tarung: true },
  menara: { detik: 80.76923, tarung: true },
  bara: { detik: 83.47825, tarung: true },
  gerhana: { detik: 80.00000, tarung: true },
  duel: { detik: 76.19048, tarung: true },
  pyrendor: { detik: 65.78855 },
  vesperyn: { detik: 69.56522 },
  aetheris: { detik: 64.89776 },
  alderhart: { detik: 62.22222 },
  menang: { detik: 10.34483, sekali: true },
  kalah: { detik: 13.33333, sekali: true },
};
