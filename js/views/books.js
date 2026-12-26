import { S, IDX, change, uid } from '../state.js';
import { filePut, fileGet, fileDel, storageInfo } from '../db.js';
import { h, icon, chip, toast, modal, confirmBox } from '../ui.js';
import { openPdf } from '../pdfview.js';
import { topicPicker } from './notes.js';
import { setContext, timer } from '../timer.js';

const FREE = [
  { name: 'NCERT textbooks (free PDFs, Classes 1-12)', url: 'https://ncert.nic.in/textbook.php', note: 'Official NCERT site' },
  { name: 'DIKSHA (#93 in your list)', url: 'https://diksha.gov.in', note: 'Government textbooks and videos' },
  { name: 'ePathshala (#94 in your list)', url: 'https://epathshala.nic.in', note: 'NCERT e-books; may only open from India' },
  { name: 'Economic Survey of Haryana (#1 in your list)', url: 'https://esaharyana.gov.in/document-category/economic-survey-of-haryana-english', note: 'Yearly survey PDFs' },
  { name: 'Constitution of India (Legislative Department)', url: 'https://legislative.gov.in/constitution-of-india', note: 'Official text' },
];

export function render([id]) {
  if (id) { const b = S.data.books.find(x => x.id === id); if (b) return detail(b); }
  const el = h('div', { class: 'page' });
  const draw = async () => {
    const info = await storageInfo();
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Books'), h('h1', {}, 'Your library'),
        h('p', { class: 'muted' }, 'Keep your PDFs here and links to books you read online. Link each book, or a chapter of it, to syllabus topics. Notes you take while reading cite the book and page.')),
        h('div', { class: 'row gap' }, h('button', { class: 'btn', onclick: addPdf }, icon('upload', 16), ' Add a PDF'), h('button', { class: 'btn2', onclick: () => addLink() }, icon('plus', 16), ' Add an online book'))),
      S.data.books.length ? h('div', { class: 'book-grid' }, S.data.books.map(b => h('a', { class: 'book', href: '#/books/' + b.id },
        h('div', { class: 'book-cover', style: { background: cover(b.title) } }, h('span', {}, b.title.slice(0, 40))),
        h('b', {}, b.title), h('div', { class: 'small muted' }, b.kind === 'pdf' ? `PDF on this device${b.lastPage ? ' · page ' + b.lastPage : ''}` : 'Online · ' + host(b.url)),
        h('div', { class: 'small' }, (b.topicIds || []).slice(0, 3).map(t => IDX.nodes[t]?.title).filter(Boolean).join(', ') || 'No topic linked')))) :
        h('section', { class: 'card empty' }, h('p', {}, 'No books yet.'), h('p', { class: 'small muted' }, 'Add a PDF from Files on your iPad, or add a link to a book you read online.')),
      h('section', { class: 'card' }, h('h2', {}, 'Free places to find books'), h('ul', { class: 'src-list' }, FREE.map(f => h('li', {}, h('a', { href: f.url, target: '_blank', rel: 'noopener' }, f.name), h('span', { class: 'small muted' }, ' · ' + f.note), ' ', h('button', { class: 'link-btn', onclick: () => addLink({ title: f.name.replace(/ \(.*/, ''), url: f.url }) }, 'add to library'))))),
      h('section', { class: 'card' }, h('h2', {}, 'Where your books are kept'),
        h('p', { class: 'small' }, 'PDFs are stored inside this app\'s storage on this device only. They are not uploaded anywhere and do not sync to your other devices.'),
        h('p', { class: 'small' }, `Using ${mb(info.usage)} of about ${mb(info.quota)} available to the app. Storage is ${info.persisted ? 'marked as persistent, so the browser should not clear it' : 'not yet marked persistent: on iPad, add the app to your Home Screen so Safari does not clear it after weeks without use'}.`),
        h('p', { class: 'small muted' }, 'Large PDFs (hundreds of MB) can hit the limit. Keep the originals in Files or iCloud Drive too.')));
  };
  draw();
  return { el, title: 'Books', crumb: 'Books', ctx: 'app' };
}
const mb = b => b ? (b / 1048576 > 1024 ? (b / 1073741824).toFixed(1) + ' GB' : Math.round(b / 1048576) + ' MB') : 'unknown';
const host = u => { try { return new URL(u).hostname; } catch { return u; } };
const cover = t => { let x = 0; for (const c of t) x = (x * 31 + c.charCodeAt(0)) % 360; return `linear-gradient(135deg, hsl(${x} 55% 38%), hsl(${(x + 40) % 360} 55% 28%))`; };

function addPdf() {
  const inp = h('input', { type: 'file', accept: 'application/pdf' });
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    const fid = 'b_' + uid();
    try { await filePut(fid, f); } catch (e) { toast('Could not store this PDF. The device may be out of space for the app.'); return; }
    const b = { id: uid(), kind: 'pdf', title: f.name.replace(/\.pdf$/i, ''), fileId: fid, size: f.size, topicIds: [], chapters: {}, added: Date.now() };
    change(d => d.books.unshift(b));
    location.hash = '#/books/' + b.id;
    toast('Book added. Link it to syllabus topics below.');
  };
  inp.click();
}
function addLink(pre = {}, existing) {
  const t = h('input', { placeholder: 'Title', value: existing?.title || pre.title || '' }), u = h('input', { type: 'url', placeholder: 'https://…', value: existing?.url || pre.url || '' });
  const tp = topicPicker(existing?.topicIds || []);
  modal(existing ? 'Edit book' : 'Add an online book', h('div', { class: 'form' }, t, u, h('details', {}, h('summary', {}, 'Link to syllabus topics'), tp.el)), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => {
    if (!t.value.trim() || !/^https?:\/\//.test(u.value.trim())) { toast('Add a title and a full web address.'); return false; }
    if (existing) { change(d => Object.assign(d.books.find(x => x.id === existing.id), { title: t.value.trim(), url: u.value.trim(), topicIds: tp.get() })); return; }
    const b = { id: uid(), kind: 'link', title: t.value.trim(), url: u.value.trim(), topicIds: tp.get(), chapters: {}, added: Date.now() };
    change(d => d.books.unshift(b)); location.hash = '#/books/' + b.id;
  } }]);
}

