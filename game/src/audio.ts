import type { HouseId } from '../shared/data.ts';
import type { MapId } from '../shared/maps.ts';
import { MUSIK, SAMBUNG } from './musik.ts';
import { S } from './store.ts';
/** Efek suara disintesis langsung di browser. Musiknya berkas buatan sendiri: partitur di tools/musik/lagu.mjs. */
let ac: AudioContext | null = null, out: GainNode, sfxG: GainNode, bgmG: GainNode, duk: GainNode, akhir: DynamicsCompressorNode, rev: ConvolverNode, noiseB: AudioBuffer;
export function unlockAudio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  try { ac = new AudioContext(); } catch { return; }
  const c = ac; akhir = c.createDynamicsCompressor(); akhir.threshold.value = -4; akhir.knee.value = 3; akhir.ratio.value = 20; akhir.attack.value = 0.002; akhir.connect(c.destination);
  out = c.createGain(); const cp = c.createDynamicsCompressor(); out.connect(cp).connect(akhir);
  sfxG = c.createGain(); sfxG.connect(out); bgmG = c.createGain(); duk = c.createGain(); duk.connect(bgmG).connect(akhir); // musik lewat jalur sendiri supaya tidak ikut naik turun saat efek suara keras
  const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2.8; }
  rev = c.createConvolver(); rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.32; rev.connect(rg).connect(out);
  noiseB = c.createBuffer(1, c.sampleRate, c.sampleRate); const n = noiseB.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  volumes(); if (ingin) putar();
}
export function volumes() { if (!ac) return; const t = ac.currentTime; out.gain.setTargetAtTime(S.set.bisu ? 0 : 0.9, t, 0.02); sfxG.gain.setTargetAtTime(S.set.sfx * 0.8, t, 0.02); bgmG.gain.setTargetAtTime(S.set.bisu ? 0 : S.set.bgm ** 1.5 * 1.5, t, 0.03); }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

