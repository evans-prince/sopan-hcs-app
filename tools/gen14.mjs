const G = await import(process.argv[2] + '/js/csatgen.js');
let bad = 0, n = 0;
for (const t of Object.keys(G.TYPES)) {
  for (let i = 0; i < 400; i++) { const q = G.makeQuestion(t); n++;
    const ok = q.opts.length === 4 && new Set(q.opts).size === 4 && q.opts.includes(q.ans) && q.q && q.hint && q.steps.length && !/NaN|undefined|Infinity/.test(q.q + q.opts.join() + q.steps.join());
    if (!ok) { bad++; if (bad < 6) console.log('BAD', t, q); } }
  const q = G.makeQuestion(t); console.log(t.padEnd(9), '|', q.q.slice(0, 110), '=>', q.ans, '|', q.opts.join(' / '));
}
// independent checks of a few answers
const chk = []; for (let i = 0; i < 200; i++) { const q = G.makeQuestion('clock'); const [hh, mm] = q.q.match(/(\d+):(\d+)/).slice(1).map(Number); let a = Math.abs((hh % 12) * 30 + mm * 0.5 - mm * 6); a = Math.min(a, 360 - a); if (G.num(a) + '°' !== q.ans) chk.push(q.q + ' ' + q.ans + ' vs ' + a); }
for (let i = 0; i < 200; i++) { const q = G.makeQuestion('work'); const [a, b] = q.q.match(/in (\d+) days and B in (\d+)/).slice(1).map(Number); if (G.num(1 / (1 / a + 1 / b)) + ' days' !== q.ans) chk.push(q.q); }
for (let i = 0; i < 200; i++) { const q = G.makeQuestion('ranking'); const [l, r] = q.q.match(/(\d+)th from the left and (\d+)th/).slice(1).map(Number); if (String(l + r - 1) !== q.ans) chk.push(q.q); }
console.log('generated', n, 'bad', bad, '| independent check failures', chk.length, chk.slice(0, 3));
