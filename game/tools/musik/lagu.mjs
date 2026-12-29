/**
 * Partitur musik Velmoria. Semua ditulis sendiri, nada demi nada.
 * Benang merahnya satu tema 8 nada, derajat 1 5 4 5 7 6 3 5. Di tiap tempat tema itu berganti tangga nada, birama, dan alat musik,
 * jadi semua map terdengar satu dunia tetapi suasananya berbeda. Alasan tiap pilihan ada di REFERENSI.md.
 * lapis a = menjelajah, lapis b = bertarung. Keduanya sama panjang dan dimainkan serentak.
 */
import { kertas } from './nada.mjs';
const besar = (...x) => x.flat();

// ---------- Gerbang Mansion: D lydian, 3/4, celesta dan harpa di serambi marmer ----------
function mansion() {
  const K = kertas({ bar: 3, urut: 'I A C B T A C I', bagian: { I: 'D | E/D | D | E/D', A: 'D | E/D! | Bm7 | A/C# | D | E/D! | Gadd9 | A', C: 'D | E/D! | Bm7 | F#m7 | G | D/F# | E/G#:2 A:1 | D', B: 'Bb | C/Bb! | F/A | F | Db | Eb/Db! | Ab/C | Ab', T: 'Bbmaj7 | Gm6 | A7sus4 | A7' } }), { ak, m, pad, arp, ost } = K, H = [0, 1, 2, 3, 4, 3];
  return { K, bpm: 104, tpd: 60 / 104, lambat: [[19, 1.1], [31, 1.16], [51, 1.12]], ayun: 0.012, ruang: { lama: 2.7, gelap: 0.35, jeda: 0.022, awal: 0.5 }, lufs: -19, a: [
    { alat: 'celesta', g: 1, pan: 0.25, gema: -8, nada: besar(
      m(0, 0.4, 'r:3 | r a6:.5 e6:.5 c#6 | r:3 | r b6:.5 g#6:.5 e6'),
      m(4, 0.62, 'd5:2 a5 | g#5 a5 c#6 | b5:2 f#5 | a5:3 | d5:2 a5 | g#5 a5 e6 | d6:2 b5 | c#6:3'),
      m(12, 0.3, 'r:3 | r:3 | r:3 | r:.5 c#6:.5 e6:.5 f#6:.5 a6:.5 c#7:.5 | r:3 | r:3 | r:3 | r:.5 a5:.5 d6:.5 f#6:.5 a6:.5 d7:.5'),
      m(32, 0.36, 'r:3 | r:3 | r:3 | r:.5 a6:.5 g#6:.5 e6:.5 c#6:.5 e6:.5 | r:3 | r:3 | r:3 | r:.5 e6:.5 a6:.5 c#7:.5 b6:.5 a6:.5'),
      arp(ak(40, 47), [3, 2, 1, 2, 3, 2], { n: 4, lo: 78, hi: 98, u: 0.5, v: 0.27 }), m(47, 0.34, 'r a6:.5 f#6:.5 d6'),
      m(48, 0.48, 'd5:2 a5 | g#5:3 | d6:2 a6 | g#6:3')) },
    { alat: 'celesta', g: -5, pan: 0.32, gema: -8, nada: m(4, 0.5, 'f#4:2 f#5 | e5:2 g#5 | d5:3 | c#5:3 | f#4:2 f#5 | e5:2 g#5 | b5:2 g5 | e5:3') },
    { alat: 'harpa', g: -5, pan: -0.38, gema: -9, lebarNada: 0.3, nada: besar(arp(ak(0, 20), H, { n: 4, lo: 55, hi: 80, u: 0.5, v: 0.46, bas: 38 }), arp(ak(20, 28), [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1], { n: 4, lo: 56, hi: 79, u: 0.25, v: 0.36, bas: 38 }), arp(ak(28, 52), H, { n: 4, lo: 55, hi: 80, u: 0.5, v: 0.44, bas: 38 })) },
    { alat: 'biola', g: 0, pan: -0.3, gema: -10, legato: 1, nada: besar(
      m(12, 0.52, 'd4:2 a4 | g#4 a4 c#5 | b4:2 d5 | f#5:2 e5 | d5:2 b4 | a4 b4 f#4 | e4 g#4 a4 | d4:3'),
      m(20, 0.6, 'd5:2 f5 | e5 f5 g5 | a5:2 f5 | c5:3 | f5:2 ab5 | g5 ab5 bb5 | c6:2 ab5 | eb5:3'),
      m(32, 0.64, 'd5:2 a5 | g#5 a5 c#6 | b5:2 f#5 | a5:3 | d5:2 a5 | g#5 a5 e6 | d6:2 b5 | c#6:3'),
      m(40, 0.72, 'd5:2 a5 | g#5 a5 c#6 | b5:2 d6 | f#6:2 e6 | d6:2 b5 | a5 b5 f#5 | e5 g#5 a5 | d6:3')) },
    { alat: 'biola', g: -5, pan: -0.12, gema: -9, nada: besar(m(32, 0.5, 'd4:2 a4 | g#4 a4 c#5 | b4:2 f#4 | a4:3 | d4:2 a4 | g#4 a4 e5 | d5:2 b4 | c#5:3'), m(40, 0.56, 'd4:2 a4 | g#4 a4 c#5 | b4:2 d5 | f#5:2 e5 | d5:2 b4 | a4 b4 f#4 | e4 g#4 a4 | d5:3')) },
    { alat: 'klarinet', g: -4, pan: 0.1, gema: -10, nada: m(12, 0.46, 'd4:2 a4 | g#4 a4 c#5 | b4:2 d5 | f#5:2 e5 | d5:2 b4 | a4 b4 f#4 | e4 g#4 a4 | d4:3') },
    { alat: 'suling', g: -1, pan: 0.12, gema: -9, legato: 1, nada: besar(m(20, 0.44, 'd6:2 f6 | e6 f6 g6 | a6:2 f6 | c6:3 | f5:2 ab5 | g5 ab5 bb5 | c6:2 ab5 | eb5:3'), m(28, 0.6, 'd6:2 a5 | bb5 a5 g5 | e5:2 d5 | c#5:2 e5')) },
    { alat: 'horn', g: -3, pan: -0.18, gema: -6, nada: besar(
      m(12, 0.42, 'a3:3 | b3:3 | d4:3 | c#4:3 | b3:3 | a3:2 d4 | b3:2 c#4 | a3:3'),
      m(28, 0.4, 'f4:3 | e4:3 | d4:3 | c#4:2 e4'),
      m(32, 0.58, 'f#4:3 | e4:2 f#4 | d4:2 e4 | e4:3 | f#4:2 a4 | b4:2 g#4 | g4:2 b4 | a4:3'),
      m(40, 0.62, 'f#4:3 | e4:2 g#4 | f#4:2 d4 | c#4:2 e4 | d4:2 g4 | f#4:3 | e4:2 c#4 | d4:3')) },
    { alat: 'selo', g: -5, pan: 0.3, gema: -11, nada: besar(ost(ak(4, 12), '1:3', { lo: 43, v: 0.42 }), m(12, 0.5, 'd3:3 | d3:2 e3 | b2:3 | f#3:2 e3 | g2:2 b2 | f#2:2 a2 | g#2:2 a2 | d3:2 a2'), ost(ak(20, 28), '1:3', { lo: 43, v: 0.5 }), m(28, 0.46, 'bb2:3 | g2:3 | a2:3 | a2:2 g2'), m(32, 0.56, 'd3:2 a3 | d3:2 e3 | b2:2 a3 | c#3:2 a2 | d3:2 a3 | d3:2 b3 | g2:2 d3 | a2:2 e3 | d3:2 a3 | d3:2 e3 | b2:2 f#3 | f#3:2 e3 | g2:2 b2 | f#2:2 a2 | g#2:2 a2 | d3:3')) },
    { alat: 'bas', g: -5, pan: 0.15, gema: -14, nada: besar(ost(ak(12, 28), '1:3', { lo: 29, v: 0.5 }), ost(ak(32, 48), '1:3', { lo: 29, v: 0.6 })) },
    { alat: 'pizz', g: -9, pan: 0.05, gema: -11, sebar: 0.25, nada: besar(...[1, 2].map(k => pad(ak(12, 20), { n: 3, lo: 57, hi: 74, v: 0.42 + 0.02 * k, pisah: 1 }).map(q => ({ ...q, t: q.t + k, d: 0.5 })).filter(q => (q.t % 3) !== 0)), ...[1, 2].map(k => pad(ak(32, 48), { n: 3, lo: 57, hi: 74, v: 0.46, pisah: 1 }).map(q => ({ ...q, t: q.t + k, d: 0.5 })).filter(q => (q.t % 3) !== 0))) },
    { alat: 'biolaPelan', g: -12, gema: -8, nada: besar(pad(ak(0, 12), { n: 3, lo: 57, hi: 74, v: 0.34 }), pad(ak(48, 52), { n: 3, lo: 57, hi: 74, v: 0.36 })) },
    { alat: 'koorLembut', g: -9, gema: -6, nada: besar(pad(ak(20, 28), { n: 4, lo: 53, hi: 75, v: 0.46 }), pad(ak(32, 40), { n: 3, lo: 57, hi: 74, v: 0.34 }), pad(ak(40, 48), { n: 4, lo: 55, hi: 77, v: 0.5 })) },
    { alat: 'kaca', g: -13, gema: -6, nada: besar(pad(ak(0, 12), { n: 2, lo: 76, hi: 90, v: 0.34 }), pad(ak(48, 52), { n: 2, lo: 76, hi: 90, v: 0.36 })) },
    { alat: 'glokenspil', g: -9, pan: 0.35, gema: -8, nada: m(40, 0.42, 'd6:2 a6 | g#6:3 | b6:3 | c#7:3 | b6:3 | a6:3 | g#6:2 a6 | d7:3') },
    { alat: 'timpani', g: -10, pan: 0.1, gema: -8, nada: besar(Array.from({ length: 12 }, (_, i) => ({ t: 93 + i * 0.25, d: 0.25, m: 45, v: 0.14 + i * 0.03 })), m(32, 0.5, 'd3:3 | r:3 | r:3 | a2:3 | d3:3 | r:3 | r:3 | a2:2 a2 | d3:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:2 a2 | d3:3')) },
    { alat: 'desir', g: -10, gema: -9, nada: [{ t: 93, d: 3, m: 0, v: 0.5 }] }, { alat: 'simbal', g: -13, pan: 0.2, gema: -9, nada: [{ t: 96, d: 3, m: 0, v: 0.42 }, { t: 120, d: 3, m: 0, v: 0.5 }] },
  ] };
}

