// Earth lab 3D stage (update 21). Plain canvas, no libraries, works offline.
// lab() gives every module the same tools as Maps: a picture to turn, an index, a detail card with its source, and practice.
import { h, srcLink, icon } from '../ui.js';
import { S, save } from '../state.js';
import { aiExplain } from '../aiexplain.js';
import { addMistake } from '../mistakes.js';

export const RAD = Math.PI / 180;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const wiki = (page, checked, label) => ({ label: 'Wikipedia: ' + (label || page.replace(/_/g, ' ')), url: 'https://en.wikipedia.org/wiki/' + encodeURI(page), checked });
export const ll3 = (la, lo) => { const c = Math.cos(la * RAD); return [c * Math.sin(lo * RAD), Math.sin(la * RAD), c * Math.cos(lo * RAD)]; };

const put = (el, ...kids) => el.replaceChildren(...kids.flat(9).filter(k => k != null && k !== false && k !== true));
// A slider that stays in place while the picture around it is redrawn. (Redrawing the slider itself ends the drag.)
export function dragSlider(attrs, onMove) {
  const text = h('span', {}), input = h('input', { type: 'range', ...attrs, oninput: e => onMove(+e.target.value) });
  return { el: h('label', { class: 'small slide' }, text, input), sync(v, label) { text.textContent = label; if (+input.value !== v) input.value = v; } };
}
// The time knob: a slider with a play button. speed = units per second.
export function knob({ min, max, step = 1, value, label, aria, speed, loop = true, onMove }) {
  let v = value, on = false, last = 0;
  const sl = dragSlider({ min, max, step, value, 'aria-label': aria }, x => { stop(); set(x); });
  const btn = h('button', { class: 'btn2 sm play', 'aria-label': 'Play or pause', onclick: () => on ? stop() : start() }, '▶ Play');
  const show = () => sl.sync(Math.round(v / step) * step, label(v));
  function set(x, quiet) { v = clamp(x, min, max); show(); if (!quiet) onMove?.(v); }
  function stop() { on = false; btn.textContent = '▶ Play'; }
  function start() { if (v >= max && !loop) v = min; on = true; last = 0; btn.textContent = '❚❚ Pause'; requestAnimationFrame(tick); }
  function tick(t) { if (!on || !el.isConnected) { stop(); return; } if (last) { let n = v + Math.min(0.1, (t - last) / 1000) * (typeof speed === 'function' ? speed() : speed); if (n >= max) { if (loop) n = min + (n - max); else { set(max); stop(); return; } } set(n); } last = t; requestAnimationFrame(tick); }
  const el = h('div', { class: 'knob' }, speed ? btn : null, sl.el);
  show();
  return { el, set, get: () => v, stop, start };
}

