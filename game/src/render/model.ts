/**
 * Karakter dari berkas .glb berangka Mixamo (disiapkan tools/model.mjs).
 * Gerakannya sama dengan karakter lain: gerak.ts menggerakkan rangka buatan, lalu putaran tiap tulangnya disalurkan ke tulang mixamorig.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { DEFAULT_EQUIP, TOKOH, type Equip, type Look } from '../../shared/data.ts';
import { damp, gerakan } from './gerak.ts';
import { gfx, halo } from './kit.ts';
import { Atlas } from './paint.ts';
import { clamp, lineMat, sstep, Sculpt, skinMat, type SkinU } from './sculpt.ts';
import { weapon, weaponInfo } from './tongkat.ts';
import { BN, gripAt, MALE, skeleton, type Ctx3 } from './tubuh.ts';
import { PX, type Rig, type WizardOpts } from './wizard.ts';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), SX = V(1), SY = V(0, 1), SZ = V(0, 0, 1);
/** Model menghadap +X; di game semua karakter menghadap +Z. */
const HADAP = Q().setFromAxisAngle(SY, -Math.PI / 2), BALIK = HADAP.clone().invert();
/** Tinggi berkas 1,75 m; semua karakter di game 1,95 satuan sampai pucuk rambut. */
const SKALA = 1.95 / 1.75;