// ---------- Aula Besar: G mixolydian, 6/8, lute, rekorder, dan rebana di balai batu berlilin ----------
function aula() {
  const K = kertas({ bar: 6, urut: 'I A P B A C P O', bagian: { I: 'G | C/G G | F/G | G', A: 'G | C G/B | G | F G | C Dm7 | Am7 G/B | Am Em | Dsus4 D', P: 'G | C G/B | G | F G | C | G/B G | F | G', B: 'Em | Bm | C | Am | C | G/B | Dm7 C/E | D', C: 'G | F | C/E | G/D | Em7 | F | C | D', O: 'C | G/B | F | G' } }), { ak, m, pad, arp, ost, ketuk } = K;
  const A = 'g4:2 d5 c5 d5 f5 | e5:2 b4 d5:3 | g4:2 d5 c5 d5 g5 | f5:2 e5 d5:3 | e5:2 g5 f5 e5 d5 | c5:2 e5 d5 c5 b4 | a4:2 c5 b4 a4 g4 | a4:3 d4:3', P = 'g4:2 d5 c5 d5 f5 | e5:2 b4 d5:3 | g4:2 d5 c5 d5 g5 | f5:2 e5 d5:3 | e5:2 g5 a5 g5 e5 | d5:2 b4 g4 a4 b4 | c5:2 a4 f4 g4 a4 | g4:6', L = [0, 2, 3, 1, 3, 2];
  return { K, bpm: 84, tpd: 60 / 252, lambat: [[43, 1.08], [55, 1.1]], ayun: 0.01, ruang: { lama: 2.4, gelap: 0.6, jeda: 0.026, awal: 0.7, benih: 11 }, lufs: -19, a: [
    { alat: 'seruling', g: 1, pan: 0.18, gema: -10, legato: 1, nada: besar(m(4, 0.62, A, { lepas: 0.08 }), m(12, 0.66, P, { lepas: 0.08 }), m(28, 0.5, A, { oktaf: 1, lepas: 0.1 }), m(36, 0.48, 'r:3 b5 a5 g5 | a5:3 f5:3 | r:3 g5 f5 e5 | d5:3 g5:3 | r:3 b5 a5 g5 | a5:3 c6:3 | r:3 c6 b5 g5 | a5:6'), m(44, 0.55, P, { oktaf: 1, lepas: 0.1 }), m(52, 0.42, 'r:3 g5 a5 g5 | d5:6 | r:3 f5 g5 a5 | g5:6')) },
    { alat: 'klarinet', g: -1, pan: -0.1, gema: -11, legato: 1, nada: besar(m(12, 0.42, 'd4:3 g4:3 | g4:3 g4:3 | d4:3 g4:3 | a4:3 b4:3 | g4:3 c5:3 | b4:3 d4:3 | a4:3 c4:3 | d4:6'), m(20, 0.62, 'b4:2 e5 d5 e5 g5 | f#5:2 d5 b4:3 | c5:2 e5 d5 c5 b4 | a4:4 a4 b4 | c5:2 b4 c5 d5 e5 | d5:2 b4 g5:3 | f5:2 d5 e5 d5 c5 | d5:6'), m(28, 0.42, 'd4:3 g4:3 | g4:3 g4:3 | d4:3 g4:3 | a4:3 b4:3 | g4:3 a4:3 | e4:3 g4:3 | e4:3 e4:3 | g4:3 f#4:3'), m(52, 0.5, 'e4:2 g4 a4 g4 e4 | d4:2 b3 d4:3 | c4:2 a3 f3 g3 a3 | g3:6')) },
    { alat: 'biola', g: -1, pan: -0.32, gema: -10, nada: besar(m(28, 0.58, A), m(44, 0.64, P)) },
    { alat: 'gitar', g: -2, pan: -0.28, gema: -13, nada: arp(ak(0, 56), L, { n: 4, lo: 52, hi: 74, u: 1, v: 0.52, bas: 40, tahan: 2 }).map(q => ({ ...q, v: q.v * (q.t < 24 ? 1.15 : 1) })) },
    { alat: 'sembalo', g: -7, pan: 0.38, gema: -11, nada: besar(arp(ak(20, 36), [0, 1, 2, 3, 2, 1], { n: 4, lo: 60, hi: 81, u: 1, v: 0.44, tahan: 1.4 }), arp(ak(44, 52), [0, 1, 2, 3, 2, 1], { n: 4, lo: 60, hi: 81, u: 1, v: 0.5, tahan: 1.4 })) },
    { alat: 'horn', g: -1, pan: -0.15, gema: -7, nada: besar(m(28, 0.36, 'b3:6 | c4:3 d4:3 | b3:6 | c4:3 b3:3 | c4:3 d4:3 | c4:3 b3:3 | c4:3 b3:3 | a3:6'), m(36, 0.56, 'g3:4 d4:2 | c4:2 d4:2 f4:2 | e4:4 b3:2 | d4:6 | g3:4 d4:2 | c4:2 d4:2 a4:2 | g4:4 e4:2 | f#4:6'), m(44, 0.4, 'b3:6 | c4:3 d4:3 | b3:6 | c4:3 b3:3 | c4:6 | b3:6 | c4:3 a3:3 | b3:6')) },
    { alat: 'selo', g: -4, pan: 0.28, gema: -12, nada: besar(ost(ak(12, 20), '1:3', { lo: 40, v: 0.42 }), m(20, 0.48, 'e3:3 g3:3 | d3:3 f#3:3 | c3:3 e3:3 | a2:3 c3:3 | c3:3 e3:3 | b2:3 d3:3 | d3:3 e3:3 | d3:3 f#3:3'), ost(ak(28, 36), '1:3', { lo: 40, v: 0.5 }), m(36, 0.5, 'g3:4 d4:2 | c4:2 d4:2 f4:2 | e4:4 b3:2 | d4:6 | g3:4 d4:2 | c4:2 d4:2 a4:2 | g4:4 e4:2 | f#4:6', { busur: 0.05 }), ost(ak(44, 52), '1:3', { lo: 40, v: 0.5 })) },
    { alat: 'basPetik', g: -3, pan: 0.08, gema: -16, nada: ost(ak(0, 56), '1:3 5:3', { lo: 31, v: 0.6 }) },
    { alat: 'pizz', g: -5, pan: 0.14, gema: -12, nada: besar(arp(ak(12, 20), [null, null, 1, null, null, 2], { n: 3, lo: 60, hi: 76, u: 1, v: 0.48 }), arp(ak(28, 36), [null, 0, 1, null, 1, 2], { n: 3, lo: 60, hi: 76, u: 1, v: 0.44 }), arp(ak(44, 52), [null, 0, 1, null, 1, 2], { n: 3, lo: 60, hi: 76, u: 1, v: 0.46 })) },
    { alat: 'biolaPelan', g: -11, pan: -0.2, gema: -9, nada: besar(pad(ak(12, 20), { n: 3, lo: 55, hi: 72, v: 0.34 }), pad(ak(28, 52), { n: 3, lo: 55, hi: 74, v: 0.42 })) },
    { alat: 'koorLembut', g: -11, gema: -6, nada: pad(ak(36, 44), { n: 4, lo: 55, hi: 76, v: 0.44 }) },
    { alat: 'rebana', g: -5, pan: -0.06, gema: -12, nada: besar(ketuk(2, 20, '8..5.4', { v: 0.6, isi: '8.55.6', tiap: 4 }), ketuk(28, 36, '9..5.5', { v: 0.68, isi: '8.5577', tiap: 4 }), ketuk(40, 52, '9..5.5', { v: 0.68, isi: '8.5577', tiap: 4 })) },
    { alat: 'kerincing', g: -13, pan: 0.3, gema: -12, nada: besar(ketuk(12, 20, '6.36.4', { v: 0.55 }), ketuk(28, 36, '7.47.5', { v: 0.62 }), ketuk(44, 52, '7.47.5', { v: 0.64 })) },
    { alat: 'glokenspil', g: -12, pan: 0.36, gema: -9, nada: m(44, 0.4, 'r:3 d6:3 | r:3 d6:3 | r:3 g6:3 | r:3 d6:3 | r:3 g6 e6 c6 | r:3 d6:3 | r:3 c6 d6 f6 | g6:6') },
  ] };
}

