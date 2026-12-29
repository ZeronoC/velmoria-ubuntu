import { trial } from './bot.ts';
const i = Number(process.argv[2]);
for (const n of [1, 2, 4]) { const r = trial(i, n, 12); console.log(`T${i + 1} x${n}: ${r.wins}/12 avg ${r.avg}s kalah@${r.lostAt}`); }
