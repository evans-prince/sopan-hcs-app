import { S, IDX, change, uid, papers, topicsUnder, today } from '../state.js';
import { filePut, fileGet, fileDel } from '../db.js';
import { h, icon, md, chip, toast, modal, srcLink, confirmBox } from '../ui.js';
import { openPdf } from '../pdfview.js';

export function topicPicker(selected = []) {
  const sel = new Set(selected);
  const box = h('div', { class: 'topic-picker' });
  for (const p of papers()) for (const sid of IDX.children[p.id]) {
    box.append(h('div', { class: 'k small' }, IDX.nodes[sid].title));
    for (const t of IDX.children[sid]) { const c = h('input', { type: 'checkbox', checked: sel.has(t), onchange: e => e.target.checked ? sel.add(t) : sel.delete(t) }); box.append(h('label', { class: 'inline small' }, c, ' ', IDX.nodes[t].title)); }
  }
  return { el: box, get: () => [...sel] };
}

export function render([id]) {
  const tab = ['cards', 'mnemonics', 'files'].includes(id) ? id : 'notes';
  if (id && !['cards', 'mnemonics', 'files'].includes(id)) { const n = S.data.notes.find(x => x.id === id); if (n) return detail(n); }
  const el = h('div', { class: 'page' });
  let q = '', paper = 'all';
  const draw = () => {
    const inPaper = t => paper === 'all' || (t && IDX.nodes[t]?.path[0] === paper);
    const match = s => !q || s.toLowerCase().includes(q);
    let body;
    if (tab === 'notes' || tab === 'files') {
      const list = S.data.notes.filter(n => (tab === 'files' ? n.fileId : true) && (paper === 'all' || n.topicIds?.some(inPaper)) && match((n.title || '') + ' ' + n.body + ' ' + (n.fileName || '')));
      body = list.length ? h('div', { class: 'note-grid' }, list.map(n => h('a', { class: 'note-card', href: '#/notes/' + n.id },
        h('div', { class: 'row gap wrap' }, n.fileId ? chip(n.fileType?.startsWith('image') ? 'Photo' : 'File', 'info') : null, chip(n.src?.type === 'gemini' ? 'AI' : n.src?.type === 'book' ? 'Book' : n.src?.type === 'quiz' ? 'Quiz' : 'Mine')),
        h('b', {}, n.title || n.fileName || n.body.slice(0, 60)), h('div', { class: 'small muted clamp' }, n.body.slice(0, 160)),
        h('div', { class: 'small' }, (n.topicIds || []).map(t => IDX.nodes[t]?.title).filter(Boolean).join(', ') || 'Not linked to a topic'),
        n.src?.label ? h('div', { class: 'small muted' }, n.src.label + (n.src.page ? ', page ' + n.src.page : '')) : null))) : h('p', { class: 'muted' }, tab === 'files' ? 'No files yet. Upload PDFs or photos of handwritten notes.' : 'No notes yet. Use "Add to notes" on any topic, book page, quiz or AI answer.');
    }
    if (tab === 'cards') {
      const list = S.data.cards.filter(c => inPaper(c.topicId) && match(c.front + ' ' + c.back));
      body = h('div', { class: 'list' }, list.map(c => h('div', { class: 'list-row' }, h('div', {}, h('b', {}, c.front), h('div', { class: 'small muted' }, c.back)), h('a', { class: 'small', href: '#/topic/' + c.topicId }, IDX.nodes[c.topicId]?.title || ''), chip('due ' + (c.due || today())),
        h('button', { class: 'link-btn', onclick: async () => { if (await confirmBox('Delete card?', c.front, 'Delete')) { change(d => { d.cards = d.cards.filter(x => x.id !== c.id); }); draw(); } } }, 'delete'))));
      if (!list.length) body = h('p', { class: 'muted' }, 'No flashcards yet.');
    }
    if (tab === 'mnemonics') {
      const list = S.data.mnemonics.filter(m => inPaper(m.topicId) && match(m.text + ' ' + (m.items || []).join(' ')));
      body = list.length ? h('div', { class: 'note-grid' }, list.map(m => h('div', { class: 'note-card' }, h('b', { class: 'mnem-big' }, m.text), h('ol', { class: 'small' }, (m.items || []).map(x => h('li', {}, x))), h('a', { class: 'small', href: '#/topic/' + m.topicId }, IDX.nodes[m.topicId]?.title || '')))) : h('p', { class: 'muted' }, 'No mnemonics yet. Make one on a topic page.');
    }
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Notes and cards'), h('h1', {}, 'All your notes in one place'),
        h('p', { class: 'muted' }, 'Every "Add to notes" from topics, books, quizzes and the AI assistant lands here, with its source. Upload your own files too. Each note links back to syllabus topics.')),
        h('div', { class: 'row gap' }, h('button', { class: 'btn', onclick: () => newNote() }, icon('plus', 16), ' New note'), h('button', { class: 'btn2', onclick: () => upload() }, icon('upload', 16), ' Upload file'))),
      h('div', { class: 'row gap wrap' },
        h('div', { class: 'tabs' }, [['notes', `Notes (${S.data.notes.length})`], ['files', 'Files'], ['cards', `Flashcards (${S.data.cards.length})`], ['mnemonics', `Mnemonics (${S.data.mnemonics.length})`]].map(([k, l]) => h('a', { class: k === tab ? 'on' : '', href: '#/notes' + (k === 'notes' ? '' : '/' + k) }, l))),
        h('select', { 'aria-label': 'Paper', onchange: e => { paper = e.target.value; draw(); } }, h('option', { value: 'all' }, 'All papers'), papers().map(p => h('option', { value: p.id, selected: paper === p.id }, p.title))),
        h('input', { type: 'search', placeholder: 'Search notes', value: q, 'aria-label': 'Search notes', oninput: e => { q = e.target.value.toLowerCase(); const pos = e.target.selectionStart; draw(); const i = el.querySelector('input[type=search]'); i.focus(); i.setSelectionRange(pos, pos); } })),
      h('section', { class: 'card' }, body),
      h('p', { class: 'small muted' }, 'Stored only on this device. To move notes between your iPad and Mac, use Settings > Backup (export a file, import it on the other device).'));
  };
  draw();
  return { el, title: 'Notes', crumb: 'Notes and cards', ctx: 'notes' };
}