// ---------- Hutan Kabut: E dorian, 5/4, suling alto, marimba, gelas, jangkrik ----------
function hutan() {
  const K = kertas({ bar: 5, urut: 'I A B D', bagian: { I: 'Em9 | Em9', A: 'Em9 | Em7/D | A7/C# | Cmaj7 | Em9 | Bm7/D | Cmaj7#11 | Bm7', B: 'Em! | Cm/Eb! | Em! | Cm/Eb! | Am9! | B7sus4:4 B:1', D: 'Em9 | Em7/D | A7/C# | Cmaj7 | Em9 | Bm7/D | Cmaj7 | Em9' } }), { ak, m, pad, arp, ost, ketuk, jarang, satu } = K, T = [4, 6, 7, 9, 11, 1, 2];
  return { K, bpm: 88, tpd: 60 / 88, ayun: 0.008, ruang: { lama: 2, gelap: 0.25, jeda: 0.045, awal: 0.2, benih: 13 }, lufs: -20.5, a: [
    { alat: 'suling', g: 2, pan: -0.12, gema: -7, legato: 1, nada: besar(m(2, 0.56, 'e4:3 b4:2 | a4 b4 d5:3 | c#5:3 g4:2 | b4:4 r | e4:3 b4:2 | a4 b4 f#5:3 | e5:3 b4:2 | d5:2 f#4:2 r'), m(16, 0.5, 'e5:3 b5:2 | a5 b5 d6:3 | c#6:3 g5:2 | b5:4 r')) },
    { alat: 'klarinet', g: 0, pan: 0.2, gema: -8, legato: 1, nada: m(10, 0.55, 'g4:2 f#4 e4:2 | g4:2 f4 eb4:2 | b4:2 a4 g4:2 | c5:2 bb4 g4:2 | a4:2 b4 c5 e5 | f#5:3 e5 d#5') },
    { alat: 'selo', g: 0, pan: 0.25, gema: -9, legato: 1, nada: m(20, 0.6, 'e3:3 b3:2 | a3 b3 f#4:3 | e4:3 b3:2 | e3:5') },
    { alat: 'marimba', g: -3, pan: 0.3, gema: -9, nada: arp(ak(0, 16), [0, 2, 4, 1, 3, 4, 2, 4, 3, 1], { n: 4, lo: 57, hi: 78, u: 0.5, v: 0.46, bas: 48, aksen: [3, 6, 8] }) },
    { alat: 'harpa', g: -4, pan: -0.35, gema: -8, nada: besar(arp(ak(10, 24), [0, 2, 4, 1, 3, 4, 2, 4, 3, 1], { n: 4, lo: 57, hi: 79, u: 0.5, v: 0.42, bas: 40, aksen: [3, 6, 8] })) },
    { alat: 'vibrafon', g: -5, pan: 0.38, gema: -6, nada: besar(m(5, 0.4, 'r:3 e5 g5 | r:5 | r:5 | r:5 | r:3 a5 f#5'), m(16, 0.38, 'r:5 | r:5 | r:5 | r:3 e6 g5 | r:3 b5 e5 | r:5 | r:3 b5 g5 | r:2 d5 e5 b5')) },
    { alat: 'kaca', g: -10, gema: -5, nada: pad(ak(0, 24), { n: 2, lo: 74, hi: 90, v: 0.38 }) },
    { alat: 'biolaPelan', g: -10, gema: -7, eq: [['rendah', 3200, 0.6]], nada: pad(ak(0, 24), { n: 3, lo: 55, hi: 74, v: 0.4 }) },
    { alat: 'koorLembut', g: -12, gema: -4, nada: pad(ak(10, 24), { n: 3, lo: 52, hi: 71, v: 0.4 }) },
    { alat: 'bas', g: -5, pan: 0.1, gema: -14, nada: ost(ak(0, 24), '1:5', { lo: 28, v: 0.5 }) },
    { alat: 'rebana', g: -9, gema: -7, nada: ketuk(2, 24, '6.....4...', { u: 0.5, v: 0.5, m: -30 }) },
    { alat: 'balok', g: -13, pan: -0.4, gema: -4, nada: ketuk(2, 24, '.......4.. ...3...... .........4 ....4.3...', { u: 0.5, v: 0.6, m: -3 }) },
    { alat: 'tetes', g: -12, sebar: 0.8, gema: -4, nada: jarang(0, 24, 11, { benih: 8 }) }, { alat: 'jangkrik', g: -16, sebar: 0.9, gema: -9, nada: jarang(0, 24, 26, { benih: 21, u: 0.25 }) },
    { alat: 'angin', g: -20, gema: -14, nada: [0, 1, 2, 3].map(i => ({ t: i * 30, d: 33, m: 0, v: 0.6 })) },
  ], b: [
    { alat: 'taiko', g: -1, gema: -9, nada: besar(ketuk(0, 24, '9..7..6.6.', { u: 0.5, v: 0.8, isi: '9..7..7788', tiap: 4 })) },
    { alat: 'rebana', g: -5, pan: 0.25, gema: -12, nada: ketuk(0, 24, '7.44.47.44.46.4.6.44', { u: 0.25, v: 0.7 }) },
    { alat: 'balok', g: -9, pan: -0.35, gema: -10, nada: ketuk(0, 24, '7..7..7.7.', { u: 0.5, v: 0.7 }) },
    { alat: 'timpani', g: -6, gema: -8, nada: ost(ak(0, 24), '1:3 1:2', { lo: 38, v: 0.62 }) },
    { alat: 'seloPendek', g: -2, pan: 0.25, gema: -12, nada: ost(ak(0, 24), '1 8 5 1 8 5 1 8 1 5', { lo: 40, u: 0.5, v: 0.66, aksen: [0, 3, 6, 8] }) },
    { alat: 'biolaPendek', g: -7, pan: -0.3, gema: -11, nada: arp(ak(2, 24), [2, 1, 2, 0], { n: 3, lo: 62, hi: 79, u: 0.25, v: 0.52, aksen: [6, 12, 16] }) },
    { alat: 'trombon', g: -1, pan: 0.2, gema: -9, nada: besar(m(2, 0.7, 'e3:3 b3:2 | a3 b3 d4:3 | c#4:3 g3:2 | b3:5 | e3:3 b3:2 | a3 b3 f#4:3 | e4:3 b3:2 | d4:2 f#3:3'), m(10, 0.66, 'e3:3 b2:2 | eb3:3 c3:2 | e3:3 b2:2 | eb3:3 g3:2 | a3:3 e3:2 | b3:3 f#3:2'), m(16, 0.76, 'e3:3 b3:2 | a3 b3 d4:3 | c#4:3 g3:2 | b3:5 | e3:3 b3:2 | a3 b3 f#4:3 | e4:3 b3:2 | e3:5')) },
    { alat: 'horn', g: -3, pan: -0.2, gema: -7, nada: besar(m(10, 0.66, 'b3:5 | c4:5 | b3:3 e4:2 | c4:3 eb4:2 | c4:3 e4:2 | e4:4 d#4'), m(16, 0.68, 'b3:3 e4:2 | g4:5 | e4:3 c#4:2 | e4:5 | g4:3 e4:2 | d4:2 a4:3 | g4:3 e4:2 | g4:5')) },
    { alat: 'tremolo', g: -8, gema: -9, nada: pad(ak(0, 24), { n: 3, lo: 62, hi: 82, v: 0.5 }) },
    { alat: 'koor', g: -8, gema: -6, nada: pad(ak(10, 24), { n: 4, lo: 52, hi: 74, v: 0.55 }) },
    { alat: 'bas', g: -3, gema: -14, nada: ost(ak(0, 24), '1:3 1:2', { lo: 28, v: 0.7 }) },
    { alat: 'gong', g: -10, gema: -6, nada: [satu(0, 0, 0.6), satu(10, 0, 0.5)] }, { alat: 'simbal', g: -11, gema: -10, nada: [2, 6, 16, 20].map(b => satu(b, 0, 0.55)) }, { alat: 'desir', g: -10, gema: -9, nada: [{ t: 45, d: 5, m: 0, v: 0.5 }, { t: 75, d: 5, m: 0, v: 0.6 }] },
  ] };
}

