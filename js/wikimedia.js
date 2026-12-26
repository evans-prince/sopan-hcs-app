// Wikipedia and Wiktionary, read live from Wikimedia's own free service (update 22). No key, nothing stored on GitHub.
// Text is CC BY-SA 4.0. Pages come in as HTML from outside, so only known-safe tags and attributes are kept.
export const LANGS = { en: ['English', 'en'], simple: ['Simple English', 'en'], hi: ['हिन्दी', 'hi'] };
const J = async u => { let r; try { r = await fetch(u); } catch { throw new Error('No connection. This needs the internet.'); } if (!r.ok) throw new Error(r.status === 404 ? 'Not found.' : r.status === 429 ? 'Too many requests. Wait a minute and try again.' : 'Wikimedia did not answer (' + r.status + ').'); return r.json(); };
const api = (lang, site, q) => `https://${lang}.${site}.org/w/api.php?format=json&origin=*&` + new URLSearchParams(q);
export const plain = s => { const d = new DOMParser().parseFromString(String(s || ''), 'text/html'); d.querySelectorAll('style,script').forEach(e => e.remove()); return d.body.textContent.replace(/\s+/g, ' ').trim(); };
export async function search(lang, q) { const j = await J(api(lang, 'wikipedia', { action: 'query', list: 'search', srsearch: q, srlimit: 12 })); return (j.query?.search || []).map(x => ({ title: x.title, text: plain(x.snippet) })); }