/** Tulang Mixamo → tulang rangka buatan yang ditiru putarannya. `lurus`: arah tulang disamakan dulu dengan pose tegak rangka buatan (lengan turun, kaki lurus). */
const PETA: { n: string; b: number; b2?: number; anak?: string; lurus?: number }[] = [
  { n: 'Hips', b: BN.hip }, { n: 'Spine', b: BN.hip, b2: BN.waist }, { n: 'Spine1', b: BN.waist }, { n: 'Spine2', b: BN.chest }, { n: 'Neck', b: BN.neck }, { n: 'Head', b: BN.head },
  ...(['Left', 'Right'] as const).flatMap((s, i) => [
    { n: s + 'Shoulder', b: BN.chest }, { n: s + 'Arm', b: BN.armL + i * 3, anak: s + 'ForeArm', lurus: BN.foreL + i * 3 }, { n: s + 'ForeArm', b: BN.foreL + i * 3, anak: s + 'Hand', lurus: BN.handL + i * 3 }, { n: s + 'Hand', b: BN.handL + i * 3 },
    { n: s + 'UpLeg', b: BN.legL + i * 3, anak: s + 'Leg', lurus: BN.shinL + i * 3 }, { n: s + 'Leg', b: BN.shinL + i * 3, anak: s + 'Foot', lurus: BN.footL + i * 3 }, { n: s + 'Foot', b: BN.footL + i * 3 },
  ]),
];
const INDUK = PETA.map(({ n }) => { const s = n.replace(/^(Left|Right).*/, '$1'), up: Record<string, string> = { Spine: 'Hips', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck', [s + 'Shoulder']: 'Spine2', [s + 'Arm']: s + 'Shoulder', [s + 'ForeArm']: s + 'Arm', [s + 'Hand']: s + 'ForeArm', [s + 'UpLeg']: 'Hips', [s + 'Leg']: s + 'UpLeg', [s + 'Foot']: s + 'Leg' }; return PETA.findIndex(p => p.n === up[n]); });
const I = (n: string) => PETA.findIndex(p => p.n === n);

/** Yang dihitung sekali per berkas: pose bind, koreksi arah, titik telapak, ujung tongkat. */
interface Siap { scene: THREE.Object3D; tex: THREE.Texture; garis: THREE.BufferGeometry; q0: THREE.Quaternion[]; A: THREE.Quaternion[]; pinggul: number; telapak: { i: number; v: THREE.Vector3 }[]; ujung: THREE.Vector3 | null; arah: THREE.Vector3 | null; jari: { n: string; q: THREE.Quaternion; sumbu: THREE.Vector3; kanan: boolean }[] }
type Isi = { kosong: Siap; tongkat: Siap };
const MODEL = new Map<string, Isi>();
const BERKAS: Record<string, [string, string]> = { '01_kaelen_ashford': ['kaelen_kosong', 'kaelen_tongkat'] };

/** Model dipakai kalau penampilannya memang tokoh itu; begitu rambut, baju, atau asramanya diganti, karakter rakitan yang tampil karena model .glb tidak bisa dibongkar pasang. */
export function modelUntuk(house: string, look: Look, equip: Equip): Isi | null {
  for (const [id, m] of MODEL) { const t = TOKOH.find(k => k.id === id)!; if ((house === t.asrama || house === 'akademi') && look.tubuh !== 1 && Object.entries(t.look).every(([k, v]) => (look as unknown as Record<string, unknown>)[k] === v) && (['pakaian', 'jubah', 'sepatu', 'topi'] as const).every(k => equip[k] === t.equip[k])) return m; }
  return null;
}
/** Banyaknya model yang sudah siap; ikut jadi kunci supaya karakter dirakit ulang kalau modelnya datang belakangan. */
export const modelSiap = () => MODEL.size;
let muat: Promise<void> | null = null;
/** Muat semua model. Kalau gagal, permainan tetap jalan dengan karakter rakitan. */
export function muatModel(): Promise<void> {
  return (muat ??= Promise.all(Object.entries(BERKAS).map(async ([id, f]) => {
    try { const L = new GLTFLoader(), [a, b] = await Promise.all(f.map(n => L.loadAsync(`/model/${n}.glb`))); MODEL.set(id, { kosong: siapkan(a.scene), tongkat: siapkan(b.scene, true) }); } catch (e) { console.warn('model', id, e); }
  })).then(() => undefined));
}

const nama = (o: THREE.Object3D) => o.name.replace(/^mixamorig:?/, '').replace(/^velmoria:?/, '');
const tulang = (o: THREE.Object3D) => { const m = new Map<string, THREE.Bone>(); o.traverse(b => { if ((b as THREE.Bone).isBone) m.set(nama(b), b as THREE.Bone); }); return m; };
const kulit = (o: THREE.Object3D) => { let m: THREE.SkinnedMesh | null = null; o.traverse(q => { if ((q as THREE.SkinnedMesh).isSkinnedMesh) m ??= q as THREE.SkinnedMesh; }); return m! as THREE.SkinnedMesh; };

function siapkan(scene: THREE.Object3D, pegang = false): Siap {
  scene.updateMatrixWorld(true); const T = tulang(scene), mesh = kulit(scene), g = mesh.geometry, P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, n = P.count, at = (s: string) => T.get(s)!.getWorldPosition(V()).applyQuaternion(HADAP);
  const m = mesh.material as THREE.MeshStandardMaterial, tex = m.map!; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  // atribut yang dibaca bahan toon dan garis tepi milik karakter lain, supaya gaya gambarnya sama
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(n * 3).fill(255), 3, true)); g.setAttribute('aFx', new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true));
  const rata = new Map<string, THREE.Vector3>(), k = (i: number) => `${Math.round(P.getX(i) * 5000)},${Math.round(P.getY(i) * 5000)},${Math.round(P.getZ(i) * 5000)}`, ln = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) { const q = k(i), v = rata.get(q) ?? V(); v.add(V(N.getX(i), N.getY(i), N.getZ(i))); rata.set(q, v); } for (let i = 0; i < n; i++) { const v = rata.get(k(i))!.clone().normalize(); ln.set([v.x * 127, v.y * 127, v.z * 127, P.getY(i) > 1.45 ? -30 : 42], i * 4); }
  g.setAttribute('aLine', new THREE.BufferAttribute(ln, 4, true));
  const q0 = PETA.map(p => HADAP.clone().multiply(T.get(p.n)!.getWorldQuaternion(Q()))), R = skeleton(MALE, gripAt(MALE), [0, 0, 0], [[0, 0, 0], [0, 0, 0], [0, 0, 0]]), A = PETA.map(() => Q());
  PETA.forEach((p, i) => { if (p.anak) A[i].setFromUnitVectors(at(p.anak).sub(at(p.n)).normalize(), R[p.lurus!].position.clone().normalize()); else if (/Hand$/.test(p.n)) A[i].copy(A[INDUK[i]]); });
  const telapak = (['Left', 'Right'] as const).flatMap(s => { const i = I(s + 'Foot'), a = at(s + 'Foot'), b = at(s + 'ToeBase'), c = at(s + 'Toe_End'), inv = q0[i].clone().invert(), h = b.clone().sub(a).setY(0).normalize(); return [V(a.x, 0, a.z).addScaledVector(h, -0.055), V(b.x, 0, b.z), V(c.x, 0.01, c.z)].map(p => ({ i, v: p.sub(a).applyQuaternion(inv) })); });
  // jari: sumbu tekuk = arah jari x arah telapak tangan
  const jari: Siap['jari'] = []; if (!pegang) for (const s of ['Left', 'Right']) for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (const r of [1, 2, 3]) { const nm = `${s}Hand${f}${r}`, b = T.get(nm); if (!b) continue; const d = at(`${s}Hand${f}${r + 1}`)?.sub(at(nm)).normalize() ?? V(); jari.push({ n: nm, q: b.quaternion.clone(), sumbu: d.cross(V(0, -1, 0)).normalize().applyQuaternion(HADAP.clone().multiply(b.getWorldQuaternion(Q())).invert()), kanan: s === 'Right' }); }
  // ujung tongkat: titik terjauh dari tangan kanan yang bobotnya ikut tangan itu
  let ujung: THREE.Vector3 | null = null, arah: THREE.Vector3 | null = null; if (pegang) { const h = T.get('RightHand')!, hp = h.getWorldPosition(V()), J = g.attributes.skinIndex, W = g.attributes.skinWeight, ok = new Set(mesh.skeleton.bones.map((b, i) => [nama(b), i] as const).filter(([s]) => s.startsWith('RightHand')).map(([, i]) => i)); let far = 0; const p = V(), best = V(); for (let i = 0; i < n; i++) if (ok.has(J.getX(i)) && W.getX(i) > 0.5) { p.fromBufferAttribute(P, i); const d = p.distanceTo(hp); if (d > far) { far = d; best.copy(p); } } arah = best.clone().sub(hp).normalize().applyQuaternion(HADAP); ujung = h.worldToLocal(best.clone()); }
  return { scene, tex, garis: g, q0, A, pinggul: at('Hips').y, telapak, ujung, arah, jari };
}