// ---------- Menara Kristal: B minor, 7/8, detak jam, kotak musik, celesta; lawan: harpsichord arsiparis ----------
function menara() {
  const K = kertas({ bar: 7, urut: 'I A A C A O', bagian: { I: 'Bm | Bm | Gmaj7/B | Gmaj7/B', A: 'Bm | D/A | Gadd9 | F#m7 | Bm | Em7 | A | F#7sus4:4 F#7:3', C: 'G | G | Eb | Eb | B | B | F#7sus4 | F#7', O: 'Gmaj7 | Gmaj7 | Em7 | F#7sus4' } }), { ak, m, pad, arp, ost, ketuk, satu } = K, T = [11, 1, 2, 4, 6, 7, 9];
  const A = 'b4:4 f#5:3 | e5:2 f#5:2 a5:3 | g5:4 d5:3 | f#5:7 | b4:4 f#5:3 | e5:2 g5:2 b5:3 | a5:4 e5:3 | c#5:4 a#4:3', S = 'd6:4 b5:3 | g5:7 | eb6:4 bb5:3 | g5:7 | d#6:4 b5:3 | f#5:7 | b5:4 c#6:3 | a#5:7';
  return { K, bpm: 104, tpd: 60 / 208, ruang: { lama: 3.3, gelap: 0.3, jeda: 0.03, awal: 0.45, benih: 17 }, lufs: -20, a: [
    { alat: 'kotakMusik', g: -3, pan: 0.3, gema: -8, nada: besar(arp(ak(0, 20), [0, 3, 1, 3, 2, 3, 1], { n: 4, lo: 74, hi: 95, u: 1, v: 0.42, aksen: [2, 4] }), arp(ak(28, 40), [0, 3, 1, 3, 2, 3, 1], { n: 4, lo: 74, hi: 95, u: 1, v: 0.38, aksen: [2, 4] })) },
    { alat: 'detak', g: -9, pan: -0.25, gema: -11, nada: ketuk(0, 40, '8.6.6..', { u: 1, v: 0.6 }) }, { alat: 'detak', g: -14, pan: 0.3, gema: -11, nada: ketuk(0, 40, '.4.4.44', { u: 1, v: 0.55, m: -5 }) },
    { alat: 'klarinet', g: 1, pan: -0.15, gema: -9, legato: 1, nada: m(4, 0.58, A, { lepas: 0.1 }) },
    { alat: 'biola', g: 0, pan: -0.3, gema: -9, nada: besar(m(12, 0.5, A), m(28, 0.62, A)) },
    { alat: 'selo', g: -1, pan: 0.28, gema: -10, nada: besar(m(20, 0.52, 'b3:7 | d4:7 | bb3:7 | g3:7 | b3:7 | d#4:7 | c#4:7 | c#4:4 a#3:3'), m(28, 0.5, A, { oktaf: -1 })) },
    { alat: 'celesta', g: -2, pan: 0.32, gema: -8, nada: besar(m(12, 0.46, 'r:4 d6:3 | a5:2 d6:5 | b5:4 a5:3 | a5:4 c#6:3 | d6:4 b5:3 | b5:2 e6:2 d6:3 | c#6:4 a5:3 | b5:4 a#5:3'), m(20, 0.6, S), m(28, 0.42, 'r:4 d6:3 | a5:2 d6:5 | b5:4 a5:3 | a5:4 c#6:3 | d6:4 b5:3 | b5:2 e6:2 d6:3 | c#6:4 a5:3 | b5:4 a#5:3'), m(36, 0.4, 'r:4 f#6:3 | d6:7 | r:4 g6:3 | e6:4 c#6:3')) },
    { alat: 'glokenspil', g: -9, pan: 0.2, gema: -7, nada: m(20, 0.42, S, { oktaf: 1 }) },
    { alat: 'harpa', g: -7, pan: -0.36, gema: -8, nada: arp(ak(20, 28), [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1], { n: 4, lo: 55, hi: 78, u: 0.5, v: 0.42, bas: 40 }) },
    { alat: 'vibrafon', g: -9, pan: 0.05, gema: -7, nada: besar(pad(ak(0, 20), { n: 3, lo: 59, hi: 77, v: 0.42, pisah: 1 }), pad(ak(28, 40), { n: 3, lo: 59, hi: 77, v: 0.4, pisah: 1 })) },
    { alat: 'pizz', g: -5, pan: 0.18, gema: -12, nada: besar(ost(ak(4, 20), '1:2 5:2 8:3', { lo: 42, v: 0.55 }), ost(ak(28, 36), '1:2 5:2 8:3', { lo: 42, v: 0.58 })) },
    { alat: 'bas', g: -7, gema: -13, nada: ost(ak(0, 40), '1:7', { lo: 30, v: 0.46 }) },
    { alat: 'kaca', g: -11, gema: -5, nada: pad(ak(0, 40), { n: 2, lo: 76, hi: 90, v: 0.34 }) },
    { alat: 'koorLembut', g: -8, gema: -4, nada: besar(pad(ak(20, 28), { n: 4, lo: 54, hi: 76, v: 0.52 }), pad(ak(28, 36), { n: 3, lo: 54, hi: 73, v: 0.36 })) },
  ], b: [
    { alat: 'sembalo', g: -1, pan: 0.25, gema: -11, nada: arp(ak(0, 40), [3, 0, 3, 1, 3, 2, 3, 1, 3, 0, 3, 2, 1, 2], { n: 4, lo: 64, hi: 86, u: 0.5, v: 0.6, tahan: 0.7, aksen: [4, 8] }) },
    { alat: 'sembalo', g: -4, pan: 0.32, gema: -11, nada: ost(ak(0, 40), '1:2 5:2 1 + 1', { lo: 42, v: 0.62, tangga: T }) },
    { alat: 'seloPendek', g: -1, pan: 0.22, gema: -12, nada: ost(ak(0, 40), '1 1 5 1 8 5 1', { lo: 40, v: 0.68, aksen: [0, 2, 4] }) },
    { alat: 'biolaPendek', g: -7, pan: -0.32, gema: -11, nada: arp(ak(4, 40), [2, 2, 1, 1, 2, 2, 0], { n: 3, lo: 66, hi: 83, u: 0.5, v: 0.52, aksen: [4, 8] }) },
    { alat: 'taiko', g: -2, gema: -9, nada: ketuk(0, 40, '9.7.76.', { v: 0.78, isi: '9.77787', tiap: 4 }) }, { alat: 'timpani', g: -5, gema: -8, nada: ost(ak(0, 40), '1:4 1:3', { lo: 38, v: 0.62 }) },
    { alat: 'senar', g: -9, pan: -0.1, gema: -11, nada: ketuk(0, 40, '..5.6..', { v: 0.62, isi: '..5.677', tiap: 4 }) },
    { alat: 'horn', g: 0, pan: -0.2, gema: -7, nada: besar(m(4, 0.66, A, { oktaf: -1 }), m(12, 0.7, A, { oktaf: -1 }), m(28, 0.76, A, { oktaf: -1 })) },
    { alat: 'trombon', g: -3, pan: 0.2, gema: -8, nada: besar(ost(ak(4, 20), '1:4 5:3', { lo: 38, v: 0.66 }), pad(ak(20, 28), { n: 3, lo: 43, hi: 62, v: 0.7, pisah: 1 }), ost(ak(28, 36), '1:4 5:3', { lo: 38, v: 0.72 })) },
    { alat: 'organ', g: -5, gema: -7, nada: besar(pad(ak(0, 4), { n: 4, lo: 47, hi: 71, v: 0.5 }), pad(ak(20, 40), { n: 4, lo: 50, hi: 74, v: 0.56 })) },
    { alat: 'koorTeriak', g: -7, gema: -6, nada: besar(...[4, 6, 8, 10, 12, 14, 16, 18, 28, 30, 32, 34].map(b => pad(ak(b), { n: 4, lo: 54, hi: 74, v: 0.72, pisah: 1 }).map(q => ({ ...q, d: 1.6 })))) }, { alat: 'koor', g: -5, gema: -5, nada: pad(ak(20, 28), { n: 4, lo: 55, hi: 77, v: 0.66 }) },
    { alat: 'bas', g: -4, gema: -14, nada: ost(ak(0, 40), '1:4 1:3', { lo: 30, v: 0.66 }) }, { alat: 'simbal', g: -11, gema: -9, nada: [4, 12, 20, 24, 28].map(b => satu(b, 0, 0.55)) },
  ] };
}

