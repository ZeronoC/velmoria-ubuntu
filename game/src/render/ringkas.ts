/**
 * Sosok ringkas untuk pemain yang jauh di tempat ramai. Semuanya digambar dalam satu panggilan (InstancedMesh)
 * dan geraknya dihitung di vertex shader, jadi dua puluh orang tetap semurah satu orang.
 * Ukuran dan warnanya mengikuti karakter penuh di wizard.ts supaya pergantiannya tidak mencolok.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KARAKTER, type Equip, type Look } from '../../shared/data.ts';
import { damp } from './gerak.ts';
import { G, gfx, toonRamp } from './kit.ts';
import { CLOTH, isSlim, type Rig } from './wizard.ts';

type V3 = [number, number, number];
const MUAT = 48, PI = Math.PI;
/** Bagian badan: 0 badan, 1 dan 2 lengan, 3 dan 4 kaki, 5 rambut panjang, 6 topi, 7 jubah. */
type Bag = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
/** Warna per orang: 0 jubah, 1 asrama, 2 kulit, 3 rambut, 4 baju; teks = warna tetap. */
type Warna = 0 | 1 | 2 | 3 | 4 | string;
const BAJU: Record<string, string> = { seragam_default: '#34302f', forest_mantle: '#5b4a30', vesperyn_coat: '#22382f', shadow_alchemist: '#3a3044', aetheris_runebound: '#2c3f6e', starlight_tunic: '#d9cdb8', pyrenguard_plate: '#74302a', eclipse_archmage: '#2a2230' };
const JUBAH: Record<string, string> = { jubah_bahu_api: '#8a3035', jubah_panjang_vesperyn: '#24523f', jubah_bintang: '#27325f', jubah_tudung_hutan: '#4f4d30', jubah_gerhana: '#2a2530' };
const RAMBUT = new Map((KARAKTER.kustomisasi.gayaRambut as { id: string; kategori: string }[]).map(r => [r.id, { Pendek: 0, Sedang: 0.55, Panjang: 1 }[r.kategori] ?? 0]));