// The canvas. draw(ctx, view) paints; view.p(x,y,z) gives [screen x, screen y, depth]; view.hit(id, x, y, r) makes a thing tappable.
export function stage({ draw, onTap, yaw = 0, pitch = 20, zoom = 1, zmin = 0.5, zmax = 6, ratio = 0.72, pmin = -89, pmax = 89, dark = false, turn = null, aria = '3D picture. Drag to turn, pinch to zoom.' }) {
  const cv = h('canvas', { class: 'stage' + (dark ? ' dark' : ''), role: 'img', 'aria-label': aria, tabindex: 0 });
  const v = { yaw, pitch, zoom, w: 0, h: 0, cx: 0, cy: 0, s: 0, hits: [], boxes: [], labels: true, dark };
  let ctx = null, queued = false, seen = false, looping = false;
  try { ctx = cv.getContext('2d'); } catch { /* no canvas */ }
  v.p = (x, y, z) => { const cy = v._cy, sy = v._sy, x1 = x * cy + z * sy, z1 = -x * sy + z * cy; return [v.cx + x1 * v.s, v.cy - (y * v._cp - z1 * v._sp) * v.s, y * v._sp + z1 * v._cp]; };
  v.hit = (id, x, y, r = 14) => v.hits.push({ id, x, y, r });
  v.poly = (pts, fill, stroke) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } };
  v.line = (pts, stroke, w = 1, dash) => { ctx.beginPath(); let up = true; pts.forEach(p => { if (!p) { up = true; return; } if (up) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); up = false; }); ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); };
  v.dot = (x, y, r, fill, stroke) => { ctx.beginPath(); ctx.arc(x, y, Math.max(0.3, r), 0, 7); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); } };
  // Labels never overlap: the first one drawn keeps its place.
  v.label = (t, x, y, { size = 13, color, bold = true, center = false, force = false, name = true } = {}) => {
    if (name && !v.labels) return; ctx.font = `${bold ? 700 : 500} ${size}px -apple-system, system-ui, sans-serif`;
    const w = ctx.measureText(t).width; if (center) x -= w / 2; x = clamp(x, 4, Math.max(4, v.w - w - 4)); y = clamp(y, size + 2, v.h - 4);
    const b = [x - 2, y - size, x + w + 2, y + 4]; if (!force && v.boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) return; v.boxes.push(b);
    ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = dark ? 'rgba(8,11,22,.85)' : 'rgba(255,255,255,.9)'; ctx.strokeText(t, x, y); ctx.fillStyle = color || (dark ? '#EEF1F8' : '#16181D'); ctx.fillText(t, x, y); };
  const paint = () => {
    queued = false; if (!ctx) return;
    const w = cv.clientWidth, hh = Math.round(Math.min(w * ratio, Math.max(320, window.innerHeight * 0.66))); if (!w) return;
    const d = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(hh * d)) { cv.width = Math.round(w * d); cv.height = Math.round(hh * d); cv.style.height = hh + 'px'; }
    Object.assign(v, { w, h: hh, cx: w / 2, cy: hh / 2, s: Math.min(w, hh) * 0.42 * v.zoom, _cy: Math.cos(v.yaw * RAD), _sy: Math.sin(v.yaw * RAD), _cp: Math.cos(v.pitch * RAD), _sp: Math.sin(v.pitch * RAD) });
    v.hits.length = 0; v.boxes.length = 0; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, hh); draw(ctx, v);
  };
  const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  // Keep drawing while the picture is on screen (moving particles).
  const animate = () => { if (looping) return; looping = true; const f = () => { if (cv.isConnected) seen = true; else if (seen) { looping = false; return; } paint(); requestAnimationFrame(f); }; requestAnimationFrame(f); };
  const pts = new Map(); let moved = 0, pinch = 0;
  const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, xy(e)); if (pts.size === 1) moved = 0; else { moved = 99; pinch = 0; } try { cv.setPointerCapture(e.pointerId); } catch { /* not supported */ } });
  cv.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; const n = xy(e); pts.set(e.pointerId, n);
    if (pts.size === 1) { const dx = n[0] - o[0], dy = n[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved < 6) return; if (turn) turn(v, dx, dy); else { const k = 57.3 / Math.max(60, v.s); v.yaw += dx * k; v.pitch = clamp(v.pitch + dy * k, pmin, pmax); } redraw(); }
    else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { v.zoom = clamp(v.zoom * d / pinch, zmin, zmax); redraw(); } pinch = d; } });
  const up = e => { const o = pts.get(e.pointerId); pts.delete(e.pointerId); pinch = 0; if (o && moved < 6 && e.type === 'pointerup') { const id = at(o[0], o[1]); if (id != null) onTap?.(id); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); v.zoom = clamp(v.zoom * Math.exp(-e.deltaY * 0.0015), zmin, zmax); redraw(); }, { passive: false });
  cv.addEventListener('keydown', e => { const m = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (m) { e.preventDefault(); if (turn) turn(v, ...m); else { v.yaw += m[0] / 2; v.pitch = clamp(v.pitch + m[1] / 2, pmin, pmax); } redraw(); } if (e.key === '+' || e.key === '=' || e.key === '-') { v.zoom = clamp(v.zoom * (e.key === '-' ? 0.85 : 1.18), zmin, zmax); redraw(); } });
  function at(x, y) { let best = null, bd = 1e9; for (const t of v.hits) { const d = Math.hypot(t.x - x, t.y - y) - t.r; if (d < 16 && d < bd) { bd = d; best = t.id; } } return best; }
  const zoomBy = k => { v.zoom = clamp(v.zoom * k, zmin, zmax); redraw(); };
  if (globalThis.ResizeObserver) new ResizeObserver(redraw).observe(cv);
  redraw(); setTimeout(redraw, 60);
  return { cv, v, redraw, animate, zoomBy, at, paint, el: h('div', { class: 'stage-wrap' }, cv, zmin === zmax ? null : h('div', { class: 'stage-btns' }, h('button', { class: 'btn2 sm', 'aria-label': 'Zoom in', onclick: () => zoomBy(1.3) }, '+'), h('button', { class: 'btn2 sm', 'aria-label': 'Zoom out', onclick: () => zoomBy(1 / 1.3) }, '−'))) };
}
export const chips = (list, get, set) => { const box = h('div', { class: 'row gap wrap' }); const draw = () => box.replaceChildren(...list.map(([k, l]) => h('button', { class: 'btn2 sm' + (get() === k ? ' on' : ''), 'aria-pressed': String(get() === k), onclick: () => { set(k); draw(); } }, l))); draw(); return { el: box, draw }; };