// ---------- Katakomba Bara: E frigia dominan, 12/8, duduk, paduan suara rendah, landasan besi, rantai ----------
function bara() {
  const K = kertas({ bar: 12, urut: 'I A B A O', bagian: { I: 'E | E | F/E | E', A: 'E | Am/E! | F/E:8 E:4 | E | E | Dm/F | F:6 Dm/F:6 | E', B: 'Am | Am! | G | G | F | F | E | E', O: 'F/E | E | F/E | E' } }), { ak, m, pad, arp, ost, ketuk, satu } = K, T = [4, 5, 8, 9, 11, 0, 2];
  const A = 'e4:8 b4:4 | a4:4 b4:4 d5:4 | c5:8 g#4:4 | b4:8 a4:2 g#4:2 | e4:6 f4:3 g#4:3 | a4:4 g#4:2 a4:3 d5:3 | c5:6 a4:3 f4:3 | g#4:4 f4:2 e4:6';
  return { K, bpm: 92, tpd: 60 / 276, ruang: { lama: 4, gelap: 0.75, jeda: 0.04, awal: 0.55, benih: 19 }, lufs: -20, a: [
    { alat: 'duduk', g: 2, pan: -0.08, gema: -7, legato: 1, nada: besar(m(4, 0.6, A, { lepas: 0.2 }), m(20, 0.64, A, { lepas: 0.2 }), m(28, 0.42, 'r:8 c5:4 | b4:12 | r:6 a4:3 f4:3 | e4:12')) },
    { alat: 'selo', g: 0, pan: 0.25, gema: -9, legato: 1, nada: m(12, 0.6, 'a3:8 c4:4 | b3:3 a3:3 e4:6 | d4:8 b3:4 | g3:3 a3:3 b3:6 | c4:8 a3:4 | f3:3 g3:3 a3:6 | g#3:6 b3:6 | e4:9 r:3') },
    { alat: 'gitar', g: -7, pan: 0.34, gema: -9, nada: besar(arp(ak(4, 12), [0, 1, 2, 3, 2, 1], { n: 3, lo: 52, hi: 68, u: 1, v: 0.42, bas: 40, tahan: 1.6, aksen: [3, 6, 9] }), arp(ak(20, 28), [0, 1, 2, 3, 2, 1], { n: 3, lo: 52, hi: 68, u: 1, v: 0.44, bas: 40, tahan: 1.6, aksen: [3, 6, 9] })) },
    { alat: 'koorLembut', g: -5, gema: -4, nada: pad(ak(0, 32), { n: 3, lo: 47, hi: 65, v: 0.46 }) },
    { alat: 'biolaPelan', g: -7, pan: -0.25, gema: -8, nada: besar(pad(ak(12, 20), { n: 3, lo: 57, hi: 76, v: 0.44 }), m(20, 0.42, 'b5:12 | a5:12 | c6:8 b5:4 | g#5:12 | b5:12 | a5:12 | a5:6 f5:6 | e5:12')) },
    { alat: 'selo', g: -4, pan: 0.15, gema: -11, nada: ost(ak(0, 32), '1:12', { lo: 40, v: 0.46 }) }, { alat: 'bas', g: -3, gema: -12, nada: ost(ak(0, 32), '1:12', { lo: 28, v: 0.55 }) },
    { alat: 'taiko', g: -5, gema: -5, nada: ketuk(0, 32, '7.....4.3...', { v: 0.5 }) },
    { alat: 'landasan', g: -11, pan: 0.45, gema: -2, nada: besar(ketuk(0, 32, '......6..4..  .........5..', { v: 0.6 })) },
    { alat: 'rantai', g: -11, pan: -0.5, gema: -3, nada: [2, 7, 13, 18, 23, 29].map((b, i) => ({ t: b * 12 + 3 + (i % 3) * 3, d: 1, m: 0, v: 0.6 })) },
    { alat: 'gong', g: -12, gema: -4, nada: [satu(0, -8, 0.5), satu(12, -8, 0.55), satu(20, -8, 0.5)] },
    { alat: 'bara', g: -17, gema: -20, nada: [0, 1, 2, 3].map(i => ({ t: i * 96, d: 98, m: 0, v: 0.6 })) },
  ], b: [
    { alat: 'taiko', g: 0, gema: -8, nada: ketuk(0, 32, '9.66.69.66.6', { v: 0.82, isi: '9.66.6999777', tiap: 4 }) }, { alat: 'rebana', g: -5, pan: -0.25, gema: -11, nada: ketuk(0, 32, '7.557.7.557.', { v: 0.7 }) },
    { alat: 'landasan', g: -9, pan: 0.35, gema: -8, nada: ketuk(0, 32, '...8.....8..', { v: 0.72 }) }, { alat: 'landasan', g: -14, pan: -0.35, gema: -8, nada: ketuk(0, 32, '..5..5..5..5', { v: 0.6, m: 6 }) },
    { alat: 'seloPendek', g: -1, pan: 0.22, gema: -12, nada: ost(ak(0, 32), '1 1 + 1 1 3 1 1 + 1 5 3', { lo: 40, v: 0.7, tangga: T, aksen: [0, 3, 6, 9] }) },
    { alat: 'trombon', g: -1, pan: 0.18, gema: -9, nada: besar(ost(ak(0, 12), '1:4 1:2 1:2 +:1 1:3', { lo: 40, v: 0.72, tangga: T }), pad(ak(12, 20), { n: 3, lo: 43, hi: 62, v: 0.72, pisah: 1 }), ost(ak(20, 32), '1:4 1:2 1:2 +:1 1:3', { lo: 40, v: 0.76, tangga: T })) },
    { alat: 'horn', g: 0, pan: -0.2, gema: -7, nada: besar(m(4, 0.7, A, { oktaf: -1 }), m(12, 0.72, 'a3:8 c4:4 | b3:3 a3:3 e4:6 | d4:8 b3:4 | g3:3 a3:3 b3:6 | c4:8 a3:4 | f3:3 g3:3 a3:6 | g#3:6 b3:6 | e4:12'), m(20, 0.78, A, { oktaf: -1 })) },
    { alat: 'trompet', g: -4, pan: 0.05, gema: -8, nada: m(20, 0.66, A) },
    { alat: 'koorTeriak', g: -4, gema: -5, nada: arp(ak(4, 28), [0, null, null, null, null, 0, null, null, null, 0, null, null], { n: 1, lo: 52, hi: 63, u: 1, v: 0.78, tahan: 1.4 }).flatMap(q => [q, { ...q, m: q.m + 7 }, { ...q, m: q.m + 12 }]) },
    { alat: 'tremolo', g: -7, gema: -9, nada: pad(ak(0, 32), { n: 3, lo: 64, hi: 82, v: 0.52 }) }, { alat: 'koor', g: -6, gema: -5, nada: pad(ak(12, 28), { n: 4, lo: 52, hi: 74, v: 0.6 }) },
    { alat: 'bas', g: -3, gema: -14, nada: ost(ak(0, 32), '1:6 1:6', { lo: 28, v: 0.7 }) }, { alat: 'gong', g: -9, gema: -6, nada: [satu(4, -8, 0.6), satu(20, -8, 0.65)] }, { alat: 'simbal', g: -11, gema: -9, nada: [8, 12, 16, 24].map(b => satu(b, 0, 0.6)) },
  ] };
}

// ---------- Benteng Gerhana: C minor harmonis, 4/4, organ pipa, paduan suara, lonceng; Lord Malrik ----------
function gerhana() {
  const K = kertas({ bar: 4, urut: 'I A B A', bagian: { I: 'Cm | Abm/Cb | Cm | Abm/Cb', A: 'Cm | G7/B | Ab | Gsus4:2 G:2 | Cm | Fm/C! | Db/F | G', B: 'Fm | Fm/Ab! | Cm/G | Cm | Db | Bbm/Db | G7sus4 | G7' } }), { ak, m, pad, arp, ost, ketuk, satu } = K, T = [0, 2, 3, 5, 7, 8, 11];
  const A = 'c4:3 g4 | f4 g4 b4:2 | ab4:3 eb4 | g4:4 | c4:3 g4 | f4 g4 c5:2 | db5:3 ab4 | g4:4', B = 'c5:3 ab4 | f4 g4 ab4:2 | g4:3 eb4 | c4:4 | f4:3 ab4 | bb4:2 db5:2 | c5:4 | b4:4', KL = [2, 0, 2, 1, 2, 0, 2, 1];
  return { K, bpm: 84, tpd: 60 / 84, ruang: { lama: 4.6, gelap: 0.5, jeda: 0.035, awal: 0.4, benih: 23 }, lufs: -20, a: [
    { alat: 'organ', g: -4, gema: -7, nada: besar(pad(ak(0, 12), { n: 4, lo: 48, hi: 70, v: 0.44 }), pad(ak(12, 28), { n: 4, lo: 48, hi: 72, v: 0.5 })) },
    { alat: 'koor', g: 1, pan: -0.05, gema: -5, nada: besar(m(4, 0.52, A), m(20, 0.62, A)) },
    { alat: 'selo', g: -1, pan: 0.25, gema: -9, legato: 1, nada: besar(m(4, 0.5, A, { oktaf: -1 }), m(12, 0.5, 'f3:4 | ab3:4 | g3:4 | eb3:4 | db3:4 | f3:4 | f3:4 | d3:4'), m(20, 0.55, 'c3:2 eb3:2 | d3:2 b2:2 | c3:2 ab2:2 | g2:2 b2:2 | eb3:2 c3:2 | f3:2 ab3:2 | f3:2 db3:2 | b2:2 d3:2')) },
    { alat: 'horn', g: 0, pan: -0.22, gema: -6, nada: besar(m(12, 0.58, B), m(20, 0.52, 'eb4:4 | d4:2 f4:2 | eb4:3 c4 | c4:2 b3:2 | eb4:4 | c4:2 f4:2 | f4:3 db4 | b3:2 d4:2')) },
    { alat: 'koorLembut', g: -6, gema: -4, nada: besar(pad(ak(0, 4), { n: 4, lo: 48, hi: 71, v: 0.5 }), pad(ak(12, 20), { n: 4, lo: 52, hi: 75, v: 0.46 })) },
    { alat: 'lonceng', g: -1, pan: 0.3, gema: -4, nada: besar([[0, 'c4'], [2, 'c4'], [4, 'c4'], [8, 'c4'], [12, 'f3'], [16, 'c4'], [20, 'c4'], [24, 'c4']].map(([b, n]) => m(b, 0.5, n + ':4')[0])) },
    { alat: 'tremolo', g: -11, pan: -0.3, gema: -7, nada: besar(m(0, 0.36, 'c6:4 | cb6:4 | c6:4 | cb6:4'), pad(ak(12, 28), { n: 2, lo: 72, hi: 86, v: 0.36 })) },
    { alat: 'bas', g: -2, gema: -12, nada: ost(ak(0, 28), '1:4', { lo: 29, v: 0.55 }) }, { alat: 'organ', g: -6, gema: -10, nada: ost(ak(0, 28), '1:4', { lo: 35, v: 0.5 }) },
    { alat: 'timpani', g: -9, gema: -6, nada: besar([3, 11, 19, 27].flatMap(b => Array.from({ length: 16 }, (_, i) => ({ t: b * 4 + i * 0.25, d: 0.25, m: 43, v: 0.12 + i * 0.022 }))), [4, 12, 20].map(b => satu(b, 48, 0.5))) },
    { alat: 'gong', g: -12, gema: -5, nada: [satu(0, -14, 0.5), satu(20, -14, 0.5)] }, { alat: 'angin', g: -21, gema: -10, nada: [0, 1, 2, 3].map(i => ({ t: i * 28, d: 31, m: 0, v: 0.6 })) },
  ], b: [
    { alat: 'taiko', g: 0, gema: -9, nada: ketuk(0, 28, '9...96..9...9.6.', { u: 0.25, v: 0.84, isi: '9..99..99.999999', tiap: 4 }) }, { alat: 'senar', g: -5, pan: -0.08, gema: -10, nada: ketuk(0, 28, '..8...8.2.8...82', { u: 0.25, v: 0.74, isi: '..8...8.55667788', tiap: 4 }) },
    { alat: 'timpani', g: -4, gema: -8, nada: ost(ak(0, 28), '1 1:.5 5:.5', { lo: 38, v: 0.7 }) },
    { alat: 'seloPendek', g: 0, pan: 0.24, gema: -12, nada: ost(ak(0, 28), '1 1 8 1 5 1 + 1', { lo: 36, u: 0.25, v: 0.72, tangga: T, aksen: [0, 2, 4] }) },
    { alat: 'biolaPendek', g: -4, pan: -0.3, gema: -11, nada: arp(ak(0, 28), [2, 1, 0, 1, 2, 1, 2, 0], { n: 3, lo: 67, hi: 84, u: 0.25, v: 0.58, aksen: [4, 8, 12] }) },
    { alat: 'organ', g: -1, pan: 0.05, gema: -8, nada: besar(arp(ak(4, 12), KL, { n: 3, lo: 60, hi: 79, u: 0.25, v: 0.6, aksen: [4, 8, 12] }), pad(ak(12, 20), { n: 4, lo: 52, hi: 74, v: 0.62 }), arp(ak(20, 28), KL, { n: 3, lo: 60, hi: 79, u: 0.25, v: 0.64, aksen: [4, 8, 12] })) },
    { alat: 'trombon', g: 0, pan: 0.2, gema: -8, nada: besar(pad(ak(0, 4), { n: 3, lo: 43, hi: 60, v: 0.74, pisah: 1 }), m(4, 0.74, A, { oktaf: -1 }), pad(ak(12, 20), { n: 3, lo: 43, hi: 62, v: 0.7, pisah: 1 }), m(20, 0.82, A, { oktaf: -1 })) },
    { alat: 'horn', g: 1, pan: -0.22, gema: -7, nada: besar(m(4, 0.74, A), m(12, 0.78, B), m(20, 0.76, 'eb4:4 | d4:2 f4:2 | eb4:3 c4 | c4:2 b3:2 | eb4:4 | c4:2 f4:2 | f4:3 db4 | b3:2 d4:2')) },
    { alat: 'trompet', g: 1, pan: 0.06, gema: -8, nada: besar(m(20, 0.76, A), m(0, 0.7, "r:2 g4:.5' r:.5 g4:.5' r:.5 | r:2 ab4:.5' r:.5 ab4:.5' r:.5 | r:2 g4:.5' r:.5 c5:.5' r:.5 | r:2 ab4:.5' r:.5 cb5:.5' r:.5")) },
    { alat: 'koor', g: 0, gema: -5, nada: besar(pad(ak(4, 12), { n: 4, lo: 55, hi: 77, v: 0.62 }), m(12, 0.74, B), pad(ak(12, 20), { n: 3, lo: 53, hi: 70, v: 0.6 }), pad(ak(20, 28), { n: 4, lo: 55, hi: 79, v: 0.72 })) },
    { alat: 'koorTeriak', g: -3, gema: -6, nada: besar(...[[0, 0], [0, 1.5], [0, 2.5]].map(([, x]) => pad(ak(0, 12), { n: 4, lo: 51, hi: 72, v: 0.78, pisah: 1 }).filter(q => q.t % 4 === 0).map(q => ({ ...q, t: q.t + x, d: 0.45 }))), ...[0, 1.5, 2.5].map(x => pad(ak(20, 28), { n: 4, lo: 51, hi: 72, v: 0.8, pisah: 1 }).filter(q => q.t % 4 === 0).map(q => ({ ...q, t: q.t + x, d: 0.45 })))) },
    { alat: 'bas', g: -2, gema: -14, nada: ost(ak(0, 28), '1:.5 1:.5 1:.5 1:.5', { lo: 29, v: 0.7 }) }, { alat: 'lonceng', g: -6, pan: 0.3, gema: -5, nada: [0, 4, 12, 20].map(b => satu(b, b === 12 ? 53 : 60, 0.7, 4)) },
    { alat: 'simbal', g: -8, gema: -8, nada: [0, 4, 8, 12, 16, 20, 24].map(b => satu(b, 0, 0.62)) }, { alat: 'desir', g: -9, gema: -9, nada: [2, 18].map(b => ({ t: b * 4, d: 8, m: 0, v: 0.6 })) },
  ] };
}

