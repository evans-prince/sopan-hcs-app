// CSAT question generators (update 14). Every question is built from random numbers and its answer is computed
// in code, so there is no limit on questions and the answer is always right. Wrong options are common mistakes or
// nearby values. Each question has a hint, a worked solution, and the type's method card (shown when stuck or wrong).

const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const lcm = (a, b) => a / gcd(a, b) * b;
export const num = x => { const r = Math.round(x * 100) / 100; return Number.isInteger(r) ? r.toLocaleString('en-IN') : r.toLocaleString('en-IN', { maximumFractionDigits: 2 }); };
const rs = x => '₹' + num(x);

// Build the four options: the answer plus mistakes, padded with nearby values, all different.
function options(ans, wrongs, fmt = num, near = v => [v * 1.1, v * 0.9, v + 1, v - 1, v * 1.2, v * 0.8]) {
  const A = fmt(ans), seen = new Set([A]), out = [A];
  for (const w of [...wrongs, ...near(ans)]) { if (out.length === 4) break; if (typeof w === 'number' && (!isFinite(w) || (ans >= 0 && w < 0))) continue; const s = fmt(w); if (!seen.has(s)) { seen.add(s); out.push(s); } }
  return { opts: shuffle(out), ans: A };
}
const Q = (type, q, o, hint, steps, extra = {}) => ({ type, q, ...o, hint, steps, ...extra });