let geo: THREE.BufferGeometry | null = null;
function bentuk(): THREE.BufferGeometry {
  if (geo) return geo;
  const L: THREE.BufferGeometry[] = [], c = new THREE.Color();
  const add = (g0: THREE.BufferGeometry, bag: Bag, w: Warna, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 | number = 1, teduh = 1) => {
    const g = g0.index ? g0.toNonIndexed() : g0; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] as V3 : s))));
    const n = g.attributes.position.count, info = new Float32Array(n * 3), col = new Float32Array(n * 3); c.set(typeof w === 'string' ? w : '#fff');
    for (let i = 0; i < n; i++) { info.set([bag, typeof w === 'number' ? w : 9, teduh], i * 3); c.toArray(col, i * 3); }
    g.setAttribute('aInfo', new THREE.BufferAttribute(info, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); L.push(g);
  };
  const EMAS = '#b08d5c', BOT = '#503a2f', CELANA = '#302b2b', KEMEJA = '#efe8e4';
  // kaki dan bot
  for (const [b, s] of [[3, 1], [4, -1]] as [Bag, number][]) {
    add(G.lathe([[0.062, 0.3], [0.066, 0.5], [0.074, 0.6], [0.09, 0.8], [0.094, 0.93]], 9), b, CELANA, [s * 0.084, 0, 0]);
    add(G.lathe([[0.05, 0.03], [0.054, 0.1], [0.064, 0.3], [0.07, 0.37], [0.076, 0.38], [0.07, 0.42], [0.05, 0.42]], 9), b, BOT, [s * 0.084, 0, -0.005]); add(G.ball(0.06, 9, 6), b, BOT, [s * 0.084, 0.045, 0.055], [0, 0, 0], [0.88, 0.74, 1.95], 0.94);
    add(G.ring(0.073, 0.009, 12), b, '#a5835f', [s * 0.084, 0.375, -0.005], [PI / 2, 0, 0]);
  }
  // blazer, kemeja, dasi, sabuk
  add(G.lathe([[0.205, 0.84], [0.19, 0.95], [0.158, 1.06], [0.148, 1.13], [0.168, 1.29], [0.172, 1.39], [0.15, 1.46], [0.09, 1.5], [0.05, 1.515]], 16, 0, PI * 2, 0.7), 0, 4);
  add(G.ring(0.151, 0.013, 18), 0, '#5c4030', [0, 1.11, 0], [PI / 2, 0, 0], [1, 0.72, 1]); add(G.box(0.05, 0.036, 0.02), 0, EMAS, [0, 1.11, 0.108]);
  add(G.flat([[-0.058, 0.17], [0.058, 0.17], [0, -0.13]], 0.012), 0, KEMEJA, [0, 1.33, 0.108], [-0.06, 0, 0]); add(G.flat([[-0.019, 0.17], [0.019, 0.17], [0.027, -0.12], [0, -0.17], [-0.027, -0.12]], 0.014), 0, 1, [0, 1.31, 0.116], [-0.05, 0, 0]);
  for (const s of [1, -1]) { add(G.box(0.014, 0.3, 0.012), 0, EMAS, [s * 0.034, 1.29, 0.118], [-0.06, 0, s * -0.19]); add(G.box(0.012, 0.25, 0.012), 0, EMAS, [s * 0.045, 0.955, 0.127], [0.12, 0, s * 0.16]); }
  // kepala: muka, telinga, mata, alis
  add(G.cyl(0.043, 0.052, 0.12, 8), 0, 2, [0, 1.54, 0], [0, 0, 0], 1, 0.86); add(G.lathe([[0.001, 1.572], [0.032, 1.58], [0.074, 1.622], [0.102, 1.68], [0.11, 1.74], [0.1, 1.81], [0.06, 1.86], [0.001, 1.875]], 14, 0, PI * 2, 1.04), 0, 2, [0, 0, 0.008]);
  for (const s of [1, -1]) { add(G.ball(0.022, 6, 5), 0, 2, [s * 0.108, 1.715, 0], [0, 0, 0], [0.6, 1.2, 0.9], 0.9); add(G.ball(0.017, 7, 6), 0, '#2b2028', [s * 0.043, 1.708, 0.103], [0, s * 0.35, 0], [0.92, 1.3, 0.5]); add(G.box(0.036, 0.007, 0.01), 0, 3, [s * 0.045, 1.752, 0.108], [0, s * 0.35, s * 0.12], 1, 0.7); }
  // rambut: tudung kepala, poni, dan jumbai runcing
  add(new THREE.SphereGeometry(0.134, 16, 9, 0, PI * 2, 0, PI * 0.58), 0, 3, [0, 1.752, -0.02], [-0.42, 0, 0], [0.98, 1.06, 1.04]);
  for (const [x, y, z, rx, rz, l, w] of [[-0.075, 1.84, 0.085, 2.55, 0.5, 0.15, 0.036], [-0.03, 1.85, 0.105, 2.6, 0.16, 0.15, 0.038], [0.02, 1.855, 0.108, 2.62, -0.2, 0.14, 0.036], [0.072, 1.84, 0.088, 2.56, -0.55, 0.16, 0.036], [-0.11, 1.78, 0.03, 2.9, 0.12, 0.17, 0.03], [0.11, 1.78, 0.03, 2.9, -0.12, 0.17, 0.03], [-0.06, 1.89, -0.02, -0.3, 0.7, 0.13, 0.05], [0.055, 1.9, -0.02, -0.35, -0.65, 0.13, 0.05], [0, 1.9, -0.05, -0.65, 0.05, 0.14, 0.055], [-0.08, 1.82, -0.11, -1.35, 0.5, 0.14, 0.05], [0.08, 1.82, -0.11, -1.35, -0.5, 0.14, 0.05], [0, 1.77, -0.14, -1.9, 0, 0.14, 0.055]]) add(G.cone(w, l, 5), 0, 3, [x, y, z], [rx, 0, rz], 1, 0.94 + ((x * 90) % 3) * 0.03);
  add(G.lathe([[0.02, 1.16], [0.06, 1.22], [0.108, 1.4], [0.13, 1.58], [0.132, 1.72], [0.09, 1.82]], 12, PI * 0.42, PI * 1.16, 0.62), 5, 3, [0, 0, -0.055], [-0.04, 0, 0]);
  add(G.cyl(0.235, 0.25, 0.018, 20), 6, 1, [0, 1.845, -0.02], [-0.12, 0, 0], 1, 0.72); add(G.cone(0.128, 0.36, 12), 6, 1, [0, 2.02, -0.045], [-0.16, 0, 0.05], 1, 0.8); add(G.cone(0.05, 0.16, 8), 6, 1, [-0.012, 2.21, -0.115], [-0.95, 0, 0.1], 1, 0.8); add(G.ring(0.125, 0.013, 18), 6, EMAS, [0, 1.862, -0.022], [PI / 2 - 0.12, 0, 0]);
  // jubah dan kerahnya
  add(G.lathe([[0.37, 0.24], [0.335, 0.55], [0.275, 0.95], [0.225, 1.25], [0.19, 1.42], [0.12, 1.5]], 16, PI * 0.52, PI * 0.96, 0.8), 7, 0, [0, 0, 0.012]); add(G.lathe([[0.372, 0.215], [0.376, 0.245]], 16, PI * 0.52, PI * 0.96, 0.8), 7, EMAS, [0, 0, 0.012]);
  add(G.ring(0.108, 0.044, 14), 7, 0, [0, 1.482, -0.012], [PI / 2 - 0.2, 0, 0], [1.22, 1, 1], 0.9); add(G.ball(0.02, 7, 5), 7, EMAS, [0, 1.455, 0.118]);
  // lengan, manset, tangan, tongkat di tangan kanan
  for (const [b, s] of [[1, 1], [2, -1]] as [Bag, number][]) {
    add(G.lathe([[0.043, 0.985], [0.049, 1.08], [0.052, 1.2], [0.06, 1.34], [0.062, 1.42], [0.04, 1.475], [0.001, 1.485]], 9), b, 4, [s * 0.212, 0, 0], [0, 0, 0], 1, 0.96); add(G.ring(0.045, 0.01, 10), b, EMAS, [s * 0.212, 1.0, 0], [PI / 2, 0, 0]); add(G.ball(0.041, 7, 6), b, 2, [s * 0.212, 0.945, 0.004], [0, 0, 0], [0.8, 1.15, 1]);
  }
  add(G.cyl(0.006, 0.012, 0.36, 5), 2, '#6b4423', [-0.212, 0.9, 0.16], [PI / 2 + 0.34, 0, 0]); add(G.ball(0.017, 6, 5), 2, '#ffd9a0', [-0.212, 0.84, 0.335]);
  geo = mergeGeometries(L)!; L.forEach(g => g.dispose()); return geo;
}

