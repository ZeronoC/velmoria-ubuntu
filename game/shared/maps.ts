import type { HouseId } from './data.ts';
/** Geometri taktis tiap map: batas arena, penghalang, titik interaksi. Dipakai server (tabrakan) & klien. */
export type MapId = '00a_mansion_gerbang' | '00_aula_akademi' | '01_hutan_kabut' | '02_menara_kristal' | '03_katakomba_bara' | '04_benteng_gerhana' | '05_arena_duel' | '06_common_room';

export interface Interact { id: string; x: number; z: number; r: number; label: string; aksi: string; arg?: string }
export interface MapDef {
  id: MapId; nama: string; tier: number;
  bounds: { hx: number; hz: number } | { r: number };
  circles: [number, number, number][];            // x, z, r
  boxes: [number, number, number, number][];      // x, z, setengah-lebar, setengah-dalam
  spawns: [number, number][];
  yaw: number;
  boss?: [number, number];
  interact: Interact[];
}

export const DOORS: { house: HouseId; x: number; z: number; ry: number }[] = [
  { house: 'pyrendor', x: -11.5, z: -9.4, ry: 0.28 },
  { house: 'vesperyn', x: -4, z: -11.4, ry: 0.08 },
  { house: 'aetheris', x: 4, z: -11.4, ry: -0.08 },
  { house: 'alderhart', x: 11.5, z: -9.4, ry: -0.28 },
];
export const MENTOR_POS: Record<HouseId, [number, number]> = {
  pyrendor: [-10, -7], vesperyn: [10, -7], aetheris: [-10, 7.5], alderhart: [10, 7.5],
};
export const TREES: [number, number][] = [
  [-14, -13], [-10, -14], [-15, -7], [-14, 0], [-15, 7], [-13, 13], [-7, 14.5], [14, -13], [10, -14], [15, -7], [15.5, 7.5], [13, 13],
  [7, 14.5], [-11.5, -5], [12, -9.5], [-12, 9], [11.5, 10.5], [-6, -15.5], [6, -15.5], [-16.5, -3], [16.5, 2], [-9, 12],
];
export const LANTERNS: [number, number][] = [[-4, 10], [4, 10], [-4.5, 2.5], [3, -4], [-4.5, -7], [-7.6, -2.6]];
export const POOL = { x: 9, z: 1.5, r: 4.4 };
export const TABLES: [number, number][] = [[-7.5, -5.5], [7.5, -5.5], [-7.5, 5.5], [7.5, 5.5]];
export const DUMMIES: [number, number][] = [[-5.6, -4.6], [-7.4, -2.6], [-3.4, -5.6]];
export const PRACTICE = { x: -5, z: 2.2, r: 3.6 };
export const PILLARS_AULA: [number, number][] = [-11.8, 11.8].flatMap(x => [-11, -3.5, 4, 11].map(z => [x, z] as [number, number]));
export const PILLARS_BARA: [number, number][] = [-9.6, 9.6].flatMap(x => [-12, -4, 4, 12].map(z => [x, z] as [number, number]));
export const PILLARS_GERHANA: [number, number][] = Array.from({ length: 8 }, (_, i) => {
  const a = ((i + 0.5) / 8) * Math.PI * 2; return [Math.cos(a) * 14.5, Math.sin(a) * 14.5];
});
export const PILLARS_DUEL: [number, number][] = [[-6.5, -5.5], [6.5, -5.5], [-6.5, 5.5], [6.5, 5.5]];