export const TYPES = {
  percent: { label: 'Percentages', topic: 'csat-num', target: 45,
    method: ['p% of N = N × p ÷ 100.', 'x as a percent of y = x ÷ y × 100.', 'Up a% then down b%: net change = a − b − ab/100 (%).', 'Handy fractions: 12.5% = 1/8, 25% = 1/4, 33⅓% = 1/3, 37.5% = 3/8, 62.5% = 5/8.'],
    gen() {
      const v = R(1, 3);
      if (v === 1) { const p = pick([5, 10, 12.5, 15, 20, 25, 30, 35, 40, 45, 60, 75]); const N = R(4, 60) * 40; const a = N * p / 100;
        return Q('percent', `What is ${p}% of ${num(N)}?`, options(a, [N * p / 10, N / p, a * 2]), 'Turn the percent into a fraction or decimal first.', [`${p}% = ${p}/100`, `${num(N)} × ${p} ÷ 100 = ${num(a)}`]); }
      if (v === 2) { const y = R(4, 40) * 25, p = pick([4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 88, 96]); const x = y * p / 100;
        return Q('percent', `${num(x)} is what percent of ${num(y)}?`, options(p, [y / x, 100 - p, p / 2], v2 => num(v2) + '%', v2 => [v2 + 4, v2 - 4, v2 + 8, v2 * 1.25]), 'Divide the part by the whole, then multiply by 100.', [`${num(x)} ÷ ${num(y)} = ${num(x / y)}`, `${num(x / y)} × 100 = ${num(p)}%`]); }
      const a = pick([10, 20, 25, 30, 40, 50]), b = pick([10, 20, 25, 30, 40, 50]); const net = a - b - a * b / 100;
      return Q('percent', `A price goes up by ${a}% and then down by ${b}%. What is the overall change?`, options(net, [a - b, -(a * b / 100), a + b], v2 => (v2 >= 0 ? (v2 === 0 ? 'No change (0%)' : num(v2) + '% increase') : num(-v2) + '% decrease'), v2 => [v2 + 2, v2 - 2, -v2, v2 + 5]),
        'Take the price as 100 and apply each change one after the other.', [`Start at 100.`, `Up ${a}%: 100 → ${num(100 + a)}`, `Down ${b}% of ${num(100 + a)} = ${num((100 + a) * b / 100)}: ${num(100 + a)} → ${num((100 + a) * (1 - b / 100))}`, `Change from 100: ${num(net)}%`]);
    } },
  ratio: { label: 'Ratio and proportion', topic: 'csat-num', target: 50,
    method: ['To split T in the ratio a:b, A gets T × a ÷ (a + b).', 'To join a:b and b:c, make the b terms equal (multiply each ratio), then read a:b:c.', 'If a:b = c:d then ad = bc.'],
    gen() {
      if (Math.random() < .5) { const a = R(1, 9), b = R(1, 9); if (a === b) return this.gen(); const k = R(2, 30) * 10, T = (a + b) * k;
        return Q('ratio', `₹${num(T)} is shared between A and B in the ratio ${a}:${b}. How much does A get?`, options(a * k, [b * k, T / a, T * a / b], rs), 'Add the parts of the ratio to find one share.', [`Total parts = ${a} + ${b} = ${a + b}`, `One part = ${num(T)} ÷ ${a + b} = ${num(k)}`, `A = ${a} × ${num(k)} = ₹${num(a * k)}`]); }
      let a = R(1, 7), b = R(2, 7), c = R(2, 7), d = R(1, 7); if (gcd(a, b) > 1 || gcd(c, d) > 1) return this.gen();
      const m = lcm(b, c), A = a * m / b, B = m, C = d * m / c, g = gcd(gcd(A, B), C);
      const ans = `${A / g}:${B / g}:${C / g}`, wr = [`${a}:${b}:${d}`, `${a}:${b * c}:${d}`, `${a * c}:${b * c}:${b * d + 1}`, `${A / g + 1}:${B / g}:${C / g}`, `${C / g}:${B / g}:${A / g}`];
      const opts = shuffle([ans, ...[...new Set(wr.filter(x => x !== ans))].slice(0, 3)]);
      return Q('ratio', `If A:B = ${a}:${b} and B:C = ${c}:${d}, what is A:B:C?`, { opts, ans }, 'Make the B terms equal in both ratios.', [`LCM of the B terms ${b} and ${c} is ${m}`, `A:B = ${a}:${b} = ${A}:${m}`, `B:C = ${c}:${d} = ${m}:${C}`, `A:B:C = ${A}:${m}:${C}` + (g > 1 ? ` = ${ans}` : '')]);
    } },
  average: { label: 'Averages', topic: 'csat-num', target: 50,
    method: ['Average = sum ÷ count, so sum = average × count.', 'When a value is added or removed, work with the sums, not the averages.', 'A new value shifts the average by (new value − old average) ÷ new count.'],
    gen() {
      const n = R(4, 12), avg = R(20, 80), x = avg + R(-15, 30); const newAvg = (avg * n + x) / (n + 1);
      if (!Number.isInteger(newAvg * 4)) return this.gen();
      return Q('average', `The average of ${n} numbers is ${avg}. When one more number, ${num(x)}, is added, what is the new average?`, options(newAvg, [(avg + x) / 2, avg + (x - avg) / n, (avg * n + x) / n]), 'Find the old total first.', [`Old total = ${avg} × ${n} = ${avg * n}`, `New total = ${avg * n} + ${num(x)} = ${num(avg * n + x)}`, `New average = ${num(avg * n + x)} ÷ ${n + 1} = ${num(newAvg)}`]);
    } },
  profit: { label: 'Profit and loss', topic: 'csat-num', target: 60,
    method: ['Profit % = profit ÷ cost price × 100.', 'SP = CP × (100 + profit%) ÷ 100; with loss use (100 − loss%).', 'Discount is on the marked price: SP = MP × (100 − discount%) ÷ 100.'],
    gen() {
      if (Math.random() < .5) { const cp = R(2, 60) * 50, p = pick([5, 10, 12, 15, 20, 25, 30, 40]), loss = Math.random() < .3; const sp = cp * (100 + (loss ? -p : p)) / 100;
        return Q('profit', `An item costs ₹${num(cp)}. It is sold at a ${p}% ${loss ? 'loss' : 'profit'}. What is the selling price?`, options(sp, [cp * (100 + (loss ? p : -p)) / 100, cp + p, cp * p / 100], rs), 'Profit and loss percent are always on the cost price.', [`${p}% of ₹${num(cp)} = ₹${num(cp * p / 100)}`, `SP = ${num(cp)} ${loss ? '−' : '+'} ${num(cp * p / 100)} = ₹${num(sp)}`]); }
      const cp = R(4, 40) * 100, d = pick([10, 20, 25]), p = pick([8, 10, 12, 20]); const sp = cp * (100 + p) / 100, mp = sp * 100 / (100 - d);
      if (!Number.isInteger(mp)) return this.gen();
      return Q('profit', `A shopkeeper wants a ${p}% profit on an item that cost ₹${num(cp)}, after giving a ${d}% discount. What marked price should he put?`, options(mp, [cp * (100 + p + d) / 100, sp * (100 + d) / 100, sp], rs), 'Find the selling price first, then undo the discount.', [`SP = ${num(cp)} × ${100 + p}/100 = ₹${num(sp)}`, `SP is ${100 - d}% of MP, so MP = ${num(sp)} × 100/${100 - d} = ₹${num(mp)}`]);
    } },
  tsd: { label: 'Time, speed and distance', topic: 'csat-num', target: 60,
    method: ['Distance = speed × time.', 'km/h to m/s: × 5/18. m/s to km/h: × 18/5.', 'Same distance at speeds x and y: average speed = 2xy ÷ (x + y), not (x + y) ÷ 2.', 'A train passing a pole covers its own length; passing a platform covers train + platform.'],
    gen() {
      const v = R(1, 3);
      if (v === 1) { const pairs = [[40, 60], [30, 60], [20, 30], [60, 90], [45, 90], [36, 45], [30, 45], [40, 80], [48, 72]]; const [x, y] = pick(pairs); const a = 2 * x * y / (x + y);
        return Q('tsd', `A car goes from P to Q at ${x} km/h and comes back at ${y} km/h. What is its average speed for the whole trip?`, options(a, [(x + y) / 2, x * y / (x + y), y - x], s => num(s) + ' km/h', s => [s + 2, s - 3, s + 5]), 'The car spends more time at the slower speed, so it is not the simple average.', [`Average speed = 2xy ÷ (x + y)`, `= 2 × ${x} × ${y} ÷ ${x + y} = ${num(a)} km/h`]); }
      if (v === 2) { const s = pick([36, 54, 72, 90, 108, 126, 144]), L = R(6, 40) * 10, t = L / (s * 5 / 18); if (!Number.isInteger(t * 2)) return this.gen();
        return Q('tsd', `A train ${L} m long runs at ${s} km/h. How long does it take to pass a pole?`, options(t, [L / s, L * 18 / 5 / s * 2, t * 2], x => num(x) + ' s', x => [x + 2, x - 2, x + 4]), 'Change km/h to m/s first.', [`${s} km/h × 5/18 = ${num(s * 5 / 18)} m/s`, `Time = ${L} ÷ ${num(s * 5 / 18)} = ${num(t)} s`]); }
      const sp = R(3, 15) * 5, hrs = pick([1.5, 2, 2.5, 3, 4, 0.75]), d = sp * hrs;
      return Q('tsd', `A bus travels ${num(d)} km in ${hrs >= 1 ? num(hrs) + ' hours' : num(hrs * 60) + ' minutes'}. What is its speed?`, options(sp, [d * hrs, d / (hrs * 60), sp * 1.5], x => num(x) + ' km/h'), 'Speed = distance ÷ time, with time in hours.', [`Time = ${num(hrs)} h`, `Speed = ${num(d)} ÷ ${num(hrs)} = ${num(sp)} km/h`]);
    } },
  work: { label: 'Time and work', topic: 'csat-num', target: 60,
    method: ['If A finishes in a days, A does 1/a of the work each day.', 'Together: 1/a + 1/b per day, so time = ab ÷ (a + b).', 'Shortcut: take total work as the LCM of the days, then work in whole units.'],
    gen() {
      const [a, b] = pick([[12, 24], [10, 15], [20, 30], [6, 12], [18, 36], [15, 30], [12, 36], [24, 40], [30, 20], [10, 40], [9, 18], [20, 60], [14, 21], [16, 48]]); const t = a * b / (a + b), W = lcm(a, b);
      return Q('work', `A can finish a job in ${a} days and B in ${b} days. Working together, how many days will they take?`, options(t, [(a + b) / 2, Math.abs(a - b), a + b], x => num(x) + ' days', x => [x + 1, x - 1, x + 2, x * 1.5]), 'Find how much of the job each does in one day.', [`Take the job as ${W} units (LCM of ${a} and ${b}).`, `A does ${W / a} units a day, B does ${W / b}.`, `Together ${W / a + W / b} units a day, so ${W} ÷ ${W / a + W / b} = ${num(t)} days`]);
    } },
  interest: { label: 'Simple and compound interest', topic: 'csat-num', target: 60,
    method: ['Simple interest = P × R × T ÷ 100.', 'Amount with compound interest = P × (1 + R/100)^T.', 'For 2 years, CI − SI = P × (R/100)².'],
    gen() {
      const v = R(1, 3), P = R(2, 50) * 1000, r = pick([4, 5, 6, 8, 10, 12, 15]), t = R(2, 5);
      if (v === 1) { const si = P * r * t / 100; return Q('interest', `What is the simple interest on ₹${num(P)} at ${r}% a year for ${t} years?`, options(si, [P * r / 100, P + si, P * Math.pow(1 + r / 100, t) - P], rs), 'Use P × R × T ÷ 100.', [`SI = ${num(P)} × ${r} × ${t} ÷ 100 = ₹${num(si)}`]); }
      const r2 = pick([5, 10, 20]);
      if (v === 2) { const ci = P * Math.pow(1 + r2 / 100, 2) - P; return Q('interest', `What is the compound interest on ₹${num(P)} at ${r2}% a year for 2 years, compounded yearly?`, options(ci, [P * r2 * 2 / 100, ci + P, P * r2 / 100], rs), 'Find the interest year by year; year 2 earns interest on year 1 interest too.', [`Year 1: ${r2}% of ${num(P)} = ₹${num(P * r2 / 100)}`, `Year 2: ${r2}% of ${num(P * (1 + r2 / 100))} = ₹${num(P * (1 + r2 / 100) * r2 / 100)}`, `CI = ₹${num(ci)}`]); }
      const diff = P * (r2 / 100) ** 2; return Q('interest', `On ₹${num(P)} at ${r2}% a year for 2 years, what is the difference between compound interest and simple interest?`, options(diff, [P * r2 / 100, diff * 2, P * r2 * 2 / 100], rs), 'The difference is the interest on the first year\'s interest.', [`CI − SI = P × (R/100)²`, `= ${num(P)} × (${r2}/100)² = ₹${num(diff)}`]);
    } },
  lcmhcf: { label: 'LCM and HCF', topic: 'csat-num', target: 50,
    method: ['Things that repeat together again after the LCM of their intervals.', 'The largest equal size that divides several amounts is their HCF.', 'For two numbers, LCM × HCF = product of the numbers.'],
    gen() {
      if (Math.random() < .5) { const s = shuffle([4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24]).slice(0, 3); const L = s.reduce(lcm);
        if (L > 360) return this.gen();
        return Q('lcmhcf', `Three bells ring every ${s[0]}, ${s[1]} and ${s[2]} minutes. They ring together now. After how many minutes will they next ring together?`, options(L, [s[0] * s[1] * s[2], L / 2, s[0] + s[1] + s[2]], x => num(x) + ' minutes'), 'Find the LCM of the three intervals.', [`LCM of ${s.join(', ')} = ${L}`, `They ring together again after ${L} minutes.`]); }
      const g = pick([6, 8, 9, 12, 15, 16, 18, 24, 25]), a = g * R(3, 12), b = g * R(3, 12); if (gcd(a, b) !== g) return this.gen();
      return Q('lcmhcf', `Two ropes are ${a} m and ${b} m long. They are cut into pieces of equal length with nothing left over. What is the longest each piece can be?`, options(g, [lcm(a, b), g / 2, g * 2, Math.abs(a - b)], x => num(x) + ' m'), 'The piece must divide both lengths exactly.', [`HCF of ${a} and ${b} = ${g}`, `Longest piece = ${g} m`]);
    } },
  di: { label: 'Data interpretation (tables)', topic: 'csat-di', target: 75,
    method: ['Percent change = (new − old) ÷ old × 100.', 'Average over years = total ÷ number of years.', 'Ratio questions: write both values, then divide by their HCF.', 'Round only at the end; check whether the question asks for increase or decrease.'],
    gen() {
      const years = [2021, 2022, 2023, 2024, 2025], base = R(4, 12) * 50; let vals = years.map(() => base + R(-4, 8) * 25); const item = pick(['Wheat production (thousand tonnes)', 'Cars sold (hundreds)', 'Visitors (thousands)', 'Milk output (lakh litres)']);
      const table = { cols: ['Year', item], rows: years.map((y, i) => [y, vals[i]]) }; const v = R(1, 3);
      if (v === 1) { const i = R(0, 3), j = R(i + 1, 4), a = vals[i], b = vals[j], p = (b - a) / a * 100; if (a === b || !Number.isInteger(p * 4)) return this.gen();
        return Q('di', `By what percent did ${item.split(' (')[0].toLowerCase()} change from ${years[i]} to ${years[j]}?`, options(p, [(b - a) / b * 100, b - a, -p], x => (x >= 0 ? num(x) + '% increase' : num(-x) + '% decrease'), x => [x + 5, x - 5, x * 1.5]), 'Divide the change by the earlier year\'s value.', [`Change = ${b} − ${a} = ${b - a}`, `${b - a} ÷ ${a} × 100 = ${num(p)}%`], { table }); }
      if (v === 2) { const tot = vals.reduce((s, x) => s + x, 0), avg = tot / 5; return Q('di', `What is the average yearly value over the five years?`, options(avg, [tot / 4, (vals[0] + vals[4]) / 2, tot], x => num(x)), 'Add all five values, then divide by 5.', [`Total = ${vals.join(' + ')} = ${tot}`, `Average = ${tot} ÷ 5 = ${num(avg)}`], { table }); }
      const i = R(0, 4); let j = R(0, 4); if (i === j) return this.gen(); const g = gcd(vals[i], vals[j]); const ans = `${vals[i] / g}:${vals[j] / g}`;
      const wr = [`${vals[j] / g}:${vals[i] / g}`, `${vals[i] / g + 1}:${vals[j] / g}`, `${vals[i] / g}:${vals[j] / g + 1}`, `${vals[i]}:${vals[j] + 25}`];
      return Q('di', `What is the ratio of the ${years[i]} value to the ${years[j]} value?`, { opts: shuffle([ans, ...[...new Set(wr.filter(x => x !== ans))].slice(0, 3)]), ans }, 'Write the two values and divide both by their HCF.', [`${vals[i]} : ${vals[j]}`, `HCF = ${g}, so ${ans}`], { table });
    } },
  series: { label: 'Number series', topic: 'csat-gma', target: 45,
    method: ['Look at the differences between terms; if they are not constant, look at the differences of the differences.', 'Check for multiplying (×2, ×3), squares and cubes (n², n³, n² + 1), and two series mixed in alternate places.'],
    gen() {
      const v = R(1, 4); let s, nxt, rule;
      if (v === 1) { const a = R(2, 40), d = R(3, 17); s = [0, 1, 2, 3, 4].map(k => a + k * d); nxt = a + 5 * d; rule = `adds ${d} each time`; }
      else if (v === 2) { const a = R(2, 6), r = R(2, 3); s = [0, 1, 2, 3, 4].map(k => a * r ** k); nxt = a * r ** 5; rule = `multiplies by ${r} each time`; }
      else if (v === 3) { const st = R(1, 6), c = R(-1, 3); s = [0, 1, 2, 3, 4].map(k => (st + k) ** 2 + c); nxt = (st + 5) ** 2 + c; rule = `is n² ${c >= 0 ? '+ ' + c : '− ' + -c} for n = ${st}, ${st + 1}, ${st + 2}…`; }
      else { const a = R(2, 20), d = R(2, 5), e = R(1, 3); s = [a]; let dd = d; for (let k = 1; k < 5; k++) { s.push(s[k - 1] + dd); dd += e; } nxt = s[4] + dd; rule = `adds ${d}, then ${d + e}, ${d + 2 * e}… (the gap grows by ${e})`; }
      return Q('series', `What comes next? ${s.join(', ')}, ?`, options(nxt, [s[4] + (s[4] - s[3]), nxt + 1, nxt - 2]), 'Write the gap between each pair of terms.', [`The series ${rule}.`, `Next term = ${nxt}`]);
    } },
  clock: { label: 'Clocks', topic: 'csat-gma', target: 50,
    method: ['The hour hand moves 0.5° a minute; the minute hand 6° a minute.', 'Angle at h:m = |30h − 5.5m|; if over 180°, take 360° minus it.'],
    gen() {
      const hh = R(1, 12), mm = pick([0, 10, 15, 20, 25, 30, 35, 40, 45, 50]); let a = Math.abs(30 * hh - 5.5 * mm); if (a > 180) a = 360 - a;
      return Q('clock', `What is the smaller angle between the hands of a clock at ${hh}:${String(mm).padStart(2, '0')}?`, options(a, [Math.abs(30 * hh - 6 * mm) % 360, 360 - a, a + 15], x => num(x) + '°', x => [x + 5, x - 5, x + 30]), 'The hour hand also moves as the minutes pass.', [`Angle = |30 × ${hh} − 5.5 × ${mm}| = ${num(Math.abs(30 * hh - 5.5 * mm))}°`, a !== Math.abs(30 * hh - 5.5 * mm) ? `Over 180°, so 360 − ${num(Math.abs(30 * hh - 5.5 * mm))} = ${num(a)}°` : `Smaller angle = ${num(a)}°`]);
    } },
  calendar: { label: 'Calendars', topic: 'csat-gma', target: 60,
    method: ['Count the days between the two dates and divide by 7; the remainder (odd days) shifts the weekday.', 'An ordinary year has 1 odd day, a leap year 2.', 'Month odd days: 31-day month 3, 30-day month 2, February 0 (or 1 in a leap year).'],
    gen() {
      const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const y = R(2001, 2030), d1 = new Date(Date.UTC(y, 0, 1)), m = R(1, 11), dd = R(1, 28), d2 = new Date(Date.UTC(y, m, dd));
      const gap = Math.round((d2 - d1) / 86400000), w1 = DAYS[d1.getUTCDay()], w2 = DAYS[d2.getUTCDay()];
      const opts = shuffle([w2, ...shuffle(DAYS.filter(x => x !== w2)).slice(0, 3)]);
      return Q('calendar', `1 January ${y} was a ${w1}. What day of the week was ${dd} ${M[m]} ${y}?`, { opts, ans: w2 }, 'Count the days from 1 January and find the remainder when divided by 7.', [`Days from 1 January to ${dd} ${M[m]}: ${gap}`, `${gap} ÷ 7 leaves ${gap % 7}`, `${w1} + ${gap % 7} days = ${w2}`]);
    } },
  age: { label: 'Ages', topic: 'csat-gma', target: 60,
    method: ['Let the ages be multiples of the ratio: ak and bk.', 'Add the same years to both ages, set up the new ratio, and solve for k.', 'The difference between two people\'s ages never changes.'],
    gen() {
      const k = R(2, 9), a = R(1, 6), b = R(a + 1, 9); if (gcd(a, b) > 1) return this.gen(); const t = R(2, 12), A = a * k, B = b * k, g = gcd(A + t, B + t);
      return Q('age', `The ages of A and B are in the ratio ${a}:${b}. After ${t} years the ratio will be ${(A + t) / g}:${(B + t) / g}. What is A's age now?`, options(A, [B, A + t, k], x => num(x) + ' years', x => [x + 2, x - 2, x + 4]), 'Write the ages as ' + a + 'k and ' + b + 'k.', [`(${a}k + ${t}) : (${b}k + ${t}) = ${(A + t) / g} : ${(B + t) / g}`, `Solving gives k = ${k}`, `A = ${a} × ${k} = ${A} years (B = ${B})`]);
    } },
  direction: { label: 'Direction sense', topic: 'csat-log', target: 60,
    method: ['Draw it. Up is North, right is East.', 'Add up the North-South moves and the East-West moves separately.', 'Distance from the start = √(NS² + EW²).'],
    gen() {
      const [x, y, dist] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [12, 5, 13], [9, 12, 15], [15, 8, 17]]);
      const n1 = y + R(1, 6), s1 = n1 - y, e1 = x; // goes N n1, E e1, S s1 -> ends at (x, y)
      const side = pick(['East', 'West']), dir = 'North-' + side, other = side === 'East' ? 'West' : 'East';
      const opts = shuffle([`${dist} km, ${dir}`, `${x + y} km, ${dir}`, `${dist} km, South-${side}`, `${dist} km, North-${other}`]);
      return Q('direction', `Ravi walks ${n1} km North, then ${e1} km ${side}, then ${s1} km South. How far is he from his starting point, and in which direction?`, { opts, ans: `${dist} km, ${dir}` }, 'Net North = North minus South.', [`Net North = ${n1} − ${s1} = ${y} km; ${side} = ${x} km`, `Distance = √(${y}² + ${x}²) = ${dist} km`, `He is North and ${side} of the start: ${dir}`]);
    } },
  ranking: { label: 'Ranking and order', topic: 'csat-log', target: 45,
    method: ['Total in a row = position from left + position from right − 1.', 'People between two positions p and q (same end) = |p − q| − 1.'],
    gen() {
      const l = R(5, 30), r = R(5, 30), n = l + r - 1;
      return Q('ranking', `In a row of students, Meena is ${l}th from the left and ${r}th from the right. How many students are in the row?`, options(n, [l + r, l + r + 1, Math.abs(l - r)], x => num(x)), 'Meena is counted in both positions.', [`Total = ${l} + ${r} − 1 = ${n}`]);
    } },
  coding: { label: 'Coding and decoding', topic: 'csat-log', target: 60,
    method: ['Compare each letter of the word with its code: count how many places it moves in the alphabet.', 'Common patterns: every letter +k, alternate +k/−k, reversed word, or letter numbers (A = 1 … Z = 26).'],
    gen() {
      const words = ['RIVER', 'PLAIN', 'DELTA', 'RANGE', 'STATE', 'COURT', 'VOTER', 'BUDGET', 'MONSOON', 'SOIL', 'FARMER', 'TRADE', 'NATION', 'CROPS'];
      const [w1, w2] = shuffle(words), k = pick([1, 2, 3, -1, -2]); const sh = w => [...w].map(c => String.fromCharCode((c.charCodeAt(0) - 65 + k + 26) % 26 + 65)).join('');
      const ans = sh(w2), sh2 = (w, kk) => [...w].map(c => String.fromCharCode((c.charCodeAt(0) - 65 + kk + 26) % 26 + 65)).join('');
      const wr = [sh2(w2, -k), sh2(w2, k + 1), [...ans].reverse().join(''), sh2(w2, k * 2)];
      return Q('coding', `If ${w1} is written as ${sh(w1)}, how is ${w2} written in that code?`, { opts: shuffle([ans, ...[...new Set(wr.filter(x => x !== ans))].slice(0, 3)]), ans }, `Compare the first letter of ${w1} with the first letter of its code.`, [`${w1[0]} → ${sh(w1)[0]}: each letter moves ${Math.abs(k)} place${Math.abs(k) > 1 ? 's' : ''} ${k > 0 ? 'forward' : 'back'}.`, `${w2} → ${ans}`]);
    } },
};

