import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkBinding, LUMEN_TEMPLATE, normalize, recognize, similarity, TOLERANCE, type Pt } from '../shared/gesture.ts';

const jig = (p: Pt[], amp: number, k = 14): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i < p.length; i++) for (let j = 0; j < k; j++) {
    const t = j / k; out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]);
  }
  out.push(p[p.length - 1]);
  const ph = Math.random() * 6, q = Math.random() * 6;
  const sx = 1 + (Math.random() - 0.5) * 0.25;
  return out.map(([x, y], i) => [(x + Math.sin(i / 5 + ph) * amp) * 180 * sx + 400, (y + Math.sin(i / 6 + q) * amp) * 180 + 200]);
};
const circle: Pt[] = Array.from({ length: 24 }, (_, i) => [0.5 + 0.5 * Math.sin((i / 23) * 6.28), 0.5 - 0.5 * Math.cos((i / 23) * 6.28)]);
export const SHAPES: Record<string, Pt[]> = {
  v: [[0, 0], [0.5, 1], [1, 0]], up: [[0, 1], [0, 0]], right: [[0, 0], [1, 0]], circle,
  z: [[0, 0], [1, 0], [0, 1], [1, 1]], hat: [[0, 1], [0.5, 0], [1, 1]], l: [[0, 0], [0, 1], [1, 1]],
  square: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], bolt: [[0.6, 0], [0, 0.5], [0.8, 0.5], [0.2, 1]],
};

test('goresan tangan yang goyah tetap dikenali sebagai mantra yang benar', () => {
  const tpl = Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, [normalize(s)]]));
  let ok = 0, all = 0, min = 1;
  for (const [k, s] of Object.entries(SHAPES)) for (let i = 0; i < 200; i++) {
    const r = recognize(jig(s, 0.03), tpl)!;
    all++; if (r.spell === k && r.score > TOLERANCE.normal) ok++;
    min = Math.min(min, r.score);
  }
  assert.ok(ok / all > 0.98, `akurasi ${ok}/${all}, skor terendah ${min}`);
});
test('9 bentuk berbeda bisa dipakai bersamaan tanpa bentrok', () => {
  const bound: Record<string, Pt[][]> = {};
  for (const [k, s] of Object.entries(SHAPES)) {
    const smp = [0, 1, 2].map(() => normalize(jig(s, 0.02)));
    assert.deepEqual(checkBinding(smp, bound), { ok: true }, k);
    bound[k] = smp;
  }
});
test('bentuk sama ditolak karena bentrok, sampel tak konsisten ditolak', () => {
  const v = [0, 1, 2].map(() => normalize(jig(SHAPES.v, 0.02)));
  assert.deepEqual(checkBinding(v, { lumen_bolt: LUMEN_TEMPLATE }), { ok: false, reason: 'bentrok', with: 'lumen_bolt' });
  assert.equal(checkBinding([v[0], v[1], normalize(circle)], {}).ok, false);
});
test('arah garis dibedakan, miring sedikit ditoleransi', () => {
  assert.ok(similarity(normalize(SHAPES.up), normalize(SHAPES.right)) < 0.6);
  assert.ok(similarity(normalize([[0, 0], [1, 0.25]]), normalize(SHAPES.right)) > 0.95);
});