export const MAPS: Record<MapId, MapDef> = {
  '00a_mansion_gerbang': {
    id: '00a_mansion_gerbang', nama: 'Mansion Velmoria', tier: 0, bounds: { hx: 13.2, hz: 14.3 },
    circles: [], boxes: [[-4, -12.4, 3, 1], [4, -12.4, 3, 1], [-11.5, -10.8, 3, 1.2], [11.5, -10.8, 3, 1.2]],
    spawns: [[0, 9.5], [-2, 10.5], [2, 10.5], [0, 11.5]], yaw: Math.PI,
    interact: [
      ...DOORS.map(d => ({ id: 'pintu_' + d.house, x: d.x * 0.93, z: d.z + 2.3, r: 2.9, label: 'Pintu Besar', aksi: 'pintu', arg: d.house })),
      { id: 'segel', x: 0, z: 1.8, r: 2.4, label: 'Segel Ritual Penentuan', aksi: 'ritual' },
      { id: 'ke_aula', x: 0, z: 13.4, r: 2.2, label: 'Gerbang Aula Besar', aksi: 'pergi', arg: '00_aula_akademi' },
    ],
  },
  '00_aula_akademi': {
    id: '00_aula_akademi', nama: 'Aula Besar Velmoria', tier: 0, bounds: { hx: 15, hz: 15 },
    circles: [[0, 0, 2.5], ...PILLARS_AULA.map(([x, z]) => [x, z, 1] as [number, number, number]), ...Object.values(MENTOR_POS).map(([x, z]) => [x, z, 0.6] as [number, number, number]), [6, -11.4, 0.7], [-6, -12, 0.9]],
    boxes: [[0, -13, 3.2, 1.8]],
    spawns: [[0, 9.5], [-2, 10], [2, 10], [0, 11.5]], yaw: Math.PI,
    interact: [
      { id: 'waystone', x: 0, z: 0, r: 4.2, label: 'Waystone', aksi: 'waystone' },
      { id: 'piala', x: 0, z: -11, r: 3, label: 'Piala Asrama', aksi: 'piala' },
      ...(Object.entries(MENTOR_POS) as [HouseId, [number, number]][]).map(([h, [x, z]]) => ({ id: 'mentor_' + h, x, z, r: 3, label: 'Mentor', aksi: 'mentor', arg: h })),
      { id: 'garrick', x: 6, z: -11.4, r: 2.6, label: 'Tuan Garrick Hollow', aksi: 'toko' },
      { id: 'cermin', x: -6, z: -12, r: 2.6, label: 'Cermin Kustomisasi', aksi: 'cermin' },
      { id: 'ke_mansion', x: 0, z: 14, r: 2, label: 'Kembali ke Mansion', aksi: 'pergi', arg: '00a_mansion_gerbang' },
    ],
  },
  '01_hutan_kabut': {
    id: '01_hutan_kabut', nama: 'Hutan Kabut Velmoria', tier: 1, bounds: { hx: 17.5, hz: 17 },
    circles: [...TREES.map(([x, z]) => [x, z, 0.6] as [number, number, number]), ...LANTERNS.map(([x, z]) => [x, z, 0.2] as [number, number, number]), [POOL.x, POOL.z, POOL.r + 0.3], [-9.5, -1, 1.5], [-3, -11.5, 0.8], [3, -11.5, 0.8]],
    boxes: [], spawns: [[0, 13], [-2, 13.5], [2, 13.5], [0, 15]], yaw: Math.PI, boss: [0, -8], interact: [],
  },
  '02_menara_kristal': {
    id: '02_menara_kristal', nama: 'Menara Kristal & Pustaka Kuno', tier: 2, bounds: { r: 13.2 },
    circles: [[0, 0, 1.7]], boxes: TABLES.map(([x, z]) => [x, z, 1.5, 0.85]),
    spawns: [[0, 10.5], [-2, 10.8], [2, 10.8], [0, 12]], yaw: Math.PI, boss: [0, -8], interact: [],
  },
  '03_katakomba_bara': {
    id: '03_katakomba_bara', nama: 'Katakomba Bara', tier: 3, bounds: { hx: 11.2, hz: 17 },
    circles: PILLARS_BARA.map(([x, z]) => [x, z, 1]), boxes: [],
    spawns: [[0, 14], [-2, 14.3], [2, 14.3], [0, 15.8]], yaw: Math.PI, boss: [0, -10], interact: [],
  },
  '04_benteng_gerhana': {
    id: '04_benteng_gerhana', nama: 'Benteng Gerhana', tier: 4, bounds: { r: 17.8 },
    circles: PILLARS_GERHANA.map(([x, z]) => [x, z, 1.1]), boxes: [[0, -15.8, 3.8, 1.6]],
    spawns: [[0, 14], [-3, 14], [3, 14], [0, 16]], yaw: Math.PI, boss: [0, -10], interact: [],
  },
  '05_arena_duel': {
    id: '05_arena_duel', nama: 'Arena Duel Agung', tier: 0, bounds: { r: 14 },
    circles: PILLARS_DUEL.map(([x, z]) => [x, z, 1.15]), boxes: [],
    spawns: [[0, 10], [0, -10], [2.5, 10], [-2.5, -10]], yaw: Math.PI, interact: [],
  },
  '06_common_room': {
    id: '06_common_room', nama: 'Ruang Rekreasi', tier: 0, bounds: { r: 11.5 },
    circles: [[0, 0, 1.8], [3.9, 3.9, 1.1], [-3.9, 3.9, 1.1], [3.9, -3.9, 1.1], [-3.9, -3.9, 1.1]], boxes: [[0, -10, 3.2, 1.6]],
    spawns: [[0, 6.5], [-2.2, 7], [2.2, 7], [0, 8.5]], yaw: Math.PI,
    interact: [
      { id: 'waystone', x: 0, z: 0, r: 3.4, label: 'Meja Waystone', aksi: 'waystone' },
      { id: 'cermin', x: -8.6, z: 0, r: 2.6, label: 'Cermin Kustomisasi', aksi: 'cermin' },
      { id: 'kodeks', x: 8.6, z: 0, r: 2.6, label: 'Kodeks Latihan', aksi: 'kodeks' },
      { id: 'ke_aula', x: 0, z: 10.6, r: 2, label: 'Keluar ke Aula Besar', aksi: 'pergi', arg: '00_aula_akademi' },
    ],
  },
};
export const MAP_IDS = Object.keys(MAPS) as MapId[];
export const EXPEDITIONS: MapId[] = ['01_hutan_kabut', '02_menara_kristal', '03_katakomba_bara', '04_benteng_gerhana'];
export const isHub = (m: MapId) => MAPS[m].tier === 0 && m !== '05_arena_duel';

