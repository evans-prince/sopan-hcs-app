// Small DOM helpers and the app's own visual components (mind map, timeline, charts).
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// One way to show a share as a percentage everywhere: two decimals, so 0.0042 shows as 0.42%, not 0%.
export const pc = (frac, digits = 2) => (Number.isFinite(frac) ? (frac * 100).toFixed(digits) : '0.00') + '%';
// Width for a bar: anything above zero stays at least a sliver wide, so tiny shares are still visible.
export const barW = frac => frac > 0 ? `max(3px, ${(Math.min(1, frac) * 100).toFixed(2)}%)` : '0%';
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// The browser prints the word "null" when a missing part is handed to replaceChildren or append. Leave such parts out, on every screen.
if (typeof HTMLElement !== 'undefined') { const E = Object.getPrototypeOf(HTMLElement.prototype); for (const m of ['replaceChildren', 'append', 'prepend']) { const old = E[m]; if (old && !old.skipsNull) { E[m] = function (...a) { return old.apply(this, a.filter(x => x !== null && x !== undefined && x !== false)); }; E[m].skipsNull = true; } } }
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(9)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k));
  return el;
}

export function toast(msg, ms = 2600) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add('on'));
  setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 300); }, ms);
}

export function modal(title, body, actions = []) {
  const close = () => wrap.remove();
  const wrap = h('div', { class: 'modal-wrap', onclick: e => { if (e.target === wrap) close(); } },
    h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'modal-head' }, h('h2', {}, title), h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: close }, icon('x'))),
      h('div', { class: 'modal-body' }, body),
      actions.length ? h('div', { class: 'modal-foot' }, actions.map(a => h('button', { class: a.primary ? 'btn' : 'btn2', onclick: async () => { const r = await a.on?.(); if (r !== false) close(); } }, a.label))) : null));
  document.body.append(wrap);
  setTimeout(() => wrap.querySelector('input,textarea,select,button.btn')?.focus(), 30);
  return close;
}

// The figure or the passage link that belongs to a question (real CSAT papers).
export const qExtra = q => q?.fig ? h('img', { class: 'q-fig', src: q.fig, alt: 'Figure for this question, from the exam booklet', loading: 'lazy' }) : q?.pass ? h('p', { class: 'small' }, h('a', { href: q.pass, target: '_blank', rel: 'noopener' }, 'Open the passage in HPSC’s booklet'), ' (needs internet)') : null;
export function confirmBox(title, text, okLabel = 'OK') {
  return new Promise(res => modal(title, h('p', {}, text), [{ label: 'Cancel', on: () => res(false) }, { label: okLabel, primary: true, on: () => res(true) }]));
}

