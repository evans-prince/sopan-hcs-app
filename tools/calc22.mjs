// Checks the calculator against known answers, and every trick's example and practice maker. Run: node calc22.mjs <app folder>
const { evaluate: e, TRICKS, FRACTIONS } = await import(process.argv[2] + '/js/calc.js'); let bad = 0; const ok = (n, c) => { if (!c) { bad++; console.log('FAIL', n); } };
const T = { '2+3×4': 14, '(2+3)×4': 20, '2^3^2': 512, '-3²': -9, '(-3)²': 9, '200+10%': 220, '200-10%': 180, '200×10%': 20, '50%': 0.5, '√(144)': 12, '√144+1': 13, '∛(27)': 3, '5!': 120, 'sin(30)': 0.5, 'cos(60)': 0.5, 'tan(45)': 1, 'log(1000)': 3, 'ln(e)': 1, '2π': 6.28318530718, '2(3+4)': 14, '0.1+0.2': 0.3, '1,00,000÷4': 25000, '7-−2': 9, '10÷4×2': 5, '2^-1': 0.5, '3²+4²': 25, 'sqrt(2)^2': 2, '100-20%-10': 70, '(1+2': 3 };
for (const [q, a] of Object.entries(T)) { let v; try { v = e(q); } catch (x) { v = x.message; } ok(`${q} = ${v}, wanted ${a}`, Math.abs(v - a) < 1e-9); }
for (const q of ['', '5÷0', '√(-1)', '2+', 'alert(1)', 'constructor', '2..3', '(-1)!', 'tan(90)', ')', '5 5']) { let t = false; try { e(q); } catch { t = true; } ok('should refuse: ' + q, t); }
const last = { x5: 340, x25: 900, x11: 627, x99: 4653, sq5: 4225, sq50: 2209, n100: 9118, ten: 2021, diff: 2600, swap: 4, pc: 72, succ: 8, root: 58, cube: 26, unit: 3, nsum: 820, speed: 20, avg: 48 };
for (const k of TRICKS) { if (last[k.id] != null) ok('example ' + k.id, k.ex.at(-1).replace(/,/g, '').includes(String(last[k.id]))); for (let i = 0; i < 500; i++) { const [q, a] = k.gen(); ok(k.id + ' number: ' + q, Number.isFinite(a));
  if (/^[\d√∛²×−,^ ]+$/.test(q) || /% of/.test(q)) { const v = e(q.replace(/% of/, '% ×').replace(/^√([\d,]+)$/, '√($1)').replace(/^∛([\d,]+)$/, '∛($1)')); ok(`${q}: ${a} vs ${v}`, Math.abs(v - a) < 1e-6); } } }
// the root and cube-root rules really give the answer
for (let n = 10; n < 100; n++) { const s = n * n, f = Math.floor(s / 100), t = Math.floor(Math.sqrt(f)), c = { 1: [1, 9], 4: [2, 8], 9: [3, 7], 6: [4, 6], 5: [5, 5], 0: [0, 0] }[s % 10]; ok('root rule ' + n, t * 10 + (f >= t * (t + 1) ? c[1] : c[0]) === n); const q = n ** 3, u = { 2: 8, 8: 2, 3: 7, 7: 3 }[q % 10] ?? q % 10; ok('cube rule ' + n, Math.floor(Math.cbrt(Math.floor(q / 1000)) + 1e-9) * 10 + u === n); }
for (const [f, p] of FRACTIONS) { const [a, b] = f.split('/'); ok(f, Math.abs(a / b * 100 - p) < 1e-9); }
console.log('FAILED', bad); process.exit(0);