function newNote(pre = {}) {
  const t = h('input', { placeholder: 'Title' }), b = h('textarea', { rows: 8, placeholder: 'Write your note. Supports **bold**, - lists and links.' });
  const s = h('input', { placeholder: 'Source (book, page, link) - optional' });
  const tp = topicPicker(pre.topicIds || []);
  modal('New note', h('div', { class: 'form' }, t, b, s, h('details', {}, h('summary', {}, 'Link to syllabus topics'), tp.el)), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => {
    if (!b.value.trim() && !t.value.trim()) return false;
    const n = { id: uid(), title: t.value.trim(), body: b.value.trim(), topicIds: tp.get(), src: { type: 'own', label: s.value.trim() || 'My note', url: /^https?:/.test(s.value.trim()) ? s.value.trim() : '' }, created: Date.now() };
    change(d => d.notes.unshift(n)); location.hash = '#/notes/' + n.id;
  } }]);
}

function upload() {
  const inp = h('input', { type: 'file', accept: 'application/pdf,image/*,.txt,.md', multiple: true });
  inp.onchange = async () => {
    for (const f of inp.files) {
      const fid = 'f_' + uid();
      try { await filePut(fid, f); } catch (e) { toast('Could not save ' + f.name + ': device storage may be full.'); continue; }
      let body = '';
      if (/text|markdown/.test(f.type) || /\.(txt|md)$/i.test(f.name)) body = (await f.text()).slice(0, 20000);
      change(d => d.notes.unshift({ id: uid(), title: f.name.replace(/\.[^.]+$/, ''), body, fileId: fid, fileName: f.name, fileType: f.type, fileSize: f.size, topicIds: [], src: { type: 'file', label: 'My file: ' + f.name }, created: Date.now() }));
    }
    toast('Uploaded. Open each file to link it to syllabus topics.', 3500);
  };
  inp.click();
}

function detail(n) {
  const el = h('div', { class: 'page' });
  const draw = async () => {
    const fileBox = h('div', {});
    if (n.fileId) {
      const blob = await fileGet(n.fileId).catch(() => null);
      if (!blob) fileBox.append(h('p', { class: 'warn-text' }, 'The file is missing from this device (it may have been cleared, or this note came from a backup without files).'));
      else if (n.fileType?.startsWith('image')) fileBox.append(h('img', { class: 'note-img', src: URL.createObjectURL(blob), alt: n.fileName }));
      else if (n.fileType === 'application/pdf') fileBox.append(h('button', { class: 'btn2', onclick: () => openPdf(blob, { title: n.fileName, topicIds: n.topicIds, srcLabel: 'My file: ' + n.fileName }) }, 'Open PDF'));
      else fileBox.append(h('a', { class: 'btn2', href: URL.createObjectURL(blob), download: n.fileName }, 'Download ' + n.fileName));
    }
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, h('a', { href: '#/notes' }, 'Notes'), ' › note'), h('h1', {}, n.title || n.fileName || 'Note'),
        h('div', { class: 'small muted' }, (n.src?.label || '') + (n.src?.page ? ', page ' + n.src.page : '') + ' · ' + new Date(n.created).toLocaleDateString(), n.src?.url ? [' · ', srcLink(n.src, 'Open source')] : '')),
        h('div', { class: 'row gap' }, h('button', { class: 'btn2', onclick: () => edit() }, 'Edit'), h('button', { class: 'btn2', onclick: async () => { if (await confirmBox('Delete this note?', n.title || '', 'Delete')) { if (n.fileId) await fileDel(n.fileId).catch(() => {}); change(d => { d.notes = d.notes.filter(x => x.id !== n.id); }); location.hash = '#/notes'; } } }, 'Delete'))),
      h('section', { class: 'card' }, fileBox, n.body ? h('div', { class: 'md', html: md(n.body) }) : null,
        h('div', { class: 'k' }, 'Syllabus topics'), h('div', { class: 'row gap wrap' }, (n.topicIds || []).length ? n.topicIds.map(t => IDX.nodes[t] ? h('a', { class: 'chip info', href: '#/topic/' + t }, IDX.nodes[t].title) : null) : h('span', { class: 'muted small' }, 'Not linked yet. Tap Edit to link it.'))));
  };
  const edit = () => {
    const t = h('input', { value: n.title || '' }), b = h('textarea', { rows: 10 }, n.body || ''), tp = topicPicker(n.topicIds || []);
    modal('Edit note', h('div', { class: 'form' }, t, b, h('details', { open: true }, h('summary', {}, 'Syllabus topics'), tp.el)), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => { change(d => { const x = d.notes.find(y => y.id === n.id); Object.assign(x, { title: t.value.trim(), body: b.value, topicIds: tp.get() }); Object.assign(n, x); }); draw(); } }]);
  };
  draw();
  return { el, title: n.title || 'Note', crumb: 'Note', ctx: n.topicIds?.[0] ? 'notes:' + n.topicIds[0] : 'notes' };
}
