import { S, change, save, replaceAll, rebuildIndex, emit, IDX, uid, today } from '../state.js';
import { fileGet, filePut, fileKeys, storageInfo, askPersist } from '../db.js';
import { h, icon, toast, confirmBox, modal } from '../ui.js';
import * as N from '../notify.js';
import * as G from '../gemini.js';
import { knownPicker } from '../known.js';
import * as YTD from '../youtube.js';
import { resetCard } from '../reset.js';

export function render() {
  const el = h('div', { class: 'page' });
  const s = S.data.settings;
  const set = (k, v) => change(d => { d.settings[k] = v; });
  const draw = async () => {
    const info = await storageInfo();
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Settings'), h('h1', {}, 'Settings'))),
      h('section', { class: 'card' }, h('h2', {}, 'Theme'), h('p', { class: 'small' }, 'Dark mode, colours, fonts, text size and screen filters.'), h('div', {}, h('a', { class: 'btn2 sm', href: '#/theme' }, 'Open the theme window'))),
      resetCard(draw),
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, h('h2', {}, 'You and your exam'),
          h('label', {}, 'Your name (optional)', h('input', { value: s.name, onchange: e => set('name', e.target.value.trim()) })),
          h('label', {}, 'Prelims date (for the countdown)', h('input', { type: 'date', value: s.prelimsDate, onchange: e => set('prelimsDate', e.target.value) })),
          h('label', {}, 'Mains date', h('input', { type: 'date', value: s.mainsDate || '', onchange: e => set('mainsDate', e.target.value) })),
          h('label', {}, 'Study time per day for the plan', h('select', { onchange: e => set('dailyMinutes', +e.target.value) }, [60, 90, 120, 150, 180, 240, 300, 360, 420, 480, 540, 600, 660, 720, 780, 840, 900, 960, 1020, 1080, 1140, 1200].map(m => h('option', { value: m, selected: +s.dailyMinutes === m }, m / 60 + ' h'))), h('p', { class: 'small muted' }, 'Up to 20 hours. Plans of 2 hours or more include short breaks, and plans of 5 hours or more include meal breaks.')),
          h('label', {}, 'Plan focus', h('select', { onchange: e => set('focus', e.target.value) }, [['auto', 'Follow my exam dates (Prelims mode, then Mains mode)'], ['prelims', 'Always Prelims mode'], ['mains', 'Always Mains mode']].map(([v, l]) => h('option', { value: v, selected: (s.focus || 'auto') === v }, l)))),
          h('label', {}, 'Timer: pause by itself after no activity for', h('select', { onchange: e => set('idleMin', +e.target.value) }, [[5, '5 minutes'], [10, '10 minutes'], [15, '15 minutes'], [30, '30 minutes'], [60, '1 hour'], [0, 'Never pause']].map(([v, l]) => h('option', { value: v, selected: +s.idleMin === v }, l)))),
          h('p', { class: 'small muted' }, 'The timer always runs on its own while the app is open on screen. Stop or reset it on the Timer page.'),
          h('button', { class: 'btn2 sm', onclick: () => knownPicker() }, 'Mark topics I already know'), h('p', { class: 'small muted' }, 'Tick subjects or topics you knew before using the app. They count towards your progress and open the topics after them, shown apart as Known already.')),
        aiCard(draw)),
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, h('h2', {}, 'YouTube videos (optional key)'),
          h('p', { class: 'small' }, 'With your own free YouTube Data API key, each topic can show real videos (title, channel, length) that play inside the app. Without it, the app gives YouTube search buttons instead.'),
          (() => { const yIn = h('input', { type: 'password', placeholder: s.ytKey ? 'Saved (' + '••••' + s.ytKey.slice(-4) + '). Paste a new one to replace it' : 'Paste your YouTube Data API v3 key', autocomplete: 'off', 'aria-label': 'YouTube key' }); const yOut = h('div', { class: 'small' });
            return [yIn, h('div', { class: 'row gap' }, h('button', { class: 'btn sm', onclick: () => { if (!yIn.value.trim()) return; change(d => { d.settings.ytKey = yIn.value.trim(); }); draw(); toast('YouTube key saved on this device.'); } }, 'Save key'),
              s.ytKey ? h('button', { class: 'btn2 sm', onclick: async () => { yOut.textContent = 'Testing…'; try { const { findVideos } = await import('../youtube.js'); const v = await findVideos('NCERT polity preamble', 1); yOut.textContent = v.length ? 'Works. First result: ' + v[0].title : 'Works, but no results came back.'; } catch (e) { yOut.textContent = 'Did not work: ' + e.message; } } }, 'Test key') : null,
              s.ytKey ? h('button', { class: 'btn2 sm', onclick: () => { change(d => { d.settings.ytKey = ''; }); draw(); toast('YouTube key removed.'); } }, 'Remove key') : null), yOut]; })(),
          trustedBox(draw),
          guideBox('YouTube', G.YT_GUIDE, G.YT_GUIDE.links),
          h('p', { class: 'small muted' }, 'Get one in Google Cloud Console: create a project, turn on "YouTube Data API v3", then Credentials > Create API key. Google gives 10,000 units a day free and a search costs 100, so about 100 topic searches a day. The key stays on this device and is not put in backups. Video results are YouTube\'s, not checked.')),
        h('section', { class: 'card' }, h('h2', {}, 'Topic preview'),
          h('label', { class: 'inline' }, h('input', { type: 'checkbox', checked: !s.skipPreview, onchange: e => change(d => { d.settings.skipPreview = !e.target.checked; }) }), ' Show a quick preview when I tap a topic in the Syllabus list or Explore'),
          h('p', { class: 'small muted' }, 'The preview shows progress, time, questions and materials, with an Open to study button. Turn it off to go straight to the topic page.'))),
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, h('h2', {}, 'Reminders'),
          h('p', { class: 'small' }, 'In the app, banners already tell you to revise or take a quiz at the right moment.'),
          h('p', { class: 'small' }, 'System notifications work while the app is open in the background, after you allow them. On iPad this needs the app on the Home Screen (iPadOS 16.4 or later).'),
          h('div', { class: 'row gap' }, N.supported() ? h('button', { class: 'btn2 sm', onclick: async () => { const r = await N.enable(); toast(r === 'granted' ? 'Notifications on.' : r === 'unsupported' ? 'This browser cannot show notifications.' : 'Notifications were not allowed.'); draw(); } }, icon('bell', 16), s.notify && Notification.permission === 'granted' ? ' Notifications on' : ' Allow notifications') : h('span', { class: 'small muted' }, 'This browser does not support notifications here (on iPad: add to Home Screen first).'),
            s.notify ? h('button', { class: 'btn2 sm', onclick: () => N.show('Sopan test', 'Notifications are working.') }, 'Send a test') : null),
          h('p', { class: 'small' }, 'A web app cannot wake itself up when closed. For a daily nudge that always arrives, add a repeating reminder to your calendar:'),
          h('div', { class: 'row gap wrap' }, h('input', { type: 'time', value: s.remindTime, onchange: e => set('remindTime', e.target.value), 'aria-label': 'Reminder time' }),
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
          h('p', { class: 'small muted' }, `${IDX.topics.length} topics, ${S.data.syllabusEdits.added.length} added by you or approved from AI suggestions.`),
          h('div', { class: 'k' }, 'Demo numbers'),
          h('p', { class: 'small' }, 'To see how the weightage table and weighted plan behave before you add real papers, load clearly marked made-up numbers. Remove them before relying on the plan.'),
          h('div', { class: 'row gap wrap' }, h('button', { class: 'btn2 sm', onclick: loadDemo }, 'Load demo weightage (made-up)'), h('button', { class: 'btn2 sm', onclick: () => { change(d => { d.papers = d.papers.filter(p => !p.demo); }); toast('Demo numbers removed.'); } }, 'Remove demo numbers'))),
        h('section', { class: 'card' }, h('h2', {}, 'Install on your devices'),
          h('p', { class: 'small' }, h('b', {}, 'iPad: '), 'open the app in Safari, tap Share, then Add to Home Screen. It then opens full screen, works offline, can send notifications, and Safari keeps its storage.'),
          h('p', { class: 'small' }, h('b', {}, 'Mac: '), 'in Safari choose File > Add to Dock; in Chrome use the install icon in the address bar.'),
          h('p', { class: 'small' }, h('b', {}, 'Android phone: '), 'in Chrome, menu > Add to Home screen.'),
          h('p', { class: 'small muted' }, 'Each device keeps its own data. Use Backup to move it.'),
          h('div', { class: 'k' }, 'Erase'),
          h('button', { class: 'btn2 sm danger', onclick: async () => { if (await confirmBox('Erase everything on this device?', 'Progress, notes, cards, books and your AI keys are deleted from this device. Export a backup first if you might want them.', 'Erase everything')) { indexedDB.deleteDatabase('sopan-hcs'); location.reload(); } } }, 'Erase all data on this device'))),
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
  const out = { app: 'sopan-hcs', exported: new Date().toISOString(), state: { ...S.data, settings: { ...S.data.settings, geminiKey: '', aiKeys: [], ytKey: '' } }, files: {} };
  if (withFiles) {
    for (const k of await fileKeys()) { const b = await fileGet(k); out.files[k] = { type: b.type, data: await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }) }; }
  }
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `sopan-backup-${today()}${withFiles ? '-with-files' : ''}.json` });
  document.body.append(a); a.click(); a.remove();
  change(d => { d.settings.lastExport = Date.now(); });
  toast('Backup saved. Your AI and YouTube keys are not included. Keep the file in Files or iCloud Drive.', 3500);
}
function importAll() {
  const inp = h('input', { type: 'file', accept: 'application/json,.json' });
  inp.onchange = async () => {
    try {
      const j = JSON.parse(await inp.files[0].text());
      if (j.app !== 'sopan-hcs' || !j.state) throw new Error('This is not a Sopan backup.');
      if (!(await confirmBox('Replace this device\'s data?', `The backup from ${j.exported?.slice(0, 10)} replaces everything here. Your AI keys on this device are kept.`, 'Replace'))) return;
      const myKeys = S.data.settings.aiKeys || [], myYt = S.data.settings.ytKey || '';
      for (const [k, f] of Object.entries(j.files || {})) { const blob = await (await fetch(f.data)).blob(); await filePut(k, blob); }
      j.state.settings = { ...(j.state.settings || {}), geminiKey: '', aiKeys: myKeys, ytKey: myYt };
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

// ---- AI keys (update 5): several keys, several providers, tried in order with fallback when one is busy.
const mask = k => k ? '••••' + k.slice(-4) : '';
function aiCard(draw) {
  const s = S.data.settings;
  const list = s.aiKeys || [];
  const results = {};
  const move = (i, d) => change(x => { const a = x.settings.aiKeys; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; });
  const rows = list.map((k, i) => {
    const P = G.PROVIDERS[k.provider] || { name: k.provider };
    const out = h('div', { class: 'small' });
    return h('div', { class: 'key-row' },
      h('div', { class: 'key-main' }, h('b', {}, (i + 1) + '. ' + (k.label || P.name)),
        h('div', { class: 'small muted' }, P.name + ' · ' + (k.model || P.model || 'no model set') + ' · ' + mask(k.key) + ' · ', h('span', { class: 'chip ' + (k.tier === 'paid' ? 'warn' : 'ok') }, k.tier === 'paid' ? 'paid' : 'free'),
          P.browser === 'unknown' ? h('span', { class: 'chip mute' }, 'browser use unconfirmed') : null), out),
      h('div', { class: 'row gap' },
        h('button', { class: 'btn2 sm', title: 'Move up', 'aria-label': 'Move up', disabled: i === 0, onclick: () => { move(i, -1); draw(); } }, '↑'),
        h('button', { class: 'btn2 sm', title: 'Move down', 'aria-label': 'Move down', disabled: i === list.length - 1, onclick: () => { move(i, 1); draw(); } }, '↓'),
        h('button', { class: 'btn2 sm', onclick: async () => { out.textContent = 'Testing…'; try { const r = await G.ask('Reply with the single word: ready', { only: k.id }); out.textContent = 'Works. It said: ' + String(r).trim().slice(0, 40); } catch (e) { out.textContent = 'Did not work: ' + e.message; } } }, 'Test'),
        h('button', { class: 'btn2 sm', onclick: () => keyForm(draw, k) }, 'Edit'),
        h('button', { class: 'btn2 sm danger', onclick: async () => { if (await confirmBox('Remove this key?', (k.label || P.name) + ' is deleted from this device.', 'Remove')) { change(x => { x.settings.aiKeys = x.settings.aiKeys.filter(y => y.id !== k.id); }); draw(); toast('Key removed.'); } } }, 'Remove')));
  });
  return h('section', { class: 'card' }, h('h2', {}, 'AI assistant (your own keys)'),
    h('p', { class: 'small' }, 'Add one or more keys from Google Gemini, Anthropic Claude, OpenAI, xAI Grok, Groq or OpenRouter. The app tries them from top to bottom. If a key is busy or over its limit, it tries the next one and lets the busy key rest for a minute. New free keys go above paid ones, so paid keys are used only when free ones are busy. Use the arrows to change the order.'),
    h('div', { class: 'hint small' }, h('b', {}, 'New to this? '), 'Start with a free Gemini key (no card needed) for the AI assistant, and a free YouTube key for videos. Add a free Groq key later as a backup. Open a guide below for step-by-step help.'),
    list.length ? h('div', { class: 'key-list' }, rows) : h('p', { class: 'small muted' }, 'No keys yet.'),
    h('div', { class: 'key-guides' }, Object.entries(G.GUIDES).map(([k, g]) => guideBox(G.PROVIDERS[k].name, g, [['Get a key', G.PROVIDERS[k].keyUrl], ['Model names', G.PROVIDERS[k].modelsUrl]]))),
    h('div', { class: 'row gap' }, h('button', { class: 'btn sm', onclick: () => keyForm(draw) }, icon('plus', 16), ' Add a key')),
    h('label', { class: 'inline' }, h('input', { type: 'checkbox', checked: s.geminiSendNotes, onchange: e => change(d => { d.settings.geminiSendNotes = e.target.checked; }) }), ' Send my notes on a topic to the AI for better answers'),
    h('p', { class: 'small muted' }, 'Keys are saved only in this app\'s storage on this device, are never put in backups, and are sent only to the company that issued each key. A wrong key or a refused model is shown to you instead of being skipped, so you can fix it.'),
    h('div', { class: 'warn-text small' }, 'Privacy: what you send goes to that company under its own terms, and free tiers often use it to improve their products. Do not send anything private. Use several keys only as each company\'s terms allow; some do not allow extra keys or accounts to get around their limits.'),
    h('p', { class: 'small muted' }, '"Find study sources" uses Google Search grounding, so it needs a Gemini key with billing on. Google\'s pricing page (checked 26 Dec 2026) says grounding is not on the free tier; with billing on, the first 5,000 searches a month are free, then $14 per 1,000. Without one, the app suggests searches to run instead.'),
    h('p', { class: 'small muted' }, 'The AI can explain, quiz, draw and suggest. It cannot change the syllabus or its order; its suggestions wait for your approval.'));
}
function keyForm(draw, k) {
  const edit = !!k; k = k || { provider: 'gemini', tier: 'free', label: '', model: '', key: '' };
  const prov = h('select', {}, Object.entries(G.PROVIDERS).map(([v, P]) => h('option', { value: v, selected: k.provider === v }, P.name)));
  const label = h('input', { value: k.label, placeholder: 'For example: Free Gemini, Paid Claude' });
  const dl = h('datalist', { id: 'model-sugg' });
  const model = h('input', { value: k.model, list: 'model-sugg', autocomplete: 'off' });
  const tier = h('select', {}, [['free', 'Free'], ['paid', 'Paid']].map(([v, l]) => h('option', { value: v, selected: k.tier === v }, l)));
  const key = h('input', { type: 'password', value: '', placeholder: edit ? 'Leave empty to keep the saved key (' + mask(k.key) + ')' : 'Paste the key', autocomplete: 'off' });
  const info = h('div', { class: 'small' });
  const paint = () => {
    const P = G.PROVIDERS[prov.value];
    model.placeholder = P.model ? 'Default: ' + P.model : 'Type the model name exactly as the provider lists it';
    dl.replaceChildren(...(prov.value === 'gemini' ? MODELS.map(([m, l]) => h('option', { value: m }, l)) : P.model ? [h('option', { value: P.model })] : []));
    info.replaceChildren(h('p', {}, 'Get a key: ', h('a', { href: P.keyUrl, target: '_blank', rel: 'noopener' }, P.name), ' · Model names: ', h('a', { href: P.modelsUrl, target: '_blank', rel: 'noopener' }, 'list')),
      P.browser === 'unknown' ? h('p', { class: 'warn-text' }, 'I could not confirm that ' + P.name + ' accepts requests straight from a browser app. Press Test after saving; if it fails, the app moves on to your next key.') : null,
      prov.value !== 'gemini' ? h('p', { class: 'muted' }, 'Web source search works only with Gemini keys; this key is used for explanations, quizzes and the rest.') : null,
      h('p', { class: 'muted' }, P.privacy));
  };
  const gWrap = h('div', {});
  const paint2 = () => { paint(); const k2 = prov.value; gWrap.replaceChildren(guideBox(G.PROVIDERS[k2].name, G.GUIDES[k2], [['Get a key', G.PROVIDERS[k2].keyUrl], ['Model names', G.PROVIDERS[k2].modelsUrl]])); };
  prov.onchange = paint2; paint2();
  modal(edit ? 'Edit key' : 'Add an AI key', h('div', { class: 'form' }, h('label', {}, 'Provider', prov), h('label', {}, 'Name (for you)', label), h('label', {}, 'Model', model), dl, h('label', {}, 'Type', tier), h('label', {}, 'API key', key), info, gWrap), [
    { label: 'Cancel' },
    { label: 'Save', primary: true, on: () => {
      const P = G.PROVIDERS[prov.value];
      const newKey = key.value.trim();
      if (!edit && !newKey) { toast('Paste the key first.'); return false; }
      if (!model.value.trim() && !P.model) { toast('Type the model name for ' + P.name + '.'); return false; }
      const item = { id: k.id || uid(), provider: prov.value, label: label.value.trim() || P.name, model: model.value.trim(), tier: tier.value, key: newKey || k.key };
      change(d => {
        const a = d.settings.aiKeys = d.settings.aiKeys || [];
        const i = a.findIndex(x => x.id === item.id);
        if (i >= 0) a[i] = item;
        else if (item.tier === 'free') { const lastFree = a.map(x => x.tier).lastIndexOf('free'); a.splice(lastFree + 1, 0, item); }
        else a.push(item);
      });
      draw(); toast(edit ? 'Key updated.' : 'Key saved on this device. Press Test to check it.');
    } }]);
}

// ---- Trusted YouTube channels (update 7): their videos come first in search results, marked "Trusted channel".
function trustedBox(draw) {
  const list = S.data.settings.trustedChannels || null;
  const show = list || YTD.DEFAULT_TRUSTED;
  const inp = h('input', { placeholder: 'Channel link, @handle or exact channel name', 'aria-label': 'Add a trusted channel' });
  const out = h('div', { class: 'small' });
  const save = arr => change(d => { d.settings.trustedChannels = arr; });
  return h('div', { class: 'trusted' }, h('div', { class: 'k' }, 'Trusted channels'),
    h('p', { class: 'small muted' }, 'Videos from these channels are listed first in video results and marked "Trusted channel". The starting list is well-known free education channels; add the teachers you like.'),
    h('div', { class: 'tchips' }, show.map((c, i) => h('span', { class: 'chip ok tchip' }, c.name, c.why ? h('span', { class: 'muted' }, ' · ' + c.why) : null,
      h('button', { class: 'link-btn', 'aria-label': 'Remove ' + c.name, onclick: () => { save(show.filter((_, j) => j !== i)); draw(); } }, '×')))),
    h('div', { class: 'row gap' }, inp, h('button', { class: 'btn2 sm', onclick: async () => {
      if (!inp.value.trim()) return;
      out.textContent = 'Adding…';
      try { const c = await YTD.resolveChannel(inp.value); if (show.some(x => (c.id && x.id === c.id) || x.name.toLowerCase() === c.name.toLowerCase())) { out.textContent = c.name + ' is already in the list.'; return; } save([...show, { name: c.name, id: c.id, handle: c.handle, why: 'added by you' }]); draw(); toast(c.resolved ? 'Added ' + c.name + ' (checked with YouTube).' : 'Added "' + c.name + '". With a YouTube key it would be checked; now it matches by exact channel name.', 4000); }
      catch (e) { out.textContent = e.message; }
    } }, 'Add')), out,
    list ? h('button', { class: 'link-btn small', onclick: () => { change(d => { delete d.settings.trustedChannels; }); draw(); } }, 'Reset to the starting list') : null);
}

// ---- How to get a key (update 10) ----
function guideBox(name, g, links) {
  return h('details', { class: 'key-guide' }, h('summary', {}, 'How to get a ' + name + ' key'),
    h('p', { class: 'small' }, h('b', {}, g.free)),
    h('ol', { class: 'small' }, g.steps.map(x => h('li', {}, x))),
    h('div', { class: 'small' }, 'Links: ', links.map(([l, u], i) => [i ? ' · ' : '', h('a', { href: u, target: '_blank', rel: 'noopener' }, l)])),
    h('p', { class: 'small muted' }, g.restrict),
    h('p', { class: 'small muted' }, 'Never share a key or post it online. If a key leaks, delete it on the provider\'s site and make a new one.'));
}