const waktu = { value: 0 };
const GERAK = /* glsl */`
attribute vec3 aInfo, iJubah, iRumah, iKulit, iRambut, iBaju; attribute vec4 iGerak, iBentuk; uniform float uT;
mat3 putarX(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }
mat3 putarZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
void engsel(inout vec3 p, inout vec3 n, mat3 m, vec3 v) { p = m * (p - v) + v; n = m * n; }
void gerak(inout vec3 p, inout vec3 n) {
  float b = aInfo.x, run = iGerak.x, f = iGerak.y, S = sin(f), diam = 1. - run;
  if (b > 4.5) {
    p = mix(vec3(0., b < 5.5 ? 1.74 : b < 6.5 ? 1.8 : 1.45, 0.), p, b < 5.5 ? iBentuk.x : b < 6.5 ? iBentuk.y : iBentuk.z);
    float k = clamp((1.5 - p.y) / 1.25, 0., 1.); if (b > 6.5) { p.z -= k * k * (run * (.42 + .06 * sin(f * 2.)) + .02 * sin(uT * 1.5 + f)); p.y += k * k * run * .1; }
  } else if (b > 2.5) {
    float s = b < 3.5 ? 1. : -1., q = f + (s > 0. ? 0. : 3.14159), w = max(0., -cos(q + .25));
    engsel(p, n, putarX(smoothstep(.62, .5, p.y) * (.16 + 1.42 * w * w) * run), vec3(s * .084, .56, 0.)); engsel(p, n, putarX((sin(q) * .78 - .16 - w * .1) * run), vec3(s * .084, .92, 0.)); engsel(p, n, putarZ(s * .06 * diam), vec3(s * .084, .92, 0.));
  } else if (b > .5) {
    float s = b < 1.5 ? 1. : -1., k = smoothstep(1.24, 1.16, p.y), up = b < 1.5 ? iGerak.z : 0., ck = b < 1.5 ? 0. : iGerak.w;
    engsel(p, n, putarX(-k * mix(mix(.14, .95, run), .3, max(up, ck)))  * putarZ(k * up * (.1 + .42 * sin(uT * 11.))), vec3(s * .212, 1.2, 0.)); engsel(p, n, putarX(mix(mix(.03, -.62 * s * S, run), up > ck ? -2.75 : -1.35, max(up, ck))) * putarZ(s * mix(.1 * diam, .35, up)), vec3(s * .19, 1.43, 0.));
  }
  p.x *= mix(1., iBentuk.w, step(b, 2.5)); if (b < 2.5 || b > 4.5) engsel(p, n, putarX(.2 * run), vec3(0., .92, 0.));
  p.y += (abs(cos(f)) * .04 - .027) * run + diam * .004 * sin(uT * 1.9 + f) * step(.9, p.y);
}
`;
/** Tempelkan gerakan yang sama ke bahan gambar, garis tepi, dan bayangan. */
const bergerak = <T extends THREE.Material>(m: T, garis = 0, warna = false): T => {
  m.onBeforeCompile = s => {
    s.uniforms.uT = waktu; const norma = s.vertexShader.includes('#include <beginnormal_vertex>');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GERAK).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal, gerakP = position; gerak(gerakP, objectNormal);')
      .replace('#include <begin_vertex>', `${norma ? '' : 'vec3 gerakP = position, gerakN = normal; gerak(gerakP, gerakN);'} vec3 transformed = gerakP${garis ? ` + normalize(${norma ? 'objectNormal' : 'gerakN'}) * ${garis}` : ''};`);
    if (!warna) return;
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n float w = aInfo.y; vColor.xyz = (w < .5 ? iJubah : w < 1.5 ? iRumah : w < 2.5 ? iKulit : w < 3.5 ? iRambut : w < 4.5 ? iBaju : color.xyz) * aInfo.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float tepi = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0); outgoingLight += (diffuseColor.rgb * 0.7 + 0.08) * tepi * 0.5;\n#include <opaque_fragment>');
  };
  return m;
};

