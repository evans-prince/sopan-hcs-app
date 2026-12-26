import { IDX, papers, displayStatus, sectionOf, unlocks, S } from '../state.js';
import { h, svg, PALETTE } from '../ui.js';

const STC = { done: ['var(--green-l)', 'var(--green)'], known: ['var(--purple-l)', 'var(--purple)'], prog: ['var(--blue-l)', 'var(--blue)'], todo: ['var(--card)', 'var(--ink2)'], lock: ['var(--soft)', 'var(--mute)'] };

export function render() {
  const el = h('div', { class: 'page' });
  let filter = sessionStorage.graphFilter || 'all', sel = null;
  const draw = () => {
    sessionStorage.graphFilter = filter;
    const topics = IDX.topics.filter(t => filter === 'all' || IDX.nodes[t].path[0] === filter);
    const set = new Set(topics);
    // layer = longest path from a root, counting only prerequisites inside the view
    const layer = {};
    const L = t => layer[t] ?? (layer[t] = Math.max(0, ...IDX.nodes[t].prereq.filter(p => set.has(p)).map(p => L(p) + 1)));
    topics.forEach(L);
    const cols = [];
    topics.forEach(t => (cols[layer[t]] ||= []).push(t));
    const secIdx = Object.fromEntries(papers().flatMap(p => IDX.children[p.id]).map((s, i) => [s, i]));
    cols.forEach(c => c.sort((a, b) => secIdx[sectionOf(a).id] - secIdx[sectionOf(b).id]));
    const NW = 190, NH = 54, GX = 70, GY = 16;
    const maxRows = Math.max(...cols.map(c => c.length));
    const W = cols.length * (NW + GX) + 40, H = maxRows * (NH + GY) + 40;
    const pos = {};
    cols.forEach((c, i) => c.forEach((t, j) => { pos[t] = { x: 20 + i * (NW + GX), y: 20 + j * (NH + GY) + ((maxRows - c.length) * (NH + GY)) / 2 }; }));
    const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'graph', role: 'img', 'aria-label': 'Dependency map of the syllabus' });
    const hl = sel ? new Set([sel, ...IDX.nodes[sel].prereq, ...unlocks(sel)]) : null;
    for (const t of topics) for (const p of IDX.nodes[t].prereq) {
      if (!set.has(p)) continue;
      const a = pos[p], b = pos[t];
      const on = hl && (t === sel || p === sel);
      g.append(svg('path', { d: `M${a.x + NW},${a.y + NH / 2} C${a.x + NW + GX / 2},${a.y + NH / 2} ${b.x - GX / 2},${b.y + NH / 2} ${b.x},${b.y + NH / 2}`, fill: 'none', stroke: on ? 'var(--blue)' : 'var(--line2)', 'stroke-width': on ? 2.5 : 1.4, 'marker-end': 'url(#arr)', opacity: hl && !on ? .25 : 1 }));
    }
    g.prepend(svg('defs', {}, svg('marker', { id: 'arr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, svg('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'var(--grey)' }))));
    for (const t of topics) {
      const n = IDX.nodes[t], ds = displayStatus(t), [bg, fg] = STC[ds], p = pos[t];
      const col = PALETTE[secIdx[sectionOf(t).id] % PALETTE.length];
      const grp = svg('g', { class: 'gnode', tabindex: 0, role: 'button', 'aria-label': n.title + ', ' + ds, opacity: hl && !hl.has(t) ? .3 : 1,
        onclick: () => { sel = sel === t ? null : t; draw(); }, ondblclick: () => { location.hash = '#/topic/' + t; },
        onkeydown: e => { if (e.key === 'Enter') location.hash = '#/topic/' + t; } });
      grp.append(svg('rect', { x: p.x, y: p.y, width: NW, height: NH, rx: 10, fill: bg, stroke: t === sel ? 'var(--blue)' : 'var(--line2)', 'stroke-width': t === sel ? 2.5 : 1 }));
      grp.append(svg('rect', { x: p.x, y: p.y, width: 6, height: NH, rx: 3, fill: col }));
      const words = n.title.split(' '); let l1 = '', l2 = '';
      for (const w of words) { if ((l1 + ' ' + w).length <= 26 && !l2) l1 = (l1 + ' ' + w).trim(); else l2 = (l2 + ' ' + w).trim(); }
      if (l2.length > 26) l2 = l2.slice(0, 25) + '…';
      grp.append(svg('text', { x: p.x + 14, y: p.y + 22, 'font-size': 12.5, 'font-weight': 600, fill: fg }, l1), svg('text', { x: p.x + 14, y: p.y + 38, 'font-size': 12.5, 'font-weight': 600, fill: fg }, l2));
      g.append(grp);
    }
    const info = sel ? (() => { const n = IDX.nodes[sel]; return h('div', { class: 'card graph-info' }, h('b', {}, n.title), h('div', { class: 'small muted' }, 'Needs: ' + (n.prereq.map(p => IDX.nodes[p].title).join(', ') || 'nothing')), h('div', { class: 'small muted' }, 'Unlocks: ' + (unlocks(sel).map(p => IDX.nodes[p].title).join(', ') || 'nothing')), h('a', { class: 'btn sm', href: '#/topic/' + sel }, 'Open topic')); })() : null;
    const viewport = h('div', { class: 'graph-vp' }, g);
    enablePanZoom(viewport, g, W, H);
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Dependency map'), h('h1', {}, 'What must come before what'),
        h('p', { class: 'muted' }, 'Read left to right: a topic opens once everything pointing into it is done. Tap a topic to light up its links; double-tap to open it. Pinch or use the buttons to zoom. You can change the links on each topic page. The AI cannot.'))),
      h('div', { class: 'row gap wrap' }, h('div', { class: 'tabs' }, [['all', 'Everything'], ...papers().map(p => [p.id, p.title])].map(([id, l]) => h('button', { class: filter === id ? 'on' : '', onclick: () => { filter = id; sel = null; draw(); } }, l))),
        h('div', { class: 'legend small' }, ...Object.entries({ done: 'Done', known: 'Known already', prog: 'In progress', todo: 'Ready', lock: 'Locked' }).map(([k, l]) => h('span', { class: 'chip', style: { background: STC[k][0], color: STC[k][1], border: '1px solid var(--line2)' } }, l)))),
      viewport, info,
      h('p', { class: 'small muted' }, 'The links are the app\'s suggested study order, not part of the official syllabus. Order computed with a topological sort; there are ' + IDX.topics.length + ' topics.'));
  };
  draw();
  return { el, title: 'Dependency map', crumb: 'Dependency map', live: true, keepScroll: true };
}

