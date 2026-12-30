/** Halaman pengembangan: /pratinjau.html?set=tokoh|murid|monster|boss&rot=0..3&gerak=lari|rapal|ancang */
import * as THREE from 'three';
import { KARAKTER, TOKOH } from '../shared/data.ts';
import { gfx } from './render/kit.ts';
import { buildMonster, presetRig } from './render/monsters.ts';
import type { Rig } from './render/wizard.ts';
import { Engine } from './render/engine.ts';
import { MAPS, type MapId } from '../shared/maps.ts';
import { loadArt } from './render/karya.ts';
import { muatModel } from './render/model.ts';
await loadArt(); if (!new URLSearchParams(location.search).has('rakitan')) await muatModel();
const q = new URLSearchParams(location.search), set = q.get('set') ?? 'murid', g = q.get('gerak');
const mapId = q.get('map') as MapId | null;
const banding = q.get('banding');
if (banding) { // potret tegak lurus depan/samping/belakang pada skala gambar konsep (640 piksel = 1,95)
  gfx.mode = (q.get('mode') ?? 'sedang') as never; const k = TOKOH.find(x => x.id.startsWith(banding))!, P = { ...k.look, ...k.equip, asrama: k.asrama } as any;
  for (const n of ['jubah', 'pakaian', 'topi', 'sepatu', 'tongkat', 'gayaRambut', 'warnaRambut', 'asrama', 'gayaMata']) if (q.has(n)) P[n] = q.get(n);
  const { buildWizard } = await import('./render/wizard.ts'), t0 = performance.now(), rig = buildWizard({ house: P.asrama, look: { ...P, ...(q.has('tubuh') ? { tubuh: Number(q.get('tubuh')) } : {}) }, equip: P, seed: 2 }), ms = performance.now() - t0;
  const Z = Number(q.get('z') ?? 1), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.setScissorTest(true); r.shadowMap.enabled = true;
  const s = new THREE.Scene(); s.background = new THREE.Color(q.get('latar') ?? '#8f8a82'); s.add(new THREE.HemisphereLight('#fff6ea', '#a89aa8', 1.75)); const d = new THREE.DirectionalLight('#fff4e4', 2.1); s.add(d, d.target, rig.root);
  const g = q.get('gerak'), sudut = (q.get('sudut') ?? '0,90,180').split(',').map(Number), cy = Number(q.get('y') ?? 380), U = 1.95 / 640, w = innerWidth / sudut.length, hh = (innerHeight / Z) * U / 2, ww = (w / Z) * U / 2, cam = new THREE.OrthographicCamera(-ww, ww, hh, -hh, 0.01, 40);
  const st = { speed: g === 'lari' ? 6 : 0, down: g === 'pingsan', cast: 0, swing: 0, wind: g === 'ancang' ? 1 : 0, hurt: 0, dash: 0, win: g === 'menang', siaga: q.has('siaga') }, T = Number(q.get('t') ?? 1.2); let t = 0;
  while (t < T) { if (g === 'rapal') st.cast = 1 - ((T - t) < 0.3 ? 0.3 - (T - t) : 0) / 0.6; if (g === 'lari') rig.root.position.z += 6 / 60; rig.update(1 / 60, t, st); t += 1 / 60; }
  const cx = Number(q.get('x') ?? 0) * U, y = (700 - cy) * U, o = rig.root.position;
  sudut.forEach((a, i) => { const A = (a * Math.PI) / 180, dx = Math.sin(A), dz = Math.cos(A), rx = Math.cos(A), rz = -Math.sin(A); const J = 5.4 / Math.max(1, Z * 0.55); /* garis tepi mengikuti jarak kamera seperti di game */ cam.position.set(o.x + dx * J + rx * cx, y, o.z + dz * J + rz * cx); cam.lookAt(o.x + rx * cx, y, o.z + rz * cx); d.position.set(o.x + dx * 5 - rx * 3, 7, o.z + dz * 5 - rz * 3); d.target.position.set(o.x, 1, o.z); r.setViewport(i * w, 0, w, innerHeight); r.setScissor(i * w, 0, w, innerHeight); r.render(s, cam); });
  const tri = (rig.root.getObjectsByProperty('isMesh', true) as THREE.Mesh[]).reduce((n, m) => n + (m.geometry.index?.count ?? 0) / 3, 0); (window as any).info = { ms: Math.round(ms), tri, calls: r.info.render.calls };
} else if (mapId) {
  const cv = document.createElement('canvas'); cv.style.cssText = 'width:100vw;height:100vh'; document.body.append(cv);
  const e = new Engine(cv); e.setMode((q.get('mode') ?? 'tinggi') as never);
  const t0 = performance.now(); e.setMap(mapId, (q.get('tema') ?? 'pyrendor') as never, 'aetheris'); console.log('bangun', Math.round(performance.now() - t0));
  const [x, z] = (q.get('pos')?.split(',').map(Number) ?? MAPS[mapId].spawns[0]) as [number, number]; e.yaw = Number(q.get('yaw') ?? MAPS[mapId].yaw); e.pitch = Number(q.get('pitch') ?? 0.2);
  const rig = presetRig('01_kaelen_ashford'); rig.root.position.set(x, 0, z); rig.root.rotation.y = e.yaw; e.scene.add(rig.root);
  const c = new THREE.Clock(); let n = 0, n0 = 0, ft = 0; (window as any).eng = e; (window as any).ukur = () => { const gl = e.r.getContext(), px = new Uint8Array(4), T = (n: number) => { const t = performance.now(); for (let i = 0; i < n; i++) e.render(0.016, i * 0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return +((performance.now() - t) / n).toFixed(1); }; T(3); return T(10); }; e.r.info.autoReset = false; if (q.has('buka')) e.map!.doors.forEach(d => (d.k = 1));
  e.r.setAnimationLoop(() => { const dt = c.getDelta(), t = c.elapsedTime; rig.update(dt, t, { speed: 0, down: false, cast: 0, swing: 0, wind: 0, hurt: 0, dash: 0 }); for (const d of e.map!.doors) { d.l.rotation.y = -d.k * 1.3; d.r.rotation.y = d.k * 1.3; } e.follow(x, z, dt, n < 3); e.r.info.reset(); e.render(dt, t); n++; ft += dt; if (ft > 1) { (window as any).info = { calls: e.r.info.render.calls, tri: e.r.info.render.triangles, fps: +(n0 / ft).toFixed(1) }; ft = 0; n0 = 0; } n0++; });
} else {
gfx.mode = 'sedang';
const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(innerWidth, innerHeight); r.setPixelRatio(devicePixelRatio); document.body.append(r.domElement);
r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.25; r.shadowMap.enabled = true;
const s = new THREE.Scene(); s.background = new THREE.Color('#8b8791');
s.add(new THREE.HemisphereLight('#fff5e6', '#6a6478', 1.7)); const d = new THREE.DirectionalLight('#fff0d8', 2.4); d.position.set(3, 7, 6); s.add(d);
const ids = KARAKTER.karakter.map(k => k.id), list: Rig[] = set === 'murid' ? ids.slice(0, 5).map(i => presetRig(i)) : set === 'tokoh' ? ids.slice(5).map(i => presetRig(i)) : set === 'monster' ? ['wisp', 'serigala', 'penjaga_lumut', 'grimoire', 'golem_kristal', 'anjing_neraka', 'roh_bara', 'boneka'].map(buildMonster) : ['akar_kuno', 'arsiparis', 'ksatria_abu', 'ifrit', 'pengawal_ordo', 'malrik', 'bayangan_malrik'].map(buildMonster);
let x = 0; const w = list.map(k => Math.max(1.15, k.height * (set === 'boss' ? 0.8 : set === 'monster' ? 1.05 : 0.6))); const total = w.reduce((a, b) => a + b);
list.forEach((k, i) => { k.root.position.x = x + w[i] / 2 - total / 2; x += w[i]; k.root.rotation.y = Number(q.get('rot') ?? 0) * Math.PI / 2 + 0.25; s.add(k.root); });
const h = Math.max(...list.map(k => k.height)), cam = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 0.1, 100);
const dist = Math.max((h * 1.25) / 2 / Math.tan(0.244), total / 2 / Math.tan(0.244) / cam.aspect) * 1.03; cam.position.set(0, h * 0.62, dist); cam.lookAt(0, h * 0.5, 0);
const z = Number(q.get('zoom') ?? 0); if (z) { const k = list[z - 1]; cam.position.set(k.root.position.x, k.height * 0.88, k.height * 1.05); cam.lookAt(k.root.position.x, k.height * 0.8, 0); }
const c = new THREE.Clock();
r.setAnimationLoop(() => { const dt = c.getDelta(), t = c.elapsedTime; for (const k of list) k.update(dt, t, { speed: g === 'lari' ? 6 : 0, down: g === 'pingsan', cast: g === 'rapal' ? 1 - (t % 0.6) / 0.6 : 0, swing: 0, wind: g === 'ancang' ? 1 : 0, hurt: 0, dash: 0 }); r.render(s, cam); (window as any).info = r.info.render; });
}