interface Tubuh { o: THREE.Group; T: Map<string, THREE.Bone>; S: Siap; W: THREE.Quaternion[]; tip: THREE.Object3D; ayun: { v: number; x: number }; rise: number; mesh: THREE.SkinnedMesh; garis: THREE.SkinnedMesh; j0: THREE.Quaternion }
const PEGANG = 1.15, SANTAI = 0.42;

export function rigModel(M: Isi, o: WizardOpts): Rig {
  const low = gfx.mode === 'ringan', W = weaponInfo(o.equip.tongkat, false), asli = o.equip.tongkat === DEFAULT_EQUIP.tongkat, sc = o.scale ?? 1;
  const root = new THREE.Group(), rebah = new THREE.Group(); root.add(rebah); root.scale.setScalar(sc);
  const u: SkinU = { uBlink: { value: 0 }, uFlash: { value: 0 }, uGlow: { value: gfx.mode === 'tinggi' ? 2.4 : 1.35 }, uMove: { value: new THREE.Vector2() } }, buang: { dispose(): void }[] = [];
  const buat = (S: Siap): Tubuh => {
    const g = clone(S.scene), T = tulang(g), mesh = kulit(g), kotak = new THREE.Group(), mat = skinMat(S.tex, u, { side: THREE.DoubleSide }), lm = lineMat(S.tex); buang.push(mat, lm, mesh.skeleton);
    mesh.material = mat; mesh.castShadow = !low; mesh.receiveShadow = gfx.mode === 'tinggi'; mesh.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 1.5);
    const garis = new THREE.SkinnedMesh(S.garis, lm); garis.bind(mesh.skeleton, mesh.bindMatrix); garis.boundingSphere = mesh.boundingSphere; mesh.parent!.add(garis);
    kotak.quaternion.copy(HADAP); kotak.scale.setScalar(SKALA); kotak.add(g); rebah.add(kotak); const tip = new THREE.Object3D(); T.get('RightHand')!.add(tip); if (S.ujung) tip.position.copy(S.ujung); else tip.position.set(0, 0.17, 0.02);
    return { o: kotak, T, S, W: PETA.map(() => Q()), tip, ayun: { v: 0, x: 0 }, rise: 0, mesh, garis, j0: T.get('Jubah1')!.quaternion.clone() };
  };
  const kosong = buat(M.kosong), bersenjata = asli ? buat(M.tongkat) : null, gl = halo(W.glow, (W.halo * PX) / SKALA, 0.6);
  // tongkat selain Ashwood Spark tidak ada di berkas, jadi dirakit seperti pada karakter lain lalu dipasang ke mixamorig:RightHand
  let lepas: THREE.Group | null = null; if (!asli) { const s = new Sculpt(), at = new Atlas(64), grip = gripAt(MALE); s.white = at.white; weapon({ s, at, d: MALE, look: o.look, equip: o.equip, house: o.house, pri: '#fff', acc: '#fff', glow: W.glow, seed: 1 } satisfies Ctx3, o.equip.tongkat, false, grip); const g = s.build(), t = at.texture(), mat = skinMat(t, u), lm = lineMat(t); lepas = new THREE.Group(); for (const q of [new THREE.Mesh(g, mat), new THREE.Mesh(s.garis(g, 0.1), lm)]) { q.position.set(-grip[0], -grip[1], -grip[2]); q.castShadow = !low && q.material === mat; lepas.add(q); } const tp = new THREE.Object3D(); tp.position.set(0, 0, W.tipY); tp.name = 'ujung'; gl.scale.setScalar(W.halo); tp.add(gl); lepas.add(tp); lepas.scale.setScalar(PX / SKALA); lepas.position.set(0, 0.075, 0.028); kosong.T.get('RightHand')!.add(lepas); buang.push(g, t, mat, lm); }
  else { bersenjata!.tip.add(gl); const g = new THREE.SphereGeometry(0.009, 10, 8), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(W.glow).lerp(new THREE.Color('#fff1c9'), 0.45).multiplyScalar(gfx.mode === 'tinggi' ? 2.6 : 1.4) }), b = new THREE.Mesh(g, m); b.scale.set(1, 1.5, 1); bersenjata!.tip.add(b); buang.push(g, m); }
  for (const j of M.kosong.jari) j.q.normalize();

  const B = skeleton(MALE, gripAt(MALE), [0, 0, 0], [[0, 0, 0], [0, 0, 0], [0, 0, 0]]), G = gerakan(B, { sword: false, staff: W.staff, kaki: 0.085, lengan: -0.02 }), P = B.map(() => Q()), y0 = B[BN.hip].position.y, seed = o.seed ?? Math.random() * 9;
  const q = Q(), q2 = Q(), v = V(), v2 = V(), pos = PETA.map(() => V()), mana = V(); let siaga = 0, arahLama = 0, belok = 0, aktif = kosong, genggam = -1;
  const jari = (kanan: number) => { if (genggam === kanan) return; genggam = kanan; for (const j of M.kosong.jari) kosong.T.get(j.n)!.quaternion.copy(j.q).multiply(q.setFromAxisAngle(j.sumbu, j.kanan ? kanan : SANTAI)); }; jari(SANTAI);

  const pasang = (t: Tubuh, dt: number, tm: number, st: Parameters<Rig['update']>[2]) => {
    const S = t.S, { run, dn, ck } = G;
    PETA.forEach((p, i) => {
      const w = t.W[i]; if (p.b2 === undefined) w.copy(P[p.b]); else w.copy(P[p.b]).slerp(P[p.b2], 0.5); w.multiply(S.A[i]).multiply(S.q0[i]);
      if (p.n === 'RightHand' && S.arah) { // tongkat menyatu dengan tangan: pergelangan diputar supaya ujungnya mengarah seperti tongkat karakter lain, paling jauh 50 derajat
        v.copy(S.arah).applyQuaternion(S.A[i]).applyQuaternion(P[p.b]); v2.copy(SZ).applyQuaternion(P[BN.wand]); q.setFromUnitVectors(v, v2); const a = 2 * Math.acos(clamp(Math.abs(q.w))); if (a > 0.87) q.copy(q2.identity().slerp(q, 0.87 / a)); w.premultiply(q); }
      const b = t.T.get(p.n)!, up = INDUK[i]; b.quaternion.copy(up < 0 ? BALIK : q.copy(t.W[up]).invert()).multiply(w);
      if (up < 0) pos[i].set(0, S.pinggul + ((B[BN.hip].position.y - y0) * PX) / SKALA, 0); else pos[i].copy(b.position).applyQuaternion(t.W[up]).add(pos[up]);
    });
    // telapak: titik terendah kaki tepat di y = 0. Saat lari dilembutkan supaya badan tidak tersentak.
    let min = 9; for (const f of S.telapak) min = Math.min(min, v.copy(f.v).applyQuaternion(t.W[f.i]).add(pos[f.i]).y);
    t.rise = run < 0.05 ? -min : Math.max(-min, damp(t.rise, -min, 16, dt)); const hop = st.win ? Math.abs(Math.sin((tm + seed) * 5)) * 0.07 : 0;
    t.T.get('Hips')!.position.copy(v.set(0, pos[0].y + t.rise * (1 - dn) + hop, 0).applyQuaternion(BALIK));
    // jubah: menggantung lurus, tertinggal saat lari dan berbelok
    const a = t.ayun, tuju = 0.05 + run * 0.62 + (st.dash > 0 ? 0.5 : 0) + ck * 0.06; a.v += (tuju - a.x) * 60 * dt - a.v * 9 * dt; a.x += a.v * dt; const s2 = tm + seed, kib = Math.sin(s2 * 1.5) * 0.02 + Math.sin(G.ph * 2) * 0.06 * run, x = clamp(a.x, -0.05, 1.25) * (1 - dn);
    q.copy(P[BN.chest]); v.copy(SZ).applyQuaternion(q); const yaw = Math.atan2(v.x, v.z); // dada boleh condong, kainnya tidak
    const J1 = q2.setFromAxisAngle(SY, yaw * 0.6).multiply(q.setFromAxisAngle(SX, x * 0.62 + kib)).multiply(q.setFromAxisAngle(SZ, belok * 0.16)); if (dn > 0) J1.slerp(q.setFromAxisAngle(SX, -0.13).premultiply(P[BN.chest]), dn); // rebah: kain tertindih rata di bawah punggung
    t.T.get('Jubah1')!.quaternion.copy(q.copy(t.W[I('Spine2')]).invert()).multiply(J1).multiply(HADAP);
    for (const [n, k, f] of [['Jubah2', 0.24, 0.9], ['Jubah3', 0.2, 1.8]] as const) t.T.get(n)!.quaternion.setFromEuler(new THREE.Euler(belok * 0.12, 0, -(x * k + (Math.sin(s2 * 1.5 - f) * 0.025 + Math.sin(G.ph * 2 - f) * 0.09 * run) * (1 - dn) - 0.05 * dn)));
  };

  const update: Rig['update'] = (dt, tm, st) => {
    G.langkah(dt, tm + seed, st); for (let i = 1; i < B.length; i++) { const up = B[i].parent as THREE.Bone; P[i].copy(B[i].quaternion); if (i !== BN.hip) P[i].premultiply(P[B.indexOf(up)]); }
    siaga = st.siaga || st.cast > 0 ? 3 : Math.max(0, siaga - dt); const pakai = siaga > 0 && !G.dn || (G.dn > 0 && aktif === bersenjata) ? bersenjata ?? kosong : kosong;
    if (pakai !== aktif) { pakai.ayun = { ...aktif.ayun }; pakai.rise = aktif.rise; aktif = pakai; } kosong.o.visible = aktif === kosong; if (bersenjata) bersenjata.o.visible = aktif === bersenjata;
    root.getWorldDirection(mana); const yaw = Math.atan2(mana.x, mana.z), d = Math.atan2(Math.sin(yaw - arahLama), Math.cos(yaw - arahLama)); arahLama = yaw; belok = damp(belok, clamp(d / Math.max(dt, 0.008) / 6, -1, 1), 8, dt);
    if (lepas) { lepas.visible = siaga > 0; jari(siaga > 0 ? PEGANG : SANTAI); }
    pasang(aktif, Math.min(dt, 0.04), tm, st); if (lepas?.visible) lepas.quaternion.copy(q.copy(aktif.W[I('RightHand')]).invert()).multiply(P[BN.wand]);
    rebah.rotation.x = -G.dn * 1.42; rebah.position.set(0, G.dn * 0.2, G.dn * 0.52); gl.material.opacity = 0.55 + 0.14 * Math.sin((tm + seed) * 5) + sstep(0, 1, G.ck) * 0.35;
  };
  return {
    root, height: 1.95 * sc, update, flash: on => { u.uFlash.value = on ? 1 : 0; }, get tip() { return lepas?.visible ? lepas.getObjectByName('ujung')! : aktif.tip; }, get bara() { return siaga > 0 ? W.glow : null; },
    dispose: () => { root.removeFromParent(); for (const b of buang) b.dispose(); (gl.material as THREE.Material).dispose(); },
  };
}
