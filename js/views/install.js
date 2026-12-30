// Get the app: steps for each device (update 35).
import { h, toast } from '../ui.js';
import { inst, installed, device, file } from '../install.js';
import { DOWNLOADS } from '../config.js';
import { canSync } from '../sync.js';
const APPLE = ['Open this page in Safari.', 'Tap Share (the square with an arrow). If you do not see it, tap the ••• button first.', 'Tap “Add to Home Screen”, then “Add”.', 'Open Sopan from its new icon.'];
const HOW = [
  ['iphone', 'iPhone', APPLE], ['ipad', 'iPad', APPLE],
  ['android', 'Android phone or tablet', ['Open this page in Chrome.', 'Tap the ⋮ menu.', 'Tap “Install app” or “Add to Home screen”, then “Install”.']],
  ['windows', 'Windows', ['Edge: open the ⋯ menu, then “More tools”, “Apps”, “Install this site as an app”.', 'Chrome: open the ⋮ menu, then “Cast, save and share”, “Install page as app”.', 'It then opens from the Start menu like any other app.']],
  ['mac', 'Mac', ['Safari (macOS Sonoma or newer): File menu, then “Add to Dock”.', 'Chrome: open the ⋮ menu, then “Cast, save and share”, “Install page as app”.']],
  ['linux', 'Linux or Chromebook', ['Chrome: open the ⋮ menu, then “Cast, save and share”, “Install page as app”.']],
];
const FILES = [
  ['windows', 'Windows 10 and 11', [['Download for Windows', 'Sopan-Windows.exe']], ['Open the downloaded file.', 'Windows may say “Windows protected your PC”. Tap “More info”, then “Run anyway”.', 'Click Install. Sopan opens from the Start menu.']],
  ['mac', 'Mac (macOS 13 or newer)', [['Mac with Apple chip (M1 or newer)', 'Sopan-Mac-Apple-chip.zip'], ['Mac with Intel chip', 'Sopan-Mac-Intel.zip']], ['Open the downloaded file, then drag Sopan into Applications.', 'Open Sopan. The Mac will say it cannot check the app. Click Done.', 'Go to System Settings, Privacy & Security, scroll down and click “Open Anyway”. You do this once.']],
  ...(DOWNLOADS.android ? [['android', 'Android', [['Download for Android', 'Sopan-Android.apk']], ['Open the downloaded file and tap Install.', 'If the phone asks, allow your browser to install apps. Play Protect may ask you to confirm.']]] : []),
];
const downloads = here => !DOWNLOADS.tag ? null : h('section', { class: 'card' }, h('h2', {}, 'Download the app'), h('p', {}, 'Free, from the project’s own GitHub page. Your computer shows a warning the first time, because the maker has not paid for a developer certificate.'),
  [...FILES].sort((a, b) => (b[0] === here) - (a[0] === here)).map(x => h('details', { class: 'how', open: x[0] === here }, h('summary', {}, x[1]), h('div', { class: 'row gap wrap', style: 'margin:8px 0' }, x[2].map(([label, f]) => h('a', { class: 'btn2 sm', href: file(f) }, label))), h('ol', { class: 'first-steps' }, x[3].map(t => h('li', {}, t))))),
  h('p', { class: 'small muted' }, 'iPhone and iPad: Apple does not allow free app downloads outside its store, so follow the iPhone and iPad steps on this page. ', h('a', { href: `https://github.com/${DOWNLOADS.repo}/releases`, target: '_blank', rel: 'noopener' }, 'All files and checksums')));
export function render() {
  const el = h('div', { class: 'page' }), here = device(), mine = HOW.find(x => x[0] === here), list = x => h('ol', { class: 'first-steps' }, x[2].map(t => h('li', {}, t)));
  const draw = () => el.replaceChildren(...[
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Get the app'), h('h1', {}, 'Install Sopan'), h('p', { class: 'muted' }, 'Free on every device. Download it, or add it from your browser. Both have the same features and work offline.'))),
    ['windows', 'mac'].includes(here) && !installed() ? downloads(here) : null,
    h('section', { class: 'card' }, installed() ? [h('h2', {}, 'It is installed on this device'), h('p', {}, 'New versions arrive by themselves when you open the app with internet.')]
      : [h('h2', {}, (['windows', 'mac'].includes(here) && DOWNLOADS.tag ? 'Or add it from your browser: ' : 'On this device: ') + mine[1]), inst.ask ? h('div', {}, h('button', { class: 'btn', onclick: async () => { const e = inst.ask; inst.ask = null; e.prompt(); const r = await e.userChoice; if (r?.outcome === 'accepted') toast('Installing…'); draw(); } }, 'Install now'), h('p', { class: 'small muted' }, 'Or do it by hand:')) : null, list(mine),
        ['iphone', 'ipad'].includes(here) ? h('p', { class: 'small warn-text' }, 'Install before you start studying. The installed app may start empty, because it can keep its data apart from Safari. ', canSync() ? 'Signing in moves your work across.' : 'To move work you already did, use a backup file in Settings.') : null]),
    ['windows', 'mac'].includes(here) && !installed() ? null : downloads(here),
    h('section', { class: 'card' }, h('h2', {}, 'Other devices'), HOW.filter(x => x[0] !== here).map(x => h('details', { class: 'how' }, h('summary', {}, x[1]), list(x))), h('p', { class: 'small muted' }, 'Menu names can differ a little between versions.')),
    h('section', { class: 'card' }, h('h2', {}, 'Share it'), h('p', {}, h('b', {}, 'https://princeevans.dev/sopan-hcs-app/')), h('button', { class: 'btn2 sm', onclick: async () => { const url = 'https://princeevans.dev/sopan-hcs-app/'; try { if (navigator.share) await navigator.share({ title: 'Sopan, free HCS study app', url }); else { await navigator.clipboard.writeText(url); toast('Link copied.'); } } catch {} } }, 'Share the link'))].filter(Boolean));
  draw(); document.addEventListener('install-change', draw);
  return { el, title: 'Install', crumb: 'Install', ctx: 'app', cleanup: () => document.removeEventListener('install-change', draw) };
}
