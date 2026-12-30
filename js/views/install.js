// Get the app: steps for each device (update 35).
import { h, toast } from '../ui.js';
import { inst, installed, device } from '../install.js';
import { canSync } from '../sync.js';
const APPLE = ['Open this page in Safari.', 'Tap Share (the square with an arrow). If you do not see it, tap the ••• button first.', 'Tap “Add to Home Screen”, then “Add”.', 'Open Sopan from its new icon.'];
const HOW = [
  ['iphone', 'iPhone', APPLE], ['ipad', 'iPad', APPLE],
  ['android', 'Android phone or tablet', ['Open this page in Chrome.', 'Tap the ⋮ menu.', 'Tap “Install app” or “Add to Home screen”, then “Install”.']],
  ['windows', 'Windows', ['Edge: open the ⋯ menu, then “More tools”, “Apps”, “Install this site as an app”.', 'Chrome: open the ⋮ menu, then “Cast, save and share”, “Install page as app”.', 'It then opens from the Start menu like any other app.']],
  ['mac', 'Mac', ['Safari (macOS Sonoma or newer): File menu, then “Add to Dock”.', 'Chrome: open the ⋮ menu, then “Cast, save and share”, “Install page as app”.']],
  ['linux', 'Linux or Chromebook', ['Chrome: open the ⋮ menu, then “Cast, save and share”, “Install page as app”.']],
];
export function render() {
  const el = h('div', { class: 'page' }), here = device(), mine = HOW.find(x => x[0] === here), list = x => h('ol', { class: 'first-steps' }, x[2].map(t => h('li', {}, t)));
  const draw = () => el.replaceChildren(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Get the app'), h('h1', {}, 'Install Sopan'), h('p', { class: 'muted' }, 'Free on every device. No app store needed. It gets its own icon, opens full screen and works offline.'))),
    h('section', { class: 'card' }, installed() ? [h('h2', {}, 'It is installed on this device'), h('p', {}, 'New versions arrive by themselves when you open the app with internet.')]
      : [h('h2', {}, 'On this device: ' + mine[1]), inst.ask ? h('div', {}, h('button', { class: 'btn', onclick: async () => { const e = inst.ask; inst.ask = null; e.prompt(); const r = await e.userChoice; if (r?.outcome === 'accepted') toast('Installing…'); draw(); } }, 'Install now'), h('p', { class: 'small muted' }, 'Or do it by hand:')) : null, list(mine),
        ['iphone', 'ipad'].includes(here) ? h('p', { class: 'small warn-text' }, 'Install before you start studying. The installed app may start empty, because it can keep its data apart from Safari. ', canSync() ? 'Signing in moves your work across.' : 'To move work you already did, use a backup file in Settings.') : null]),
    h('section', { class: 'card' }, h('h2', {}, 'Other devices'), HOW.filter(x => x[0] !== here).map(x => h('details', { class: 'how' }, h('summary', {}, x[1]), list(x))), h('p', { class: 'small muted' }, 'Menu names can differ a little between versions.')),
    h('section', { class: 'card' }, h('h2', {}, 'Share it'), h('p', {}, h('b', {}, 'https://princeevans.dev/sopan-hcs-app/')), h('button', { class: 'btn2 sm', onclick: async () => { const url = 'https://princeevans.dev/sopan-hcs-app/'; try { if (navigator.share) await navigator.share({ title: 'Sopan, free HCS study app', url }); else { await navigator.clipboard.writeText(url); toast('Link copied.'); } } catch {} } }, 'Share the link')));
  draw(); document.addEventListener('install-change', draw);
  return { el, title: 'Install', crumb: 'Install', ctx: 'app', cleanup: () => document.removeEventListener('install-change', draw) };
}