// ---------- Arena Duel: A mixolydian, 4/4, tiup logam, genderang barisan, sorak penonton ----------
function duel() {
  const K = kertas({ bar: 4, urut: 'I A P B A O', bagian: { I: 'A | A | G/A | A', A: 'A | G | D/F# | Esus4:2 E:2 | A | F | G | A', P: 'A | G | D/F# | E | F | G | Asus4 | A', B: 'F#m | D | A/C# | E | F#m | D | Bm7 | E7sus4:2 E:2', O: 'A | G/A | A | G/A' } }), { ak, m, pad, arp, ost, ketuk, satu } = K;
  const A = "a4:1.5' a4:.5 e5:2 | d5:1.5 e5:.5 g5:2 | f#5:1.5 e5:.5 d5 c#5 | e5:4 | a4:1.5' a4:.5 e5:2 | f5:1.5 e5:.5 c5:2 | d5 g5 b5:2 | a5:4", P = "a4:1.5' a4:.5 e5:2 | d5:1.5 e5:.5 g5:2 | f#5:1.5 g5:.5 a5:2 | g#5:4 | a5:1.5 g5:.5 f5:2 | g5:1.5 f5:.5 d5:2 | e5:3 d5 | c#5:4", B = 'c#5:3 f#5 | a5:2 f#5 d5 | e5:3 c#5 | b4:4 | c#5:3 f#5 | a5:2 b5 a5 | f#5:3 d5 | e5:4', O = [0, 2, 1, 2, 3, 2, 1, 2];
  return { K, bpm: 126, tpd: 60 / 126, ruang: { lama: 1.7, gelap: 0.4, jeda: 0.05, awal: 1, benih: 29 }, lufs: -20, a: [
    { alat: 'biolaPendek', g: 0, pan: -0.3, gema: -11, nada: arp(ak(0, 40), O, { n: 4, lo: 60, hi: 79, u: 0.5, v: 0.52, aksen: [3, 6] }) }, { alat: 'seloPendek', g: -1, pan: 0.26, gema: -12, nada: ost(ak(0, 40), '1 . 1 5 1 . 1 5', { lo: 40, u: 0.5, v: 0.6 }) },
    { alat: 'horn', g: 1, pan: -0.18, gema: -7, nada: besar(m(4, 0.54, A, { oktaf: -1 }), m(12, 0.56, P, { oktaf: -1 }), m(28, 0.58, A, { oktaf: -1 })) },
    { alat: 'biola', g: 0, pan: -0.28, gema: -9, nada: m(20, 0.6, B) }, { alat: 'selo', g: -2, pan: 0.28, gema: -10, nada: m(20, 0.5, 'a3:4 | f#3:4 | a3:4 | g#3:4 | a3:4 | f#3:2 a3:2 | d4:4 | d4:2 b3:2') },
    { alat: 'senar', g: -10, pan: 0.05, gema: -10, nada: ketuk(0, 40, '7..45.4.7..45.55', { u: 0.25, v: 0.5, isi: '7..45.4.44556677', tiap: 8 }) }, { alat: 'timpani', g: -7, gema: -8, nada: ost(ak(0, 40), '1:2 . 5', { lo: 40, v: 0.5 }) },
    { alat: 'bas', g: -5, gema: -14, nada: ost(ak(0, 40), '1:2 1:2', { lo: 29, v: 0.5 }) }, { alat: 'biolaPelan', g: -11, gema: -9, nada: pad(ak(4, 36), { n: 3, lo: 57, hi: 76, v: 0.4 }) }, { alat: 'harpa', g: -9, pan: 0.36, gema: -9, nada: arp(ak(20, 28), [0, 1, 2, 3, 4, 3, 2, 1], { n: 4, lo: 57, hi: 80, u: 0.5, v: 0.44, bas: 40 }) },
    { alat: 'trompet', g: -7, pan: 0.2, gema: -3, nada: besar(m(0, 0.5, 'r:4 | r:2 e5:.75 e5:.25 e5 | r:4 | r:2 a5:.75 a5:.25 e5'), m(36, 0.46, 'r:4 | r:2 d5:.75 d5:.25 g5 | r:4 | r:2 d5:.75 d5:.25 b4')) },
    { alat: 'sorak', g: 5, gema: -12, nada: [0, 1, 2, 3].map(i => ({ t: i * 40, d: 43, m: 0, v: 0.6 })) },
  ], b: [
    { alat: 'trompet', g: 2, pan: 0.08, gema: -9, nada: besar(m(4, 0.76, A, { lepas: 0.08 }), m(12, 0.8, P, { lepas: 0.08 }), m(20, 0.5, 'r:4 | r:3 d5:.5 d5:.5 | e5:4 | r:3 b4:.5 b4:.5 | r:4 | r:3 d5:.5 d5:.5 | f#5:2 b4:2 | e5:4'), m(28, 0.86, A, { lepas: 0.08 })) },
    { alat: 'trompet', g: -3, pan: 0.18, gema: -9, nada: besar(m(12, 0.68, "a4:1.5' a4:.5 c#5:2 | b4:1.5 b4:.5 d5:2 | d5:1.5 d5:.5 f#5:2 | e5:4 | f5:1.5 e5:.5 c5:2 | d5:1.5 d5:.5 b4:2 | d5:3 a4 | a4:4", { lepas: 0.08 }), m(28, 0.7, "a4:1.5' a4:.5 c#5:2 | b4:1.5 b4:.5 d5:2 | d5:1.5 c#5:.5 a4 a4 | b4:4 | a4:1.5' a4:.5 c#5:2 | c5:1.5 c5:.5 a4:2 | b4 d5 g5:2 | e5:4", { lepas: 0.08 })) },
    { alat: 'trombon', g: 0, pan: 0.22, gema: -10, nada: besar(pad(ak(0, 4), { n: 3, lo: 45, hi: 62, v: 0.62, pisah: 1 }), pad(ak(4, 20), { n: 3, lo: 45, hi: 64, v: 0.68, pisah: 1 }), pad(ak(20, 40), { n: 3, lo: 45, hi: 64, v: 0.66, pisah: 1 })) },
    { alat: 'horn', g: 0, pan: -0.22, gema: -8, nada: besar(m(4, 0.62, 'c#4:2 e4:2 | d4:2 b3:2 | a3:2 d4:2 | b3:2 g#3:2 | c#4:2 e4:2 | c4:2 f4:2 | d4:2 g4:2 | e4:4'), m(20, 0.7, B, { oktaf: -1 }), m(28, 0.66, 'c#4:2 e4:2 | d4:2 b3:2 | a3:2 d4:2 | b3:2 g#3:2 | c#4:2 e4:2 | c4:2 f4:2 | d4:2 g4:2 | e4:4')) },
    { alat: 'taiko', g: -1, gema: -10, nada: ketuk(0, 40, '9..6..9.9..6..66', { u: 0.25, v: 0.8, isi: '9..6..9.99669999', tiap: 4 }) }, { alat: 'senar', g: -3, pan: -0.06, gema: -11, nada: ketuk(0, 40, '..2.8..2..2.8.22', { u: 0.25, v: 0.76, isi: '..2.8..255667788', tiap: 4 }) },
    { alat: 'tepuk', g: -7, gema: -9, sebar: 0.3, nada: besar(ketuk(0, 4, '.8.8', { v: 0.8 }), ketuk(20, 28, '.8.8', { v: 0.8 }), ketuk(36, 40, '.8.8', { v: 0.8 })) }, { alat: 'timpani', g: -4, gema: -9, nada: ost(ak(0, 40), '1:1.5 1:.5 5 1', { lo: 40, v: 0.7 }) },
    { alat: 'koor', g: -7, gema: -7, nada: besar(pad(ak(20, 40), { n: 4, lo: 57, hi: 78, v: 0.6 })) }, { alat: 'bas', g: -3, gema: -14, nada: ost(ak(0, 40), '1 1 1 1', { lo: 29, v: 0.66 }) },
    { alat: 'simbal', g: -9, gema: -10, nada: [4, 8, 12, 16, 20, 28, 32, 36].map(b => satu(b, 0, 0.6)) }, { alat: 'glokenspil', g: -9, pan: 0.36, gema: -10, nada: m(28, 0.5, A.replaceAll("'", ''), { oktaf: 1 }) },
  ] };
}