function enablePanZoom(vp, g, W, H) {
  let vb = { x: 0, y: 0, w: W, h: H };
  const set = () => g.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const zoom = (f, cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2) => { const nw = Math.min(W * 2, Math.max(300, vb.w * f)); const k = nw / vb.w; vb = { x: cx - (cx - vb.x) * k, y: cy - (cy - vb.y) * k, w: nw, h: vb.h * k }; set(); };
  vp.append(h('div', { class: 'zoom-btns' }, h('button', { class: 'btn2 sm', onclick: () => zoom(0.8), 'aria-label': 'Zoom in' }, '+'), h('button', { class: 'btn2 sm', onclick: () => zoom(1.25), 'aria-label': 'Zoom out' }, '−'), h('button', { class: 'btn2 sm', onclick: () => { vb = { x: 0, y: 0, w: W, h: H }; set(); } }, 'Fit')));
  const pts = new Map(); let last = null, lastDist = null;
  g.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); last = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointerup', e => { pts.delete(e.pointerId); lastDist = null; });
  g.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, e);
    const r = g.getBoundingClientRect(), sx = vb.w / r.width;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (lastDist) zoom(lastDist / d); lastDist = d; return;
    }
    if (last && (Math.abs(e.clientX - last.x) + Math.abs(e.clientY - last.y) > 2)) { vb.x -= (e.clientX - last.x) * sx; vb.y -= (e.clientY - last.y) * sx; set(); last = { x: e.clientX, y: e.clientY }; }
  });
  g.addEventListener('wheel', e => { e.preventDefault(); const r = g.getBoundingClientRect(); zoom(e.deltaY > 0 ? 1.1 : 0.9, vb.x + (e.clientX - r.left) / r.width * vb.w, vb.y + (e.clientY - r.top) / r.height * vb.h); }, { passive: false });
}