interface O { a?: number; to?: number; f?: number; ft?: number; w?: boolean; bus?: GainNode; q?: number; det?: number }
function tone(f: number, type: OscillatorType, at: number, dur: number, vol: number, o: O = {}) {
  const c = ac!, t = c.currentTime + at, os = c.createOscillator(), g = c.createGain(); os.type = type; os.frequency.setValueAtTime(f, t); if (o.det) os.detune.value = o.det;
  if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.a ?? 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let n: AudioNode = os; if (o.f) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(o.f, t); if (o.ft) b.frequency.exponentialRampToValueAtTime(o.ft, t + dur); n = n.connect(b); }
  n.connect(g).connect(o.bus ?? sfxG); if (o.w) g.connect(rev); os.start(t); os.stop(t + dur + 0.05);
}
function noise(at: number, dur: number, vol: number, type: BiquadFilterType, f0: number, f1: number, q = 1, o: O = {}) {
  const c = ac!, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseB; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.a ?? 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(o.bus ?? sfxG); if (o.w) g.connect(rev); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
const bell = (f: number, at: number, v: number, d = 1.2) => { tone(f, 'sine', at, d, v, { w: true }); tone(f * 2.76, 'sine', at, d * 0.5, v * 0.35); tone(f * 5.4, 'sine', at, d * 0.22, v * 0.18); };

const FX = {
  klik: () => { tone(620, 'triangle', 0, 0.07, 0.16, { to: 880 }); },
  buka: () => { noise(0, 0.22, 0.12, 'bandpass', 900, 2600, 0.8); tone(420, 'triangle', 0.02, 0.14, 0.1, { to: 640 }); },
  tutup: () => { noise(0, 0.16, 0.09, 'bandpass', 2200, 700, 0.8); },
  goyah: () => { tone(190, 'sawtooth', 0, 0.2, 0.09, { to: 90, f: 900 }); noise(0, 0.15, 0.07, 'highpass', 2500, 5000); },
  lumen_bolt: () => { tone(1250, 'triangle', 0, 0.22, 0.2, { to: 420, w: true }); noise(0, 0.13, 0.12, 'bandpass', 5200, 1800, 1.5); },
  aegis_ward: () => { [392, 587, 784, 1175].forEach((f, i) => tone(f, 'sine', i * 0.035, 0.75, 0.11, { w: true, a: 0.03 })); noise(0, 0.45, 0.06, 'bandpass', 1200, 4200, 2); },
  ignis_flare: () => { noise(0, 0.55, 0.32, 'lowpass', 3200, 320, 0.7); tone(170, 'sawtooth', 0, 0.42, 0.14, { to: 60, f: 1100 }); },
  umbra_step: () => { noise(0, 0.32, 0.26, 'bandpass', 420, 3600, 1.3, { w: true }); tone(310, 'sine', 0, 0.28, 0.12, { to: 95 }); },
  verdant_bloom: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 'sine', i * 0.09, 0.95, 0.1, { w: true, a: 0.04 })); },
  chrono_pulse: () => { tone(130, 'sine', 0, 1, 0.26, { to: 520, w: true }); for (let i = 0; i < 6; i++) tone(2100, 'square', i * 0.1, 0.025, 0.05); },
  tempest_arc: () => { for (let i = 0; i < 4; i++) noise(i * 0.06, 0.13, 0.34, 'highpass', 1300 + i * 600, 5200, 0.6); tone(95, 'sawtooth', 0, 0.45, 0.17, { to: 42, f: 700 }); },
  umbra_bind: () => { for (let i = 0; i < 6; i++) { tone(300 + (i % 3) * 170, 'square', i * 0.05, 0.08, 0.06, { f: 1900 }); noise(i * 0.05, 0.05, 0.12, 'bandpass', 3200, 2000, 6); } tone(80, 'sine', 0.1, 0.6, 0.22, { to: 52 }); },
  astral_nova: () => { tone(200, 'sine', 0, 0.75, 0.2, { to: 1600, w: true, a: 0.3 }); noise(0, 0.72, 0.16, 'bandpass', 500, 6500, 1, { a: 0.4 }); FX.ledak(0.7); [523, 659, 988, 1319].forEach((f, i) => tone(f, 'triangle', 0.72 + i * 0.05, 1.5, 0.11, { w: true })); },
  ledak: (at = 0) => { noise(at, 0.65, 0.5, 'lowpass', 2100, 90, 0.6, { w: true }); tone(120, 'sine', at, 0.55, 0.42, { to: 34 }); },
  kena: () => { noise(0, 0.09, 0.22, 'bandpass', 2300, 900, 1.2); tone(260, 'triangle', 0, 0.09, 0.14, { to: 130 }); },
  luka: () => { tone(170, 'sawtooth', 0, 0.2, 0.2, { to: 72, f: 1000 }); noise(0, 0.13, 0.22, 'lowpass', 1500, 300); },
  tangkis: () => { [1320, 2110, 3170].forEach(f => tone(f, 'triangle', 0, 0.5, 0.1, { w: true })); noise(0, 0.07, 0.24, 'highpass', 4200, 7000); },
  pedang: () => { noise(0, 0.18, 0.24, 'bandpass', 900, 4200, 1.6); tone(1850, 'triangle', 0.05, 0.34, 0.07, { to: 1500, w: true }); },
  ancang: () => { tone(330, 'square', 0, 0.12, 0.045, { f: 1400 }); tone(440, 'square', 0.11, 0.14, 0.045, { f: 1400 }); },
  perfect: () => { [1047, 1319, 1568, 2093].forEach((f, i) => bell(f, i * 0.045, 0.1, 0.9)); },
  ramuan: () => { for (let i = 0; i < 5; i++) tone(350 + i * 105 + Math.random() * 60, 'sine', i * 0.07, 0.1, 0.17, { to: 620 + i * 110 }); },
  racun: () => { noise(0, 0.4, 0.16, 'bandpass', 700, 2400, 3); for (let i = 0; i < 4; i++) tone(180 + Math.random() * 130, 'sine', i * 0.08, 0.12, 0.12, { to: 90 }); },
  pulih: () => { tone(784, 'sine', 0, 0.35, 0.07, { w: true }); tone(1175, 'sine', 0.06, 0.4, 0.06, { w: true }); },
  jatuh: () => { tone(330, 'triangle', 0, 0.9, 0.2, { to: 82, w: true }); },
  bangkit: () => { [392, 523, 659, 1047].forEach((f, i) => bell(f, i * 0.08, 0.1)); },
  pintu: () => { noise(0, 1.5, 0.22, 'lowpass', 190, 420, 3, { a: 0.35 }); tone(68, 'sawtooth', 0.05, 1.4, 0.13, { to: 96, f: 340, a: 0.3 }); noise(1.35, 0.3, 0.26, 'lowpass', 700, 120); [262, 392, 523, 659].forEach((f, i) => tone(f, 'triangle', 0.6 + i * 0.13, 1.7, 0.09, { w: true, a: 0.06 })); },
  teleport: () => { tone(180, 'sine', 0, 1, 0.18, { to: 1300, w: true, a: 0.2 }); noise(0, 1, 0.12, 'bandpass', 300, 5200, 2, { a: 0.4 }); },
  raung: () => { tone(92, 'sawtooth', 0, 1.3, 0.34, { to: 44, f: 620, w: true, a: 0.1 }); tone(97, 'square', 0, 1.2, 0.14, { to: 47, f: 420, a: 0.1 }); noise(0, 1.1, 0.24, 'lowpass', 850, 160, 1.4, { a: 0.14, w: true }); },
  buka_mantra: () => { [523, 659, 784, 988, 1175, 1568].forEach((f, i) => bell(f, i * 0.09, 0.11, 1.6)); },
  menang: () => { ([[523, 0], [523, 0.16], [523, 0.32], [698, 0.48], [880, 0.9], [784, 1.12], [1047, 1.34]] as const).forEach(([f, t]) => { tone(f, 'sawtooth', t, 0.55, 0.1, { f: 2600, w: true, a: 0.02 }); tone(f / 2, 'sawtooth', t, 0.55, 0.08, { f: 1700 }); }); [523, 659, 784].forEach(f => tone(f, 'triangle', 1.36, 2.1, 0.08, { w: true })); },
  kalah: () => { [440, 415, 349, 262].forEach((f, i) => tone(f, 'triangle', i * 0.32, 0.95, 0.13, { w: true })); },
  langkah: () => { noise(0, 0.055, 0.045, 'lowpass', 900 + Math.random() * 400, 260); },
  koin: () => { bell(1568, 0, 0.09, 0.4); bell(2093, 0.07, 0.09, 0.6); },
  undangan: () => { bell(659, 0, 0.13, 0.7); bell(880, 0.12, 0.13, 0.7); bell(1319, 0.24, 0.11, 1.1); },
  chat: () => { tone(880, 'sine', 0, 0.09, 0.12); tone(1175, 'sine', 0.08, 0.13, 0.12); },
} satisfies Record<string, (at?: number) => void>;
export type Sfx = keyof typeof FX;
const last: Partial<Record<Sfx, number>> = {};
export function sfx(n: Sfx) { if (!ac || ac.state !== 'running' || S.set.bisu) return; const t = ac.currentTime; if (t - (last[n] ?? -1) < 0.045) return; last[n] = t; if ((n === 'menang' || n === 'kalah') && penggalan(n)) return; FX[n](); }
export function buzz(p: number | number[]) { if (S.set.getar) navigator.userActivation?.hasBeenActive !== false && navigator.vibrate?.(p); }