// ---------- Common Room: satu ruang, empat asrama ----------
function pyrendor() {
  const K = kertas({ bar: 3, urut: 'A P B P', bagian: { A: 'F | C7/E | Dm | F/C | F | Bb | Am | Gm7:2 C7:1', P: 'F | C7/E | Dm | F/C | Bb | F/A | Gm7:2 C7:1 | F', B: 'Dm | Gm | C7 | Fmaj7 | Bbmaj7 | Gm7 | A7 | Dm:2 C7:1' } }), { ak, m, pad, arp, ost } = K;
  return { K, bpm: 88, tpd: 60 / 88, lambat: [[23, 1.1], [31, 1.14]], ayun: 0.02, ruang: { lama: 1.1, gelap: 0.7, jeda: 0.01, awal: 0.8, benih: 31 }, lufs: -20.5, a: [
    { alat: 'klarinet', g: 1, pan: 0.15, gema: -11, legato: 1, nada: besar(m(0, 0.5, 'f4:2 c5 | bb4 c5 e5 | d5:2 a4 | c5:3 | f4:2 c5 | bb4 c5 f5 | e5:2 c5 | d5:3', { lepas: 0.08 }), m(8, 0.54, 'f4:2 c5 | bb4 c5 e5 | d5:2 a4 | c5:3 | d5:2 f5 | c5:2 a4 | bb4:2 g4 | f4:3', { lepas: 0.08 }), m(24, 0.5, 'f4:2 c5 | bb4 c5 e5 | d5:2 a4 | c5:3 | d5:2 f5 | c5:2 a4 | bb4:2 g4 | f4:3', { lepas: 0.08 })) },
    { alat: 'selo', g: 1, pan: -0.2, gema: -12, legato: 1, nada: besar(m(8, 0.36, 'a3:3 | g3:2 bb3 | f3:3 | a3:2 g3 | f3:3 | f3:2 a3 | g3:2 bb3 | a3:3'), m(16, 0.58, 'a3:2 d4 | bb3:2 d4 | c4 e4 g4 | a4:3 | a4:2 f4 | g4:2 d4 | e4:2 c#4 | d4:2 e4'), m(24, 0.42, 'a3:3 | g3:2 bb3 | f3:3 | a3:2 g3 | f3:3 | f3:2 a3 | g3:2 bb3 | a3:3')) },
    { alat: 'gitar', g: -2, pan: -0.25, gema: -14, nada: arp(ak(0, 32), [0, 2, 3, 4, 3, 2], { n: 4, lo: 53, hi: 72, u: 0.5, v: 0.5, bas: 41, tahan: 1.4 }) }, { alat: 'basPetik', g: -4, pan: 0.05, gema: -18, nada: ost(ak(0, 32), '1:3', { lo: 29, v: 0.56 }) },
    { alat: 'biolaPelan', g: -10, gema: -10, nada: pad(ak(8, 32), { n: 3, lo: 55, hi: 74, v: 0.38 }) }, { alat: 'celesta', g: -9, pan: 0.35, gema: -10, nada: m(24, 0.4, 'r:3 | r:3 | r:3 | r a5:.5 c6:.5 f6 | r:3 | r:3 | r:3 | r a5:.5 c6:.5 f6') },
    { alat: 'bara', g: -9, gema: -22, nada: [0, 1, 2].map(i => ({ t: i * 32, d: 33, m: 0, v: 0.65 })) },
  ] };
}
function vesperyn() {
  const K = kertas({ bar: 4, urut: 'A B O', bagian: { A: 'Dm9 | Am7 | G7/B | Fmaj7 | Dm9 | Am7/C | Bbmaj7 | A7sus4', B: 'Bbmaj7 | C6 | Am7 | Dm9! | Bbmaj7 | Gm9! | A7sus4 | A7', O: 'Dm9 | Am7/C | Bbmaj7 | A7sus4' } }), { ak, m, pad, arp, ost, ketuk, jarang } = K;
  return { K, bpm: 69, tpd: 60 / 69, ayun: 0.02, ruang: { lama: 2.6, gelap: 0.15, jeda: 0.03, awal: 0.4, benih: 37 }, lufs: -21, a: [
    { alat: 'vibrafon', g: 1, pan: 0.1, gema: -7, nada: besar(m(0, 0.52, 'd4:3 a4 | g4 a4 c5:2 | b4:3 f4 | a4:4 | d4:3 a4 | g4 a4 e5:2 | d5:3 c5 | a4:4'), m(16, 0.42, 'r:2 e5 d5 | c5:4 | r:2 d5 f5 | e5:4')) },
    { alat: 'suling', g: 0, pan: -0.15, gema: -7, legato: 1, nada: m(8, 0.46, 'f5:3 d5 | e5 g5 a5:2 | g5:3 e5 | f5:2 e5:2 | d5:3 f5 | a5:2 f5 d5 | e5:3 d5 | c#5:4') },
    { alat: 'harpa', g: -5, pan: -0.32, gema: -8, nada: arp(ak(0, 20), [0, 1, 2, 3, 4, 3, 2, 1], { n: 4, lo: 55, hi: 76, u: 0.5, v: 0.4, bas: 38 }) }, { alat: 'kaca', g: -9, gema: -5, nada: pad(ak(0, 20), { n: 3, lo: 69, hi: 86, v: 0.36 }) },
    { alat: 'koorLembut', g: -10, gema: -5, nada: pad(ak(8, 20), { n: 4, lo: 52, hi: 74, v: 0.42 }) }, { alat: 'biolaPelan', g: -12, gema: -7, eq: [['rendah', 2200, 0.6]], nada: pad(ak(0, 20), { n: 3, lo: 55, hi: 72, v: 0.4 }) },
    { alat: 'basPetik', g: -3, gema: -15, nada: ost(ak(0, 20), '1:3 5', { lo: 29, v: 0.55 }) }, { alat: 'rebana', g: -11, gema: -9, nada: ketuk(4, 20, '5.....3...4.....', { u: 0.25, v: 0.5, m: -20 }) },
    { alat: 'tetes', g: -10, sebar: 0.8, gema: -4, nada: jarang(0, 20, 16, { benih: 41 }) },
  ] };
}
function aetheris() {
  const K = kertas({ bar: 6, urut: 'A P B O', bagian: { A: 'A | B/A! | G#m7 | C#m7 | F#m7 | B/A | Amaj7 | E', P: 'A | B/A! | G#m7 | C#m7 | F#m7 | G#m7 | B | A', B: 'C | C | A | A | F | F | E7sus4 | E', O: 'A | B/A | A | B/A' } }), { ak, m, pad, arp, ost, jarang } = K;
  return { K, bpm: 52, tpd: 60 / 156, lambat: [[15, 1.08], [23, 1.1]], ayun: 0.02, ruang: { lama: 3.4, gelap: 0.2, jeda: 0.03, awal: 0.25, benih: 43 }, lufs: -21, a: [
    { alat: 'kotakMusik', g: 1, pan: 0.12, gema: -8, nada: besar(m(0, 0.54, 'a5:4 e5:2 | f#5:2 e5:2 d#5:2 | b4:4 d#5:2 | e5:6 | a5:4 c#6:2 | b5:2 a5:2 f#5:2 | g#5:4 e5:2 | e5:6'), m(8, 0.54, 'a5:4 e5:2 | f#5:2 e5:2 d#5:2 | b4:4 d#5:2 | e5:6 | a5:4 c#6:2 | b5:4 d#6:2 | f#6:2 d#6:2 b5:2 | a5:6')) },
    { alat: 'celesta', g: -8, pan: 0.36, gema: -7, nada: besar(arp(ak(8, 28), [0, 2, 1, 3, 2, 1], { n: 4, lo: 76, hi: 96, u: 1, v: 0.36 })) }, { alat: 'biola', g: -1, pan: -0.25, gema: -8, nada: m(16, 0.46, 'g5:4 e5:2 | c5:6 | e5:4 c#5:2 | a4:6 | a4:4 c5:2 | f5:6 | e5:4 d5:2 | b4:6') },
    { alat: 'harpa', g: -5, pan: -0.34, gema: -8, nada: arp(ak(0, 28), [0, 1, 2, 3, 4, 3], { n: 4, lo: 57, hi: 79, u: 1, v: 0.42, bas: 40 }) }, { alat: 'kaca', g: -9, gema: -5, nada: pad(ak(0, 28), { n: 2, lo: 76, hi: 90, v: 0.36 }) },
    { alat: 'koorLembut', g: -7, gema: -4, nada: pad(ak(0, 28), { n: 4, lo: 54, hi: 76, v: 0.44 }) }, { alat: 'bas', g: -7, gema: -13, nada: ost(ak(0, 28), '1:6', { lo: 29, v: 0.46 }) }, { alat: 'angin', g: -24, gema: -12, nada: [0, 1, 2].map(i => ({ t: i * 56, d: 60, m: 0, v: 0.5 })) },
    { alat: 'glokenspil', g: -13, sebar: 0.7, gema: -5, nada: jarang(0, 28, 14, { m: [88, 93, 95, 100], benih: 47, u: 1 }).filter(q => { const c = K.AK.find(k => q.t >= k.t && q.t < k.t + k.d); return c.pcs.includes(q.m % 12); }) },
  ] };
}
function alderhart() {
  const K = kertas({ bar: 4, urut: 'A P B O', bagian: { A: 'G | Em7 | C | D | G | Em7 | Am7 | D', P: 'G | Em7 | C | D | C | G/B | Am7:2 D:2 | G', B: 'C | G/B | Am7 | Em | C | G/B | A7 | D7', O: 'G | C/G | G | C/G' } }), { ak, m, pad, arp, ost, ketuk, jarang } = K, A = 'g4 d5 c5:.5 d5:.5 g5 | e5:1.5 d5:.5 b4:2 | g4 e5 d5:.5 e5:.5 g5 | a5:3 r';
  return { K, bpm: 108, tpd: 60 / 108, ayun: 0.01, ruang: { lama: 1.3, gelap: 0.3, jeda: 0.014, awal: 0.7, benih: 53 }, lufs: -20.5, a: [
    { alat: 'seruling', g: 1, pan: 0.15, gema: -10, nada: besar(m(0, 0.54, A + ' | g4 d5 c5:.5 d5:.5 b5 | a5:1.5 g5:.5 e5:2 | c5 e5 g5 e5 | f#5:3 r', { lepas: 0.08 }), m(8, 0.56, A + ' | g5:1.5 e5:.5 c5 e5 | d5:1.5 b4:.5 g4 b4 | c5 a4 f#4 a4 | g4:3 r', { lepas: 0.08 })) },
    { alat: 'klarinet', g: 0, pan: -0.2, gema: -11, legato: 1, nada: besar(m(8, 0.38, 'b3:2 d4:2 | g4:4 | e4:2 g4:2 | f#4:4 | e4:2 g4:2 | g4:2 d4:2 | e4:2 d4:2 | b3:4'), m(16, 0.56, 'e4:1.5 g4:.5 c5:2 | b4:1.5 d5:.5 g4:2 | a4:1.5 c5:.5 e5:2 | b4:4 | c5:1.5 e5:.5 g5:2 | d5:1.5 b4:.5 g4:2 | a4 c#5 e5 g5 | f#5:3 r')) },
    { alat: 'marimba', g: -4, pan: 0.32, gema: -11, nada: arp(ak(0, 28), [0, 2, 3, 1, 2, 3, 1, 2], { n: 4, lo: 57, hi: 76, u: 0.5, v: 0.46, aksen: [3, 6] }) }, { alat: 'pizz', g: -5, pan: -0.3, gema: -12, nada: arp(ak(0, 28), [null, 0, null, 1, null, 0, 2, 1], { n: 3, lo: 62, hi: 79, u: 0.5, v: 0.48 }) },
    { alat: 'gitar', g: -7, pan: -0.15, gema: -14, nada: arp(ak(8, 24), [0, 2, 1, 3], { n: 4, lo: 52, hi: 71, u: 1, v: 0.44, tahan: 1 }) }, { alat: 'basPetik', g: -3, gema: -17, nada: ost(ak(0, 28), '1:1.5 1:.5 5:2', { lo: 31, v: 0.58 }) },
    { alat: 'biolaPelan', g: -12, gema: -10, nada: pad(ak(8, 24), { n: 3, lo: 57, hi: 76, v: 0.36 }) }, { alat: 'balok', g: -12, pan: 0.4, gema: -12, nada: ketuk(4, 24, '..5...53', { u: 0.5, v: 0.6 }) }, { alat: 'kerincing', g: -15, pan: -0.35, gema: -12, nada: ketuk(8, 24, '4.6.4.65', { u: 0.5, v: 0.5 }) },
    { alat: 'glokenspil', g: -11, pan: 0.38, gema: -9, nada: besar(m(12, 0.38, 'r:2 e6 g6 | r:2 d6 g6 | r:4 | r g6 b6 d7'), m(24, 0.36, 'r:2 d6 g6 | r:2 e6 c6 | r:2 b5 d6 | r:2 g6 e6')) },
    { alat: 'tetes', g: -14, sebar: 0.8, gema: -8, nada: jarang(0, 28, 9, { benih: 59 }) }, { alat: 'kicau', g: -11, sebar: 0.9, gema: -8, nada: jarang(0, 28, 9, { benih: 61, u: 0.25 }) },
  ] };
}

