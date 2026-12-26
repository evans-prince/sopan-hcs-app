const G = await import(process.argv[2] + '/js/csatgen.js');
let bad = 0, n = 0;
for (const t of Object.keys(G.TYPES)) for (const lv of ['basic', 'moderate', 'exam', 'tough']) for (let i = 0; i < 150; i++) {
  const q = G.makeQuestionAt(t, lv); n++;
  const ok = q.opts.length === 4 && new Set(q.opts).size === 4 && q.opts.includes(q.ans) && !/NaN|undefined|Infinity/.test(q.q + q.opts.join() + q.steps.join()) && q.level;
  if (!ok) { bad++; if (bad < 5) console.log('BAD', t, lv, q); }
}
for (const t of Object.keys(G.TYPES)) if (G.hasHard(t)) { const q = G.makeQuestionAt(t, 'tough'); console.log(t.padEnd(9), q.level, '|', q.q.slice(0, 120), '=>', q.ans); }
// independent checks on hard ones
const fails = [];
for (let i = 0; i < 300; i++) { const q = G.makeQuestionAt('ranking', 'tough'); const [N, k, m] = q.q.match(/row of (\d+) students, Asha is (\d+)th.*?Ravi is (\d+)th/).slice(1).map(Number); if (String(N - m + 1 - k - 1) !== q.ans) fails.push(q.q); }
for (let i = 0; i < 300; i++) { const q = G.makeQuestionAt('clock', 'tough'); const hh = +q.q.match(/between (\d+) and/)[1]; const m = 60 * hh / 11; const [w, fr] = q.ans.match(/^(\d+)(?: (\d+)\/11)?/).slice(1); const got = +w + (fr ? +fr / 11 : 0); if (Math.abs(got - m) > 1e-9) fails.push(q.q + ' ' + q.ans); }
for (let i = 0; i < 300; i++) { const q = G.makeQuestionAt('work', 'tough'); const [a, b, k] = q.q.match(/in (\d+) days and B in (\d+) days\. They work together for (\d+) days/).slice(1).map(Number); const rem = 1 - k * (1 / a + 1 / b); const tot = k + rem * b; if (G.num(tot) + ' days' !== q.ans) fails.push(q.q + ' ' + q.ans + ' ' + tot); }
for (let i = 0; i < 300; i++) { const q = G.makeQuestionAt('ratio', 'tough'); const [V, a, b, c, d] = q.q.match(/A (\d+)-litre mixture has milk and water in the ratio (\d+):(\d+)\. .*ratio (\d+):(\d+)/).slice(1).map(Number); const milk = V * a / (a + b), water = V * b / (a + b), w = milk * d / c - water; if (G.num(w) + ' litres' !== q.ans) fails.push(q.q); }
for (let i = 0; i < 300; i++) { const q = G.makeQuestionAt('age', 'tough'); const [S, n, p, qq] = q.q.match(/is (\d+) years\. (\d+) years ago their ages were in the ratio (\d+):(\d+)/).slice(1).map(Number); const A = (S - 2 * n) * p / (p + qq) + n; if (G.num(A) + ' years' !== q.ans) fails.push(q.q); }
console.log('generated', n, 'bad', bad, '| independent failures', fails.length, fails.slice(0, 3));