// ---------- Musik latar ----------
/** Tiap map punya lagu sendiri; Common Room punya empat, satu per asrama. */
const LAGU: Record<MapId, string> = { '00a_mansion_gerbang': 'mansion', '00_aula_akademi': 'aula', '01_hutan_kabut': 'hutan', '02_menara_kristal': 'menara', '03_katakomba_bara': 'bara', '04_benteng_gerhana': 'gerhana', '05_arena_duel': 'duel', '06_common_room': 'pyrendor' };
interface Putaran { id: string; g: GainNode; ga: GainNode; gb: GainNode; lp: BiquadFilterNode; src: AudioBufferSourceNode[] }
let ingin = '', kini: Putaran | null = null, tegangan: 0 | 1 | 2 = 0, urut = 0;
const berkas = new Map<string, Promise<ArrayBuffer>>(), pendek = new Map<string, AudioBuffer>();
const ambil = (n: string) => { let p = berkas.get(n); if (!p) { p = fetch(`/musik/${n}.mp3`).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }); berkas.set(n, p); p.catch(() => berkas.delete(n)); } return p; };
const baca = async (n: string) => { const b = await ambil(n); berkas.delete(n); return ac!.decodeAudioData(b); };
/** Mulai mengunduh lagu sebelum pemain menyentuh layar, tanpa mengganggu pemuatan game. */
export function siapkanMusik() { if (!ac && ingin && S.set.bgm > 0 && !S.set.bisu) ambil(ingin).catch(() => {}); }
export function music(map: MapId, house: HouseId) { const id = map === '06_common_room' ? house : LAGU[map]; tegangan = 0; ingin = id; if (ac) putar(); }
/** 0 menjelajah, 1 ada musuh dekat (lapis tarung terdengar jauh dan teredam), 2 boss atau duel (penuh). */
export function tegang(n: 0 | 1 | 2) { if (n === tegangan) return; tegangan = n; atur(); }
function atur() { if (!kini || !ac) return; const t = ac.currentTime, n = tegangan, { ga, gb, lp } = kini, tau = n === 2 ? 0.35 : n ? 0.7 : 1.6; gb.gain.setTargetAtTime([0, 0.5, 1][n], t, tau); lp.frequency.setTargetAtTime([500, 1100, 19000][n], t, tau); ga.gain.setTargetAtTime([1, 0.95, 0.72][n], t, tau); }
async function putar() {
  const c = ac!, id = ingin, no = ++urut; if (kini?.id === id) return atur(); const M = MUSIK[id];
  if (kini) { const k = kini, t = c.currentTime; k.g.gain.cancelScheduledValues(t); k.g.gain.setTargetAtTime(0, t, 0.45); for (const x of k.src) x.stop(t + 2.6); setTimeout(() => k.g.disconnect(), 3000); kini = null; }
  try {
    const A = await baca(id); if (no !== urut) return; const g = c.createGain(), ga = c.createGain(), gb = c.createGain(), lp = c.createBiquadFilter(), src: AudioBufferSourceNode[] = []; lp.type = 'lowpass'; lp.frequency.value = 500; gb.gain.value = 0; ga.connect(g); gb.connect(lp).connect(g); g.connect(duk);
    // Isi berkas diulang sedikit di kedua ujungnya, jadi jeda awal dari pembaca MP3 tidak membuat sambungan terdengar.
    const main = (b: AudioBuffer, ke: GainNode, t: number, geser: number) => { const x = c.createBufferSource(); x.buffer = b; x.loop = true; x.loopStart = SAMBUNG; x.loopEnd = SAMBUNG + M.detik; x.connect(ke); x.start(t, SAMBUNG + geser); src.push(x); };
    const t0 = c.currentTime + 0.12; main(A, ga, t0, 0); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + 1.1); kini = { id, g, ga, gb, lp, src }; atur();
    if (M.tarung) { const B = await baca(id + '_b'); if (no !== urut) return; const t = c.currentTime + 0.15; main(B, gb, t, (t - t0) % M.detik); }
    if (M.tarung) for (const n of ['menang', 'kalah']) if (!pendek.has(n)) { const b = await baca(n); pendek.set(n, b); }
  } catch { /* tanpa jaringan game tetap jalan, hanya tanpa musik */ }
}
/** Penggalan menang atau kalah: musik latar mengalah sebentar. */
function penggalan(n: string) { const b = pendek.get(n), c = ac; if (!b || !c || S.set.bgm === 0) return false; const t = c.currentTime, x = c.createBufferSource(); x.buffer = b; x.connect(bgmG); x.start(t); duk.gain.cancelScheduledValues(t); duk.gain.setTargetAtTime(0.12, t, 0.12); duk.gain.setTargetAtTime(1, t + b.duration - 3, 1); return true; }
/** Untuk pemeriksaan saat pengembangan. */
export const intip = () => ({ ac, akhir, bgmG, sfxG, kini, tegangan, ingin });
