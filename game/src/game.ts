import * as THREE from 'three';
import { HOUSES, type Equip, type HouseId, type Look } from '../shared/data.ts';
import { ENEMIES } from '../shared/enemies.ts';
import { bestScore, normalize, PERFECT_MS, PERFECT_SCORE, recognize, TOLERANCE, type Pt } from '../shared/gesture.ts';
import { collide, DUMMIES, MAPS, MENTOR_POS, type Interact, type MapId } from '../shared/maps.ts';
import { F, type ChatDTO, type GameEvent, type Snap, type StageDTO, type WargaDTO, type WorldDTO } from '../shared/protocol.ts';
import { DASH_DIST, DASH_TIME, MOVE_SPEED, QUICK_CHAT, SPELLS, STIKER, TARGET_RANGE, type ItemId, type SpellId } from '../shared/spells.ts';
import { buzz, music, sfx, tegang, type Sfx } from './audio.ts';
import { Input, thin } from './input.ts';
import { send, sendFast } from './net.ts';
import { Engine } from './render/engine.ts';
import { gfx } from './render/kit.ts';
import { ikon, perisai } from './icons.ts';
import { modelSiap } from './render/model.ts';
import { buildMonster, NPC, presetRig } from './render/monsters.ts';
import { Khalayak } from './render/ringkas.ts';
import { blob, dropMesh, projectile, shieldMesh, Vfx } from './render/vfx.ts';
import { buildWizard, type Rig, type RigState } from './render/wizard.ts';
import { emit, houseId, on, rekan, S } from './store.ts';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const div = (cls: string, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
interface Unit { rig: Rig; key: string; x: number; z: number; yaw: number; speed: number; st: RigState; hp: number; maxHp: number; fl: number; flashT: number; blob?: THREE.Object3D }
export interface PUnit extends Unit {
  id: string; mp: number; rev: number; shield: THREE.Mesh | null; ward: THREE.Mesh | null; plate: HTMLElement; say: HTMLElement; sayT: number; house: HouseId;
  /** Letaknya sudah diketahui; sebelum itu tidak digambar. */
  ada: boolean;
  /** Karakter rakitan penuh. `rig` menunjuk ke sini, atau ke sosok ringkas kalau orangnya jauh. */
  penuh: Rig | null; jarak: number; papan: string; ket: string; pudar: number;
  /** Lewat persis di depan kamera; disembunyikan supaya tidak menutupi layar. */
  halang: boolean;
}
export interface EUnit extends Unit { id: number; type: string; bar: HTMLElement; born: number; dead: number; state: number; seen: number; sx: number; sz: number; hpT: number }

/** Banyaknya karakter yang digambar penuh di tempat ramai, termasuk diri sendiri. Sisanya sosok ringkas. */
const PENUH = { ringan: 4, sedang: 6, tinggi: 10 };
const AURA = [['shield', F.shield, '#8fd3ff', 1], ['ward', F.ward, '#ffc94d', 0.82]] as const;

export class Game {
  eng: Engine; vfx: Vfx; input: Input; lab = document.getElementById('label')!;
  me = { x: 0, z: 9.5, yaw: Math.PI, dash: 0, da: 0, face: 0 };
  units = new Map<string, PUnit>(); foes = new Map<number, EUnit>(); projs = new Map<number, { o: THREE.Group; c: string; s: number; x: number; z: number; vx: number; vz: number; seen: number; acc: number }>();
  drops = new Map<number, { id: number; item: ItemId; x: number; z: number; g: THREE.Group; spin(t: number): void }>();
  npcs: { rig: Rig; x: number; z: number; yaw: number; name: HTMLElement }[] = []; tokoh: Rig[] = [];
  snaps: Snap[] = []; rt = 0; ready = false; seq = 0; map: MapId = '00a_mansion_gerbang'; stage: StageDTO | null = null;
  target: EUnit | PUnit | null = null; lock = false; near: Interact | null = null; /** Pemain terdekat yang bisa disapa. */ orang: PUnit | null = null; panel = false; cine: 'judul' | 'cermin' | 'pintu' | 'bicara' | 'podium' | null = 'judul'; lawan: { x: number; z: number; yaw: number } | null = null; menang = false; kepala = false; tertutup = false; tutup = { x: 0, y: 0 }; preview: Rig | null = null; pvYaw = 0;
  clock = performance.now(); t = 0; mvAt = 0; frame = 0; camIdle = 9; stepD = 0; colors: string[] = []; colI = 0; mode: string = ''; marker: THREE.Mesh | null = null; tanda = div('tanda'); markAt: [number, number] | null = null; saran: [number, number] | null = null; loadId = 0;
  khalayak: Khalayak | null = null; /** Petarung yang sedang diikuti kamera penonton. */ ikuti: string | null = null; /** Laga sudah selesai, tinggal menunggu dipulangkan. */ usai = false; private aturT = 0; private naikT = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.eng = new Engine(canvas); this.eng.setMode(S.set.mode ?? 'sedang'); this.vfx = new Vfx(this.eng);
    this.input = new Input(document.getElementById('area')!, {
      strokeStart: () => emit('gores', null), strokeMove: p => emit('gores', p), strokeEnd: (p, ms) => { if (p.length && ms < 350 && S.world?.mode === 'hub' && Math.hypot(p[p.length - 1][0] - p[0][0], p[p.length - 1][1] - p[0][1]) < 9) this.tap(...p[0]); this.stroke(p, ms); },
      look: (dx, dy) => { const k = 0.0052 * S.set.sens; this.eng.yaw -= dx * k; this.eng.pitch = Math.max(-0.12, Math.min(1.25, this.eng.pitch + dy * k * 0.8)); this.camIdle = 0; },
      zoom: d => { this.eng.dist = Math.max(3.4, Math.min(13, this.eng.dist + d)); }, key: k => emit('tombol', k), tap: (x, y) => this.tap(x, y),
    });
    this.lab.append(this.tanda); this.tanda.innerHTML = `${ikon('sasaran')}<svg class="panah"><path d="M0-22L6-13L0-15.5L-6-13z" fill="#ffe39a" stroke="#10161c" stroke-width="1.4"/></svg><span></span>`;
    on('panel', () => { const p = document.querySelector<HTMLElement>('.tirai'), l = p?.querySelector<HTMLElement>('.lembar'), b = l?.getBoundingClientRect(); this.tertutup = !!p?.classList.contains('halaman'); this.tutup = !b || !p!.matches('.sisi, .bawah') ? { x: 0, y: 0 } : b.width > innerWidth * 0.9 ? { x: 0, y: Math.min(0.6, b.height / innerHeight) } : { x: b.width / innerWidth, y: 0 }; });
    on('sorotkepala', b => { this.kepala = b; });
    this.camDist(); addEventListener('resize', () => this.eng.resize());
    on('world', d => this.load(d)); on('s', s => this.snap(s)); on('ev', d => { if (this.ready && d.q === this.seq) for (const e of d.e as GameEvent[]) this.event(e); });
    on('pos', ([x, z, y]: number[]) => { const d = Math.hypot(x - this.me.x, z - this.me.z); if (d > 0.05) { this.me.x = x; this.me.z = z; } if (d > 3) { this.me.yaw = y; this.eng.yaw = y; this.eng.follow(x, z, 0.016, true); if (this.ready && S.world?.mode === 'hub') { sfx('teleport'); this.kilat(x, z, S.p?.house); } } });
    on('warga', (d: WargaDTO) => { for (const id of d.hapus) { const u = this.units.get(id); if (u?.ada && u !== this.my) this.kilat(u.x, u.z, u.house); S.warga.delete(id); } for (const m of d.ubah) S.warga.set(m.id, m); this.syncParty(); });
    on('chat', (m: ChatDTO) => { const u = m.dari && (m.ke === 'sekitar' || m.ke === 'tim') ? this.units.get(m.dari.id) : null; if (u) this.gelembung(u, m.teks, 3 + Math.min(5, m.teks.length * 0.05)); }); on('teman', d => { S.teman = new Set(d); this.papan(); }); on('result', () => { this.usai = true; });
    on('party', d => { S.party = d; this.papan(); }); on('cds', c => { const n = performance.now(); S.cds = Object.fromEntries(Object.entries(c as Record<string, number>).map(([k, v]) => [k, n + v])); });
    on('profile', p => { S.p = { ...S.p, ...p }; this.syncParty(); emit('hud'); }); on('setelan', k => { if (k === 'jarak') this.camDist(); if (k === 'mode') this.regfx(); });
    const loop = () => { requestAnimationFrame(loop); this.tick(); }; requestAnimationFrame(loop);
  }
  camDist() { this.eng.dist = [5.4, 7.6, 10.6][S.set.jarak]; }

  // ---------- Memuat dunia ----------
  /** Map untuk layar judul, tanpa koneksi. */
  async title() {
    this.cine = 'judul'; this.ready = false; if (!(await this.build('00a_mansion_gerbang', 'pyrendor'))) return; this.eng.yaw = Math.PI;
    for (const [id, x, z, a] of [['01_kaelen_ashford', -0.62, 2.2, 0.08], ['06_aria_celestia', 0.66, 2.1, -0.1], ['04_selene_noctis', -1.86, 1.5, 0.3], ['07_rowan_greymane', 1.92, 1.45, -0.3]] as const) { const r = presetRig(id); r.root.position.set(innerWidth < innerHeight ? x * 0.8 : x, 0.02, z); r.root.rotation.y = a; this.eng.scene.add(r.root); this.tokoh.push(r); }
  }
  private async build(map: MapId, theme: HouseId) {
    const id = ++this.loadId; document.body.classList.add('memuat'); emit('memuat', map);
    await new Promise(r => setTimeout(r, 60)); await new Promise(r => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 400); });
    if (id !== this.loadId) return false;
    this.clearWorld(); this.map = map; this.eng.setMap(map, theme, S.cup?.lastWinner ?? null); music(map, theme);
    return true;
  }
  private async load(w: WorldDTO) {
    S.world = w; S.warga = new Map(w.warga.map(m => [m.id, m])); this.ready = false;
    if (!(await this.build(w.map, w.theme))) return;
    this.seq = w.seq; this.stage = w.stage; this.usai = false; this.ikuti = null; [this.me.x, this.me.z, this.me.yaw] = w.you; this.me.dash = 0; this.snaps = []; this.rt = 0;
    this.eng.yaw = w.you[2]; this.eng.pitch = 0.3; this.eng.side = 0; this.eng.lift = 0; this.camDist(); if (w.tonton) { this.eng.dist = 10; this.eng.pitch = 0.24; this.eng.yaw += 0.42; /* agak menyamping, supaya kedua petarung kelihatan */ } this.eng.follow(this.me.x, this.me.z, 0.016, true); this.camIdle = 9;
    if (w.mode === 'hub') this.khalayak = new Khalayak(this.eng.scene); if (w.map === '00_aula_akademi') this.buildNpcs();
    for (const [i, it, x, z] of w.drops) this.addDrop(i, it, x, z);
    this.cine = null; this.setPreview(null); this.ready = true; this.syncParty(w.titik); this.aturRinci(true); emit('hud');
    try { this.eng.r.compile(this.eng.scene, this.eng.cam); } catch { /* cuma pemanasan */ }
    document.body.classList.remove('memuat'); emit('masuk', w); emit('stage', w.stage); sfx('teleport');
  }
  private regfx() { if (!S.set.mode || S.set.mode === gfx.mode) return; this.vfx.dispose(); this.eng.setMode(S.set.mode); this.vfx = new Vfx(this.eng); if (S.world && this.ready) this.load({ ...S.world, seq: this.seq, stage: this.stage!, you: [this.me.x, this.me.z, this.me.yaw], drops: [...this.drops.values()].map(d => [d.id, d.item, d.x, d.z]), warga: [...S.warga.values()], titik: Object.fromEntries([...this.units.values()].filter(u => u.ada).map(u => [u.id, [u.x, u.z, u.yaw]])) }); else this.title().then(() => document.body.classList.remove('memuat')); }
  clearWorld() {
    this.vfx.clear(); for (const u of this.units.values()) this.dropP(u); this.units.clear(); for (const e of this.foes.values()) { e.rig.dispose(); e.bar.remove(); e.blob?.removeFromParent(); } this.foes.clear();
    for (const p of this.projs.values()) p.o.removeFromParent(); this.projs.clear(); for (const d of this.drops.values()) d.g.removeFromParent(); this.drops.clear(); for (const n of this.npcs) { n.rig.dispose(); n.name.remove(); } this.npcs = []; for (const r of this.tokoh) r.dispose(); this.tokoh = []; this.lawan = null; this.target = null; this.lock = false; this.near = null; this.orang = null; this.khalayak?.dispose(); this.khalayak = null; this.mark(null); emit('dekat', null); emit('boss', null);
  }
  private buildNpcs() {
    const put = (k: keyof typeof NPC, name: string, x: number, z: number, yaw: number, c: string, ket: string) => { const n = NPC[k], rig = buildWizard({ house: n.house, look: n.look, equip: n.equip }); rig.root.position.set(x, 0.12, z); rig.root.rotation.y = yaw; this.eng.scene.add(rig.root); const el = div('nama npc', `<b style="color:color-mix(in srgb, ${c}, #fff 45%)">${name}</b><small>${ket}</small>`); this.lab.append(el); this.npcs.push({ rig, x, z, yaw, name: el }); };
    const M: Record<HouseId, keyof typeof NPC> = { pyrendor: 'gideon', vesperyn: 'selene', aetheris: 'thaddeus', alderhart: 'brielle' };
    for (const h of Object.keys(M) as HouseId[]) { const [x, z] = MENTOR_POS[h]; put(M[h], HOUSES[h].mentor.replace('Profesor', 'Prof.'), x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, HOUSES[h].warnaCahaya, `Mentor ${HOUSES[h].nama}`); }
    put('garrick', 'Tuan Garrick Hollow', 6, -11.4, 0, '#ffd48a', 'Ramuan dan busana');
  }
  /** Karakter pratinjau di layar pembuatan karakter. */
  setPreview(o: { house: string; look: Look; equip: Equip } | null) { for (const r of this.tokoh) r.root.visible = !o; this.preview?.dispose(); this.preview = null; if (o) { this.preview = buildWizard(o); this.preview.root.position.set(0, 0.02, 1.8); this.eng.scene.add(this.preview.root); } }
  mark(p: [number, number] | null) {
    this.markAt = p; if (!p) { if (this.marker) this.marker.visible = false; this.tanda.hidden = true; return; }
    if (!this.marker) { const m = (this.marker = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 5, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 1 } }, vertexShader: 'varying float y; varying vec3 n,e; void main(){ y=uv.y; n=normalMatrix*normal; vec4 q=modelViewMatrix*vec4(position,1.); e=-q.xyz; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying float y; varying vec3 n,e; uniform float a; void main(){ float k=abs(dot(normalize(n.xz+1e-4),normalize(e.xz))); gl_FragColor=vec4(vec3(1.,.82,.45)*pow(1.-y,2.4)*smoothstep(.0,.95,k)*.42*a,1.); }' }))); m.renderOrder = 4; this.eng.scene.add(m); }
    this.marker.visible = true; this.marker.position.set(p[0], 2.5, p[1]);
  }

  // ---------- Pemain ----------
  private dropP(u: PUnit) { u.penuh?.dispose(); if (u.rig !== u.penuh) u.rig.dispose(); u.plate.remove(); u.say.remove(); u.shield?.removeFromParent(); u.ward?.removeFromParent(); u.blob?.removeFromParent(); }
  private st0 = (): RigState => ({ speed: 0, down: false, cast: 0, swing: 0, wind: 0, hurt: 0, dash: 0 });
  /** Samakan karakter di layar dengan daftar orang di tempat ini. `titik`: letak awal mereka, supaya langsung tampak di tempat yang benar. */
  syncParty(titik: WorldDTO['titik'] = {}) {
    if (!S.p || !this.ready) return; const hub = S.world?.mode === 'hub';
    for (const m of S.warga.values()) {
      const mine = m.id === S.p.id, house = ((mine ? S.p.house : m.house) ?? 'akademi') as HouseId, key = JSON.stringify([mine ? S.p.look : m.look, mine ? S.p.equip : m.equip, house, gfx.mode, modelSiap()]); let u = this.units.get(m.id);
      if (!u) {
        const p = mine ? [this.me.x, this.me.z, this.me.yaw] : titik[m.id], plate = div('nama', '<b></b><small></small><i><u></u></i><em></em>'), say = div('ucap'); say.hidden = true; plate.hidden = mine; this.lab.append(plate, say);
        u = { rig: null!, penuh: null, key, id: m.id, x: p?.[0] ?? 0, z: p?.[1] ?? 0, yaw: p?.[2] ?? Math.PI, speed: 0, st: this.st0(), hp: 100, maxHp: 100, mp: 100, fl: 0, rev: 0, flashT: 0, shield: null, ward: null, plate, say, sayT: 0, house, ada: !!p, jarak: 0, papan: '', ket: '', pudar: 1, halang: false };
        if (gfx.mode === 'ringan') { u.blob = blob(0.5); u.blob.visible = false; this.eng.scene.add(u.blob); } this.units.set(m.id, u); this.rakit(u, mine || !hub);
      } else if (u.key !== key) { const isi = u.rig === u.penuh, ry = u.rig.root.rotation.y; u.penuh?.dispose(); if (!isi) u.rig.dispose(); u.penuh = null; u.rig = null!; u.key = key; u.house = house; this.rakit(u, isi); u.rig.root.rotation.y = ry; }
    }
    for (const [id, u] of this.units) if (!S.warga.has(id)) { this.dropP(u); this.units.delete(id); if (this.target === u) this.target = null; if (this.orang === u) { this.orang = null; emit('dekat', this.near); } }
    this.papan();
  }
  /** Pasang badan untuk satu orang: karakter penuh kalau dekat, sosok ringkas kalau jauh. */
  private rakit(u: PUnit, penuh: boolean) {
    const lama = u.rig as Rig | null; if (lama && (lama === u.penuh) === penuh) return;
    const m = S.warga.get(u.id)!, mine = u.id === S.p!.id, o = { house: u.house, look: mine ? S.p!.look : m.look, equip: mine ? S.p!.equip : m.equip };
    if (penuh && !u.penuh) { u.penuh = buildWizard(o); this.eng.scene.add(u.penuh.root); }
    u.rig = penuh ? u.penuh! : this.khalayak!.tambah(o); u.rig.root.position.set(u.x, 0, u.z); u.rig.root.rotation.y = lama ? lama.root.rotation.y : u.yaw; u.rig.root.visible = u.ada;
    if (lama && lama !== u.penuh) lama.dispose(); else if (lama) lama.root.visible = false;
  }
  /** Di tempat ramai hanya orang terdekat yang digambar penuh. Merakit satu karakter butuh waktu, jadi paling banyak satu tiap 0,6 detik supaya tidak tersendat. */
  private aturRinci(semua = false) {
    if (S.world?.mode !== 'hub' || (!semua && this.t < this.aturT)) return; this.aturT = this.t + 0.25; const n = PENUH[gfx.mode] - 1, L = [...this.units.values()].filter(u => u !== this.my && (u.ada || semua)), isi = (u: PUnit) => u.rig === u.penuh;
    for (const u of L) u.jarak = u.ada ? Math.hypot(u.x - this.me.x, u.z - this.me.z) - (isi(u) ? 1.5 : 0) : 99; L.sort((p, q) => p.jarak - q.jarak);
    L.forEach((u, i) => { if (i >= n) { if (isi(u)) this.rakit(u, false); } else if (!isi(u) && (u.penuh || semua || this.t > this.naikT)) { if (!u.penuh) this.naikT = this.t + 0.6; this.rakit(u, true); } });
    for (const u of L.filter(q => q.penuh && !isi(q)).slice(n)) { u.penuh!.dispose(); u.penuh = null; }
  }
  /** Papan nama di atas kepala: nama, lalu asrama dan level dengan warna asramanya. */
  private papan() {
    const w = S.world, laga = w?.mode !== 'hub', mt = S.warga.get(S.p?.id ?? '')?.team;
    for (const u of this.units.values()) {
      const m = S.warga.get(u.id); if (!m) continue; const H = HOUSES[m.house ?? 'akademi'], k = JSON.stringify([m.name, m.house, m.level, m.team, rekan(m.id), S.teman.has(m.id), laga]); if (k === u.papan) continue; u.papan = k; u.ket = '?';
      const [b, s] = u.plate.children as unknown as HTMLElement[]; b.textContent = m.name; s.textContent = m.house ? `${H.nama} Lv ${m.level}` : 'Murid baru'; u.plate.style.setProperty('--c', H.warnaCahaya);
      u.plate.className = `nama${laga ? ' laga' : ''}${rekan(m.id) ? ' rekan' : S.teman.has(m.id) ? ' kawan' : ''}${w?.mode === 'pvp' && !w.tonton && m.team !== mt ? ' lawan' : ''}`;
    }
  }
  /** Cahaya kecil saat seseorang datang, pergi, atau berpindah. */
  private kilat(x: number, z: number, h?: string | null) { if (Math.hypot(x - this.me.x, z - this.me.z) > 20) return; const c = HOUSES[h ?? 'akademi']?.warnaCahaya ?? '#ffe08a'; this.vfx.rune(x, z, 1.35, c, 0.8, 2.4); this.vfx.ringBurst(x, z, 0.7, c, 20, 2.4, 0.9); }
  private gelembung(u: PUnit, isi: string, lama: number, lambang = '') { u.say.classList.toggle('lambang', !!lambang); if (lambang) u.say.innerHTML = lambang; else u.say.textContent = isi; u.say.hidden = false; u.sayT = this.t + lama; }
  get my() { return S.p ? this.units.get(S.p.id) : undefined; }

  // ---------- Snapshot ----------
  private snap(s: Snap) {
    if (!this.ready) return; const l = this.snaps[this.snaps.length - 1]; if (l && s.t < l.t) this.snaps = [];
    this.snaps.push(s); if (this.snaps.length > 12) this.snaps.shift(); if (!this.rt || Math.abs(s.t - this.tunda - this.rt) > 0.6) this.rt = s.t - this.tunda;
  }
  /** Jeda tampilan di belakang server. Tempat bersama mengirim 10 kali per detik, laga 20 kali. */
  private get tunda() { return S.world?.mode === 'hub' ? 0.22 : 0.12; }
  private interp(dt: number) {
    const n = this.snaps.length; if (!n) return; const last = this.snaps[n - 1]; this.rt += dt; this.rt += (last.t - this.tunda - this.rt) * Math.min(1, dt * 3);
    let i = n - 1; while (i > 0 && this.snaps[i - 1].t > this.rt) i--; const b = this.snaps[i], a = this.snaps[Math.max(0, i - 1)], k = b.t > a.t ? Math.max(0, Math.min(1.25, (this.rt - a.t) / (b.t - a.t))) : 1, now = performance.now();
    for (const r of last.p) { const u = this.units.get(r[0]); if (!u) continue; u.hp = r[4]; u.maxHp = r[5]; u.mp = r[6]; u.fl = r[7]; u.rev = r[8]; }
    for (const r of b.p) { const u = this.units.get(r[0]); if (!u || u === this.my) continue; if (!u.ada) { u.ada = true; u.x = r[1]; u.z = r[2]; u.yaw = r[3]; u.rig.root.rotation.y = u.yaw; this.kilat(u.x, u.z, u.house); } const q = a.p.find(x => x[0] === r[0]) ?? r, far = Math.hypot(r[1] - q[1], r[2] - q[2]) > 7; u.x = far ? r[1] : q[1] + (r[1] - q[1]) * k; u.z = far ? r[2] : q[2] + (r[2] - q[2]) * k; u.yaw = q[3] + wrap(r[3] - q[3]) * k; u.speed = r[7] & F.moving ? MOVE_SPEED : 0; u.st.dash = r[7] & F.inv && u.speed ? 1 : 0; }
    for (const r of b.e) {
      let e = this.foes.get(r[0]); if (!e) e = this.addFoe(r[0], r[1], r[2], r[3], r[4]); if (e.dead) continue; const q = a.e.find(x => x[0] === r[0]) ?? r, far = Math.hypot(r[2] - q[2], r[3] - q[3]) > 6; const x = far ? r[2] : q[2] + (r[2] - q[2]) * k, z = far ? r[3] : q[3] + (r[3] - q[3]) * k;
      e.speed = e.speed * 0.8 + Math.min(9, Math.hypot(x - e.x, z - e.z) / Math.max(0.004, dt)) * 0.2; e.x = x; e.z = z; e.yaw = q[4] + wrap(r[4] - q[4]) * k; e.state = r[7]; e.fl = r[8]; e.hp = r[5]; e.maxHp = r[6]; e.seen = now;
    }
    for (const e of this.foes.values()) if (!e.dead && now - e.seen > 900 && !last.e.some(r => r[0] === e.id)) e.dead = now;
    for (const r of last.b) { let p = this.projs.get(r[0]); if (!p) { const v = projectile(r[1]); p = { ...v, x: r[2], z: r[3], vx: r[4], vz: r[5], seen: 0, acc: 0 }; this.eng.scene.add(p.o); this.projs.set(r[0], p); } if (p.seen !== last.t) { p.seen = last.t; const dx = r[2] - p.x, dz = r[3] - p.z; if (Math.hypot(dx, dz) > 2.5) { p.x = r[2]; p.z = r[3]; } else { p.x += dx * 0.5; p.z += dz * 0.5; } p.vx = r[4]; p.vz = r[5]; } }
    for (const [id, p] of this.projs) if (p.seen !== last.t) { p.o.removeFromParent(); p.o.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); (m.material as THREE.Material)?.dispose?.(); }); this.projs.delete(id); }
  }
  private addFoe(id: number, type: string, x: number, z: number, yaw: number): EUnit {
    const rig = buildMonster(type), d = ENEMIES[type], bar = div('hpmusuh', `<b>${d.nama}</b><i><u></u></i><em></em>`); rig.root.position.set(x, 0, z); this.eng.scene.add(rig.root); this.lab.append(bar);
    const e: EUnit = { rig, key: type, id, type, x, z, sx: x, sz: z, yaw, speed: 0, st: this.st0(), hp: d.hp, maxHp: d.hp, fl: 0, flashT: 0, bar, born: performance.now(), dead: 0, state: 0, seen: performance.now(), hpT: 0 };
    if (gfx.mode === 'ringan') { e.blob = blob(d.r * 1.5); this.eng.scene.add(e.blob); } this.foes.set(id, e); return e;
  }
  private addDrop(id: number, item: ItemId, x: number, z: number) { const { g, spin } = dropMesh(item); g.position.set(x, 0, z); this.eng.scene.add(g); this.drops.set(id, { id, item, x, z, g, spin }); }

  // ---------- Kejadian ----------
  private flash(u: Unit) { u.st.hurt = 1; u.flashT = 0.09; u.rig.flash(true); }
  private event(e: GameEvent) {
    const me = this.my, V = this.vfx, hub = S.world?.mode === 'hub', near = (x: number, z: number) => Math.max(0, 1 - Math.hypot(x - this.me.x, z - this.me.z) / 16);
    switch (e.k) {
      case 'cast': {
        const u = this.units.get(e.id); if (!u) return; const mine = u === me; if (!mine) { u.st.cast = 1; u.yaw = e.a; if (hub && !near(e.x, e.z)) return; } const tip = u.rig.tip.getWorldPosition(new THREE.Vector3());
        const hit = e.to && [...this.foes.values(), ...this.units.values()].filter(q => q !== u).sort((a, b) => Math.hypot(a.x - e.to![0][0], a.z - e.to![0][1]) - Math.hypot(b.x - e.to![0][0], b.z - e.to![0][1]))[0];
        V.cast(e.s, { x: mine ? this.me.x : e.x, z: mine ? this.me.z : e.z, a: e.a, perfect: e.perfect, to: e.to, r: e.r, ms: e.ms, tip, house: HOUSES[u.house]?.warnaCahaya ?? '#fff', pos: () => [u.x, u.z], hit: hit ? () => (('dead' in hit && hit.dead) ? null : [hit.x, hit.z, 'type' in hit ? ENEMIES[hit.type].r * 1.3 + 0.25 : 0.75]) : undefined });
        if (!mine) { if (!hub || near(e.x, e.z) > 0.3) sfx(e.s); } else if (e.perfect) { sfx('perfect'); emit('perfect', e.s); buzz([12, 30, 24]); }
        if (e.s === 'chrono_pulse' || e.s === 'tempest_arc') this.eng.shake = Math.max(this.eng.shake, 0.3 * near(e.x, e.z)); break;
      }
      case 'dmg': {
        if (hub && !near(e.x, e.z)) break;
        const u = typeof e.on === 'number' ? this.foes.get(e.on) : this.units.get(e.on), mine = u === me && !!me; if (u && e.c !== 'heal' && e.c !== 'block' && e.c !== 'poison') this.flash(u); if (u && 'type' in u) (u as EUnit).hpT = this.t;
        const cls = { hit: '', perfect: 'sempurna', poison: 'racun', heal: 'pulih', hurt: 'luka', block: 'tahan', combo: 'kombo' }[e.c]; if (e.c === 'heal' && !e.n) return; this.float(u ? u.x : e.x, (u?.rig.height ?? e.h ?? 1.9) * 0.86, u ? u.z : e.z, e.c === 'block' ? 'Tertahan' : e.c === 'heal' ? '+' + e.n : String(e.n), cls);
        if (mine) { if (e.c === 'hurt') { sfx('luka'); buzz(45); this.eng.shake = Math.max(this.eng.shake, 0.5); emit('luka'); } if (e.c === 'block') { sfx('tangkis'); V.burst(this.me.x, 1.2, this.me.z, '#8fd3ff', 16, 4, 0.16, 0.4); buzz(20); } if (e.c === 'heal') sfx('pulih'); }
        else if (e.c === 'hit' || e.c === 'perfect' || e.c === 'combo') sfx('kena'); break;
      }
      case 'boom': if (hub && !near(e.x, e.z)) break; V.boom(e.x, e.z, e.r, e.c); if (e.r > 1) { sfx('ledak'); this.eng.shake = Math.max(this.eng.shake, near(e.x, e.z) * (0.35 + e.r * 0.09)); } break;
      case 'zone': V.zone(e.id, e.z, e.ms, e.c); if (near('x' in e.z ? e.z.x : 0, e.z.z) > 0.2) sfx('ancang'); break;
      case 'swing': { const f = this.foes.get(e.id); if (!f) break; f.st.swing = 1; const d = ENEMIES[f.type]; if (e.clang) { V.slash(f.x, f.z, f.yaw, d.boss ? 6 : 3, d.tier === 4 ? '#c64bff' : '#ffb26b', d.h * 0.42); sfx('pedang'); } else if (d.boss || d.r > 0.8) { V.burst(f.x + Math.sin(f.yaw) * 1.6, 0.2, f.z + Math.cos(f.yaw) * 1.6, '#c9b28a', 22, 5, 0.32, 0.6, -6, 0.5); V.wave(f.x + Math.sin(f.yaw), f.z + Math.cos(f.yaw), d.r * 2.8, '#ffcf9a', 0.35); this.eng.shake = Math.max(this.eng.shake, 0.55 * near(f.x, f.z)); sfx('ledak'); } break; }
      case 'dash': { const f = this.foes.get(e.id); if (f) V.burst(f.x, 1.4, f.z, '#a04bff', 34, 3.4, 0.36, 0.7, 0.5); V.burst(e.x, 1.4, e.z, '#d06bff', 34, 3.4, 0.36, 0.7, 0.5); V.wave(e.x, e.z, 2.6, '#a04bff'); sfx('umbra_step'); break; }
      case 'spawn': { const d = ENEMIES[e.type]; V.rune(e.x, e.z, d.r * 2 + 0.6, d.tier === 4 ? '#c64bff' : d.tier === 3 ? '#ff6a1c' : d.tier === 2 ? '#5fb8ff' : '#7dffa0', 0.9, 3); V.burst(e.x, 0.6, e.z, '#cfd8ff', 18, 2.4, 0.3, 0.7, 1); if (d.boss) { sfx('raung'); this.eng.shake = 0.9; tegang(2); emit('bossmuncul', e.type); } break; }
      case 'die': { const f = this.foes.get(e.id); if (f && !f.dead) f.dead = performance.now(); V.dropZones(e.id); const d = ENEMIES[e.type]; V.burst(e.x, d.h * 0.45, e.z, d.tier === 3 ? '#ff7a22' : d.tier === 4 ? '#c64bff' : '#bfe8ff', d.boss ? 90 : 30, d.boss ? 7 : 3.6, 0.32, d.boss ? 1.4 : 0.8, -1); if (d.boss) { V.boom(e.x, e.z, 7, '#ffd98a'); sfx('astral_nova'); this.eng.shake = 1.1;  } break; }
      case 'drop': this.addDrop(e.id, e.item, e.x, e.z); V.burst(e.x, 0.6, e.z, '#ffe2a0', 10, 2, 0.16); break;
      case 'take': { const d = this.drops.get(e.id); if (d) { V.burst(d.x, 0.8, d.z, '#ffe2a0', 14, 2.6, 0.16); d.g.removeFromParent(); this.drops.delete(e.id); if (e.by === S.p?.id) { sfx('koin'); emit('ambil', d.item); } } break; }
      case 'down': { const u = this.units.get(e.id); if (u) V.burst(u.x, 1, u.z, '#ff5a5a', 20, 2.4, 0.24, 0.7); if (u === me) { sfx('jatuh'); buzz([80, 60, 120]); this.input.reset(); } else sfx('ancang'); emit('hud'); break; }
      case 'up': { const u = this.units.get(e.id); if (u) { V.ringBurst(u.x, u.z, 0.8, '#ffe08a', 34, 3.4, 1); V.wave(u.x, u.z, 2.4, '#ffe08a'); } sfx('bangkit'); emit('hud'); break; }
      case 'item': { const u = this.units.get(e.id); if (!u) break; V.item(e.item, u.x, u.z, e.to); sfx(e.item === 'poison_vial' ? 'racun' : 'ramuan'); if (e.to) u.st.cast = 1; break; }
      case 'stage': this.stage = e.s; if (S.world) S.world.stage = e.s; emit('stage', e.s); break;
      case 'say': { const u = this.units.get(e.id); if (u) { const st = STIKER[e.i - QUICK_CHAT.length]; this.gelembung(u, QUICK_CHAT[e.i] ?? '', 3.2, st ? perisai(st) : ''); if (!hub || near(u.x, u.z) > 0.2) sfx('chat'); } break; }
      case 'lambai': { const u = this.units.get(e.id), t = e.ke ? this.units.get(e.ke) : null; if (!u) break; u.st.lambai = 1.9; if (t && t !== u && u === me) this.me.yaw = Math.atan2(t.x - u.x, t.z - u.z); break; }
      case 'combo': this.float(e.x, 2.6, e.z, e.name, 'namakombo'); V.boom(e.x, e.z, 3.6, '#b04dff'); this.eng.shake = Math.max(this.eng.shake, 0.6); emit('kombo', e.name); break;
    }
  }
  private pool: { el: HTMLElement; x: number; y: number; z: number; t: number; dx: number }[] = [];
  float(x: number, y: number, z: number, text: string, cls: string) { let p = this.pool.find(q => q.t <= 0); if (!p) { if (this.pool.length > 26) p = this.pool.sort((a, b) => a.t - b.t)[0]; else { p = { el: div('angka'), x, y, z, t: 0, dx: 0 }; this.lab.append(p.el); this.pool.push(p); } } p.el.className = 'angka ' + cls; p.el.textContent = text; Object.assign(p, { x, y: y + Math.random() * 0.3, z, t: cls === 'namakombo' ? 1.5 : 0.95, dx: (Math.random() - 0.5) * 0.9 }); }

  // ---------- Merapal ----------
  private tegangN: 0 | 1 | 2 = 0; private tegangT = 0;
  /** Musik mengikuti keadaan: boss dan duel penuh, musuh dekat terdengar samar, selain itu tenang. Turunnya ditahan sebentar supaya tidak naik turun terus. */
  private suasana() {
    let n: 0 | 1 | 2 = 0; if (this.ready && !this.cine) { if (S.world?.mode === 'pvp') n = this.frozen() || this.usai ? 0 : 2; else for (const e of this.foes.values()) { if (e.dead || e.type === 'boneka') continue; if (ENEMIES[e.type].boss) { n = 2; break; } if (Math.hypot(e.x - this.me.x, e.z - this.me.z) < 17) n = 1; } }
    if (n >= this.tegangN) { this.tegangN = n; this.tegangT = this.t; } else if (this.t - this.tegangT > (this.tegangN === 2 ? 1.2 : 5)) this.tegangN = n; tegang(this.tegangN);
  }
  frozen() { return S.world?.mode === 'pvp' && !this.usai && this.stage?.text !== 'Mulai!'; }
  busy() { return this.panel || !!this.cine || !this.ready || !!S.world?.tonton; }
  private stroke(raw: Pt[], ms: number) {
    let len = 0; for (let i = 1; i < raw.length; i++) len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    if (!S.p || raw.length < 3 || len < 34) { emit('gores', []); return; }
    const pts = thin(raw), r = recognize(pts, S.p.gestures), fail = (m: string) => { emit('rapal', { pts, ok: false, teks: m }); sfx('goyah'); const u = this.my; if (u) { const t = u.rig.tip.getWorldPosition(new THREE.Vector3()); this.vfx.burst(t.x, t.y, t.z, '#9a94a8', 8, 1.6, 0.12, 0.4); } };
    if (this.busy() || !this.my) { emit('gores', []); return; }
    if (this.my.fl & F.down) return fail('Kamu pingsan'); if (this.frozen()) return fail('Tunggu aba-aba');
    if (!r || r.score < TOLERANCE[S.set.tol]) return fail('Gestur tak dikenali');
    const id = r.spell as SpellId, sp = SPELLS[id], now = performance.now(), sand = !!(this.my.fl & F.sandbox), left = (S.cds[id] ?? 0) - now, perfect = bestScore(normalize(pts), S.p.gestures[id]) >= PERFECT_SCORE && ms <= PERFECT_MS;
    if (!sand && left > 60) return fail(`${sp.nama}: cooldown ${(left / 1000).toFixed(1)} dtk`); if (!sand && this.my.mp < sp.mp * (perfect ? 0.85 : 1)) return fail('Mana kurang');
    const mv = this.input.move, moving = Math.hypot(mv.x, mv.y) > 0.15, t = this.target, dir = id === 'umbra_step' ? (moving ? this.moveYaw() : this.me.yaw) : t ? Math.atan2(t.x - this.me.x, t.z - this.me.z) : this.me.yaw;
    send('cast', { s: id, pts, ms: Math.round(ms), to: t?.id ?? null, a: dir }); if (!sand) S.cds[id] = now + sp.cd * 1000;
    this.my.st.cast = 1; sfx(id); buzz(12); if (id === 'umbra_step') { if (!(this.my.fl & F.bind)) { this.me.dash = DASH_TIME; this.me.da = dir; this.me.yaw = dir; this.eng.kick = 1; } } else { this.me.face = 0.35; this.me.yaw = dir; }
    emit('rapal', { pts, ok: true, teks: sp.nama, spell: id, perfect });
  }
  private moveYaw() { const m = this.input.move; return this.eng.yaw + Math.atan2(-m.x, m.y); }
  useSlot(i: number) { if (this.busy() || !S.p) return; const it = S.p.slots[i]; if (!it || !(S.p.items[it] > 0)) { emit('gagal', it ? 'Ramuan habis' : 'Slot kosong. Isi lewat Tas'); sfx('goyah'); return; } send('use', { i, to: this.target?.id ?? null }); }

  // ---------- Target ----------
  private rivals(): (EUnit | PUnit)[] { if (S.world?.tonton || this.usai) return []; if (S.world?.mode === 'pvp') { const mt = S.warga.get(S.p?.id ?? '')?.team; return [...this.units.values()].filter(u => u !== this.my && !(u.fl & F.down) && S.warga.get(u.id)?.team !== mt); } return [...this.foes.values()].filter(e => !e.dead); }
  private pickTarget() {
    const d = (u: Unit) => Math.hypot(u.x - this.me.x, u.z - this.me.z), all = this.rivals().filter(u => d(u) < TARGET_RANGE); if (this.target && !all.includes(this.target)) { this.target = null; this.lock = false; } if (this.lock && this.target) return;
    const score = (u: Unit) => d(u) + Math.abs(wrap(Math.atan2(u.x - this.me.x, u.z - this.me.z) - this.eng.yaw)) * 5 - (u === this.target ? 2.5 : 0) + ('type' in u && (u as EUnit).type === 'boneka' ? 3 : 0); const b = all.sort((a, z) => score(a) - score(z))[0] ?? null; this.target = b && ('type' in b && (b as EUnit).type === 'boneka' && d(b) > 9.5) ? null : b;
  }
  toggleLock() { if (this.lock) { this.lock = false; } else if (this.target) this.lock = true; else { this.eng.yaw = this.me.yaw; this.eng.pitch = 0.3; } emit('kunci', this.lock); sfx('klik'); }
  cycle() { const a = this.rivals().sort((p, q) => Math.hypot(p.x - this.me.x, p.z - this.me.z) - Math.hypot(q.x - this.me.x, q.z - this.me.z)); if (!a.length) return; this.target = a[(a.indexOf(this.target!) + 1) % a.length]; this.lock = true; emit('kunci', true); }
  private tap(x: number, y: number) {
    if (S.world?.mode === 'hub') { let o: PUnit | null = null, m = 62; for (const u of this.units.values()) if (u !== this.my && u.ada) { const p = this.proj(u.x, u.rig.height * 0.55, u.z), d = p ? Math.hypot(p[0] - x, (p[1] - y) * 0.6) : 1e9; if (d < m) { m = d; o = u; } } if (o) { sfx('klik'); emit('sapa', o.id); return; } }
    let b: EUnit | PUnit | null = null, m = 70; for (const u of this.rivals()) { const p = this.proj(u.x, u.rig.height * 0.5, u.z); if (p) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < m) { m = d; b = u; } } } if (b) { this.target = b; this.lock = true; emit('kunci', true); sfx('klik'); }
  }
  private v = new THREE.Vector3();
  proj(x: number, y: number, z: number): [number, number] | null { const v = this.v.set(x, y, z).project(this.eng.cam); return v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.2 ? null : [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }

  // ---------- Loop ----------
  tick() {
    const now = performance.now(), raw = (now - this.clock) / 1000; this.clock = now; const dt = Math.min(0.05, raw), g = Math.min(0.25, raw); this.t += dt; this.frame++;
    if (this.eng.map) { try { this.step(dt, g, raw); } catch (e) { console.error(e); } }
  }
  private step(dt: number, g: number, raw: number) {
    const E = this.eng, m = this.me; this.input.enable(this.ready && !this.cine && !this.panel);
    if (this.ready) { this.interp(g); this.walk(g); this.pickTarget(); this.nearest(); this.aturRinci(); }
    this.anim(dt); this.khalayak?.segarkan(this.t);
    // Kamera
    E.tembus = !this.cine;
    // Kamera yang digeser melihat tokohnya dari samping; sudutnya dikembalikan supaya wajah tetap menghadap pemain
    const tegak = innerWidth < innerHeight, lurus = Math.atan2(E.side, E.dist);
    if (this.cine === 'judul') { E.dist = tegak ? 6.6 : 5.3; E.side = 0; E.lift = tegak ? -0.35 : -0.42; E.pitch = 0.05; E.yaw = Math.PI + Math.sin(this.t * 0.16) * 0.16; E.follow(0, 1.7, dt, this.frame < 3); }
    else if (this.preview) { this.potret(this.kepala ? 1.7 : tegak ? 4.2 : 3.5, this.kepala ? 0.13 : -0.52, dt); E.pitch = 0.03; E.yaw = Math.PI; E.follow(0, 1.8, dt); this.preview.root.rotation.y = lurus + this.pvYaw + Math.sin(this.t * 0.5) * (this.kepala ? 0.05 : 0.12); }
    else if (this.cine === 'cermin') { this.potret(this.kepala ? 1.7 : tegak ? 4.2 : 3.5, this.kepala ? 0.13 : -0.52, dt); E.pitch = 0.03; E.yaw = m.yaw + Math.PI + this.pvYaw - lurus; E.follow(m.x, m.z, dt); }
    else if (this.cine === 'podium') { this.potret(this.menang ? 3.9 : 4.6, this.menang ? -0.4 : -0.7, dt); E.pitch = 0.08; E.yaw = m.yaw + Math.PI + Math.sin(this.t * 0.25) * 0.3 - lurus; E.follow(m.x, m.z, dt); }
    else if (this.cine === 'bicara' && this.lawan) { this.potret(this.tutup.x ? 2.7 : 2.3, this.tutup.x ? -0.02 : 0.06, dt); E.pitch = 0.06; E.yaw = this.lawan.yaw + Math.PI + 0.2 - lurus; E.follow(this.lawan.x, this.lawan.z, dt); }
    else { E.side = E.lift = 0; this.autoCam(dt); E.follow(m.x, m.z, dt); }
    this.labels(); this.vfx.update(dt, this.t); if (!this.tertutup) { E.render(dt, this.t); E.adapt(raw); } if (this.frame % 3 === 0) emit('tik', this); if (this.frame % 15 === 0) this.suasana();
  }
  /** Geser kamera supaya tokohnya berada di tengah bagian layar yang tidak tertutup panel. */
  private potret(dist: number, lift: number, dt: number) { const E = this.eng, k = Math.min(1, dt * 7), H = 2 * dist * Math.tan(((innerWidth < innerHeight ? 68 : 54) * Math.PI) / 360), t = this.tutup; E.dist += (dist - E.dist) * k; E.side += ((t.x / 2) * H * (innerWidth / innerHeight) - E.side) * k; E.lift += (lift - (t.y / 2) * H - E.lift) * k; }
  /** Kembali ke kamera bermain setelah layar yang menggeser atau mendekatkan kamera ditutup. */
  lepasKamera() { this.cine = null; this.eng.side = this.eng.lift = 0; this.eng.pitch = 0.3; this.eng.yaw = this.me.yaw; this.camDist(); this.camIdle = 0; }
  /** Percakapan: kamera berhadapan dengan tokohnya, pemain menepi. */
  bicara(id: string | null) { if (!id) { if (this.cine === 'bicara') this.lepasKamera(); this.lawan = null; return; } const i = MAPS[this.map].interact.find(q => q.id === id), n = i && this.npcs.find(q => Math.hypot(q.x - i.x, q.z - i.z) < 1); if (!n) return; this.lawan = { x: n.x, z: n.z, yaw: Math.atan2(this.me.x - n.x, this.me.z - n.z) }; this.cine = 'bicara'; }
  /** Layar hasil: kamera menghadap pemain, tokohnya berpose menang. */
  podium(win: boolean | null) { if (win === null) { if (this.cine === 'podium') this.lepasKamera(); return; } this.menang = win; this.cine = 'podium'; }
  private autoCam(dt: number) {
    const E = this.eng, k = this.input; if (k.keys.has('KeyQ')) { E.yaw += dt * 2.3; this.camIdle = 0; } if (k.keys.has('KeyE')) { E.yaw -= dt * 2.3; this.camIdle = 0; }
    this.camIdle = k.looking ? 0 : this.camIdle + dt; if (!S.set.kamOto && !this.lock) return; const t = this.target, mv = this.input.move, fight = S.world?.mode !== 'hub';
    if (t && (this.lock || fight) && (this.lock || this.camIdle > 1.4)) { const d = Math.hypot(t.x - this.me.x, t.z - this.me.z); if (d > 1.6) { const a = wrap(Math.atan2(t.x - this.me.x, t.z - this.me.z) - E.yaw), dead = this.lock ? 0.03 : 0.3; if (Math.abs(a) > dead) E.yaw += (a - Math.sign(a) * dead) * Math.min(1, dt * (this.lock ? 5 : 1.9)); } }
    else if (S.touch && this.camIdle > 0.9 && Math.hypot(mv.x, mv.y) > 0.3) E.yaw -= mv.x * dt * 1.15;
  }
  private walk(dt: number) {
    const m = this.me, u = this.my; if (!u) { const q = S.world?.tonton && this.lihat(); if (q) { m.x = q.x; m.z = q.z; m.yaw = q.yaw; } return; } const mv = this.input.poll(), L = Math.hypot(mv.x, mv.y), can = !(u.fl & F.down) && !this.frozen() && !this.panel && !this.cine; let sp = 0;
    const px = m.x, pz = m.z; m.face = Math.max(0, m.face - dt);
    if (m.dash > 0) { const d = Math.min(dt, m.dash); m.dash -= d; m.x += Math.sin(m.da) * (DASH_DIST / DASH_TIME) * d; m.z += Math.cos(m.da) * (DASH_DIST / DASH_TIME) * d; sp = 12; this.vfx.puff(m.x, 1, m.z, '#9b7bff', 0.6, 0.45); }
    else if (can && L > 0.12 && !(u.fl & F.bind)) { const a = this.moveYaw(); sp = MOVE_SPEED * Math.min(1, L * 1.05) * (u.fl & F.slow ? 0.6 : 1); m.x += Math.sin(a) * sp * dt; m.z += Math.cos(a) * sp * dt; if (!m.face) m.yaw += wrap(a - m.yaw) * Math.min(1, dt * 13); }
    [m.x, m.z] = collide(MAPS[this.map], m.x, m.z, 0.4); u.x = m.x; u.z = m.z; u.yaw = m.yaw; u.speed = sp; u.st.dash = m.dash > 0 ? 1 : 0;
    this.stepD += Math.hypot(m.x - px, m.z - pz); if (this.stepD > 1.9) { this.stepD = 0; if (sp < 10) sfx('langkah'); }
    const n = performance.now(); if (n - this.mvAt > 48) { this.mvAt = n; sendFast('mv', [Math.round(m.x * 100) / 100, Math.round(m.z * 100) / 100, Math.round(m.yaw * 100) / 100, sp > 0.5 ? 1 : 0, this.seq]); }
  }
  private nearest() {
    let b: Interact | null = null, bd = 1e9, o: PUnit | null = null, od = 2.9; if (S.world?.mode === 'hub') {
      for (const i of MAPS[this.map].interact) { const d = Math.hypot(i.x - this.me.x, i.z - this.me.z); if (d < i.r && d < bd) { b = i; bd = d; } }
      for (const u of this.units.values()) if (u !== this.my && u.ada && !(u.fl & F.off)) { const d = Math.hypot(u.x - this.me.x, u.z - this.me.z) - (u === this.orang ? 0.5 : 0); if (d < od) { o = u; od = d; } }
    }
    if (b !== this.near || o !== this.orang) { this.near = b; this.orang = o; emit('dekat', b); }
  }
  /** Penonton: petarung yang diikuti kamera. */
  lihat(): PUnit | null { const L = [...this.units.values()].filter(u => u.ada); return L.find(u => u.id === this.ikuti) ?? L.find(u => !(u.fl & F.down)) ?? L[0] ?? null; }
  gantiTonton() { const L = [...this.units.keys()], i = L.indexOf(this.lihat()?.id ?? ''); if (L.length) { this.ikuti = L[(i + 1) % L.length]; emit('tonton', this.ikuti); } }
  private anim(dt: number) {
    const now = performance.now(), dec = (s: RigState) => { if (s.lambai) s.lambai = Math.max(0, s.lambai - dt); s.cast = Math.max(0, s.cast - dt * 2.6); s.swing = Math.max(0, s.swing - dt * 3); s.hurt = Math.max(0, s.hurt - dt * 4); };
    this.preview?.update(dt, this.t, this.pvSt); if (!this.preview) this.tokoh.forEach((r, i) => r.update(dt, this.t + i * 1.7, this.npcSt));
    for (const n of this.npcs) { const d = Math.hypot(n.x - this.me.x, n.z - this.me.z); if (d < 26) { const a = this.lawan && n.x === this.lawan.x && n.z === this.lawan.z ? this.lawan.yaw : d < 4 ? Math.atan2(this.me.x - n.x, this.me.z - n.z) : n.yaw; n.rig.root.rotation.y += wrap(a - n.rig.root.rotation.y) * Math.min(1, dt * 4); n.rig.update(dt, this.t + n.x, this.npcSt); } }
    for (const u of this.units.values()) {
      const s = u.st; dec(s); s.speed = u.speed; s.down = !!(u.fl & F.down); s.siaga = S.world?.mode !== 'hub' || (u === this.my && this.input.drawing && !this.panel); s.win = this.cine === 'podium' && this.menang; if (u.flashT > 0 && (u.flashT -= dt) <= 0) u.rig.flash(false); u.rig.root.position.set(u.x, 0, u.z); u.rig.root.rotation.y += wrap(u.yaw - u.rig.root.rotation.y) * Math.min(1, dt * 18); if (u !== this.my && S.world?.mode === 'hub') { const k = Math.hypot(u.x - this.eng.cam.position.x, u.z - this.eng.cam.position.z); u.halang = k < (u.halang ? 3.4 : 2.9); } const tampak = u.ada && !u.halang && this.cine !== 'bicara' && (u === this.my || !this.cine || this.cine === 'podium') && (!(u.fl & F.off) || (now / 300) % 2 < 1); u.rig.root.visible = tampak; u.rig.update(dt, this.t, s); if (u.blob) { u.blob.visible = tampak; u.blob.position.set(u.x, 0.04, u.z); }
      for (const [k, f, c, z] of AURA) { const on = tampak && !!(u.fl & f); let b = u[k]; if (on && !b) { b = u[k] = shieldMesh(c); if (z !== 1) b.scale.setScalar(z); this.eng.scene.add(b); } if (!b) continue; b.visible = on; if (on) { b.position.x = u.x; b.position.z = u.z; (b.material as THREE.ShaderMaterial).uniforms.t.value = this.t; } } if (tampak) this.status(u, dt, 1);
      if (u === this.my) { const tip = u.rig.tip.getWorldPosition(this.v).clone(); this.vfx.draw(this.input.drawing && !this.panel, tip, HOUSES[u.house]?.warnaCahaya ?? '#fff'); }
      if (u.rig.bara && u.rig.root.visible && !s.down) this.bara(u.rig, dt, s.cast > 0 ? 3 : 1);
    }
    for (const [id, e] of this.foes) {
      const s = e.st; dec(s); s.speed = e.speed; s.wind += ((e.state === 2 ? 1 : 0) - s.wind) * Math.min(1, dt * (e.state === 2 ? 5 : 14)); if (e.flashT > 0 && (e.flashT -= dt) <= 0) e.rig.flash(false); const born = Math.min(1, (now - e.born) / 420); let k = 1 - (1 - born) ** 3;
      if (e.dead) { const d = (now - e.dead) / (ENEMIES[e.type].boss ? 1300 : 520); if (d >= 1) { e.rig.dispose(); e.bar.remove(); e.blob?.removeFromParent(); this.foes.delete(id); if (this.target === e) this.target = null; continue; } k = 1 - d * d; s.hurt = 1; e.rig.root.position.y = -d * 0.3; e.bar.hidden = true; }
      e.rig.root.position.x = e.x; e.rig.root.position.z = e.z; e.rig.root.rotation.y += wrap(e.yaw - e.rig.root.rotation.y) * Math.min(1, dt * 12); const base = (e.rig.root.userData.s ??= e.rig.root.scale.x); e.rig.root.scale.setScalar(Math.max(0.01, base * k)); e.rig.update(dt, this.t + id, s); e.blob?.position.set(e.x, 0.04, e.z); if (!e.dead) this.status(e, dt, ENEMIES[e.type].h * 0.5);
    }
    for (const p of this.projs.values()) { p.x += p.vx * dt; p.z += p.vz * dt; p.o.position.set(p.x, 1.15, p.z); p.o.rotation.y = Math.atan2(p.vx, p.vz); p.acc += dt * 60; while (p.acc > 1) { p.acc -= 1.4; this.vfx.puff(p.x, 1.15, p.z, p.c, p.s * 0.85, 0.32); } }
    for (const d of this.drops.values()) d.spin(this.t); if (this.marker && this.markAt) this.marker.visible = !this.cine; if (this.marker?.visible) (this.marker.material as THREE.ShaderMaterial).uniforms.a.value = (0.8 + Math.sin(this.t * 2.2) * 0.2) * Math.max(0, Math.min(1, (Math.hypot(this.marker.position.x - this.me.x, this.marker.position.z - this.me.z) - 1.6) / 3));
    const T = this.target; if (T && this.ready && !this.panel) this.vfx.aim(T.x, T.z, 'type' in T ? ENEMIES[(T as EUnit).type].r : 0.5, this.t); else this.vfx.target.visible = false; const tm = this.vfx.target.material as THREE.ShaderMaterial; tm.uniforms.c.value.set(this.lock ? '#ffd35c' : '#ff5a4a').multiplyScalar(gfx.mode === 'tinggi' ? 1.8 : 1.1);
  }
  /** Bara kecil yang lepas dari ujung tongkat dan melayang naik. */
  private bara(r: Rig, dt: number, kali: number) { if (Math.random() > dt * kali * (gfx.mode === 'tinggi' ? 26 : gfx.mode === 'sedang' ? 15 : 6)) return; const p = r.tip.getWorldPosition(this.v), a = () => Math.random() - 0.5; this.vfx.p(p.x + a() * 0.05, p.y + a() * 0.05, p.z + a() * 0.05, a() * 0.35, 0.35 + Math.random() * 0.5, a() * 0.35, new THREE.Color(r.bara!).multiplyScalar(1.5), 0.05 + Math.random() * 0.05, 0.45 + Math.random() * 0.5); }
  private pvSt = this.st0(); private npcSt = this.st0(); private stAcc = 0;
  /** Penanda visual status: api, racun, lambat. */
  private status(u: Unit, dt: number, h: number) { if (!(u.fl & (F.burn | F.poison | F.slow))) return; this.stAcc += dt * 14; if (this.stAcc < 1) return; this.stAcc = 0; const r = () => (Math.random() - 0.5) * 0.9; for (const [f, c] of [[F.burn, '#ff7a22'], [F.poison, '#7ddc3a'], [F.slow, '#ffd45e']] as const) if (u.fl & f) this.vfx.p(u.x + r(), h * 0.5 + Math.random() * h, u.z + r(), 0, f === F.slow ? -0.3 : 1.3, 0, new THREE.Color(c).multiplyScalar(1.4), 0.24, 0.6); }
  private place(el: HTMLElement, p: [number, number] | null) { if (!p) { el.style.visibility = 'hidden'; return; } el.style.visibility = ''; el.style.transform = `translate3d(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px,0) translate(-50%,-100%)`; }
  /** Tepi bawah papan skor duel; nama petarung tidak pernah naik melewatinya. */
  private atap = 0;
  private labels() {
    const show = !this.cine; this.lab.hidden = !show; if (!show) return; const dt = 1 / 60;
    const mk = this.markAt; this.tanda.hidden = !mk || this.panel; if (mk && !this.tanda.hidden) {
      const d = Math.hypot(mk[0] - this.me.x, mk[1] - this.me.z), v = this.v.set(mk[0], 2.5, mk[1]).project(this.eng.cam), W = innerWidth, H = innerHeight; let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H; const mx = W * 0.07, my = H * 0.2, arah = this.eng.yaw - Math.atan2(mk[0] - this.me.x, mk[1] - this.me.z), luar = v.z > 1 || Math.cos(arah) < 0.1 || x < mx || x > W - mx || y < my || y > H * 0.72;
      if (luar) { const dx = Math.sin(arah), dy = -Math.cos(arah), k = Math.min((W / 2 - mx) / Math.max(1e-3, Math.abs(dx)), (dy < 0 ? H / 2 - my : H * 0.24) / Math.max(1e-3, Math.abs(dy))); x = W / 2 + dx * k; y = H / 2 + dy * k; (this.tanda.children[1].firstElementChild as SVGElement).setAttribute('transform', `rotate(${(Math.atan2(dx, -dy) * 180) / Math.PI})`); }
      this.tanda.classList.toggle('tepi', luar); (this.tanda.children[1] as SVGElement).style.display = luar ? '' : 'none'; this.tanda.lastElementChild!.textContent = `${Math.round(d)} m`; this.tanda.style.opacity = String(Math.max(0, Math.min(1, (d - 2.4) / 1.6))); this.tanda.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%)`;
    }
    for (const n of this.npcs) { const p = Math.hypot(n.x - this.me.x, n.z - this.me.z) < 12 ? this.proj(n.x, 2.3, n.z) : null; this.place(n.name, p && p[0] > innerWidth * 0.17 && p[0] < innerWidth * 0.83 && p[1] > innerHeight * 0.2 ? p : null); }
    const hub = S.world?.mode === 'hub', kam = this.eng.cam.position, pvp = S.world?.mode === 'pvp'; if (pvp && this.frame % 30 === 0) this.atap = (document.querySelector('.skor')?.getBoundingClientRect().bottom ?? 0) + 4;
    for (const u of this.units.values()) {
      const dn = u.fl & F.down, mine = u === this.my, d = Math.hypot(u.x - kam.x, u.z - kam.z), p = u.ada && !u.halang && (mine || !hub || d < 25) ? this.proj(u.x, dn ? 1.2 : u.rig.height + 0.25, u.z) : null;
      if (p && pvp && !mine) p[1] = Math.max(p[1], this.atap + u.plate.offsetHeight);
      if (!mine) {
        this.place(u.plate, p); if (p) {
          const a = hub ? Math.round(Math.min(1, (25 - d) / 5) * 10) / 10 : 1; if (a !== u.pudar) { u.pudar = a; u.plate.style.opacity = String(a); } if (hub && this.frame % 20 === 0) u.plate.style.zIndex = String(60 - Math.round(d));
          if (!hub) (u.plate.children[2].firstElementChild as HTMLElement).style.transform = `scaleX(${Math.max(0, u.hp / u.maxHp)})`;
        }
        const ket = u.fl & F.off ? 'Terputus' : !dn ? '' : S.world?.mode === 'pvp' ? 'Tumbang' : u.rev > 0 ? `Menolong ${u.rev}%` : 'Pingsan, dekati untuk menolong'; if (ket !== u.ket) { u.ket = ket; u.plate.children[3].textContent = ket; u.plate.classList.toggle('pingsan', !!dn); }
      }
      if (!u.say.hidden) { if (this.t > u.sayT) u.say.hidden = true; else this.place(u.say, p && [p[0], p[1] - (mine ? 0 : u.plate.offsetHeight)]); }
    }
    for (const e of this.foes.values()) { const d = ENEMIES[e.type], on = !e.dead && !d.boss && (e === this.target || this.t - e.hpT < 4) && e.type !== 'boneka'; e.bar.hidden = !on; if (on) { this.place(e.bar, this.proj(e.x, e.rig.height + 0.35, e.z)); (e.bar.children[1].firstElementChild as HTMLElement).style.transform = `scaleX(${Math.max(0, e.hp / e.maxHp)})`; e.bar.children[2].textContent = [e.fl & F.bind && 'Terikat', e.fl & F.slow && 'Lambat', e.fl & F.poison && 'Racun', e.fl & F.burn && 'Terbakar'].filter(Boolean).join(' · '); } }
    for (const p of this.pool) { if (p.t <= 0) continue; p.t -= dt; const k = p.t; const q = this.proj(p.x + p.dx * (1 - k), p.y + (1 - k) * 1.1, p.z); if (!q || k <= 0) { p.el.style.opacity = '0'; continue; } p.el.style.opacity = String(Math.min(1, k * 3)); p.el.style.transform = `translate3d(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px,0) translate(-50%,-50%) scale(${(1 + Math.max(0, k - 0.8) * 2.4).toFixed(2)})`; }
  }
}
export type { Sfx };
void DUMMIES; void houseId;