/** Dorong titik keluar dari penghalang & kembalikan ke dalam batas arena. */
export function collide(m: MapDef, x: number, z: number, r: number): [number, number] {
  for (const [cx, cz, cr] of m.circles) {
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), min = cr + r;
    if (d < min) {
      if (d < 1e-4) { x = cx + min; } else { x = cx + (dx / d) * min; z = cz + (dz / d) * min; }
    }
  }
  for (const [bx, bz, hx, hz] of m.boxes) {
    const dx = x - bx, dz = z - bz, ox = hx + r - Math.abs(dx), oz = hz + r - Math.abs(dz);
    if (ox > 0 && oz > 0) { if (ox < oz) x = bx + Math.sign(dx || 1) * (hx + r); else z = bz + Math.sign(dz || 1) * (hz + r); }
  }
  if ('r' in m.bounds) {
    const d = Math.hypot(x, z), max = m.bounds.r - r;
    if (d > max) { x = (x / d) * max; z = (z / d) * max; }
  } else {
    x = Math.max(-m.bounds.hx + r, Math.min(m.bounds.hx - r, x));
    z = Math.max(-m.bounds.hz + r, Math.min(m.bounds.hz - r, z));
  }
  return [x, z];
}

/** Apakah proyektil di titik ini menabrak pelindung (cover) / keluar arena? Kolam bisa dilewati. */
export function blocked(m: MapDef, x: number, z: number): boolean {
  for (const [cx, cz, cr] of m.circles) {
    if (m.id === '01_hutan_kabut' && cr > 4) continue;
    if (Math.hypot(x - cx, z - cz) < cr) return true;
  }
  for (const [bx, bz, hx, hz] of m.boxes) if (Math.abs(x - bx) < hx && Math.abs(z - bz) < hz) return true;
  return 'r' in m.bounds ? Math.hypot(x, z) > m.bounds.r + 0.5 : Math.abs(x) > m.bounds.hx + 0.5 || Math.abs(z) > m.bounds.hz + 0.5;
}
