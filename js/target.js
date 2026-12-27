// "When do you plan to write Prelims?" (update 26). A target far away gives a slower, wider plan; a near one a sharper one.
// A target like "about 2 years" is the user's own guess, kept apart from settings.prelimsDate, which is only for a real, announced date.
import { S, change, emit, save, addDays, today, phaseInfo, STAGES } from './state.js';
import { h, modal, toast } from './ui.js';

export const TARGETS = [
  ['6m', 'Within 6 months', 180, 'Prelims first: daily CSAT, a full mock every Sunday, very little new Mains work.'],
  ['1y', 'About 1 year', 365, 'Finish the Prelims syllabus with some Mains topics alongside. CSAT every other day.'],
  ['2y', 'About 2 years', 730, 'Build the base slowly: Prelims and Mains topics together, CSAT every third day, one Mains answer a week.'],
  ['3y', '3 years or more', 1095, 'The same base plan with more time. It speeds up by itself in the last year.'],
  ['date', 'I know the exact date', null, 'For an announced exam. The plan counts the days.'],
  ['open', 'Not decided yet', null, 'A steady base plan with no countdown. Choose a target any time.'],
];
export const targetLabel = k => TARGETS.find(t => t[0] === k)?.[1] || '';

// The choices as a form part, so Settings, Today and the first-launch window can share it. save() returns false if a date is missing.
export function targetFields() {
  const s = S.data.settings; let pick = s.prelimsDate ? 'date' : s.target?.key || '';
  const err = h('p', { class: 'small warn-text', role: 'alert', hidden: true }), say = t => { err.textContent = t; err.hidden = !t; };
  const dateIn = h('input', { type: 'date', value: s.prelimsDate || '', min: today(), 'aria-label': 'Prelims date' });
  const dateRow = h('label', { hidden: pick !== 'date' }, 'Prelims date', dateIn);
  const el = h('div', { class: 'target-pick' },
    h('div', { role: 'radiogroup', 'aria-label': 'When do you plan to write Prelims?' }, TARGETS.map(([k, label, , what]) => h('label', { class: 'target-opt' },
      h('input', { type: 'radio', name: 'target', value: k, checked: pick === k, onchange: () => { pick = k; dateRow.hidden = k !== 'date'; say(''); } }),
      h('span', {}, h('b', {}, label), h('span', { class: 'small muted' }, what))))),
    dateRow, err,
    h('p', { class: 'small muted' }, 'HCS Prelims has no fixed month: the last four were in July 2022, May 2023, February 2024 and 2026. Add the real date when HPSC announces it.'));
  return { el, picked: () => pick, save: () => {
    if (!pick) return true;
    if (pick === 'date' && !dateIn.value) { say('Choose the date, or pick one of the other options.'); return false; }
    if (pick === 'date' && dateIn.value < today()) { say('That date has passed. Choose a future date.'); return false; }
    const days = TARGETS.find(t => t[0] === pick)[2], same = s.target?.key === pick;
    change(d => { const x = d.settings; x.prelimsDate = pick === 'date' ? dateIn.value : ''; if (!same || pick === 'date' || phaseInfo().passed) x.target = { key: pick, date: days ? addDays(today(), days) : '', set: today() }; x.focus = 'auto'; });
    save(true); // at once, in case the app is closed right away
    return true;
  } };
}
export function targetPicker(after = () => {}) {
  const f = targetFields();
  modal('When do you plan to write Prelims?', f.el, [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => {
    if (!f.picked()) { toast('Pick one option first.'); return false; }
    if (!f.save()) return false;
    toast('Plan set: ' + STAGES[phaseInfo().stage].title + '.', 3500); after(); setTimeout(emit, 0); // pages do not redraw while a window is open
  } }]);
}
