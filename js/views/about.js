// About, privacy, sources and support (update 33).
import { h } from '../ui.js';
import { canReport, report, donateCard } from '../about.js';
import { MAKER } from '../config.js';
import { canSync } from '../sync.js';
const ul = (...a) => h('ul', { class: 'src-list' }, a.filter(Boolean).map(t => h('li', {}, t)));
const card = (t, ...k) => h('section', { class: 'card' }, h('h2', {}, t), ...k);
export function render() {
  const el = h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'About'), h('h1', {}, 'About Sopan'), h('p', { class: 'muted' }, 'A free study app for the Haryana Civil Services exam. No account needed, no ads.'))),
    h('div', { class: 'grid-2' },
      card('Not an official app', h('p', {}, 'Sopan is made by one person. It is not run or approved by HPSC, UPSC, HSSC, NCERT or any government.'), h('p', {}, 'For dates, rules and results, trust only the official notice. ', h('a', { href: '#/official' }, 'Links to official notices'))),
      card('It can be wrong', h('p', {}, 'Much of the content was typed, sorted or summarised with the help of AI. It is only partly checked, and not by a teacher, so mistakes are possible.'),
        ul('Answers to past papers follow the commission’s key where there is one. The question says where its answer comes from.', 'Which topic a question belongs to is our own sorting, not the commission’s.', 'Before you rely on a fact, open the source link beside it.'),
        canReport() ? h('button', { class: 'btn', onclick: () => report('General report') }, 'Report a mistake') : null),
      card('Your privacy', ul(...(canSync() ? ['If you do not sign in, your progress, notes and files stay in this browser on this device. The maker cannot see them.', 'If you sign in with Google, a copy of your progress and notes is kept on Cloudflare’s servers so your devices match. AI keys and files are never sent. Your email is not kept there. The maker could technically open the copy, but does not use, sell or share it. You can delete it at any time on the Account page.'] : ['Your progress, notes and files stay in this browser on this device. The maker cannot see them.']), 'There are no ads and no tracking code in the app.', 'If you clear this browser’s data, your progress goes too. Export a backup in Settings.',
        'If you add an AI key, what you ask is sent from your device to that AI company under its own rules. The key stays on this device and is left out of backups.', 'Maps, videos, Wikipedia, the dictionary and earthquake data come from other sites, which can see your internet address as any website can.', 'The app is hosted on GitHub Pages, which may keep visitor logs.'),
        h('div', { class: 'row gap wrap' }, h('a', { class: 'btn2 sm', href: '#/settings' }, 'Open Settings'), h('a', { class: 'btn2 sm', href: 'privacy.html' }, 'Full privacy page'))),
      card('Where the content comes from', ul('Past papers and keys: HPSC, UPSC and HSSC. Some Mains papers come from copies on other sites, and say so.', 'Facts: NCERT, government sites and Wikipedia (text under CC BY-SA 4.0), linked beside each fact.', 'Maps: Natural Earth, OpenStreetMap contributors (ODbL) and NASA.', 'Quiz and coaching sites are only linked, never copied.'),
        h('p', { class: 'small muted' }, 'Exam questions belong to the commissions that set them. If you own something here and want it changed or removed, ', canReport() ? 'write to ' + MAKER.email + '.' : 'tell the maker.')),
      donateCard()));
  return { el, title: 'About', crumb: 'About', ctx: 'app' };
}
