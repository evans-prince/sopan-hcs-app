import { phaseInfo, paceInfo, STAGES } from '../state.js';
import { targetPicker, targetLabel } from '../target.js';
import { S, buildPlan, change, today, timeDay, fmt, coverage, IDX, topicsUnder, papers, cardsDue, daysBetween, weightTable, st, prompts, sectionOf, secondsFor } from '../state.js';
import { h, icon, chip, ring, bars, pc } from '../ui.js';
import { attendanceCard } from './attendance.js';

export function render() {
  const s = S.data.settings;
  const plan = buildPlan();
  const P = phaseInfo(), dd = P.rough || P.dP < 0 ? null : P.dP;
  const dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const td = timeDay();
  const studying = Object.entries(td.ctx).reduce((a, [, v]) => a + v, 0);
  const byKind = {};
  for (const [k, v] of Object.entries(td.ctx)) { const kind = k.split(':')[0]; const t = k.split(':')[1]; const label = kind === 'topic' && IDX.nodes[t] ? sectionOf(t).title : { quiz: 'Quizzes', revision: 'Revision', book: 'Books', tool: 'Visual tools', topic: 'Topics' }[kind] || kind; byKind[label] = (byKind[label] || 0) + v; }

  const icons = { study: 'book', revise: 'repeat', review: 'repeat', quiz: 'quiz', practice: 'quiz', write: 'note' };
  const hrefs = it => it.href || (it.type === 'revise' ? '#/revision' : it.type === 'quiz' ? '#/quiz/' + it.id : '#/topic/' + it.id);
  const cta = { study: 'Start', revise: 'Revise now', review: 'Review now', quiz: 'Take quiz', practice: 'Start', write: 'Start writing' };
  const cd = (label, d) => h('div', { class: 'cd' }, h('b', {}, d == null ? '–' : d < 0 ? 'Done' : d), h('small', {}, d == null ? label + ': set the date' : d < 0 ? label : (d === 1 ? 'day' : 'days') + ' to ' + label));
  const pace = P.auto && P.chosen ? paceInfo() : null, G = STAGES[P.stage], target = P.rough || s.target?.key === 'open' ? targetLabel(s.target.key) : '';
  const months = P.rough && P.dP > 60 ? h('div', { class: 'cd' }, h('b', {}, '~' + Math.round(P.dP / 30.4)), h('small', {}, 'months to Prelims (your target)')) : P.passed ? null : cd('Prelims', P.dP);
  const phaseCard = h('section', { class: 'card phase-card' },
    h('div', { class: 'row between wrap gap' }, h('div', {}, h('div', { class: 'k' }, !P.auto ? 'Mode fixed in Settings' : P.passed ? 'Target: ' + target : target ? 'Target: ' + target : P.chosen ? 'Mode from your dates' : 'No target chosen yet'), h('h2', {}, P.phase === 'mains' ? (P.final ? 'Mains: final stretch' : 'Mains mode') : G.title)),
      P.chosen || P.dM != null ? h('div', { class: 'row gap' }, P.dP != null ? months : null, s.mainsDate ? cd('Mains', P.dM) : null) : null),
    P.passed ? h('p', { class: 'warn-text' }, 'Your target date has passed. Choose a new one so the plan can adjust.') : null,
    h('p', { class: 'small muted' }, P.phase === 'prelims' ? G.text : 'The plan weights the Mains papers, and adds one timed answer a day and an essay every Sunday' + (P.final ? ', and an essay every day in the last 30 days.' : '.')),
    pace ? h('p', { class: 'small' }, pace.pre ? ['New topics a week to finish 60 days before the exam: about ', h('b', {}, pace.wkPre), ` for Prelims (${pace.pre} left), or `, h('b', {}, pace.wkAll), ` with Mains (${pace.all} left). `, pace.shortPre ? h('span', { class: 'warn-text' }, 'Your daily time is too short for this. Add time or choose a later target.') : pace.shortAll ? h('span', { class: 'warn-text' }, 'Your daily time covers Prelims only. Mains topics will continue after the exam.') : null] : 'All Prelims topics are done. Keep revising and take mocks.') : null,
    h('button', { class: P.chosen && !P.passed ? 'btn2 sm' : 'btn', onclick: () => targetPicker() }, P.chosen ? 'Change target' : 'Choose when you will write Prelims'));
  const skip = id => change(d => { d.plan = d.plan?.day === today() ? d.plan : { day: today(), skipped: [] }; d.plan.skipped.push(id); });

  const allTopics = papers().flatMap(p => topicsUnder(p.id));
  const cov = coverage(allTopics);
  const hasPapers = weightTable('pre').total > 0;
  const noProgress = !Object.keys(S.data.status).length;

  const el = h('div', { class: 'page' },
    h('div', { class: 'page-head' },
      h('div', {}, h('div', { class: 'k' }, dateStr + (dd != null ? ` · ${dd} days to Prelims` : '')),
        h('h1', {}, s.name ? `Good to see you, ${s.name}` : "Today's plan"),
        h('p', { class: 'muted' }, 'Picked from the dependency map: only topics whose prerequisites are done, ranked by exam weight and what each unlocks, plus revision and quizzes that are due.'))),
    phaseCard,
    noProgress ? h('div', { class: 'card hint' }, h('b', {}, 'New here? Three first steps'),
      h('ol', { class: 'first-steps' },
        h('li', {}, h('b', {}, 'Tell the app what you know. '), h('a', { href: '#/syllabus' }, 'Open the syllabus'), ' and mark finished topics, so the plan starts from the right place.'),
        h('li', {}, h('b', {}, 'Try a few real questions. '), h('a', { href: '#/quiz' }, 'Quiz and practice'), ' has past papers with the commission’s answers.'),
        h('li', {}, h('b', {}, 'Come back to this page each day. '), 'It picks what to study next. Set your daily time in ', h('a', { href: '#/settings' }, 'Settings'), '.')),
      h('p', { class: 'small muted' }, 'Free, no account needed. Your progress stays on this device, so make a backup in Settings now and then. This is not an official app. ', h('a', { href: '#/install' }, 'Install it on your device'), ' · ', h('a', { href: '#/about' }, 'About and help'))) : null,
    h('div', { class: 'grid-today' },
      h('section', { class: 'card' },
        h('div', { class: 'row between' }, h('h2', {}, `Study plan · ${fmt((plan.used + plan.breaks) * 60)}`),
          h('div', { class: 'row gap' }, h('label', { class: 'small muted' }, 'Time today, with breaks ',
            h('select', { 'aria-label': 'Time budget', onchange: e => change(d => { d.settings.dailyMinutes = +e.target.value; }) },
              [60, 90, 120, 150, 180, 240, 300, 360, 420, 480, 540, 600, 660, 720, 780, 840, 900, 960, 1020, 1080, 1140, 1200].map(m => h('option', { value: m, selected: m === +s.dailyMinutes }, fmt(m * 60))))))),
        plan.breaks ? h('p', { class: 'small muted' }, `${fmt(plan.used * 60)} of study and ${fmt(plan.breaks * 60)} of breaks. The time you pick includes the breaks.`) : null,
        +s.dailyMinutes > 960 ? h('p', { class: 'small warn-text' }, `This leaves ${24 - s.dailyMinutes / 60} hours for sleep and everything else. Too little sleep makes it harder to remember what you study.`) : null,
        plan.items.length ? h('ol', { class: 'plan' }, plan.items.map((it, i) => it.type === 'break' ? h('li', { class: 'plan-break' }, h('div', { class: 'plan-n' }, '·'), h('div', { class: 'plan-body' }, h('div', { class: 'row gap wrap' }, h('b', {}, it.title), chip(it.mins + ' min')), h('div', { class: 'small muted' }, it.why))) : h('li', {},
          h('div', { class: 'plan-n' }, plan.items.slice(0, i + 1).filter(x => x.type !== 'break').length),
          h('div', { class: 'plan-body' },
            h('div', { class: 'row gap wrap' }, icon(icons[it.type], 18), h('b', {}, it.title), chip(it.mins + ' min'), it.type === 'study' && st(it.id) === 'prog' ? chip('In progress', 'info') : null),
            h('div', { class: 'small muted' }, 'Why now: ' + it.why),
            it.id && IDX.nodes[it.id] ? h('div', { class: 'small muted' }, 'Syllabus: ', IDX.nodes[it.id].path.slice(0, -1).map(x => IDX.nodes[x].title).join(' › ')) : null),
          h('div', { class: 'plan-act' }, h('a', { class: 'btn sm', href: hrefs(it) }, cta[it.type]), it.type === 'study' ? h('button', { class: 'btn2 sm', onclick: () => skip(it.id) }, 'Skip') : null)))) :
          h('p', { class: 'muted' }, 'Nothing is ready. Every topic is either done or waiting on a prerequisite.'),
        h('p', { class: 'small muted' }, `${plan.ready} topics are ready to start. Skipped topics come back tomorrow. The dependency order never changes on its own; only you can edit it.`)),
      h('div', { class: 'stack' },
        h('section', { class: 'card' }, h('div', { class: 'k' }, 'Time today (automatic)'),
          h('div', { class: 'big-row' }, h('div', {}, h('small', {}, 'In app'), h('b', {}, fmt(td.app))), h('div', {}, h('small', {}, 'Studying'), h('b', {}, fmt(studying)))),
          Object.keys(byKind).length ? bars(Object.entries(byKind).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([l, v]) => ({ label: l, value: v, display: fmt(v) }))) : h('p', { class: 'small muted' }, 'Open a topic, quiz, book or revision and the time is counted there.'),
          h('a', { class: 'btn2 sm', href: '#/timer' }, 'Open timer')),
        attendanceCard(),
        h('section', { class: 'card' }, h('div', { class: 'k' }, 'Revision due'), h('div', { class: 'stat' }, cardsDue().length + ' cards'),
          h('p', { class: 'small muted' }, 'Spaced repetition picks each card\'s next date from how well you remembered it.'),
          h('a', { class: 'btn sm', href: '#/revision' }, 'Revise now')),
        S.data.suggestions.filter(x => x.status === 'pending').length ? h('section', { class: 'card warn' }, h('div', { class: 'k' }, 'Waiting for your OK'),
          h('p', {}, `The AI suggested ${S.data.suggestions.filter(x => x.status === 'pending').length} change(s) to the syllabus. Nothing changes until you approve.`), h('a', { class: 'btn2 sm', href: '#/news' }, 'Review suggestions')) : null,
        h('section', { class: 'card' }, h('div', { class: 'k' }, 'Syllabus covered'),
          h('div', { class: 'row gap' }, ring(cov, 'Syllabus covered', 96),
            h('div', { class: 'small' }, papers().map(p => h('div', {}, p.title.replace(/\(.*\)/, '') + ': ' + pc(coverage(topicsUnder(p.id))) + '')))),
          h('p', { class: 'small muted' }, hasPapers ? 'Weighted figures are on the Progress page.' : 'Add past papers in Syllabus > Weightage to weight this by exam share.'),
          h('a', { class: 'btn2 sm', href: '#/progress' }, 'See report')))));
  return { el, title: 'Today', ctx: 'app', live: true };
}
