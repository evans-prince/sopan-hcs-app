// "What do you already know?" (update 5). He ticks papers, subjects or single topics he knew before the app.
// Those become "Known already": they count towards coverage and unlock later topics, but are shown apart from
// topics studied here, get a light review schedule, and can be checked with a quiz. Shown once on first launch
// (skippable) and any time from Settings. Unticking a known topic puts it back to Not started.
import { S, IDX, emit, papers, topicsUnder, st, markKnown, change } from './state.js';
import { h, modal, toast } from './ui.js';
import { targetFields } from './target.js';

export function knownPicker({ first = false } = {}) {
  const tf = first ? targetFields() : null;
  const boxes = {}; // topic id -> checkbox
  const groups = [];
  const sync = (list, master) => { const n = list.filter(t => boxes[t].checked).length; master.checked = n === list.length && n > 0; master.indeterminate = n > 0 && n < list.length; };
  const body = h('div', { class: 'known-pick' },
    first ? [h('h3', {}, 'When do you plan to write Prelims?'), tf.el, h('h3', {}, 'What do you already know?')] : null,
    h('p', { class: 'small' }, first
      ? 'Already studied some of the syllabus before? Tick what you know well, and the app starts from there. It counts towards your progress and opens the topics that come after it. You can change this any time in Settings.'
      : 'Tick what you already knew before using the app. Untick to put a topic back to Not started. Topics you marked Done here are not changed.'),
    papers().map(p => {
      const subs = IDX.children[p.id];
      const pAll = topicsUnder(p.id);
      const pBox = h('input', { type: 'checkbox', 'aria-label': 'All of ' + p.title });
      const subEls = subs.map(sid => {
        const tops = topicsUnder(sid);
        const sBox = h('input', { type: 'checkbox', 'aria-label': 'All of ' + IDX.nodes[sid].title });
        const topEls = tops.map(t => {
          const done = st(t) === 'done';
          const b = boxes[t] = h('input', { type: 'checkbox', checked: st(t) === 'known' || done, disabled: done });
          b.onchange = () => { sync(tops, sBox); sync(pAll, pBox); };
          return h('label', { class: 'known-top' }, b, ' ', IDX.nodes[t].title, done ? h('span', { class: 'small muted' }, ' (done in the app)') : null);
        });
        sBox.onchange = () => { tops.forEach(t => { if (!boxes[t].disabled) boxes[t].checked = sBox.checked; }); sync(tops, sBox); sync(pAll, pBox); };
        groups.push(() => sync(tops, sBox));
        return h('details', { class: 'known-sub' }, h('summary', {}, h('label', { onclick: e => e.stopPropagation() }, sBox, ' ', h('b', {}, IDX.nodes[sid].title)), h('span', { class: 'small muted' }, ` ${tops.length} topics`)), h('div', { class: 'known-tops' }, topEls));
      });
      pBox.onchange = () => { pAll.forEach(t => { if (!boxes[t].disabled) boxes[t].checked = pBox.checked; }); groups.forEach(g => g()); sync(pAll, pBox); };
      groups.push(() => sync(pAll, pBox));
      return h('details', { class: 'known-paper' }, h('summary', {}, h('label', { onclick: e => e.stopPropagation() }, pBox, ' ', h('b', {}, p.title)), h('span', { class: 'small muted' }, ` ${pAll.length} topics`)), subEls);
    }));
  groups.forEach(g => g());
  const done = () => change(d => { d.settings.knownAsked = true; });
  modal(first ? 'Set up your plan' : 'Topics you already know', body, [
    { label: first ? 'Skip for now' : 'Cancel', on: () => { if (first) done(); } },
    { label: 'Save', primary: true, on: async () => {
      if (tf && !tf.save()) return false;
      const on = [], off = [];
      for (const [t, b] of Object.entries(boxes)) { if (b.disabled) continue; if (b.checked && st(t) !== 'known') on.push(t); if (!b.checked && st(t) === 'known') off.push(t); }
      if (on.length) markKnown(on, true);
      if (off.length) markKnown(off, false);
      done(); setTimeout(emit, 0); // redraw the page once this window has closed
      toast(first && tf.picked() && !on.length ? 'Your plan is set.' : on.length || off.length ? `${on.length} marked as known already${off.length ? `, ${off.length} put back to Not started` : ''}.` : 'Nothing changed.', 3500);
    } }]);
}
// First launch: nothing studied yet and the question never answered.
export function maybeAskKnown() {
  if (S.data.settings.knownAsked || Object.keys(S.data.status).length) return;
  setTimeout(() => knownPicker({ first: true }), 400);
}