// Question types that need reading or judgement: made by the AI with the student's own keys, labelled AI-made.
export const AI_TYPES = {
  rc: { label: 'Reading comprehension (AI-made)', topic: 'csat-comp', target: 120, method: ['Read the questions first, then the passage.', 'Answer only from the passage, not your own knowledge.', 'Watch for extreme words (always, never, only) in the options: they are usually wrong.', 'For the main idea, pick the option that covers the whole passage, not one paragraph.'],
    prompt: 'Write one short reading-comprehension passage (120 to 170 words) of the kind set in the UPSC/HCS CSAT paper, on governance, economy, environment, society or ethics in India. Then write 3 multiple-choice questions on it (main idea, inference, assumption or vocabulary in context), each with 4 options, exactly one correct, with a two-sentence explanation that points to the line in the passage. Return JSON {"passage":"...","questions":[{"q":"...","options":["a","b","c","d"],"answer":0,"why":"..."}]}.' },
  decision: { label: 'Decision making (AI-made)', topic: 'csat-dec', target: 90, method: ['Choose the option that follows the rules and solves the problem now, without harming anyone.', 'Prefer acting within your authority, informing seniors, and following due process.', 'Avoid options that pass the buck, break rules, or do nothing.'],
    prompt: 'Write 3 decision-making and problem-solving questions of the kind in the UPSC/HCS CSAT paper: a short situation faced by a district officer or official in India, and 4 options for what to do. Exactly one option is best; explain in two sentences why it is best and why the others are weaker. Return JSON {"questions":[{"q":"...","options":["a","b","c","d"],"answer":0,"why":"..."}]}.' },
  reasoning: { label: 'Logical reasoning: statements (AI-made)', topic: 'csat-log', target: 90, method: ['A conclusion follows only if the statements force it to be true.', 'An assumption is something the speaker must take for granted.', 'Draw Venn diagrams for "all", "some" and "no" statements.'],
    prompt: 'Write 3 logical reasoning questions of the kind in the UPSC/HCS CSAT paper (syllogisms with "all/some/no", statement and assumption, or statement and conclusion), each with 4 options, exactly one correct, and a two-sentence explanation. Check each answer carefully. Return JSON {"questions":[{"q":"...","options":["a","b","c","d"],"answer":0,"why":"..."}]}.' },
};

