import { h, icon, toast } from '../ui.js';
import { dragSlider } from '../lab/stage.js';
import { look, setLook, palette, DEFAULT, LIGHTS, DARKS, ACCENTS, FONTS, FILTERS } from '../theme.js';

export function render() {
  const el = h('div', { class: 'page' }), marks = [];
  // Buttons are not rebuilt on each change, so a slider never loses the finger.
  const btn = (attrs, on, act, ...kids) => { const b = h('button', { ...attrs, onclick: () => { act(); sync(); } }, ...kids); marks.push(() => { b.classList.toggle('on', on()); b.setAttribute('aria-pressed', String(on())); }); return b; };
  const slide = (key, min, max, step, name, fmt) => { const s = dragSlider({ min, max, step, value: look()[key], 'aria-label': name }, v => { setLook({ [key]: v }); sync(); }); marks.push(() => s.sync(look()[key], `${name}: ${fmt(look()[key])}`)); return s.el; };
  const tick = (key, text) => { const i = h('input', { type: 'checkbox', onchange: e => { setLook({ [key]: e.target.checked }); sync(); } }); marks.push(() => { i.checked = !!look()[key]; }); return h('label', { class: 'inline' }, i, text); };
  const sw = (set, key, dark) => h('div', { class: 'swatches' }, Object.entries(set).map(([id, t]) => btn({ class: 'swatch' }, () => look()[key] === id, () => setLook({ [key]: id, ...(['light', 'dark'].includes(look().mode) ? { mode: dark ? 'dark' : 'light' } : {}) }), h('span', { class: 'mini', style: { background: t[1] } }, h('span', { style: { background: t[2], color: t[3] } }, 'Aa', h('i', { style: { background: palette({ ...look(), [key]: id }, dark)['--blue'] } }))), h('b', {}, t[0]))));
  const same = p => { const l = look(); return ['warm', 'dim', 'contrast', 'colour'].every(k => l[k] === (p[k] ?? DEFAULT[k])); };
  const pct = v => v + '%', off = v => v ? v + '%' : 'off';
  const sync = () => marks.forEach(f => f());
  el.append(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Setup'), h('h1', {}, 'Theme'), h('p', { class: 'muted' }, 'Changes show at once and stay on this device.')),
      h('button', { class: 'btn2', onclick: () => { setLook({ ...DEFAULT }); sync(); toast('Back to the original look.'); } }, 'Reset the look')),
    h('section', { class: 'card' }, h('h2', {}, 'Light or dark'), h('div', { class: 'tabs' }, [['light', 'Light'], ['dark', 'Dark'], ['system', 'Same as device'], ['night', 'Dark from 7 pm to 6 am']].map(([k, t]) => btn({}, () => look().mode === k, () => setLook({ mode: k }), t))),
      h('h3', {}, 'Light theme'), sw(LIGHTS, 'light', false), h('h3', {}, 'Dark theme'), sw(DARKS, 'dark', true),
      h('h3', {}, 'Main colour'), h('div', { class: 'accents' }, Object.entries(ACCENTS).map(([id, a]) => btn({ class: 'accent' }, () => look().accent === id, () => setLook({ accent: id }), h('i', { style: { background: a[1] } }), a[0]))),
      tick('invert', 'In dark mode, darken PDF pages and maps too')),
    h('div', { class: 'grid-2' },
      h('section', { class: 'card' }, h('h2', {}, 'Font and text'), h('div', { class: 'fonts' }, Object.entries(FONTS).map(([id, f]) => btn({ class: 'font-pick' }, () => look().font === id, () => setLook({ font: id }), h('b', { style: { fontFamily: f[1] } }, f[0]), h('span', { style: { fontFamily: f[1] } }, 'Article 356, 1857'), h('span', { class: 'small muted' }, f[2])))),
        slide('size', 85, 140, 5, 'Text size', pct), slide('line', 130, 200, 5, 'Line spacing', v => (v / 100).toFixed(2)), slide('space', 0, 8, 1, 'Letter spacing', v => v ? '+' + v : 'normal'), tick('bold', 'Thicker text'),
        h('p', { class: 'small muted' }, 'All fonts are free and work offline. Hindi text uses your device\'s own Hindi font.')),
      h('div', { class: 'stack' },
        h('section', { class: 'card' }, h('h2', {}, 'Preview'), h('div', { class: 'row gap wrap' }, h('span', { class: 'chip info' }, 'Polity'), h('span', { class: 'chip ok' }, 'Done'), h('span', { class: 'chip warn' }, 'Revise')), h('p', {}, 'Which Article deals with President\'s Rule in a State? राष्ट्रपति शासन'), h('div', { class: 'opts' }, h('div', { class: 'opt right' }, h('span', { class: 'opt-k' }, 'A'), 'Article 356'), h('div', { class: 'opt wrong' }, h('span', { class: 'opt-k' }, 'B'), 'Article 352')), h('p', { class: 'small muted' }, 'Small text looks like this. ', h('a', { href: '#/theme' }, 'A link')), h('div', { class: 'row gap' }, h('span', { class: 'btn' }, 'Main button'), h('span', { class: 'btn2' }, 'Other'))),
        h('section', { class: 'card' }, h('h2', {}, 'Screen filters'), h('div', { class: 'tabs' }, Object.values(FILTERS).map(([t, p]) => btn({}, () => same(p), () => setLook({ warm: 0, dim: 0, contrast: 100, colour: 100, ...p }), t))),
          slide('warm', 0, 100, 5, 'Warm light', off), slide('dim', 0, 60, 5, 'Dim', off), slide('contrast', 70, 140, 5, 'Contrast', pct), slide('colour', 0, 150, 10, 'Colour strength', v => v ? v + '%' : 'grey'),
          h('p', { class: 'small muted' }, 'Filters cover this app only. Warm light is for comfort; it is not a proven cure for eye strain or poor sleep.')),
        h('section', { class: 'card' }, h('h2', {}, 'Shape and motion'), slide('round', 0, 24, 2, 'Corner roundness', v => v || 'square'), tick('calm', 'Turn off animations')))));
  sync();
  document.addEventListener('look-change', sync);
  return { el, title: 'Theme', crumb: 'Theme', cleanup: () => document.removeEventListener('look-change', sync) };
}