// ---------- Penggalan pendek: menang dan kalah ----------
function menang() {
  const K = kertas({ bar: 4, urut: 'A', bagian: { A: 'D | E/D | G:2 A:2 | D | D' } }), { ak, m, pad, arp, ost, satu } = K, A = "d5:1.5' a5:.5 g#5:.5 a5:.5 c#6 | b5:1.5 a5:.5 g#5:.5 a5:.5 b5 | d6:2 c#6:2 | d6:4 | r:4";
  return { K, bpm: 116, tpd: 60 / 116, sekali: 1, ruang: { lama: 2.4, gelap: 0.4 }, lufs: -17, a: [
    { alat: 'trompet', g: 1, pan: 0.1, gema: -9, nada: m(0, 0.78, A) }, { alat: 'biola', g: -1, pan: -0.3, gema: -9, nada: m(0, 0.7, A) }, { alat: 'horn', g: 0, pan: -0.2, gema: -8, nada: m(0, 0.72, 'f#4:2 d4:2 | e4:2 g#4:2 | g4:2 e4:2 | f#4:4 | r:4') }, { alat: 'trombon', g: -2, pan: 0.2, gema: -9, nada: pad(ak(0, 4), { n: 3, lo: 45, hi: 62, v: 0.68, pisah: 1 }) },
    { alat: 'koor', g: -5, gema: -6, nada: pad(ak(0, 4), { n: 4, lo: 57, hi: 78, v: 0.6 }) }, { alat: 'bas', g: -3, nada: ost(ak(0, 4), '1:4', { lo: 29, v: 0.7 }) }, { alat: 'timpani', g: -4, gema: -9, nada: m(0, 0.7, 'd3:2 a2 d3 | d3:2 d3 d3 | a2 a2 a2:.5 a2:.5 a2 | d3:4 | r:4') }, { alat: 'simbal', g: -8, nada: [satu(0, 0, 0.6), satu(3, 0, 0.7)] },
    { alat: 'glokenspil', g: -5, pan: 0.35, gema: -8, nada: m(3, 0.55, 'd6:.5 f#6:.5 a6:.5 d7:.5 a6:.5 d7:1.5 | r:4') }, { alat: 'harpa', g: -5, pan: -0.35, nada: arp(ak(3), [0, 1, 2, 3, 4, 5, 6, 7], { n: 4, lo: 55, hi: 76, u: 0.25, v: 0.5, bas: 38 }).slice(0, 8) },
  ] };
}
function kalah() {
  const K = kertas({ bar: 4, urut: 'A', bagian: { A: 'Dm | Bbm/Db | Dm | Dm' } }), { ak, m, pad, ost, satu } = K;
  return { K, bpm: 72, tpd: 60 / 72, sekali: 1, ruang: { lama: 3, gelap: 0.6 }, lufs: -19, a: [
    { alat: 'selo', g: 1, pan: 0.15, gema: -8, legato: 1, nada: m(0, 0.62, 'd4:1.5 a3:.5 g3 a3 | f3:2 db3:2 | d3:4 | r:4') }, { alat: 'koorLembut', g: -5, gema: -5, nada: pad(ak(0, 3), { n: 4, lo: 50, hi: 70, v: 0.5 }) }, { alat: 'biolaPelan', g: -8, gema: -8, nada: pad(ak(0, 3), { n: 3, lo: 57, hi: 74, v: 0.42 }) },
    { alat: 'bas', g: -3, nada: ost(ak(0, 3), '1:4', { lo: 29, v: 0.55 }) }, { alat: 'lonceng', g: -6, gema: -5, nada: [satu(0, 62, 0.5, 4), satu(2, 50, 0.5, 4)] }, { alat: 'timpani', g: -6, gema: -7, nada: m(0, 0.45, 'd3:4 | r:4 | d3:4 | r:4') },
  ] };
}
export const LAGU = { mansion, aula, hutan, menara, bara, gerhana, duel, pyrendor, vesperyn, aetheris, alderhart, menang, kalah };
