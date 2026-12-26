// In-app reader panel: shows a source next to the topic so the student stays in the app.
// Many websites forbid being shown inside another app (they send X-Frame-Options or CSP frame-ancestors);
// a browser then shows an empty or "refused to connect" box and gives the app no way to tell. So the
// panel always offers "Open outside" and, for PDFs, "Save to Books" (read in-app with PDF.js).
import { h, icon, toast } from './ui.js';
import { S, change, uid, IDX } from './state.js';
import { filePut } from './db.js';
import { openPdf } from './pdfview.js';

const isPdf = u => /\.pdf(\?|#|$)/i.test(u);
const isYouTube = u => /youtube\.com\/watch|youtu\.be\//.test(u);
// Hosts known to allow embedding. Others are tried, with the fallback note shown.
const EMBEDS = [/^https:\/\/(www\.)?youtube(-nocookie)?\.com\/embed\//, /^https:\/\/[a-z]+\.wikipedia\.org\//, /^https:\/\/phet\.colorado\.edu\/sims\//, /^https:\/\/www\.geogebra\.org\/material\/iframe\//, /^https:\/\/ourworldindata\.org\/grapher\//];

export function openReader(url, { title = '', topicId = null } = {}) {
  document.querySelector('.reader-panel-wrap')?.remove();
  let src = url;
  const yt = url.match(/(?:youtu\.be\/|v=)([\w-]{11})/);
  if (isYouTube(url) && yt) src = `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`;
  const known = EMBEDS.some(r => r.test(src));
  const close = () => wrap.remove();
  const savePdf = async () => {
    try {
      const r = await fetch(url, { mode: 'cors' });
      if (!r.ok) throw new Error('status ' + r.status);
      const blob = await r.blob();
      if (!/pdf/.test(blob.type) && !isPdf(url)) throw new Error('not a PDF');
      const fid = 'b_' + uid(); await filePut(fid, blob);
      const b = { id: uid(), kind: 'pdf', title: title || url.split('/').pop(), fileId: fid, size: blob.size, topicIds: topicId ? [topicId] : [], chapters: {}, added: Date.now(), sourceUrl: url };
      change(d => d.books.unshift(b));
      toast('Saved to Books. Opening it in the reader.');
      close(); openPdf(blob, { title: b.title, bookId: b.id, topicIds: b.topicIds, srcLabel: b.title, srcUrl: url });
    } catch (e) {
      note.replaceChildren(h('b', {}, 'This site does not let the app download the PDF directly. '),
        'Tap "Open outside", download the PDF there (on iPad: Share > Save to Files), then come back and use Books > Add a PDF. It will then open here, with page-cited notes.');
      note.classList.add('warn-text');
    }
  };
  const note = h('div', { class: 'small muted reader-note' }, known ? 'This source allows being shown inside the app.' :
    'If this panel stays blank or says the site refused to connect, that site does not allow being shown inside other apps. Use "Open outside".');
  const frame = h('iframe', { class: 'reader-frame', src, title: title || 'Source', referrerpolicy: 'strict-origin-when-cross-origin', allow: 'fullscreen; encrypted-media; picture-in-picture', allowfullscreen: true });
  const wrap = h('div', { class: 'reader-panel-wrap', onclick: e => { if (e.target === wrap) close(); } },
    h('aside', { class: 'reader-panel', 'aria-label': 'Source reader' },
      h('div', { class: 'reader-panel-bar' },
        h('button', { class: 'btn2 sm', onclick: close }, icon('x', 16), ' Close'),
        h('b', { class: 'reader-title' }, title || url),
        h('a', { class: 'btn2 sm', href: url, target: '_blank', rel: 'noopener' }, icon('ext', 16), ' Open outside'),
        isPdf(url) ? h('button', { class: 'btn sm', onclick: savePdf }, 'Save to Books') : null,
        topicId ? h('button', { class: 'btn2 sm', onclick: () => { change(d => { d.notes.unshift({ id: uid(), title: 'Notes: ' + (title || url).slice(0, 80), body: '', topicIds: [topicId], src: { type: 'web', label: title || url, url }, created: Date.now() }); }); toast('Note started, citing this source. Find it in Notes.'); } }, 'Start a note') : null),
      note, frame,
      topicId && IDX.nodes[topicId] ? h('div', { class: 'small muted' }, 'Time with this panel open counts for ', IDX.nodes[topicId].title, '.') : null));
  document.body.append(wrap);
  return close;
}