// Minimal markdown: headings, bold, italics, lists, links, line breaks. Input is escaped first.
export function md(src) {
  let s = esc(src || '');
  s = s.replace(/^### (.*)$/gm, '<h4>$1</h4>').replace(/^## (.*)$/gm, '<h3>$1</h3>').replace(/^# (.*)$/gm, '<h3>$1</h3>');
  s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>');
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  s = s.replace(/(^|\n)((?:[-*] .*(?:\n|$))+)/g, (m, p, block) => p + '<ul>' + block.trim().split('\n').map(l => '<li>' + l.replace(/^[-*] /, '') + '</li>').join('') + '</ul>');
  s = s.replace(/(^|\n)((?:\d+\. .*(?:\n|$))+)/g, (m, p, block) => p + '<ol>' + block.trim().split('\n').map(l => '<li>' + l.replace(/^\d+\. /, '') + '</li>').join('') + '</ol>');
  return s.replace(/\n{2,}/g, '<br><br>').replace(/\n/g, '<br>');
}

export const chip = (text, tone = '') => h('span', { class: 'chip ' + tone }, text);
export const statusChip = s => ({ done: chip('Done', 'ok'), known: chip('Known already', 'known'), prog: chip('In progress', 'info'), todo: chip('Ready', ''), lock: chip('Locked', 'mute') }[s]);
export const srcLink = (s, label) => s?.url ? h('a', { class: 'src-link', href: s.url, target: '_blank', rel: 'noopener' }, label || s.label || s.name) : h('span', { class: 'src-link' }, label || s?.label || s?.name || '');

const ICONS = {
  calc: 'M5 3h14v18H5zM8 7h8v3H8zM8.500 14h.01M12 14h.01M15.500 14h.01M8.500 17.500h.01M12 17.500h.01M15.500 17.500h.01', dict: 'M5 4a2 2 0 012-2h12v18H7a2 2 0 00-2 2zM9 14l3-8 3 8M10 11.500h4', wiki: 'M3 6l5 13 4-10 4 10 5-13M1.500 6h4M10 6h4M18.500 6h4',
  cal: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4', theme: 'M12 3a9 9 0 100 18c1.500 0 2-1 1.500-2-.8-1.500.2-3 1.800-3H18a3 3 0 003-3c0-5.500-4-10-9-10zM7.500 11h.01M10 7.500h.01M14.500 7.500h.01M17 11h.01', moon: 'M20 14.500A8.500 8.500 0 119.500 4a7 7 0 0010.500 10.500z', sun: 'M12 8a4 4 0 110 8 4 4 0 010-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M19 5l-1.400 1.400M6.400 17.600L5 19',
  folder: 'M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  home: 'M3 11l9-8 9 8M5 10v10h14V10', book: 'M4 4h11a3 3 0 013 3v13H7a3 3 0 01-3-3zM4 17a3 3 0 013-3h11', tree: 'M6 3v18M6 7h8M6 13h8M6 19h8M14 5h6v4h-6zM14 11h6v4h-6zM14 17h6v4h-6z',
  graph: 'M5 5h4v4H5zM15 5h4v4h-4zM10 15h4v4h-4zM7 9l5 6M17 9l-5 6', timer: 'M12 8v5l3 2M9 2h6M12 4a9 9 0 110 18 9 9 0 010-18z', repeat: 'M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3',
  quiz: 'M9 9a3 3 0 115 2c-1 1-2 1.5-2 3M12 18h.01M12 2a10 10 0 110 20 10 10 0 010-20z', note: 'M5 3h10l4 4v14H5zM15 3v4h4M8 12h8M8 16h6', chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  clock: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4', globe: 'M12 2a10 10 0 110 20 10 10 0 010-20zM2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20', map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  news: 'M4 5h13v14H6a2 2 0 01-2-2zM17 9h3v8a2 2 0 01-2 2M7 9h7M7 13h7M7 16h4', tools: 'M14 6l4 4M3 21l7-7M14 3l7 7-4 4-7-7zM10 14l-3 3', gear: 'M12 9a3 3 0 110 6 3 3 0 010-6zM19 12l2-1-1-3-2 .2-1.3-1.3.2-2-3-1-1 2h-1.8l-1-2-3 1 .2 2L6 7.2 4 7l-1 3 2 1v2l-2 1 1 3 2-.2 1.3 1.3-.2 2 3 1 1-2h1.8l1 2 3-1-.2-2 1.3-1.3 2 .2 1-3-2-1z',
  search: 'M11 4a7 7 0 110 14 7 7 0 010-14zM21 21l-5-5', x: 'M6 6l12 12M18 6L6 18', mistake: 'M12 3a9 9 0 110 18 9 9 0 010-18zM12 7.5v6M12 16.5v.5', menu: 'M4 6h16M4 12h16M4 18h16', play: 'M7 5l12 7-12 7z', pause: 'M7 5h3v14H7zM14 5h3v14h-3z', spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  quote: 'M7 7h4v4c0 3-1.5 5-4 6M15 7h4v4c0 3-1.5 5-4 6',
  plus: 'M12 5v14M5 12h14', ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0', upload: 'M12 16V4M7 9l5-5 5 5M4 20h16', chev: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6',
};
export function icon(name, size = 20) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ICONS[name] || ''); s.append(p);
  return s;
}

const svgNS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(svgNS, tag);
  for (const [k, v] of Object.entries(attrs)) { if (v == null) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v); }
  for (const k of kids.flat(9)) if (k != null) el.append(k.nodeType ? k : document.createTextNode(k));
  return el;
}
function wrapText(text, max = 18) {
  const words = String(text).split(/\s+/), lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) lines.push(cur);
  return lines.slice(0, 4);
}
const PALETTE = ['#1F5FBF', '#0F8A6A', '#B5651D', '#8A3FB8', '#C23B5A', '#2C7A8C', '#6B7A1F', '#A8502A'];