// items: [{ id, name, group, src, rows: [[label, value]], text, ask: [[question, row label]], tap }]
// opts.stage = stage options; draw(ctx, view, sel). onPick(item, fromIndex) when something is chosen.
export function lab({ id, topic, items, stage: so, draw, controls = [], note, onPick, start, noun = 'thing', findText }) {
  let sel = start || null, quiz = null;
  const by = Object.fromEntries(items.map(i => [i.id, i]));
  const card = h('div', { class: 'feat-card lab-card' }), bar = h('div', { class: 'lab-quiz' });
  const st = stage({ ...so, draw: (c, v) => draw(c, v, quiz ? (quiz.q?.show || null) : sel), onTap: k => { if (quiz) { if (quiz.q?.kind === 'find' && quiz.done == null) answer(k); return; } pick(k); } });
  const pick = (k, fromIndex) => { if (!by[k]) return; sel = k; onPick?.(by[k], !!fromIndex); drawCard(); st.redraw(); if (fromIndex) { const r = st.cv.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * 0.6) st.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
  function drawCard() {
    const it = by[sel]; if (quiz) { card.replaceChildren(); return; }
    if (!it) { card.replaceChildren(h('p', { class: 'muted' }, findText || `Tap any ${noun} in the picture, or choose one from the list.`)); return; }
    const k = items.indexOf(it);
    put(card, h('div', { class: 'row between' }, h('h3', {}, it.name), h('span', { class: 'chip' }, it.group)),
      it.rows?.length ? h('dl', { class: 'facts' }, it.rows.map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])) : null,
      [].concat(it.text || []).map(t => h('p', {}, t)),
      h('div', { class: 'small muted' }, 'Source: ', [].concat(it.src).map((s, i) => [i ? ' · ' : '', srcLink(s), s.checked ? `, as of ${s.checked}` : ''])),
      h('div', { class: 'row between' }, h('button', { class: 'btn2 sm', onclick: () => pick(items[(k + items.length - 1) % items.length].id, true) }, '‹ Previous'), h('button', { class: 'btn2 sm', onclick: () => pick(items[(k + 1) % items.length].id, true) }, 'Next ›')));
  }
  const groups = [...new Set(items.map(i => i.group))];
  const index = h('details', { class: 'lab-index' }, h('summary', {}, `All ${items.length} in this lab`), groups.map(g => h('div', {}, h('div', { class: 'k' }, g), h('div', { class: 'row gap wrap' }, items.filter(i => i.group === g).map(i => h('button', { class: 'btn2 sm', onclick: () => pick(i.id, true) }, i.name))))));
  // Practice: "tap the …" and fact questions made only from the cards.
  function makeQs() {
    const f = shuffle(items.filter(i => i.tap !== false)).map(i => ({ kind: 'find', it: i, q: `Tap: ${i.name}` }));
    const facts = [];
    for (const i of items) for (const [q, key] of i.ask || []) { const val = i.rows.find(r => r[0] === key)?.[1]; const other = [...new Set(items.filter(x => x !== i && x.group === i.group).map(x => x.rows?.find(r => r[0] === key)?.[1]).filter(x => x && x !== val))]; if (val && other.length >= 2) facts.push({ kind: 'fact', it: i, q, right: val, opts: shuffle([val, ...shuffle(other).slice(0, 3)]) }); }
    const ff = shuffle(facts), out = []; while (out.length < 10 && (f.length || ff.length)) { if (f.length) out.push(f.pop()); if (out.length < 10 && ff.length) out.push(ff.pop()); } return out;
  }
  const begin = () => { quiz = { list: makeQs(), i: 0, right: 0, done: null }; nextQ(); };
  const end = () => { quiz = null; st.v.labels = true; drawBar(); drawCard(); st.redraw(); };
  function nextQ() { quiz.q = quiz.list[quiz.i]; quiz.done = null; st.v.labels = quiz.q?.kind !== 'find'; if (!quiz.q) st.v.labels = true; drawBar(); drawCard(); st.redraw(); }
  function answer(a) { const q = quiz.q, ok = q.kind === 'find' ? a === q.it.id : a === q.right; quiz.done = a; if (ok) quiz.right++; q.show = q.it.id; st.v.labels = true; if (q.kind === 'find' && !ok) onPick?.(q.it, true);
    S.data.attempts.push({ qid: `lab_${id}_${q.it.id}_${q.kind}`, topicId: topic, correct: ok, at: Date.now() }); save(); drawBar(); st.redraw();
    if (!ok) addMistake({ source: 'lab', topicId: topic, q: q.q + ' (Earth lab)', ...(q.kind === 'fact' ? { options: q.opts, answer: q.opts.indexOf(q.right), given: q.opts.indexOf(a) } : { answerText: `${q.it.name}: find it in the ${id} lab` }), explain: why(q.it), src: [].concat(q.it.src)[0] }); }
  const why = it => [].concat(it.text || []).join(' ') || it.rows.map(r => r.join(': ')).join('. ');
  function drawBar() {
    if (!quiz) { bar.replaceChildren(h('button', { class: 'btn', onclick: begin }, 'Practise (10 questions)')); return; }
    const q = quiz.q;
    if (!q) { bar.replaceChildren(h('h3', {}, `Score: ${quiz.right} / ${quiz.list.length}`), h('div', { class: 'row gap' }, h('button', { class: 'btn', onclick: begin }, 'Again'), h('button', { class: 'btn2', onclick: end }, 'Back to exploring'))); return; }
    const done = quiz.done != null, ok = done && (q.kind === 'find' ? quiz.done === q.it.id : quiz.done === q.right);
    put(bar, h('div', { class: 'row between' }, h('span', { class: 'small muted' }, `Question ${quiz.i + 1} of ${quiz.list.length} · ${quiz.right} right`), h('button', { class: 'link-btn', onclick: end }, 'stop')),
      h('h3', {}, q.q), q.kind === 'fact' ? h('div', { class: 'opts' }, q.opts.map(o => h('button', { class: 'opt' + (done ? (o === q.right ? ' right' : o === quiz.done ? ' wrong' : '') : ''), disabled: done, onclick: () => answer(o) }, o))) : done ? null : h('p', { class: 'small muted' }, 'Turn and zoom the picture if it is hidden, then tap it.'),
      done ? h('div', {}, h('p', { class: ok ? 'ok-text' : 'warn-text' }, ok ? 'Right.' : q.kind === 'find' ? `You tapped ${by[quiz.done]?.name || 'something else'}. ${q.it.name} is now marked.` : `The answer is ${q.right}.`), h('p', { class: 'small' }, why(q.it)), aiExplain(q.kind === 'fact' ? { q: q.q, options: q.opts, answer: q.opts.indexOf(q.right), explain: why(q.it), facts: q.it.rows.map(r => r.join(': ')).join('; ') } : { q: `What is ${q.it.name} and what should an HCS student remember about it?`, answerText: q.it.name, facts: why(q.it) + ' ' + q.it.rows.map(r => r.join(': ')).join('; ') }, q.kind === 'fact' ? q.opts.indexOf(quiz.done) : undefined), h('div', { class: 'small muted' }, 'Source: ', srcLink([].concat(q.it.src)[0])), h('button', { class: 'btn', onclick: () => { quiz.i++; nextQ(); } }, quiz.i + 1 < quiz.list.length ? 'Next' : 'See score')) : null);
  }
  drawBar(); drawCard();
  const el = h('div', { class: 'lab' }, h('div', { class: 'lab-main' }, st.el, controls.map(c => c.el || c), note ? h('p', { class: 'small muted' }, note) : null), h('div', { class: 'lab-side' }, card, bar, index));
  return { el, st, pick, sel: () => sel, redraw: st.redraw, setCard: drawCard, addNote: x => card.append(x) };
}

