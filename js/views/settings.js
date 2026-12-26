import { S, change, save, replaceAll, rebuildIndex, emit, IDX, uid, today } from '../state.js';
import { fileGet, filePut, fileKeys, storageInfo, askPersist } from '../db.js';
import { h, icon, toast, confirmBox, modal } from '../ui.js';
import * as N from '../notify.js';
import * as G from '../gemini.js';

export function render() {
  const el = h('div', { class: 'page' });
  const s = S.data.settings;
  const set = (k, v) => change(d => { d.settings[k] = v; });
  const draw = async () => {
    const info = await storageInfo();
    const keyIn = h('input', { type: 'password', value: s.geminiKey, placeholder: 'Paste your key from Google AI Studio', autocomplete: 'off', 'aria-label': 'Gemini API key' });
    const keyOut = h('div', { class: 'small' });
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Settings'), h('h1', {}, 'Settings'))),
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, h('h2', {}, 'You and your exam'),
          h('label', {}, 'Your name (optional)', h('input', { value: s.name, onchange: e => set('name', e.target.value.trim()) })),
          h('label', {}, 'Prelims date (for the countdown)', h('input', { type: 'date', value: s.prelimsDate, onchange: e => set('prelimsDate', e.target.value) })),
          h('label', {}, 'Study time per day for the plan', h('select', { onchange: e => set('dailyMinutes', +e.target.value) }, [60, 90, 120, 180, 240, 300, 360, 480].map(m => h('option', { value: m, selected: +s.dailyMinutes === m }, m / 60 + ' h')))),
          h('label', {}, 'Plan focus', h('select', { onchange: e => set('focus', e.target.value) }, [['prelims', 'Prelims first (GS Paper I weighted most)'], ['mains', 'Mains first (after clearing Prelims)']].map(([v, l]) => h('option', { value: v, selected: (s.focus || 'prelims') === v }, l)))),
          h('label', {}, 'Timer: pause by itself after no activity for', h('select', { onchange: e => set('idleMin', +e.target.value) }, [[5, '5 minutes'], [10, '10 minutes'], [15, '15 minutes'], [30, '30 minutes'], [60, '1 hour'], [0, 'Never pause']].map(([v, l]) => h('option', { value: v, selected: +s.idleMin === v }, l)))),
          h('p', { class: 'small muted' }, 'The timer always runs on its own while the app is open on screen. Stop or reset it on the Timer page.')),
        h('section', { class: 'card' }, h('h2', {}, 'Gemini (your own key)'),
          h('p', { class: 'small' }, 'Get a free key at ', h('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener' }, 'Google AI Studio'), '. The key is saved only in this app\'s storage on this device and is sent only to Google\'s Gemini API when you ask for help.'),
          h('div', { class: 'row gap' }, keyIn, h('button', { class: 'btn2 sm', onclick: e => { keyIn.type = keyIn.type === 'password' ? 'text' : 'password'; e.target.textContent = keyIn.type === 'password' ? 'Show' : 'Hide'; } }, 'Show')),
          h('div', { class: 'row gap' }, h('button', { class: 'btn sm', onclick: () => { set('geminiKey', keyIn.value.trim()); toast('Key saved on this device.'); } }, 'Save key'),
            h('button', { class: 'btn2 sm', onclick: async () => { set('geminiKey', keyIn.value.trim()); keyOut.textContent = 'Testing…'; try { const r = await G.ask('Reply with the single word: ready'); keyOut.textContent = 'Works. Gemini said: ' + r.trim().slice(0, 40); } catch (e) { keyOut.textContent = 'Did not work: ' + e.message; } } }, 'Test key'),
            s.geminiKey ? h('button', { class: 'btn2 sm', onclick: () => { set('geminiKey', ''); draw(); toast('Key removed.'); } }, 'Remove key') : null),
          keyOut,
          h('label', {}, 'Model', h('select', { onchange: e => { change(d => { d.settings.geminiModel = e.target.value; d.settings.modelChosen = true; }); } }, MODELS.map(([m, l]) => h('option', { value: m, selected: s.geminiModel === m }, l)), !MODELS.some(([m]) => m === s.geminiModel) ? h('option', { selected: true, value: s.geminiModel }, s.geminiModel + ' (your own)') : null)),
          h('p', { class: 'small muted' }, 'Model list from Google\'s Gemini models page (last updated 28 Oct 2026). Google limits the 2.5 models to projects that used them before, so a new key may be refused on them.'),
          h('button', { class: 'link-btn small', onclick: () => { const m = prompt('Model name exactly as Google lists it', s.geminiModel); if (m) { change(d => { d.settings.geminiModel = m.trim(); d.settings.modelChosen = true; }); draw(); } } }, 'Use another model name'),
          h('label', { class: 'inline' }, h('input', { type: 'checkbox', checked: s.geminiSendNotes, onchange: e => set('geminiSendNotes', e.target.checked) }), ' Send my notes on a topic to Gemini for better answers'),
          h('div', { class: 'warn-text small' }, 'Privacy: on Gemini\'s free tier, Google says it may use what you send to improve its products, and people may review it. Do not send anything private. Check Google\'s current Gemini API terms.'),
          h('p', { class: 'small muted' }, '"Find study sources with Gemini" uses Google Search grounding. Google\'s pricing page (checked 26 Dec 2026) says grounding is not available on the free tier; with billing on, the first 5,000 searches a month are free, then $14 per 1,000. On a free key the app suggests searches to run instead.'),
          h('p', { class: 'small muted' }, 'Gemini can explain, quiz, draw and suggest. It cannot change the syllabus or its order; its news suggestions wait for your approval.'))),
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, h('h2', {}, 'Reminders'),
          h('p', { class: 'small' }, 'In the app, banners already tell you to revise or take a quiz at the right moment.'),
          h('p', { class: 'small' }, 'System notifications work while the app is open in the background, after you allow them. On iPad this needs the app on the Home Screen (iPadOS 16.4 or later).'),
          h('div', { class: 'row gap' }, N.supported() ? h('button', { class: 'btn2 sm', onclick: async () => { const r = await N.enable(); toast(r === 'granted' ? 'Notifications on.' : r === 'unsupported' ? 'This browser cannot show notifications.' : 'Notifications were not allowed.'); draw(); } }, icon('bell', 16), s.notify && Notification.permission === 'granted' ? ' Notifications on' : ' Allow notifications') : h('span', { class: 'small muted' }, 'This browser does not support notifications here (on iPad: add to Home Screen first).'),
            s.notify ? h('button', { class: 'btn2 sm', onclick: () => N.show('Sopan test', 'Notifications are working.') }, 'Send a test') : null),
          h('p', { class: 'small' }, 'A web app cannot wake itself up when closed. For a daily nudge that always arrives, add a repeating reminder to your calendar:'),
          h('div', { class: 'row gap' }, h('input', { type: 'time', value: s.remindTime, onchange: e => set('remindTime', e.target.value), 'aria-label': 'Reminder time' }),
            h('button', { class: 'btn2 sm', onclick: () => { const a = h('a', { href: URL.createObjectURL(N.icsDaily(s.remindTime)), download: 'sopan-daily-study.ics' }); document.body.append(a); a.click(); a.remove(); } }, 'Download calendar reminder')),
          h('p', { class: 'small muted' }, 'Open the downloaded file and choose Add to Calendar. Home Screen widgets are not possible for a web app, so they are left out as you decided.')),
        h('section', { class: 'card' }, h('h2', {}, 'Backup and moving between devices'),
          h('p', { class: 'small' }, 'Everything is stored only on this device, in this browser. Your iPad and Mac do not sync. To move your work: export a backup here, send the file to the other device (AirDrop, Files, iCloud Drive), and import it there. Importing replaces what is on that device.'),
          h('div', { class: 'row gap wrap' }, h('button', { class: 'btn sm', onclick: () => exportAll(false) }, 'Export progress and notes'), h('button', { class: 'btn2 sm', onclick: () => exportAll(true) }, 'Export with books and files'), h('button', { class: 'btn2 sm', onclick: importAll }, 'Import a backup')),
          h('p', { class: 'small' }, s.lastExport ? `Last backup: ${new Date(s.lastExport).toLocaleDateString()}. A reminder appears when it is a week old.` : 'No backup yet. A reminder appears once a week until you make one.'),
          h('p', { class: 'small' }, `Storage used: ${mb(info.usage)} of about ${mb(info.quota)}. ${info.persisted ? 'Marked persistent.' : 'Not marked persistent yet.'}`),
          !info.persisted ? h('button', { class: 'btn2 sm', onclick: async () => { const ok = await askPersist(); toast(ok ? 'Storage marked persistent.' : 'The browser did not allow it. On iPad, add the app to the Home Screen.'); draw(); } }, 'Ask the browser to keep my data') : null,
          h('p', { class: 'small muted' }, 'If you later want automatic sync between iPad and Mac, that needs an online account and storage service. Tell me if you want it.'))),
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, h('h2', {}, 'Syllabus'),
          h('p', { class: 'small' }, 'Paper and subject headings follow published summaries of the HCS syllabus; topic breakdown and prerequisites are the app\'s suggestion. Check the headings against the HPSC notification and rename anything here.'),
          h('div', { class: 'row gap wrap' }, h('button', { class: 'btn2 sm', onclick: renameNodes }, 'Rename headings or topics'), h('button', { class: 'btn2 sm', onclick: addTopic }, 'Add a topic'),
            h('button', { class: 'btn2 sm', onclick: async () => { if (await confirmBox('Reset the order?', 'All prerequisite links go back to the app\'s defaults. Your progress stays.', 'Reset')) { S.data.syllabusEdits.prereq = {}; rebuildIndex(); save(); emit(); toast('Order reset.'); } } }, 'Reset order to default')),
          h('p', { class: 'small muted' }, `${IDX.topics.length} topics, ${S.data.syllabusEdits.added.length} added by you or approved from Gemini suggestions.`),
          h('div', { class: 'k' }, 'Demo numbers'),
          h('p', { class: 'small' }, 'To see how the weightage table and weighted plan behave before you add real papers, load clearly marked made-up numbers. Remove them before relying on the plan.'),
          h('div', { class: 'row gap' }, h('button', { class: 'btn2 sm', onclick: loadDemo }, 'Load demo weightage (made-up)'), h('button', { class: 'btn2 sm', onclick: () => { change(d => { d.papers = d.papers.filter(p => !p.demo); }); toast('Demo numbers removed.'); } }, 'Remove demo numbers'))),
        h('section', { class: 'card' }, h('h2', {}, 'Install on your devices'),
          h('p', { class: 'small' }, h('b', {}, 'iPad: '), 'open the app in Safari, tap Share, then Add to Home Screen. It then opens full screen, works offline, can send notifications, and Safari keeps its storage.'),
          h('p', { class: 'small' }, h('b', {}, 'Mac: '), 'in Safari choose File > Add to Dock; in Chrome use the install icon in the address bar.'),
          h('p', { class: 'small' }, h('b', {}, 'Android phone: '), 'in Chrome, menu > Add to Home screen.'),
          h('p', { class: 'small muted' }, 'Each device keeps its own data. Use Backup to move it.'),
          h('div', { class: 'k' }, 'Erase'),
          h('button', { class: 'btn2 sm danger', onclick: async () => { if (await confirmBox('Erase everything on this device?', 'Progress, notes, cards, books and your Gemini key are deleted from this device. Export a backup first if you might want them.', 'Erase everything')) { indexedDB.deleteDatabase('sopan-hcs'); location.reload(); } } }, 'Erase all data on this device'))),
      h('section', { class: 'card' }, h('h2', {}, 'About'), h('p', { class: 'small' }, 'Sopan is a working name. Open-source parts: PDF.js (Mozilla, Apache-2.0), Leaflet (BSD-2), map tiles © OpenStreetMap contributors. Starter questions and timeline dates are widely documented facts written by the app builder, each with the page it was checked against.')));
  };
  draw();
  return { el, title: 'Settings', crumb: 'Settings' };
}
const MODELS = [
  ['gemini-3.8-flash', 'Gemini 3.8 Flash (newest stable, recommended)'],
  ['gemini-3.6-flash', 'Gemini 3.6 Flash (stable)'],
  ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite (stable, fastest, cheapest)'],
  ['gemini-3.1-flash-lite', 'Gemini 3.1 Flash-Lite (stable)'],
  ['gemini-3.1-pro-preview', 'Gemini 3.1 Pro (preview, may change)'],
  ['gemini-2.5-flash', 'Gemini 2.5 Flash (older; only for keys that used it before)'],
];
const mb = b => b ? (b / 1048576 > 1024 ? (b / 1073741824).toFixed(1) + ' GB' : Math.max(1, Math.round(b / 1048576)) + ' MB') : 'unknown';

