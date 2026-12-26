import { S, save } from '../state.js';
import { h, toast } from '../ui.js';
import { evaluate, show, TRICKS, FRACTIONS } from '../calc.js';
import { aiExplain } from '../aiexplain.js';

const KEYS = [['C', 'c'], ['(', ''], [')', ''], ['⌫', 'c'], ['√', 'f'], ['x²', 'f'], ['xʸ', 'f'], ['÷', 'o'], ['7', ''], ['8', ''], ['9', ''], ['×', 'o'], ['4', ''], ['5', ''], ['6', ''], ['−', 'o'], ['1', ''], ['2', ''], ['3', ''], ['+', 'o'], ['0', ''], ['.', ''], ['%', ''], ['=', 'e']];
const MORE = ['sin', 'cos', 'tan', 'log', 'ln', '∛', 'π', 'e', '!', 'Ans'];
let tab = 'calc', hist = [], ans = 0, deg = true;
export function render([t] = []) {
  if (t) tab = t; const el = h('div', { class: 'page' }), body = h('div', { class: 'stack' }), TABS = [['calc', 'Calculator'], ['powers', 'Squares and cubes'], ['tables', 'Tables'], ['fractions', 'Fractions and %'], ['tricks', 'Tricks']];
  const bar = h('div', { class: 'tabs' }), draw = () => { bar.replaceChildren(...TABS.map(([k, l]) => h('button', { class: tab === k ? 'on' : '', 'aria-pressed': String(tab === k), onclick: () => { tab = k; draw(); } }, l))); body.replaceChildren({ calc: calculator, powers, tables, fractions, tricks }[tab]?.() || calculator()); };
  el.append(h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Tools'), h('h1', {}, 'Calculator and number tricks'), h('p', { class: 'muted' }, 'Use the calculator to check your work. Learn the tables and tricks for solving by hand in the exam.'))), bar, body); draw();
  return { el, title: 'Calculator', crumb: 'Calculator', ctx: 'tool:csat-num:calculator' };
}
function calculator() {
  const box = h('input', { class: 'calc-in', inputmode: 'none', placeholder: '0', 'aria-label': 'Sum', autocomplete: 'off', spellcheck: 'false' }), out = h('div', { class: 'calc-out', 'aria-live': 'polite' }), log = h('div', { class: 'list' });
  const live = () => { try { out.className = 'calc-out'; out.textContent = box.value.trim() ? '= ' + show(evaluate(box.value, { deg, ans })) : ''; } catch { out.textContent = ''; } };
  const put = s => { const a = box.selectionStart ?? box.value.length, b = box.selectionEnd ?? a; box.value = box.value.slice(0, a) + s + box.value.slice(b); box.setSelectionRange(a + s.length, a + s.length); live(); };
  const equals = () => { if (!box.value.trim()) return; try { const v = evaluate(box.value, { deg, ans }); hist = [{ q: box.value, v }, ...hist].slice(0, 20); ans = v; out.textContent = '= ' + show(v); box.value = String(v); box.setSelectionRange(box.value.length, box.value.length); drawLog(); } catch (e) { out.className = 'calc-out warn-text'; out.textContent = e.message; } };
  const press = k => { if (k === 'C') { box.value = ''; live(); } else if (k === '⌫') { const a = box.selectionStart, b = box.selectionEnd; if (a !== b) put(''); else if (a > 0) { box.value = box.value.slice(0, a - 1) + box.value.slice(a); box.setSelectionRange(a - 1, a - 1); live(); } } else if (k === '=') equals(); else put({ 'x²': '²', 'xʸ': '^', '√': '√(', '∛': '∛(', sin: 'sin(', cos: 'cos(', tan: 'tan(', log: 'log(', ln: 'ln(', Ans: 'ans' }[k] || k); };
  const drawLog = () => log.replaceChildren(...(hist.length ? hist.map(x => h('div', { class: 'list-row' }, h('button', { class: 'link-btn', onclick: () => { box.value = x.q; box.focus(); live(); } }, x.q), h('b', {}, show(x.v)))) : [h('p', { class: 'small muted' }, 'Your last 20 sums show here until you close the app.')]));
  box.addEventListener('input', live); box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); equals(); } if (e.key === 'Escape') { box.value = ''; live(); } });
  const mode = h('button', { class: 'btn2 sm', onclick: () => { deg = !deg; mode.textContent = deg ? 'Degrees' : 'Radians'; live(); } }, deg ? 'Degrees' : 'Radians'); drawLog();
  const stay = e => e.preventDefault(); // keep the cursor where it is
  return h('div', { class: 'grid-2' }, h('section', { class: 'card calc' }, box, out, h('div', { class: 'calc-keys' }, KEYS.map(([k, c]) => h('button', { class: 'calc-k ' + c, 'aria-label': { '⌫': 'Delete', C: 'Clear', '√': 'Square root', 'x²': 'Square', 'xʸ': 'Power' }[k] || k, onpointerdown: stay, onclick: () => press(k) }, k))), h('div', { class: 'row gap wrap' }, MORE.map(k => h('button', { class: 'btn2 sm', onpointerdown: stay, onclick: () => press(k) }, k)), mode), h('p', { class: 'small muted' }, '200 + 10% gives 220, as on a phone. For 10% of 200, use 200 × 10%.')),
    h('section', { class: 'card' }, h('h2', {}, 'History'), log));
}
const grid = (rows, head) => h('div', { class: 'num-grid' }, rows.map(([a, b]) => h('div', {}, h('span', { class: 'muted' }, a), ' ', h('b', {}, b))));
function powers() {
  const N = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1)), fm = v => v.toLocaleString('en-IN');
  return h('div', { class: 'stack' }, h('section', { class: 'card' }, h('h2', {}, 'Squares, 1 to 50'), grid(N(50, n => [n + '²', fm(n * n)]))), h('section', { class: 'card' }, h('h2', {}, 'Cubes, 1 to 30'), grid(N(30, n => [n + '³', fm(n ** 3)]))),
    h('section', { class: 'card' }, h('h2', {}, 'Square roots, 2 to 20'), grid(N(19, n => ['√' + (n + 1), Number.isInteger(Math.sqrt(n + 1)) ? String(Math.sqrt(n + 1)) : Math.sqrt(n + 1).toFixed(3)]))), h('section', { class: 'card' }, h('h2', {}, 'Powers of 2, and primes'), grid(N(12, n => ['2^' + n, fm(2 ** n)])), h('p', { class: 'small' }, h('b', {}, 'Primes under 100: '), Array.from({ length: 99 }, (_, i) => i + 2).filter(n => { for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return n < 100; }).join(', '))));
}
let from = 1;
function tables() {
  const box = h('div', { class: 'tables' }), one = h('input', { type: 'number', min: 1, max: 9999, placeholder: 'Any number', 'aria-label': 'Table of any number' }), T = n => h('div', { class: 'ttable' }, h('b', {}, 'Table of ' + n), Array.from({ length: 10 }, (_, i) => h('div', {}, `${n} × ${i + 1} = `, h('b', {}, (n * (i + 1)).toLocaleString('en-IN')))));
  const draw = () => box.replaceChildren(...Array.from({ length: 5 }, (_, i) => T(from + i))), bar = h('div', { class: 'tabs' }), tabs = () => bar.replaceChildren(...[1, 6, 11, 16, 21, 26].map(n => h('button', { class: n === from ? 'on' : '', onclick: () => { from = n; tabs(); draw(); } }, `${n} to ${n + 4}`)));
  one.oninput = () => { const n = parseInt(one.value, 10); if (n > 0 && n < 1e6) box.replaceChildren(T(n)); else draw(); }; tabs(); draw();
  return h('section', { class: 'card' }, h('h2', {}, 'Tables, 1 to 30'), bar, one, box);
}
function fractions() { const f = v => Number.isInteger(+v.toFixed(4)) ? v.toFixed(0) + '%' : (+v.toFixed(2)) + '%'; return h('section', { class: 'card' }, h('h2', {}, 'Fractions as percentages'), h('p', { class: 'small muted' }, 'Rounded to two decimals. Knowing these turns many percentage sums into one division.'), grid(FRACTIONS.map(([a, b]) => [a, f(b)]))); }
function tricks() {
  return h('div', { class: 'stack' }, h('p', { class: 'small muted' }, `${TRICKS.length} tricks. Open one, read the example, then practise it with endless questions.`), TRICKS.map(k => { const d = h('details', { class: 'card trick' }, h('summary', {}, h('b', {}, k.t), h('span', { class: 'small muted' }, k.ex[0])), h('ul', {}, k.how.map(x => h('li', {}, x))), h('div', { class: 'worked' }, h('b', {}, 'Example: ' + k.ex[0]), k.ex.slice(1).map(x => h('div', {}, x)))); const slot = h('div', {}); d.append(slot); d.addEventListener('toggle', () => { if (d.open && !slot.childNodes.length) slot.append(practice(k)); }); return d; }));
}
function practice(k) {
  const box = h('div', { class: 'stack' }); let right = 0, n = 0;
  const next = () => {
    const [q, a] = k.gen(), inp = h('input', { inputmode: 'text', autocomplete: 'off', 'aria-label': 'Your answer', placeholder: 'Your answer' }), after = h('div', {}), t0 = Date.now(); let done = false;
    const check = () => { if (done) return; let v; try { v = evaluate(inp.value); } catch { toast('Type a number.'); return; } done = true; n++; const ok = Math.abs(v - a) < 0.005, secs = Math.round((Date.now() - t0) / 1000); if (ok) right++; S.data.attempts.push({ qid: 'calc_' + k.id, topicId: 'csat-num', correct: ok, at: Date.now(), ms: Date.now() - t0 }); save();
      after.replaceChildren(h('p', { class: ok ? 'good-text' : 'warn-text' }, ok ? `Right, in ${secs} s.` : `Not quite. The answer is ${show(a)}.`), ok ? '' : h('div', { class: 'small' }, 'Method: ' + k.how.join(' ')), aiExplain({ q: `${q}. Show how to do it with this trick: ${k.t}.`, answerText: show(a), explain: k.how.join(' ') }), h('button', { class: 'btn', onclick: next }, 'Next')); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
    box.replaceChildren(h('div', { class: 'row between' }, h('b', { class: 'trick-q' }, q), h('span', { class: 'small muted' }, `${right} of ${n} right`)), h('div', { class: 'ask-row' }, inp, h('button', { class: 'btn', onclick: check }, 'Check')), after); if (n) inp.focus();
  };
  next(); return box;
}