// Mind map: { center: 'Topic', branches: [{ label, children: [string | {label}] }] } -> radial SVG
export function mindMap(data, { onNode } = {}) {
  const W = 1000, H = 680, cx = W / 2, cy = H / 2;
  const br = data.branches || [];
  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'mindmap', role: 'img', 'aria-label': 'Mind map of ' + data.center });
  const n = Math.max(br.length, 1);
  br.forEach((b, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const bx = cx + Math.cos(a) * 230, by = cy + Math.sin(a) * 190;
    const col = PALETTE[i % PALETTE.length];
    g.append(svg('path', { d: `M${cx},${cy} Q${(cx + bx) / 2 + Math.sin(a) * 30},${(cy + by) / 2 - Math.cos(a) * 30} ${bx},${by}`, stroke: col, 'stroke-width': 4, fill: 'none', opacity: .7 }));
    const kids = (b.children || []).slice(0, 6);
    kids.forEach((k, j) => {
      const spread = Math.min(1.1, 0.28 * kids.length);
      const ka = a + (kids.length > 1 ? (j / (kids.length - 1) - 0.5) * spread : 0);
      const kx = bx + Math.cos(ka) * 150, ky = by + Math.sin(ka) * 105;
      g.append(svg('line', { x1: bx, y1: by, x2: kx, y2: ky, stroke: col, 'stroke-width': 1.5, opacity: .6 }));
      const label = typeof k === 'string' ? k : k.label;
      const lines = wrapText(label, 20);
      const t = svg('text', { x: kx, y: ky - (lines.length - 1) * 7, 'text-anchor': Math.cos(ka) < -0.2 ? 'end' : Math.cos(ka) > 0.2 ? 'start' : 'middle', class: 'mm-leaf' });
      lines.forEach((l, li) => t.append(svg('tspan', { x: kx + (Math.cos(ka) > 0.2 ? 6 : Math.cos(ka) < -0.2 ? -6 : 0), dy: li ? 14 : 0 }, l)));
      g.append(svg('circle', { cx: kx, cy: ky, r: 3.5, fill: col }), t);
    });
    const lines = wrapText(b.label, 16);
    const bw = Math.max(...lines.map(l => l.length)) * 7.4 + 22, bh = lines.length * 16 + 14;
    const grp = svg('g', { class: 'mm-branch', tabindex: 0, onclick: () => onNode?.(b) });
    grp.append(svg('rect', { x: bx - bw / 2, y: by - bh / 2, width: bw, height: bh, rx: 10, fill: col }));
    const t = svg('text', { x: bx, y: by - (lines.length - 1) * 8 + 5, 'text-anchor': 'middle', fill: '#fff', 'font-weight': 600, 'font-size': 13 });
    lines.forEach((l, li) => t.append(svg('tspan', { x: bx, dy: li ? 16 : 0 }, l)));
    grp.append(t); g.append(grp);
  });
  const lines = wrapText(data.center, 18);
  const cw = Math.max(...lines.map(l => l.length)) * 9 + 30, ch = lines.length * 20 + 20;
  g.append(svg('rect', { x: cx - cw / 2, y: cy - ch / 2, width: cw, height: ch, rx: 14, fill: 'var(--solid)' }));
  const ct = svg('text', { x: cx, y: cy - (lines.length - 1) * 10 + 6, 'text-anchor': 'middle', fill: '#fff', 'font-weight': 700, 'font-size': 16 });
  lines.forEach((l, li) => ct.append(svg('tspan', { x: cx, dy: li ? 20 : 0 }, l)));
  g.append(ct);
  return g;
}