function detail(b) {
  const el = h('div', { class: 'page' });
  const draw = () => {
    const frameBox = h('div', {});
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, h('a', { href: '#/books' }, 'Books'), ' › book'), h('h1', {}, b.title),
        h('div', { class: 'small muted' }, b.kind === 'pdf' ? `PDF on this device · ${(b.size / 1048576).toFixed(1)} MB${b.lastPage ? ' · last read page ' + b.lastPage : ''}` : h('a', { href: b.url, target: '_blank', rel: 'noopener' }, b.url))),
        h('div', { class: 'row gap' },
          b.kind === 'pdf' ? h('button', { class: 'btn', onclick: async () => { const blob = await fileGet(b.fileId).catch(() => null); if (!blob) { toast('The PDF is missing from this device.'); return; } openPdf(blob, { title: b.title, bookId: b.id, topicIds: b.topicIds, startPage: b.lastPage || 1, srcLabel: b.title }); } }, b.lastPage ? 'Continue reading' : 'Read') :
            [h('a', { class: 'btn', href: b.url, target: '_blank', rel: 'noopener' }, icon('ext', 16), ' Open the book'), h('button', { class: 'btn2', onclick: () => { frameBox.replaceChildren(frame(b)); } }, 'Try inside the app')],
          h('button', { class: 'btn2', onclick: () => b.kind === 'pdf' ? editPdf(b, draw) : addLink({}, b) }, 'Edit'),
          h('button', { class: 'btn2', onclick: async () => { if (await confirmBox('Remove this book?', b.title + (b.kind === 'pdf' ? '. The PDF is deleted from this device.' : ''), 'Remove')) { if (b.fileId) await fileDel(b.fileId).catch(() => {}); change(d => { d.books = d.books.filter(x => x.id !== b.id); }); location.hash = '#/books'; } } }, 'Remove'))),
      frameBox,
      h('section', { class: 'card' }, h('h2', {}, 'Linked syllabus topics'),
        (b.topicIds || []).length ? h('div', { class: 'list' }, b.topicIds.map(t => IDX.nodes[t] ? h('div', { class: 'list-row' }, h('a', { href: '#/topic/' + t }, IDX.nodes[t].title), h('span', { class: 'small muted' }, b.chapters?.[t] || '')) : null)) : h('p', { class: 'muted' }, 'Not linked yet. Tap Edit.')),
      h('section', { class: 'card' }, h('h2', {}, 'Notes from this book'),
        (() => { const ns = S.data.notes.filter(n => n.src?.bookId === b.id || (n.src?.label === b.title)); return ns.length ? h('div', { class: 'list' }, ns.map(n => h('div', { class: 'list-row' }, h('a', { href: '#/notes/' + n.id }, n.title || n.body.slice(0, 60)), n.src?.page ? chip('p. ' + n.src.page) : null))) : h('p', { class: 'muted small' }, 'Use "Add to notes" while reading; each note cites the page.'); })()));
  };
  draw();
  return { el, title: b.title, crumb: 'Book', ctx: `book:${b.topicIds?.[0] || '-'}:${b.id}` };
}
function frame(b) {
  return h('section', { class: 'card' }, h('p', { class: 'small muted' }, 'Many sites refuse to open inside another app. If this stays blank, use "Open the book". Time spent here counts in the timer; time in another tab does not.'),
    h('iframe', { class: 'book-frame', src: b.url, title: b.title, referrerpolicy: 'no-referrer', sandbox: 'allow-scripts allow-same-origin allow-popups allow-forms' }));
}
function editPdf(b, redraw) {
  const t = h('input', { value: b.title });
  const tp = topicPicker(b.topicIds || []);
  const chaps = h('textarea', { rows: 3, placeholder: 'Optional: chapters or pages per topic, one per line, like\nMauryan empire: chapter 6, pages 80-95' }, Object.entries(b.chapters || {}).map(([k, v]) => (IDX.nodes[k]?.title || k) + ': ' + v).join('\n'));
  modal('Edit book', h('div', { class: 'form' }, t, h('details', { open: true }, h('summary', {}, 'Syllabus topics'), tp.el), chaps), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => {
    const chapters = {};
    chaps.value.split('\n').forEach(line => { const [k, ...v] = line.split(':'); const id = IDX.topics.find(x => IDX.nodes[x].title.toLowerCase() === k.trim().toLowerCase()); if (id && v.length) chapters[id] = v.join(':').trim(); });
    change(d => Object.assign(d.books.find(x => x.id === b.id), { title: t.value.trim() || b.title, topicIds: tp.get(), chapters }));
    Object.assign(b, S.data.books.find(x => x.id === b.id)); redraw();
  } }]);
}