export class Khalayak {
  private mesh: THREE.InstancedMesh; private garis: THREE.InstancedMesh | null = null; private isi: (object | null)[] = Array(MUAT).fill(null); private A: Record<string, THREE.InstancedBufferAttribute> = {}; private g: THREE.BufferGeometry;
  constructor(scene: THREE.Scene) {
    const g = (this.g = bentuk().clone()); for (const [n, k] of [['iJubah', 3], ['iRumah', 3], ['iKulit', 3], ['iRambut', 3], ['iBaju', 3], ['iGerak', 4], ['iBentuk', 4]] as const) { const a = (this.A[n] = new THREE.InstancedBufferAttribute(new Float32Array(MUAT * k), k)); if (n === 'iGerak') a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }
    const m = (this.mesh = new THREE.InstancedMesh(g, bergerak(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp, side: THREE.DoubleSide }), 0, true), MUAT)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; scene.add(m);
    if (gfx.mode !== 'ringan') {
      m.castShadow = true; m.customDepthMaterial = bergerak(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
      const l = (this.garis = new THREE.InstancedMesh(g, bergerak(new THREE.MeshBasicMaterial({ color: '#1a1216', side: THREE.BackSide }), 0.0065), MUAT)); l.instanceMatrix = m.instanceMatrix; l.count = 0; l.frustumCulled = false; scene.add(l);
    }
  }
  /** Dipanggil sekali per frame sebelum menggambar. */
  segarkan(t: number) { waktu.value = t; if (!this.mesh.count) return; this.mesh.instanceMatrix.needsUpdate = true; this.A.iGerak.needsUpdate = true; }
  private hitung() { let n = MUAT; while (n && !this.isi[n - 1]) n--; this.mesh.count = n; if (this.garis) this.garis.count = n; }
  tambah(o: { house: string; look: Look; equip: Equip }): Rig {
    const i = this.isi.indexOf(null), root = new THREE.Group(), tip = new THREE.Object3D(), slim = isSlim(o.look), sc = slim ? 0.955 : 1; tip.position.set(-0.21, 0.84, 0.34); root.add(tip); root.scale.setScalar(sc);
    const rig: Rig = { root, tip, height: 1.95 * sc, update: () => {}, flash: () => {}, dispose: () => { root.removeFromParent(); } }; if (i < 0) return rig; // lebih dari 48 orang: cukup papan namanya
    this.isi[i] = rig; const K = CLOTH[o.house] ?? CLOTH.akademi, c = new THREE.Color(), set = (n: string, h: string) => { c.set(h).toArray(this.A[n].array, i * 3); this.A[n].needsUpdate = true; };
    set('iJubah', JUBAH[o.equip.jubah] ?? K[0]); set('iRumah', K[0]); set('iKulit', o.look.warnaKulit); set('iRambut', o.look.warnaRambut); set('iBaju', BAJU[o.equip.pakaian] ?? BAJU.seragam_default);
    this.A.iBentuk.setXYZW(i, RAMBUT.get(o.look.gayaRambut) ?? 0, o.equip.topi === 'topi_penyihir_klasik' ? 1 : 0, o.equip.jubah === 'tanpa_jubah' ? 0 : 1, slim ? 0.88 : 1); this.A.iBentuk.needsUpdate = true;
    let run = 0, f = Math.random() * 6, lambai = 0, rapal = 0; const m = new THREE.Matrix4(); this.hitung();
    rig.update = (dt, _t, st) => {
      run = damp(run, Math.min(1, st.speed / 3.4), 11, dt); f += dt * (0.6 + st.speed * 1.9); lambai = damp(lambai, st.lambai ? 1 : 0, 9, dt); rapal = damp(rapal, st.cast > 0 ? 1 : 0, 16, dt);
      this.A.iGerak.setXYZW(i, run, f, lambai, rapal); if (root.visible) { root.updateMatrix(); this.mesh.setMatrixAt(i, root.matrix); } else this.mesh.setMatrixAt(i, m.makeScale(0, 0, 0));
    };
    rig.dispose = () => { root.removeFromParent(); if (this.isi[i] !== rig) return; this.isi[i] = null; this.mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); this.mesh.instanceMatrix.needsUpdate = true; this.hitung(); };
    return rig;
  }
  dispose() { for (const o of [this.mesh, this.garis]) { if (!o) continue; o.removeFromParent(); (o.material as THREE.Material).dispose(); } this.mesh.customDepthMaterial?.dispose(); this.g.dispose(); this.isi.fill(null); }
}