// ---- globe helpers ----
const plateCache = {};
// Which of today's continents a piece belongs to, from its present position.
function region(id, r) {
  let x = 0, y = 0, n = r.length / 2; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; } x /= n; y /= n;
  if (id === 501) return 'india'; if (id === 503) return 'ara'; if (id === 702) return 'mad'; if (id === 102 || (y > 59 && x > -60 && x < -15 && y > 66)) return 'grl'; if (y < -60) return 'ant';
  if (x > -92 && x < -30 && y < 12.5) return 'sam'; if (x > -20 && x < 52 && y < 37 && !(x > 25 && y > 33)) return 'africa'; if (x > 110 && y < -9) return 'aus'; if (x > -172 && x < -50 && y > 7) return 'nam'; return 'eur';
}
export async function loadPlates() {
  if (plateCache.p) return plateCache.p;
  const { PLATES, PLATE_T } = await import('../data/plates.js');
  const P = PLATES.map(([id, born, q, rings]) => ({ id, born, q, where: region(id, rings[0]), rings: rings.map(r => { const o = []; for (let i = 0; i < r.length; i += 2) { const a = r[i + 1] * RAD, b = r[i] * RAD, c = Math.cos(a); o.push([c * Math.cos(b), c * Math.sin(b), Math.sin(a)]); } return o; }) }));
  return plateCache.p = { P, T: PLATE_T };
}
export function plateQuat(p, T, ma) {
  let i = 0; while (i < T.length - 2 && T[i + 1] <= ma) i++; const t = clamp((ma - T[i]) / (T[i + 1] - T[i]), 0, 1), q = [0, 1, 2, 3].map(k => lerp(p.q[i * 4 + k], p.q[i * 4 + 4 + k], t)), n = Math.hypot(...q) || 1; return q.map(x => x / n);
}
// Rotate by the quaternion, then change to the stage's axes (y up).
export function plateMat([w, x, y, z]) { return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]; }
export const matPt = (m, [a, b, c]) => [m[3] * a + m[4] * b + m[5] * c, m[6] * a + m[7] * b + m[8] * c, m[0] * a + m[1] * b + m[2] * c];
export function sphere(ctx, v, { r = 1, sea = ['#5FA8DC', '#1F5F96'], x = v.cx, y = v.cy } = {}) {
  const R = v.s * r, g = ctx.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R); g.addColorStop(0, sea[0]); g.addColorStop(1, sea[1]); ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fillStyle = g; ctx.fill();
}
// Fill a ring on a globe; parts behind the edge are slid to the edge.
export function ringPath(ctx, v, pts, r = 1) {
  let any = false; const P = pts.map(p => { const q = v.p(p[0] * r, p[1] * r, p[2] * r); if (q[2] > 0) any = true; return q; }); if (!any) return false; const R = v.s * r;
  P.forEach((q, i) => { let [x, y, z] = q; if (z <= 0) { const dx = x - v.cx, dy = y - v.cy, d = Math.hypot(dx, dy) || 1; x = v.cx + dx / d * R; y = v.cy + dy / d * R; } if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); return true;
}
export function grid(v, r = 1, color = 'rgba(255,255,255,.22)', lats = [-60, -30, 0, 30, 60]) {
  const seg = f => { const o = []; for (let a = -180; a <= 180; a += 5) { const q = v.p(...f(a).map(k => k * r)); o.push(q[2] > 0 ? q : null); } v.line(o, color, 1); };
  lats.forEach(l => seg(a => ll3(l, a))); for (let m = -180; m < 180; m += 30) seg(a => ll3(a / 2, m));
}