export const TOPIC_TYPES = {
  'csat-num': ['percent', 'ratio', 'average', 'profit', 'tsd', 'work', 'interest', 'lcmhcf'],
  'csat-di': ['di', 'percent', 'average', 'ratio'],
  'csat-gma': ['series', 'clock', 'calendar', 'age', 'lcmhcf'],
  'gma-1': ['series', 'direction', 'ranking', 'coding', 'clock', 'calendar'],
  'csat-log': ['direction', 'ranking', 'coding', 'series', 'reasoning'],
  'csat-comp': ['rc'], 'csat-dec': ['decision'], 'csat-int': ['decision'],
};
export const PRACTICE_DEFAULT = new Set(Object.keys(TOPIC_TYPES));
export const typeInfo = t => TYPES[t] || AI_TYPES[t];
export function makeQuestion(type) { for (let i = 0; i < 30; i++) { try { const q = TYPES[type].gen(); if (q && q.opts.length === 4 && q.opts.includes(q.ans)) return q; } catch (e) { /* try again */ } } throw new Error('Could not make a ' + type + ' question'); }

// ---------- Harder variants (update 17): multi-step and combined questions at CSAT exam level ----------
const H = (type, q, o, hint, steps, extra) => ({ ...Q(type, q, o, hint, steps, extra), hard: true });
const HARD = {
  percent() {
    if (Math.random() < .5) { const p = pick([20, 25, 50, 60, 100]), ans = 100 * p / (100 + p);
      return H('percent', `A's income is ${p}% more than B's. By what percent is B's income less than A's?`, options(ans, [p, 100 - p, p / 2], x => num(x) + '%', x => [x + 5, x - 5, x * 1.2]), 'The base changes: compare with A\'s income, not B\'s.', [`Take B = 100, so A = ${100 + p}.`, `B is ${p} less than A.`, `${p} ÷ ${100 + p} × 100 = ${num(ans)}%`]); }
    const [a, b, c] = [pick([10, 20, 25, 50]), pick([10, 20, 25]), pick([10, 20, 50])]; const f = (1 + a / 100) * (1 - b / 100) * (1 + c / 100);
    for (let k = 1; k < 60; k++) { const N = 40 * k, Rv = N * f; if (Number.isInteger(Rv) && N >= 200) {
      return H('percent', `A number is increased by ${a}%, then decreased by ${b}%, then increased by ${c}%. The result is ${num(Rv)}. What was the number?`, options(N, [Rv * (1 - (a - b + c) / 100), Rv / (1 + (a - b + c) / 100), N + 40], x => num(x), x => [x + 40, x - 40, x * 1.1]), 'Multiply the three factors, then divide the result by that.', [`Factor = ${1 + a / 100} × ${1 - b / 100} × ${1 + c / 100} = ${num(f)}`, `Number = ${num(Rv)} ÷ ${num(f)} = ${num(N)}`]); } }
    return TYPES.percent.gen.call(TYPES.percent);
  },
  profit() {
    if (Math.random() < .5) { const x = pick([5, 8, 10, 12, 15]), z = pick([5, 8, 10, 12, 15]), cp = R(4, 40) * 100, y = cp * (x + z) / 100;
      return H('profit', `An article sold at a ${x}% loss. Had it been sold for ₹${num(y)} more, there would have been a ${z}% gain. What is the cost price?`, options(cp, [y * 100 / Math.abs(z - x || 1), y * 100 / z, cp + y], rs), 'The ₹ difference covers the gap from −loss% to +gain%.', [`Gap = ${x}% + ${z}% = ${x + z}% of the cost price`, `${x + z}% of CP = ₹${num(y)}`, `CP = ${num(y)} × 100 ÷ ${x + z} = ₹${num(cp)}`]); }
    const d1 = pick([10, 20, 25]), d2 = pick([10, 20]), p = pick([8, 20, 25, 35, 44]);
    for (let k = 1; k < 80; k++) { const mp = k * 500, sp = mp * (1 - d1 / 100) * (1 - d2 / 100), cp = sp * 100 / (100 + p); if (Number.isInteger(cp) && Number.isInteger(sp)) {
      return H('profit', `An item marked at ₹${num(mp)} is sold after two successive discounts of ${d1}% and ${d2}%. The seller still makes a ${p}% profit. What did the item cost the seller?`, options(cp, [mp * (1 - (d1 + d2) / 100) * 100 / (100 + p), sp, sp * (1 - p / 100)], rs), 'Apply the discounts one after the other, then remove the profit.', [`After ${d1}%: ${num(mp * (1 - d1 / 100))}; after ${d2}%: SP = ₹${num(sp)}`, `CP = SP × 100 ÷ ${100 + p} = ₹${num(cp)}`]); } }
    return TYPES.profit.gen.call(TYPES.profit);
  },
  tsd() {
    if (Math.random() < .5) { const v1 = pick([54, 72, 90, 36]), v2 = pick([36, 54, 18, 72]), L1 = R(10, 30) * 10, L2 = R(10, 30) * 10, opp = Math.random() < .6;
      const rel = opp ? v1 + v2 : Math.abs(v1 - v2); if (!rel) return HARD.tsd(); const t = (L1 + L2) / (rel * 5 / 18); if (!Number.isInteger(t * 2)) return HARD.tsd();
      return H('tsd', `Two trains ${L1} m and ${L2} m long run at ${v1} km/h and ${v2} km/h ${opp ? 'towards each other' : 'in the same direction'}. How long do they take to cross each other completely?`, options(t, [(L1 + L2) / ((opp ? Math.abs(v1 - v2) || 1 : v1 + v2) * 5 / 18), Math.max(L1, L2) / (rel * 5 / 18), (L1 + L2) / rel], x => num(x) + ' s', x => [x + 3, x - 3, x * 1.5]), 'Use the relative speed and the total length of both trains.', [`Relative speed = ${opp ? v1 + ' + ' + v2 : v1 + ' − ' + v2} = ${rel} km/h = ${num(rel * 5 / 18)} m/s`, `Distance = ${L1} + ${L2} = ${L1 + L2} m`, `Time = ${L1 + L2} ÷ ${num(rel * 5 / 18)} = ${num(t)} s`]); }
    const [b, s] = pick([[10, 2], [12, 3], [15, 3], [9, 3], [14, 4], [18, 6], [20, 4]]), d = (b * b - s * s) * pick([1, 2]) / 2; const t = d / (b + s) + d / (b - s);
    if (!Number.isInteger(t * 2)) return HARD.tsd();
    return H('tsd', `A boat goes ${num(d)} km downstream and comes back the same distance. Its speed in still water is ${b} km/h and the stream flows at ${s} km/h. How long does the round trip take?`, options(t, [2 * d / b, d / (b + s) * 2, d / (b - s) * 2], x => num(x) + ' hours', x => [x + 1, x - 1, x * 1.2]), 'Downstream speed = b + s; upstream = b − s.', [`Downstream: ${num(d)} ÷ ${b + s} = ${num(d / (b + s))} h`, `Upstream: ${num(d)} ÷ ${b - s} = ${num(d / (b - s))} h`, `Total = ${num(t)} hours`]);
  },
  work() {
    const [a, b] = pick([[12, 24], [10, 15], [20, 30], [15, 30], [12, 36], [24, 40], [18, 36], [10, 40]]), W = lcm(a, b), k = R(2, Math.floor(a * b / (a + b)) - 1);
    const done = k * (W / a + W / b), rem = W - done; if (rem <= 0) return HARD.work(); const days = rem / (W / b), total = k + days; if (!Number.isInteger(total * 2)) return HARD.work();
    return H('work', `A can do a job in ${a} days and B in ${b} days. They work together for ${k} days, then A leaves. In how many days in all is the job finished?`, options(total, [days, k + rem / (W / a), a * b / (a + b)], x => num(x) + ' days', x => [x + 1, x - 1, x + 2]), 'Work out what is left after they work together.', [`Job = ${W} units. A does ${W / a}/day, B does ${W / b}/day.`, `In ${k} days together: ${done} units; left: ${rem}`, `B alone: ${rem} ÷ ${W / b} = ${num(days)} days`, `Total = ${k} + ${num(days)} = ${num(total)} days`]);
  },
  interest() {
    const v = R(1, 3);
    if (v === 1) { const n = pick([4, 5, 8, 10, 20, 25]), r = 100 / n; return H('interest', `A sum doubles itself in ${n} years at simple interest. What is the rate of interest a year?`, options(r, [200 / n, 100 / (2 * n), n], x => num(x) + '%', x => [x + 2, x - 1, x * 1.5]), 'Doubling means the interest equals the principal.', [`Interest = P in ${n} years`, `P = P × R × ${n} ÷ 100, so R = 100 ÷ ${n} = ${num(r)}%`]); }
    if (v === 2) { const P = R(1, 20) * 1000, ci = P * 1.331 - P; return H('interest', `What is the compound interest on ₹${num(P)} at 10% a year for 3 years, compounded yearly?`, options(ci, [P * 0.3, P * 0.21, ci + P], rs), 'Amount = P × 1.1 × 1.1 × 1.1.', [`Amount = ${num(P)} × 1.331 = ₹${num(P * 1.331)}`, `CI = ₹${num(ci)}`]); }
    const r = pick([5, 10, 20]), P = R(2, 40) * 1000, diff = P * (r / 100) ** 2;
    return H('interest', `The difference between compound and simple interest on a sum for 2 years at ${r}% a year is ₹${num(diff)}. What is the sum?`, options(P, [diff * 100 / r, diff * 100 / (2 * r), P * 2], rs), 'For 2 years, CI − SI = P × (R/100)².', [`P × (${r}/100)² = ${num(diff)}`, `P = ${num(diff)} × ${10000 / (r * r)} = ₹${num(P)}`]);
  },
  average() {
    if (Math.random() < .5) { const n = R(20, 40), A = R(10, 16), d = pick([0.5, 1, 1.5]); const teacher = A + d * (n + 1); if (!Number.isInteger(teacher)) return HARD.average();
      return H('average', `The average age of ${n} students is ${A} years. When the teacher's age is added, the average goes up by ${d} year${d === 1 ? '' : 's'}. How old is the teacher?`, options(teacher, [A + d * n, A + d, (A + d) * (n + 1) - A * (n - 1)], x => num(x) + ' years', x => [x + 1, x - 1, x + 2]), 'Compare the totals before and after.', [`New total = ${A + d} × ${n + 1} = ${num((A + d) * (n + 1))}`, `Old total = ${A} × ${n} = ${A * n}`, `Teacher = ${num(teacher)} years`]); }
    const n = R(6, 15), d = pick([1, 1.5, 2, 2.5]), x = R(40, 70), y = x - n * d; if (!Number.isInteger(y) || y < 15) return HARD.average();
    return H('average', `In a group of ${n} people, a man aged ${x} is replaced by a new person, and the average age falls by ${d} years. How old is the new person?`, options(y, [x - d, x + n * d, x - (n - 1) * d], v => num(v) + ' years', v => [v + 2, v - 2, v + 5]), 'The total falls by n × the fall in average.', [`Total falls by ${n} × ${d} = ${num(n * d)}`, `New person = ${x} − ${num(n * d)} = ${num(y)} years`]);
  },
  ratio() {
    const [a, b] = pick([[3, 1], [4, 1], [5, 3], [7, 3], [3, 2], [5, 2]]), V = (a + b) * R(2, 10) * 2, milk = V * a / (a + b), water = V * b / (a + b);
    const [c, d] = pick([[1, 1], [2, 1], [3, 2], [4, 3]]); const w = milk * d / c - water; if (w <= 0 || !Number.isInteger(w)) return HARD.ratio();
    return H('ratio', `A ${V}-litre mixture has milk and water in the ratio ${a}:${b}. How much water must be added to make the ratio ${c}:${d}?`, options(w, [V * d / c - water, milk * c / d - water, w + V / 10], x => num(x) + ' litres', x => [x + 2, x - 2, x * 1.5]), 'The milk stays the same; only the water changes.', [`Milk = ${num(milk)} L, water = ${num(water)} L`, `For ${c}:${d}, water should be ${num(milk)} × ${d}/${c} = ${num(milk * d / c)} L`, `Add ${num(milk * d / c)} − ${num(water)} = ${num(w)} L`]);
  },
  di() {
    const years = [2021, 2022, 2023, 2024, 2025], A = years.map(() => R(8, 30) * 10), B = years.map(() => R(8, 30) * 10);
    const table = { cols: ['Year', 'Product A (units)', 'Product B (units)'], rows: years.map((y, i) => [y, A[i], B[i]]) };
    if (Math.random() < .5) { const share = years.map((_, i) => A[i] / (A[i] + B[i])), best = share.indexOf(Math.max(...share)); if (share.filter(s => s === share[best]).length > 1) return HARD.di();
      return H('di', `In which year was Product A's share of the total (A + B) the highest?`, { opts: shuffle(years.map(String)).slice(0, 4).includes(String(years[best])) ? shuffle([String(years[best]), ...shuffle(years.filter((_, i) => i !== best).map(String)).slice(0, 3)]) : shuffle([String(years[best]), ...shuffle(years.filter((_, i) => i !== best).map(String)).slice(0, 3)]), ans: String(years[best]) }, 'Highest A alone is not the same as highest share: divide by the total.', years.map((y, i) => `${y}: ${A[i]} ÷ ${A[i] + B[i]} = ${num(100 * share[i])}%`), { table }); }
    const i = R(0, 3), j = R(i + 1, 4), t1 = A[i] + B[i], t2 = A[j] + B[j], p = (t2 - t1) / t1 * 100; if (t1 === t2) return HARD.di();
    return H('di', `By what percent did the combined output of A and B change from ${years[i]} to ${years[j]}?`, options(p, [(t2 - t1) / t2 * 100, (A[j] - A[i]) / A[i] * 100, -p], x => (x >= 0 ? num(x) + '% increase' : num(-x) + '% decrease'), x => [x + 4, x - 4, x * 1.3]), 'Add A and B for each year first.', [`${years[i]}: ${A[i]} + ${B[i]} = ${t1}`, `${years[j]}: ${A[j]} + ${B[j]} = ${t2}`, `Change = ${t2 - t1} ÷ ${t1} × 100 = ${num(p)}%`], { table });
  },
  series() {
    if (Math.random() < .5) { const a = R(2, 9), d = R(2, 6), b = R(20, 60), e = R(2, 5); const s = [a, b, a + d, b - e, a + 2 * d, b - 2 * e, a + 3 * d]; const nxt = b - 3 * e;
      return H('series', `What comes next? ${s.join(', ')}, ?`, options(nxt, [a + 4 * d, s[6] + d, b - 4 * e]), 'Look at the odd places and the even places separately.', [`Odd places: ${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d} (add ${d})`, `Even places: ${b}, ${b - e}, ${b - 2 * e} (subtract ${e})`, `Next (even place): ${nxt}`]); }
    const m = R(2, 3), c = pick([1, -1, 2]); const s = [R(2, 6)]; for (let k = 1; k < 5; k++) s.push(s[k - 1] * m + c); const nxt = s[4] * m + c;
    return H('series', `What comes next? ${s.join(', ')}, ?`, options(nxt, [s[4] * m, s[4] + (s[4] - s[3]), nxt + m]), 'Try "multiply, then add or subtract".', [`Each term = previous × ${m} ${c >= 0 ? '+ ' + c : '− ' + -c}`, `${s[4]} × ${m} ${c >= 0 ? '+ ' + c : '− ' + -c} = ${nxt}`]);
  },
  clock() {
    const hh = R(1, 10), num60 = 60 * hh, whole = Math.floor(num60 / 11), rem = num60 % 11;
    const f = (w, r) => r ? `${w} ${r}/11 minutes past ${hh}` : `${w} minutes past ${hh}`;
    const ans = f(whole, rem), wr = [f(5 * hh, 0), f(whole + 1, rem), f(whole, (rem + 5) % 11 || 3), f(Math.floor((60 * hh + 30) / 11), (60 * hh + 30) % 11)].filter(x => x !== ans);
    return H('clock', `At what time between ${hh} and ${hh + 1} o'clock are the hands of a clock together?`, { opts: shuffle([ans, ...[...new Set(wr)].slice(0, 3)]), ans }, 'The minute hand gains 5.5° a minute on the hour hand.', [`At ${hh}:00 the hour hand is ${30 * hh}° ahead.`, `Time to close the gap = ${30 * hh} ÷ 5.5 = ${num60}/11 minutes`, `= ${ans}`]);
  },
  ranking() {
    const N = R(30, 60), k = R(5, 20), m = R(5, 20), A = k, B = N - m + 1; if (B - A - 1 < 1) return HARD.ranking(); const btw = B - A - 1;
    return H('ranking', `In a row of ${N} students, Asha is ${k}th from the left and Ravi is ${m}th from the right. How many students stand between them?`, options(btw, [N - k - m, N - k - m + 2, k + m - 1]), 'Turn Ravi\'s place into a place from the left.', [`Ravi from the left = ${N} − ${m} + 1 = ${B}`, `Between = ${B} − ${A} − 1 = ${btw}`]);
  },
  lcmhcf() {
    if (Math.random() < .5) { const s = shuffle([6, 8, 9, 10, 12, 15, 18, 20]).slice(0, 3), r = R(1, Math.min(...s) - 1), L = s.reduce(lcm) + r; if (L > 400) return HARD.lcmhcf();
      return H('lcmhcf', `What is the smallest number that leaves a remainder of ${r} when divided by ${s.join(', ')} each?`, options(L, [L - r, L + s[0], s.reduce(lcm) * 2 + r]), 'Find the LCM, then add the remainder.', [`LCM of ${s.join(', ')} = ${L - r}`, `Answer = ${L - r} + ${r} = ${L}`]); }
    const g = pick([7, 9, 11, 13, 17]), r = [R(1, g - 1), R(1, g - 1), R(1, g - 1)], xs = r.map(x => g * R(5, 30) + x); if (gcd(gcd(xs[0] - r[0], xs[1] - r[1]), xs[2] - r[2]) !== g) return HARD.lcmhcf();
    return H('lcmhcf', `What is the greatest number that divides ${xs.join(', ')} leaving remainders ${r.join(', ')} respectively?`, options(g, [gcd(gcd(xs[0], xs[1]), xs[2]), g * 2, g - 1]), 'Take away each remainder, then find the HCF.', [`${xs.map((x, i) => `${x} − ${r[i]} = ${x - r[i]}`).join('; ')}`, `HCF = ${g}`]);
  },
  age() {
    const A = R(20, 50), B = R(20, 50), n = R(3, 10); if (A === B || A - n < 5 || B - n < 5) return HARD.age(); const g = gcd(A - n, B - n), p = (A - n) / g, q = (B - n) / g; if (p + q > 40) return HARD.age();
    return H('age', `The sum of the present ages of A and B is ${A + B} years. ${n} years ago their ages were in the ratio ${p}:${q}. How old is A now?`, options(A, [B, A - n, (A + B) * p / (p + q)], x => num(x) + ' years', x => [x + 2, x - 2, x + 5]), `${n} years ago the sum was ${A + B - 2 * n}.`, [`Sum ${n} years ago = ${A + B} − ${2 * n} = ${A + B - 2 * n}`, `A then = ${A + B - 2 * n} × ${p}/${p + q} = ${A - n}`, `A now = ${A - n} + ${n} = ${A}`]);
  },
  calendar() {
    const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const y1 = R(2001, 2020), y2 = y1 + R(2, 7), m = R(0, 11), d = R(1, 28), a = new Date(Date.UTC(y1, m, d)), b = new Date(Date.UTC(y2, m, d)), gap = Math.round((b - a) / 86400000);
    const w1 = DAYS[a.getUTCDay()], w2 = DAYS[b.getUTCDay()], leaps = [...Array(y2 - y1)].map((_, i) => y1 + (m >= 2 ? i + 1 : i)).filter(y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0).length;
    return H('calendar', `${d} ${M[m]} ${y1} was a ${w1}. What day of the week was ${d} ${M[m]} ${y2}?`, { opts: shuffle([w2, ...shuffle(DAYS.filter(x => x !== w2)).slice(0, 3)]), ans: w2 }, 'Each ordinary year adds 1 odd day; a leap year adds 2.', [`${y2 - y1} years, of which ${leaps} include a 29 February in between`, `Odd days = ${y2 - y1} + ${leaps} = ${y2 - y1 + leaps}; ÷ 7 leaves ${gap % 7}`, `${w1} + ${gap % 7} = ${w2}`]);
  },
  coding() {
    const words = ['RIVER', 'PLAIN', 'DELTA', 'RANGE', 'STATE', 'COURT', 'VOTER', 'BUDGET', 'NATION', 'CROPS', 'MONSOON'], [w1, w2] = shuffle(words), k = pick([1, 2]);
    const enc = w => [...w].map((c, i) => String.fromCharCode((c.charCodeAt(0) - 65 + (i % 2 ? -k : k) + 26) % 26 + 65)).join(''), ans = enc(w2);
    const plain = (w, kk) => [...w].map(c => String.fromCharCode((c.charCodeAt(0) - 65 + kk + 26) % 26 + 65)).join('');
    const wr = [plain(w2, k), plain(w2, -k), [...w2].map((c, i) => String.fromCharCode((c.charCodeAt(0) - 65 + (i % 2 ? k : -k) + 26) % 26 + 65)).join('')];
    return H('coding', `If ${w1} is written as ${enc(w1)}, how is ${w2} written in that code?`, { opts: shuffle([ans, ...[...new Set(wr.filter(x => x !== ans))].slice(0, 3)]), ans }, 'Compare the first two letters: the moves may differ.', [`1st, 3rd, 5th… letters move ${k} forward; 2nd, 4th… move ${k} back.`, `${w2} → ${ans}`]);
  },
};
// Pick a question for a level: Basic and Moderate use the standard makers; Exam level mostly and Tough always use the harder ones.
export function makeQuestionAt(type, level = 'moderate') {
  const useHard = HARD[type] && (level === 'tough' || (level === 'exam' && Math.random() < .75));
  if (useHard) for (let i = 0; i < 40; i++) { try { const q = HARD[type](); if (q && q.opts.length === 4 && new Set(q.opts).size === 4 && q.opts.includes(q.ans)) return { ...q, level: level === 'tough' ? 'tough' : 'exam' }; } catch (e) { /* retry */ } }
  return { ...makeQuestion(type), level: level === 'basic' ? 'basic' : 'moderate' };
}
export const hasHard = t => !!HARD[t];