// Timeline: events [{ y, end?, label, topic?, src? }] -> horizontal SVG with alternating labels.
export function timeline(events, { onEvent, fmtYear } = {}) {
  const ev = [...events].sort((a, b) => a.y - b.y);
  const fy = fmtYear || (y => y < 0 ? `${-y} BCE` : `${y}`);
  const minY = Math.min(...ev.map(e => e.y)), maxY = Math.max(...ev.map(e => e.end ?? e.y));
  const W = Math.max(900, ev.length * 150), H = 330, pad = 70, axis = 165;
  // place events evenly by order, but show true years; a proportional bar shows the real spacing
  const xs = ev.map((e, i) => pad + (i / Math.max(ev.length - 1, 1)) * (W - pad * 2));
  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'timeline', role: 'img', 'aria-label': 'Timeline' });
  g.append(svg('line', { x1: pad - 30, y1: axis, x2: W - pad + 30, y2: axis, stroke: 'var(--ink2)', 'stroke-width': 3, 'stroke-linecap': 'round' }));
  ev.forEach((e, i) => {
    const x = xs[i], up = i % 2 === 0, col = PALETTE[i % PALETTE.length];
    const grp = svg('g', { class: 'tl-ev', tabindex: 0, onclick: () => onEvent?.(e) });
    grp.append(svg('line', { x1: x, y1: axis, x2: x, y2: up ? axis - 50 : axis + 50, stroke: col, 'stroke-width': 2 }));
    grp.append(svg('circle', { cx: x, cy: axis, r: 8, fill: 'var(--card)', stroke: col, 'stroke-width': 3 }));
    const yl = svg('text', { x, y: up ? axis - 58 : axis + 70, 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 14, fill: col }, fy(e.y) + (e.end != null ? '–' + fy(e.end) : ''));
    const lines = wrapText(e.label, 22);
    const t = svg('text', { x, y: up ? axis - 76 - (lines.length - 1) * 15 : axis + 88, 'text-anchor': 'middle', 'font-size': 12.5, fill: 'var(--ink2)' });
    lines.forEach((l, li) => t.append(svg('tspan', { x, dy: li ? 15 : 0 }, l)));
    grp.append(yl, t); g.append(grp);
  });
  // proportional strip
  const sy = H - 22, span = (maxY - minY) || 1;
  g.append(svg('line', { x1: pad, y1: sy, x2: W - pad, y2: sy, stroke: 'var(--line2)', 'stroke-width': 6, 'stroke-linecap': 'round' }));
  ev.forEach((e, i) => {
    const x1 = pad + ((e.y - minY) / span) * (W - pad * 2), x2 = pad + (((e.end ?? e.y) - minY) / span) * (W - pad * 2);
    g.append(svg('line', { x1, y1: sy, x2: Math.max(x2, x1 + 3), y2: sy, stroke: PALETTE[i % PALETTE.length], 'stroke-width': 6, 'stroke-linecap': 'round' }));
  });
  g.append(svg('text', { x: pad, y: sy - 10, 'font-size': 11, fill: 'var(--mute)' }, 'True spacing in years: ' + fy(minY) + ' to ' + fy(maxY)));
  return g;
}

// Horizontal bar list: [{ label, value, display?, color? }]
export function bars(rows, { max } = {}) {
  const m = max ?? Math.max(1, ...rows.map(r => r.value));
  return h('div', { class: 'bars' }, rows.map((r, i) => h('div', { class: 'bar-row' },
    h('div', { class: 'bar-label' }, r.href ? h('a', { href: r.href }, r.label) : r.label),
    h('div', { class: 'bar-track' }, h('div', { class: 'bar-fill', style: { width: barW(r.value / m), background: r.color || PALETTE[i % PALETTE.length] } })),
    h('div', { class: 'bar-val' }, r.display ?? String(r.value)))));
}
export function ring(pct, label, size = 120) {
  const r = size / 2 - 10, c = 2 * Math.PI * r;
  return svg('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, role: 'img', 'aria-label': `${label}: ${pc(pct)}` },
    svg('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: 'var(--track)', 'stroke-width': 12 }),
    svg('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: 'var(--blue)', 'stroke-width': 12, 'stroke-dasharray': `${pct > 0 ? Math.max(c * pct, 3) : 0} ${c}`, transform: `rotate(-90 ${size / 2} ${size / 2})`, 'stroke-linecap': 'round' }),
    svg('text', { x: size / 2, y: size / 2 + 7, 'text-anchor': 'middle', 'font-size': size < 120 ? 17 : 20, 'font-weight': 700, fill: 'var(--ink)' }, pc(pct)));
}
export { PALETTE };
