import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXPEDITIONS, MAPS, trial } from './bot.ts';
/** Tiap map diuji di berkas terpisah supaya berjalan paralel. */
export function balance(i: number) {
  for (const n of [1, 4]) test(`${MAPS[EXPEDITIONS[i]].nama}: ${n} pemain bisa menang dalam waktu wajar`, t => {
    const N = 12, r = trial(i, n, N);
    t.diagnostic(`menang ${r.wins}/${N}, rata-rata ${r.avg} detik`);
    for (const { res, ps } of r.runs) if (res?.win) {
      assert.equal(ps[0].p.cleared, i + 1);
      if (i === 3) assert.equal(res.alliance, n === 4);
    }
    assert.ok(r.wins >= N * 0.25, `menang ${r.wins}/${N}, kalah di tahap ${r.lostAt}`);
    assert.ok(r.avg < 300, `rata-rata ${r.avg} detik`);
  });
}
