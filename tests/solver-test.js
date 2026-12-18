const path = require('path');
require(path.join(__dirname, '../js/config.js'));
require(path.join(__dirname, '../js/knight-solver.js'));

const KT = globalThis.KT;
const { TOTAL } = KT.CONFIG;

function validate(result, start, closed) {
  const p = result.path;
  if (p.length !== TOTAL) return 'panjang rute bukan 64';
  if (p[0] !== start) return 'rute tidak dimulai dari start';
  if (new Set(p).size !== TOTAL) return 'ada kotak yang dikunjungi dua kali';
  for (let i = 1; i < p.length; i++) {
    if (!KT.areAttacking(p[i - 1], p[i])) return `langkah ${i} bukan gerakan kuda`;
  }
  if (closed && !KT.areAttacking(p[TOTAL - 1], start)) return 'kotak akhir tidak menyerang start';
  return null;
}

let failed = 0;
let worst = { nodes: 0, start: -1, mode: '' };
let totalMs = 0;

for (const closed of [false, true]) {
  const mode = closed ? 'closed' : 'open';
  for (let start = 0; start < TOTAL; start++) {
    const r = KT.solve({ start, closed, backtracking: true });
    totalMs += r.stats.ms;
    const err = r.complete ? validate(r, start, closed) : 'tidak ketemu (aborted=' + r.stats.aborted + ')';
    if (err) {
      failed++;
      console.log(`GAGAL  ${mode} start=${KT.square.name(start)}: ${err}`);
    }
    if (r.stats.nodes > worst.nodes) worst = { nodes: r.stats.nodes, start, mode, ms: r.stats.ms };
  }
}

let greedyOk = 0;
let greedyClosed = 0;
for (let start = 0; start < TOTAL; start++) {
  const g = KT.solve({ start, closed: false, backtracking: false });
  if (g.complete) greedyOk++;
  if (g.closed) greedyClosed++;
}

console.log('--------------------------------------------------');
console.log(`Backtracking : 128 skenario (64 start x open/closed), gagal = ${failed}`);
console.log(
  `Terberat     : ${worst.mode} start=${KT.square.name(worst.start)}, ${worst.nodes} node, ${worst.ms.toFixed(1)} ms`
);
console.log(`Total waktu  : ${totalMs.toFixed(0)} ms`);
console.log(`Warnsdorff murni (open): lengkap dari ${greedyOk}/64 start, kebetulan closed ${greedyClosed}/64`);
process.exit(failed ? 1 : 0);