const OK = new Set('P,B,STRONG,I,EM,U,SUB,SUP,BR,UL,OL,LI,DL,DT,DD,H2,H3,H4,H5,TABLE,CAPTION,THEAD,TBODY,TFOOT,TR,TH,TD,BLOCKQUOTE,DIV,SPAN,FIGURE,FIGCAPTION,IMG,A,SMALL,CODE,PRE,HR,ABBR,CITE,Q,S'.split(','));
const DROP = 'script,style,link,meta,noscript,iframe,object,embed,form,input,button,svg,math,audio,video,.mw-editsection,.navbox,.metadata,.ambox,.sistersitebox,.side-box,.reflist,.references,.reference,.mw-references-wrap,.noprint,.hatnote,.mw-empty-elt,.shortdescription,.toc,.portalbox,.authority-control,.mbox-small,.mw-jump-link';
// Rebuilds the page from scratch; nothing from outside is copied except text and a few checked attributes.
export function clean(html, lang) {
  const src = new DOMParser().parseFromString(html, 'text/html'); src.querySelectorAll(DROP).forEach(e => e.remove());
  const walk = (from, to) => { for (const n of from.childNodes) {
    if (n.nodeType === 3) { to.append(document.createTextNode(n.nodeValue)); continue; } if (n.nodeType !== 1) continue; const tag = n.tagName.toUpperCase(); if (!OK.has(tag)) { walk(n, to); continue; }
    let e = document.createElement(tag);
    if (tag === 'A') { const raw = n.getAttribute('href') || '', m = raw.match(/^(?:https?:\/\/[a-z]+\.(?:m\.)?wikipedia\.org)?\/wiki\/([^#?]+)/); if (raw[0] === '#') { e = document.createElement('span'); } else if (m && !/^(File|Image|Special|Help|Category|Wikipedia|Template|Portal|Talk|चित्र|विशेष|श्रेणी)(:|%3A)/i.test(m[1])) { let t = m[1]; try { t = decodeURIComponent(t); } catch { /* keep as is */ } e.href = `#/wiki/${lang}/${encodeURIComponent(t.replace(/_/g, ' '))}`; } else if (/^(https?:)?\/\//.test(raw)) { e.href = raw.replace(/^\/\//, 'https://'); e.target = '_blank'; e.rel = 'noopener noreferrer'; } else e = document.createElement('span'); }
    if (tag === 'IMG') { const u = (n.getAttribute('src') || '').replace(/^\/\//, 'https://'); if (!/^https:\/\/(upload\.wikimedia\.org|wikimedia\.org\/api\/rest_v1\/media\/math)\//.test(u)) continue; e.src = u; e.alt = n.getAttribute('alt') || ''; e.loading = 'lazy'; const w = parseInt(n.getAttribute('width'), 10); if (w) e.width = Math.min(w, 600); if (/media\/math/.test(u)) e.className = 'wiki-math'; }
    for (const a of ['colspan', 'rowspan']) { const v = parseInt(n.getAttribute(a), 10); if (v > 1 && v < 100 && /^T[DH]$/.test(tag)) e.setAttribute(a, v); }
    if (/infobox/.test(n.className || '')) e.className = 'wiki-info'; else if (tag === 'TABLE') e.className = 'wiki-table';
    walk(n, e); if (/^(P|LI|SPAN|DIV|UL|OL)$/.test(tag) && !e.childNodes.length) continue; to.append(e);
  } }; const out = document.createElement('div'); walk(src.body, out); return out;
}
const END = /^(references|external links|notes|further reading|citations|bibliography|see also|sources|सन्दर्भ|संदर्भ|बाहरी कड़ियाँ|बाहरी कड़ी|इन्हें भी देखें)$/i;
export async function page(lang, title) {
  const [p, q] = await Promise.all([J(api(lang, 'wikipedia', { action: 'parse', page: title, prop: 'text', redirects: 1, disableeditsection: 1, disabletoc: 1 })), J(api(lang, 'wikipedia', { action: 'query', titles: title, redirects: 1, prop: 'revisions|langlinks', rvprop: 'timestamp', lllimit: 500 }))]);
  if (p.error) throw new Error(p.error.code === 'missingtitle' ? 'There is no page with this name. Try the search.' : p.error.info); const info = Object.values(q.query?.pages || {})[0] || {}, body = clean(p.parse.text['*'], lang);
  // One fold per section
  const secs = [{ title: '', el: document.createElement('div') }]; const flat = r => [...r.childNodes].flatMap(n => n.nodeType === 1 && n.tagName === 'DIV' && n.querySelector('h2') ? flat(n) : [n]);
  for (const n of flat(body)) { if (n.nodeType === 1 && n.tagName === 'H2') secs.push({ title: n.textContent.trim(), el: document.createElement('div') }); else secs.at(-1).el.append(n); }
  const lead = [...secs[0].el.querySelectorAll('p')].map(x => x.textContent.trim()).filter(x => x.length > 40).slice(0, 2).join('\n\n');
  return { title: p.parse.title, date: info.revisions?.[0]?.timestamp?.slice(0, 10) || '', hi: info.langlinks?.find(l => l.lang === 'hi')?.['*'] || null, en: info.langlinks?.find(l => l.lang === 'en')?.['*'] || null, url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(p.parse.title.replace(/ /g, '_'))}`, lead, sections: secs.filter(s => !END.test(s.title) && s.el.textContent.trim()) };
}
// Dictionary: meanings from Wiktionary's definition service; Hindi words, sound and similar words from the full entry.
export async function word(w) {
  w = w.trim(); const tries = [...new Set([w, w.toLowerCase(), w[0]?.toUpperCase() + w.slice(1).toLowerCase()])]; let defs = null, name = w, err;
  for (const t of tries) { try { const j = await J('https://en.wiktionary.org/api/rest_v1/page/definition/' + encodeURIComponent(t)); if (j.en || j.hi || Object.keys(j).length) { defs = j; name = t; if (j.en || j.hi) break; } } catch (e) { err = e; if (e.message !== 'Not found.') throw e; } }
  if (!defs) throw new Error(err?.message === 'Not found.' ? `No entry for "${w}". Check the spelling.` : err?.message || 'Not found.');
  const parts = (defs.en || defs.hi || Object.values(defs)[0]).map(p => ({ pos: p.partOfSpeech, lang: p.language, list: p.definitions.map(d => ({ d: plain(d.definition), ex: (d.parsedExamples || []).map(x => plain(x.example)).concat((d.examples || []).map(plain))[0] || '' })).filter(d => d.d).slice(0, 5) })).filter(p => p.list.length);
  let hindi = [], ipa = '', syn = [];
  try { const get = async t => { const j = await J(api('en', 'wiktionary', { action: 'parse', page: t, prop: 'text', redirects: 1 })); return j.error ? null : new DOMParser().parseFromString(j.parse.text['*'], 'text/html'); }, d = await get(name);
    const hin = x => [...(x?.querySelectorAll('li') || [])].filter(l => /^Hindi:/.test(l.textContent.trim())).flatMap(l => (l.textContent.match(/[\u0900-\u097F][\u0900-\u097F\s‌‍-]*/g) || []).map(t => t.trim()).filter(t => !t.endsWith('-')));
    if (d) { d.querySelectorAll('style,script').forEach(e => e.remove()); hindi = hin(d); if (!hindi.length && defs.en && d.querySelector('a[href*="/translations"]')) hindi = hin(await get(name + '/translations')); ipa = d.querySelector('.IPA')?.textContent || ''; const h2 = [...d.querySelectorAll('h2')], a = h2.findIndex(x => x.id === (defs.en ? 'English' : 'Hindi')), after = (x, y) => !!(x.compareDocumentPosition(y) & 4), mine = s => a < 0 || (after(h2[a], s) && !(h2[a + 1] && after(h2[a + 1], s))); // this language's part of the entry only
      syn = [...d.querySelectorAll('.synonym')].filter(mine).flatMap(s => s.textContent.replace(/^Synonyms?:/, '').split(/[,;]/)).map(t => t.replace(/\(.*?\)|see also Thesaurus:.*/gi, '').trim()).filter(t => t && t.length < 30 && !/[:()]/.test(t)); }
  } catch { /* meanings are enough */ }
  return { word: name, parts, hindi: [...new Set(hindi)].slice(0, 8), ipa, syn: [...new Set(syn)].slice(0, 10), url: 'https://en.wiktionary.org/wiki/' + encodeURIComponent(name) };
}