export async function exportAll(withFiles) {
  const out = { app: 'sopan-hcs', exported: new Date().toISOString(), state: { ...S.data, settings: { ...S.data.settings, geminiKey: '' } }, files: {} };
  if (withFiles) {
    for (const k of await fileKeys()) { const b = await fileGet(k); out.files[k] = { type: b.type, data: await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }) }; }
  }
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `sopan-backup-${today()}${withFiles ? '-with-files' : ''}.json` });
  document.body.append(a); a.click(); a.remove();
  change(d => { d.settings.lastExport = Date.now(); });
  toast('Backup saved. Your Gemini key is not included. Keep the file in Files or iCloud Drive.', 3500);
}
function importAll() {
  const inp = h('input', { type: 'file', accept: 'application/json,.json' });
  inp.onchange = async () => {
    try {
      const j = JSON.parse(await inp.files[0].text());
      if (j.app !== 'sopan-hcs' || !j.state) throw new Error('This is not a Sopan backup.');
      if (!(await confirmBox('Replace this device\'s data?', `The backup from ${j.exported?.slice(0, 10)} replaces everything here. Your Gemini key on this device is kept.`, 'Replace'))) return;
      const key = S.data.settings.geminiKey;
      for (const [k, f] of Object.entries(j.files || {})) { const blob = await (await fetch(f.data)).blob(); await filePut(k, blob); }
      j.state.settings.geminiKey = key;
      replaceAll(j.state); toast('Backup imported.');
    } catch (e) { toast('Import failed: ' + e.message, 4000); }
  };
  inp.click();
}
function renameNodes() {
  const sel = h('select', {}, Object.values(IDX.nodes).map(n => h('option', { value: n.id }, '  '.repeat(n.path.length - 1) + n.title)));
  const inp = h('input', { placeholder: 'New name' });
  sel.onchange = () => { inp.value = IDX.nodes[sel.value].title; }; sel.onchange();
  modal('Rename', h('div', { class: 'form' }, sel, inp), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => { if (!inp.value.trim()) return false; S.data.syllabusEdits.titles[sel.value] = inp.value.trim(); rebuildIndex(); save(); emit(); toast('Renamed.'); } }]);
}
function addTopic() {
  const secs = Object.values(IDX.nodes).filter(n => n.kind === 'section');
  const sel = h('select', {}, secs.map(n => h('option', { value: n.id }, IDX.nodes[n.path[0]].title + ' › ' + n.title)));
  const inp = h('input', { placeholder: 'Topic name' });
  modal('Add a topic', h('div', { class: 'form' }, sel, inp, h('p', { class: 'small muted' }, 'Set its prerequisites afterwards on its topic page.')), [{ label: 'Cancel' }, { label: 'Add', primary: true, on: () => { if (!inp.value.trim()) return false; const id = 'u-' + uid().slice(0, 6); S.data.syllabusEdits.added.push({ id, parent: sel.value, title: inp.value.trim(), prereq: [], est: 60, addedFrom: 'user' }); rebuildIndex(); save(); emit(); location.hash = '#/topic/' + id; } }]);
}
function loadDemo() {
  const secs = IDX.children.pre;
  const yrs = ['Demo A', 'Demo B'];
  change(d => {
    d.papers = d.papers.filter(p => !p.demo);
    yrs.forEach((y, i) => d.papers.push({ id: uid(), stage: 'pre', year: y, label: 'Made-up numbers', demo: true, url: '', counts: Object.fromEntries(secs.map((s, j) => [s, 6 + ((j * 7 + i * 3) % 13)])) }));
  });
  toast('Demo numbers loaded. They are marked "demo" in the table.');
}
