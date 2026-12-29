import { boots as akademi } from './baju.ts';
import { botBintang, botKebun, SEPATU } from './busana.ts';
import { botRunebound } from './busana2.ts';
import { boot, BN, buckle, legW, only, type Ctx3 } from './tubuh.ts';

const PERAK = '#8d9598';
export function sepatu(q: Ctx3, id: string) {
  if (SEPATU[id]) { SEPATU[id](q); return; }
  if (id === 'bot_ramping_perak') { if (q.d.fem) botBintang(q); else ramping(q); return; }
  if (q.equip.pakaian === 'starlight_tunic' && q.house === 'alderhart') { botKebun(q); return; }
  if (q.equip.pakaian === 'aetheris_runebound' && q.house === 'aetheris') { botRunebound(q); return; }
  akademi(q, id);
}
/** Sepatu kulit hitam bertali perak (lembar Damien). */
function ramping(q: Ctx3) {
  for (const s of [1, -1]) {
    const { x0, k } = boot(q, s, { top: 636, c: '#2b2c30', c2: '#44464c', slim: 0.94, heel: 3 }), ft = only(s > 0 ? BN.footL : BN.footR);
    q.s.tube([[x0 - 14 * k, 22, 1], [x0 - 12.6 * k, 40, 11], [x0, 49, 17], [x0 + 12.6 * k, 40, 11], [x0 + 14 * k, 22, 1]], 6, () => [3.6, 1.3], { c: '#3a3b41', w: ft, line: 0.7 }, { up: p => [p[0] - x0, 20, p[2] - 4], steps: 14, n: 3 });
    for (const g of [1, -1]) buckle(q, [x0 + g * 14 * k, 33, 8], 3.6, 5, PERAK, ft, [-0.1 * g, 0.75, 0.75], [0.1 * g, 0.75, -0.75]);
    void legW;
  }
}
