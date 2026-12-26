// Theme window (update 22): colours, dark mode, fonts, text size and screen filters.
// The choice lives in settings.look (so it goes into backups). A ready-made copy in localStorage lets index.html paint
// the right colours before the app loads, so there is no white flash.
import { S, change } from './state.js';

export const DEFAULT = { mode: 'light', light: 'classic', dark: 'slate', accent: 'blue', font: 'system', size: 100, line: 150, space: 0, bold: false, round: 14, calm: false, invert: true, warm: 0, dim: 0, contrast: 100, colour: 100 };
export const LIGHTS = { classic: ['Classic', '#F6F6F3', '#FFFFFF', '#16181D', '#16181D'], paper: ['Paper', '#F1E7D3', '#FBF4E4', '#33291B', '#3A2F20'], sage: ['Sage', '#E6EEE4', '#F7FBF5', '#18241B', '#1D3326'], sky: ['Sky', '#E4EDF7', '#F8FBFF', '#13202F', '#14304F'], rose: ['Rose', '#F6E8EB', '#FFF9FA', '#2B191E', '#46202C'], clear: ['High contrast', '#FFFFFF', '#FFFFFF', '#000000', '#000000'] };
export const DARKS = { slate: ['Slate', '#14161B', '#1D2027', '#E9EBF0', '#0D0F13'], black: ['Black', '#000000', '#0E0E10', '#ECECEE', '#000000'], navy: ['Navy', '#0C1424', '#141F35', '#E4EAF6', '#080E1A'], forest: ['Forest', '#0F1813', '#18241D', '#E4EEE7', '#0A110D'], coffee: ['Coffee', '#1A1410', '#261E18', '#F0E6DA', '#120D0A'], plum: ['Plum', '#17121F', '#221B2E', '#ECE6F6', '#0F0B16'] };
// accent: [name, shade for light themes, shade for dark themes]
export const ACCENTS = { blue: ['Blue', '#1F5FBF', '#8AB4F8'], teal: ['Teal', '#0B6E6E', '#6FD6CF'], green: ['Green', '#1E6E3C', '#86D79B'], purple: ['Purple', '#6A3DB0', '#C6A9F7'], pink: ['Pink', '#A92B68', '#F59BC3'], orange: ['Orange', '#9A4708', '#F7B267'], red: ['Red', '#AE2A33', '#F7A1A1'], grey: ['Grey', '#474D59', '#C5CAD5'] };
const SYS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, system-ui, sans-serif';
export const FONTS = { system: ['Device default', SYS, 'The font of your iPad or phone'], lexend: ['Lexend', `Lexend, ${SYS}`, 'Wide and calm; made for easier reading'], nunito: ['Nunito', `Nunito, ${SYS}`, 'Soft and rounded'], atkinson: ['Atkinson Hyperlegible', `"Atkinson Hyperlegible", ${SYS}`, 'Letters that are hard to mix up'], literata: ['Literata', 'Literata, Georgia, serif', 'Book style, for long reading'], georgia: ['Georgia', 'Georgia, "Times New Roman", serif', 'Classic book style, from your device'], dyslexic: ['OpenDyslexic', `OpenDyslexic, ${SYS}`, 'Heavy-bottomed letters some dyslexic readers prefer'] };
export const FILTERS = { none: ['None', {}], night: ['Night light', { warm: 45, dim: 15 }], soft: ['Soft', { contrast: 90, colour: 80, dim: 5 }], focus: ['Grey (focus)', { colour: 0 }], strong: ['Strong', { contrast: 125, colour: 110 }] };

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export function isDark(l, now = new Date()) {
  if (l.mode === 'dark') return true; if (l.mode === 'system') return !!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches; if (l.mode === 'night') { const h = now.getHours(); return h >= 19 || h < 6; } return false;
}
// Every colour of the app, worked out from five base colours and the accent.
export function palette(l, dark) {
  const [, bg, card, ink, nav] = dark ? DARKS[l.dark] || DARKS.slate : LIGHTS[l.light] || LIGHTS.classic, a = (ACCENTS[l.accent] || ACCENTS.blue)[dark ? 2 : 1], strong = !dark && l.light === 'clear';
  const tone = (light, night) => dark ? night : light, low = c => mix(card, c, dark ? 0.17 : 0.11), edge = c => mix(card, c, dark ? 0.42 : 0.35);
  const green = tone('#1A6E3C', '#7FD8A0'), amber = tone('#7A4F00', '#F2C46D'), red = tone('#AF2040', '#FF9DAE'), purple = tone('#6437B0', '#C9AEF8');
  return { '--bg': bg, '--card': card, '--ink': ink, '--nav': nav, '--ink2': mix(ink, card, 0.12), '--mute': mix(ink, card, strong ? 0.12 : dark ? 0.32 : 0.3), '--line': strong ? '#7A7A7A' : mix(card, ink, dark ? 0.16 : 0.12), '--line2': strong ? '#000000' : mix(card, ink, dark ? 0.32 : 0.22), '--grey': mix(card, ink, 0.45),
    '--soft': mix(card, ink, dark ? 0.06 : 0.04), '--track': mix(card, ink, dark ? 0.14 : 0.08), '--chip': mix(card, ink, dark ? 0.12 : 0.07), '--solid': dark ? mix(card, ink, 0.24) : ink, '--top': `rgba(${rgb(bg).join(',')},.94)`,
    '--blue': a, '--blue-d': mix(a, dark ? '#FFFFFF' : '#000000', 0.18), '--blue-l': low(a), '--blue-b': edge(a), '--blue-t': mix(a, dark ? '#FFFFFF' : '#000000', 0.3), '--on-blue': dark ? '#0B0E14' : '#FFFFFF',
    '--green': green, '--green-l': low(green), '--green-b': edge(green), '--green-t': mix(green, dark ? '#FFFFFF' : '#000000', 0.2), '--amber': amber, '--amber-l': low(amber), '--amber-s': mix(card, amber, 0.06), '--amber-b': edge(amber), '--red': red, '--red-l': low(red), '--red-b': edge(red), '--purple': purple, '--purple-l': low(purple), '--purple-b': edge(purple),
    '--nav-h': mix(nav, '#FFFFFF', 0.09), '--nav-on': mix(nav, ACCENTS[l.accent]?.[2] || '#8AB4F8', 0.24), 'color-scheme': dark ? 'dark' : 'light' };
}
export const look = () => ({ ...DEFAULT, ...(S.data?.settings?.look || {}) });
export const dayNight = () => isDark(look());
const num = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d; // a broken backup must not make the screen unreadable
let last = '';
export function apply() {
  const l = look(), dark = isDark(l), root = document.documentElement, plain = !dark && l.light === 'classic' && l.accent === 'blue';
  const vars = { ...(plain ? {} : palette(l, dark)), '--fs': num(l.size, 80, 150, 100) / 100, '--lh': num(l.line, 130, 210, 150) / 100, '--ls': num(l.space, 0, 10, 0) / 100 + 'em', '--r': num(l.round, 0, 24, 14) + 'px', '--font': (FONTS[l.font] || FONTS.system)[1] };
  const attrs = { 'data-dark': dark, 'data-bold': !!l.bold, 'data-calm': !!l.calm, 'data-invert': !!l.invert }, now = JSON.stringify([vars, attrs, l.warm, l.dim, l.contrast, l.colour]);
  if (now === last) return; last = now;
  root.removeAttribute('style'); for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  for (const [k, on] of Object.entries(attrs)) root.toggleAttribute(k, on);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', vars['--nav'] || '#16181D');
  filters(l); try { localStorage.look = JSON.stringify({ vars, attrs }); } catch { /* private mode */ }
  document.dispatchEvent(new CustomEvent('look-change'));
}
// Two see-through sheets over the whole app. They never catch taps, and nothing in the app has to be redrawn.
function filters(l) {
  const sheet = id => { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; e.setAttribute('aria-hidden', 'true'); document.body.append(e); } return e; };
  const c = num(l.contrast, 70, 150, 100), g = num(l.colour, 0, 150, 100), d = num(l.dim, 0, 60, 0), w = num(l.warm, 0, 100, 0), f = [c !== 100 && `contrast(${c / 100})`, g !== 100 && `saturate(${g / 100})`, d && `brightness(${1 - d / 100})`].filter(Boolean).join(' ');
  if (f) { const e = sheet('look-filter'); e.style.setProperty('-webkit-backdrop-filter', f); e.style.setProperty('backdrop-filter', f); } else document.getElementById('look-filter')?.remove();
  if (w) sheet('look-warm').style.background = `rgb(255,${Math.round(255 - w * 0.85)},${Math.round(255 - w * 1.75)})`; else document.getElementById('look-warm')?.remove();
}
export const setLook = p => change(d => { d.settings.look = { ...DEFAULT, ...(d.settings.look || {}), ...p }; });
export const flip = () => setLook({ mode: dayNight() ? 'light' : 'dark' });
export function startTheme() {
  apply(); S.listeners.add(apply);
  globalThis.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', apply);
  setInterval(() => { if (look().mode === 'night') apply(); }, 60000);
}
