import { S, IDX, change, uid } from '../state.js';
import { TIMELINES } from '../data/content.js';
import { TOOLS } from '../data/tools.js';
import { h, icon, timeline, srcLink, modal, toast } from '../ui.js';

export function render([key]) {
  const custom = S.data.customEvents || [];
  const gem = Object.entries(S.data.visuals).filter(([, v]) => v.timeline?.length);
  const keys = [...Object.keys(TIMELINES), ...(custom.length ? ['mine'] : []), ...gem.map(([t]) => 'g:' + t)];
  let k = keys.includes(key) ? key : 'ancient';
  const el = h('div', { class: 'page' });
  const detail = h('div', {});
  const draw = () => {
    let T, note;
    if (TIMELINES[k]) { T = TIMELINES[k]; note = 'Each date links to the page it was checked against.'; }
    else if (k === 'mine') { T = { title: 'My timeline', events: S.data.customEvents }; note = 'Events you added.'; }
    else { const t = k.slice(2); T = { title: IDX.nodes[t]?.title + ' (AI)', events: S.data.visuals[t].timeline, topic: t }; note = 'Made by the AI on the topic page. Dates are not checked.'; }
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Timelines'), h('h1', {}, T.title), h('p', { class: 'muted' }, 'Tap an event to see its source and jump to its syllabus topic. The coloured strip at the bottom shows the real gaps between dates.')),
        h('button', { class: 'btn2', onclick: addEvent }, icon('plus', 16), ' Add my own event')),
      h('div', { class: 'tabs wrap' }, keys.map(x => h('a', { class: x === k ? 'on' : '', href: '#/timeline/' + x }, TIMELINES[x]?.title || (x === 'mine' ? 'My timeline' : 'AI: ' + (IDX.nodes[x.slice(2)]?.title || ''))))),
      h('section', { class: 'card' }, h('div', { class: 'h-scroll' }, timeline(T.events, { onEvent: e => showEvent(e) })), h('p', { class: 'small muted' }, note), detail),
      h('section', { class: 'card' }, h('h2', {}, 'Events and their topics'), h('p', { class: 'small muted' }, 'Every event that belongs to a syllabus topic links to it. Tap Study to open the topic.'),
        h('div', { class: 'list' }, [...T.events].sort((a, b) => a.y - b.y).map(e => h('div', { class: 'list-row tl-row' },
          h('span', {}, h('b', {}, (e.y < 0 ? -e.y + ' BCE' : e.y) + ' '), e.label, e.src?.url ? [' ', h('a', { class: 'small', href: e.src.url, target: '_blank', rel: 'noopener' }, 'source')] : null),
          e.topic && IDX.nodes[e.topic] ? h('a', { class: 'btn2 sm', href: '#/topic/' + e.topic, title: IDX.nodes[e.topic].title }, 'Study: ' + (IDX.nodes[e.topic].title.length > 34 ? IDX.nodes[e.topic].title.slice(0, 32) + '…' : IDX.nodes[e.topic].title)) : h('span', { class: 'chip mute' }, 'No syllabus topic'))))),
      h('section', { class: 'card' }, h('h2', {}, 'Other timeline tools'), h('p', { class: 'small muted' }, 'From your checked list. These open on their own sites.'),
        h('div', { class: 'tool-chips' }, [24, 25, 26].map(n => TOOLS.find(t => t.n === n)).map(t => h('a', { class: 'tool-chip', href: t.url, target: '_blank', rel: 'noopener' }, h('b', {}, '#' + t.n + ' ' + t.name), h('span', { class: 'small muted' }, t.note.slice(0, 80)), icon('ext', 14))))));
  };
  const showEvent = e => detail.replaceChildren(h('div', { class: 'tl-detail' }, h('b', {}, (e.y < 0 ? -e.y + ' BCE' : e.y) + ': ' + e.label),
    h('div', { class: 'small' }, e.src ? ['Source: ', srcLink(e.src)] : 'No source attached.'),
    e.topic && IDX.nodes[e.topic] ? h('a', { class: 'btn2 sm', href: '#/topic/' + e.topic }, 'Open topic: ' + IDX.nodes[e.topic].title) : null));
  const addEvent = () => {
    const y = h('input', { type: 'number', placeholder: 'Year (negative for BCE)' }), l = h('input', { placeholder: 'What happened' }), s = h('input', { placeholder: 'Source link or book and page' });
    const t = h('select', {}, h('option', { value: '' }, 'Link to topic (optional)'), IDX.topics.map(x => h('option', { value: x }, IDX.nodes[x].title)));
    modal('Add an event', h('div', { class: 'form' }, y, l, s, t), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => {
      if (!y.value || !l.value.trim()) return false;
      change(d => { d.customEvents = [...(d.customEvents || []), { id: uid(), y: +y.value, label: l.value.trim(), topic: t.value || null, src: s.value.trim() ? { label: s.value.trim(), url: /^https?:/.test(s.value.trim()) ? s.value.trim() : '' } : null }]; });
      location.hash = '#/timeline/mine';
    } }]);
  };
  draw();
  return { el, title: 'Timelines', crumb: 'Timelines', ctx: 'tool:' + (TIMELINES[k]?.topic || '-') + ':timeline' };
}
