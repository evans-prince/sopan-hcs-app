// In-app PDF reader built on PDF.js (Mozilla, Apache-2.0, bundled in vendor/pdfjs).
// Reading time is counted against the book (and its first linked topic) by the automatic timer.
import { h, icon, toast, modal, md } from './ui.js';
import { S, change, uid, IDX, today } from './state.js';
import { setContext, timer } from './timer.js';
import * as G from './gemini.js';
import { topicPicker } from './views/notes.js';

let pdfjs;
async function lib() {
  if (pdfjs) return pdfjs;
  pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  return pdfjs;
}

export async function openPdf(blobOrUrl, { title = 'PDF', bookId = null, topicIds = [], startPage = 1, srcLabel, srcUrl } = {}) {
  const prevCtx = timer.ctx;
  setContext(`book:${topicIds[0] || '-'}:${bookId || 'file'}`);
  const canvas = h('canvas', { class: 'pdf-canvas' });
  const pageInfo = h('span', { class: 'small' }, '…');
  const textOut = h('div', { class: 'pdf-side-out' });
  let doc, page = startPage, scale = 1, rendering = false;
  const close = () => { wrap.remove(); setContext(prevCtx); document.removeEventListener('keydown', key); };
  const go = p => { if (!doc) return; page = Math.min(doc.numPages, Math.max(1, p)); draw(); if (bookId) change(d => { const b = d.books.find(x => x.id === bookId); if (b) b.lastPage = page; }); };
  async function draw() {
    if (rendering) return; rendering = true;
    try {
      const pg = await doc.getPage(page);
      const holder = canvas.parentElement;
      const base = pg.getViewport({ scale: 1 });
      const fit = Math.max(0.5, (holder.clientWidth - 16) / base.width);
      const vp = pg.getViewport({ scale: fit * scale * (window.devicePixelRatio || 1) });
      canvas.width = vp.width; canvas.height = vp.height;
      canvas.style.width = (vp.width / (window.devicePixelRatio || 1)) + 'px';
      await pg.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      pageInfo.textContent = `Page ${page} of ${doc.numPages}`;
    } catch (e) { pageInfo.textContent = 'Could not draw this page: ' + e.message; }
    rendering = false;
  }
  async function pageText() { const pg = await doc.getPage(page); const tc = await pg.getTextContent(); return tc.items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim(); }
  const cite = () => ({ type: bookId ? 'book' : 'file', label: (srcLabel || title), page, url: srcUrl || '', bookId });

  const addToNotes = async () => {
    const txt = await pageText().catch(() => '');
    const t = h('input', { value: `${title}, page ${page}` });
    const b = h('textarea', { rows: 8 }, window.getSelection()?.toString() || '');
    const tp = topicPicker(topicIds);
    modal('Add to notes', h('div', { class: 'form' }, h('p', { class: 'small muted' }, `The note will cite ${title}, page ${page}.`), t, b,
      txt ? h('button', { class: 'btn2 sm', onclick: () => { b.value = txt.slice(0, 4000); } }, 'Paste this page\'s text') : h('p', { class: 'small muted' }, 'This page has no text layer (it may be a scan), so type your note.'),
      h('details', {}, h('summary', {}, 'Syllabus topics'), tp.el)),
      [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => { if (!b.value.trim()) return false; change(d => d.notes.unshift({ id: uid(), title: t.value, body: b.value.trim(), topicIds: tp.get(), src: cite(), created: Date.now() })); toast('Saved to notes with the page cited.'); } }]);
  };
  const askGemini = async kind => {
    if (!G.hasKey()) { textOut.replaceChildren(h('p', {}, 'Add an AI key in Settings first.')); return; }
    const txt = await pageText().catch(() => '');
    if (!txt) { textOut.replaceChildren(h('p', {}, 'This page has no readable text (probably a scanned image), so the AI cannot read it.')); return; }
    textOut.replaceChildren(h('p', { class: 'muted' }, 'Asking the AI assistant…'));
    const topic = topicIds[0] ? G.topicContext(topicIds[0]) : 'The student is preparing for the HCS exam.';
    try {
      if (kind === 'explain') {
        const r = await G.ask(`${topic}\n\nHere is page ${page} of "${title}":\n"""${txt.slice(0, 12000)}"""\n\nExplain the key points of this page for the HCS exam in short bullets, then give 3 quick self-test questions with answers.`, { system: G.SYSTEM });
        textOut.replaceChildren(h('div', { class: 'ai-label' }, G.usedLabel() + ' on page ' + page), h('div', { class: 'md', html: md(r) }), h('button', { class: 'btn sm', onclick: () => { change(d => d.notes.unshift({ id: uid(), title: `AI: ${title} p. ${page}`, body: r, topicIds, src: { ...cite(), type: 'gemini', label: G.usedLabel() + ' on ' + title }, created: Date.now() })); toast('Added to notes.'); } }, 'Add to notes'));
      } else {
        const j = await G.ask(`${topic}\n\nFrom page ${page} of "${title}":\n"""${txt.slice(0, 12000)}"""\n\nMake 6 flashcards of the most exam-relevant facts on this page. Return JSON {"cards":[{"front":"","back":""}]}`, { json: true, system: G.SYSTEM });
        const cs = (j.cards || []).filter(c => c.front && c.back);
        textOut.replaceChildren(h('div', { class: 'ai-label' }, G.usedLabel() + ' flashcards from page ' + page), h('ul', { class: 'small' }, cs.map(c => h('li', {}, h('b', {}, c.front), ' — ', c.back))),
          h('button', { class: 'btn sm', onclick: () => { if (!topicIds[0]) { toast('Link this book to a topic first.'); return; } change(d => cs.forEach(c => d.cards.push({ id: uid(), topicId: topicIds[0], front: c.front, back: c.back, src: { label: `${title}, p. ${page}` }, due: today() }))); toast('Saved as flashcards.'); } }, 'Save flashcards'));
      }
    } catch (e) { textOut.replaceChildren(h('p', { class: 'warn-text' }, e.message)); }
  };

  const wrap = h('div', { class: 'reader' },
    h('div', { class: 'reader-bar' },
      h('button', { class: 'btn2 sm', onclick: close }, icon('x', 16), ' Close'), h('b', { class: 'reader-title' }, title),
      h('button', { class: 'btn2 sm', onclick: () => go(page - 1), 'aria-label': 'Previous page' }, '‹'), pageInfo, h('button', { class: 'btn2 sm', onclick: () => go(page + 1), 'aria-label': 'Next page' }, '›'),
      h('button', { class: 'btn2 sm', onclick: () => { scale = Math.max(0.5, scale - 0.2); draw(); } }, '−'), h('button', { class: 'btn2 sm', onclick: () => { scale = Math.min(3, scale + 0.2); draw(); } }, '+'),
      h('button', { class: 'btn2 sm', onclick: () => { const p = prompt('Go to page'); if (p) go(+p); } }, 'Go to')),
    h('div', { class: 'reader-body' }, h('div', { class: 'reader-page' }, canvas),
      h('aside', { class: 'reader-side' },
        h('button', { class: 'btn sm', onclick: addToNotes }, icon('plus', 16), ' Add to notes'),
        h('button', { class: 'btn2 sm', onclick: () => askGemini('explain') }, icon('spark', 16), ' Explain this page'),
        h('button', { class: 'btn2 sm', onclick: () => askGemini('cards') }, icon('spark', 16), ' Flashcards from page'),
        topicIds.length ? h('div', { class: 'small muted' }, 'Linked: ', topicIds.map(t => IDX.nodes[t]?.title).filter(Boolean).join(', ')) : h('div', { class: 'small muted' }, 'Not linked to a topic.'),
        h('div', { class: 'small muted' }, 'Reading time counts in the timer.'), textOut)));
  document.body.append(wrap);
  const key = e => { if (e.target.matches('input,textarea')) return; if (e.key === 'ArrowRight') go(page + 1); if (e.key === 'ArrowLeft') go(page - 1); if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  let sx = null; canvas.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  canvas.addEventListener('touchend', e => { if (sx == null || scale > 1.05) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60) go(page + (dx < 0 ? 1 : -1)); sx = null; });
  try {
    const p = await lib();
    const src = typeof blobOrUrl === 'string' ? { url: blobOrUrl } : { data: new Uint8Array(await blobOrUrl.arrayBuffer()) };
    doc = await p.getDocument(src).promise;
    go(startPage);
  } catch (e) { pageInfo.textContent = 'Could not open this PDF: ' + e.message; }
}
