// Starter library (update 7). Catalogue entries only: no book files are bundled, because the app and its
// repository are public. NCERT chapters come from the checked list in materials.js (each chapter PDF opened on
// 26 Dec 2026); a chapter is linked to the syllabus topics that use it. Paid books are listed to buy, with no link.
import { MATERIALS } from './materials.js';

export function ncertBooks() {
  const books = {};
  for (const [topic, list] of Object.entries(MATERIALS)) for (const m of list) {
    if (m.type !== 'ncert') continue;
    const [, book, chapter] = m.title.match(/^NCERT (.*?): (.*)$/) || [];
    if (!book) continue;
    const b = books[book] ||= { id: 'lib-' + book.toLowerCase().replace(/[^a-z0-9]+/g, '-'), title: 'NCERT ' + book, kind: 'ncert', chapters: [] };
    const ch = b.chapters.find(c => c.url === m.url);
    if (ch) { if (!ch.topics.includes(topic)) ch.topics.push(topic); } else b.chapters.push({ title: chapter, url: m.url, topics: [topic], checked: m.checked });
  }
  return Object.values(books).map(b => ({ ...b, chapters: b.chapters.sort((x, y) => x.url.localeCompare(y.url)) })).sort((a, b) => a.title.localeCompare(b.title));
}
export const FREE_OFFICIAL = [
  { id: 'lib-esh', title: 'Economic Survey of Haryana (all years)', url: 'https://esaharyana.gov.in/document-category/economic-survey-of-haryana-english', topics: ['har-eco'], source: 'Haryana Department of Economic and Statistical Affairs', checked: '2026-12-26' },
  { id: 'lib-prs-har', title: 'PRS: Haryana Budget Analysis 2026-27', url: 'https://prsindia.org/budgets/states/haryana-budget-analysis-2026-27', topics: ['har-eco'], source: 'PRS Legislative Research', checked: '2026-12-26' },
  { id: 'lib-coi', title: 'Constitution of India, article by article', url: 'https://www.constitutionofindia.net', topics: ['pol-1', 'pol-2'], source: 'ConstitutionofIndia.net (reference site; the official text is on legislative.gov.in)', checked: '2026-12-26' },
];
// Standard books many HCS and UPSC candidates buy. No links: buy from the publisher or any bookshop.
export const TO_BUY = [
  { title: 'Indian Polity, M. Laxmikanth', publisher: 'McGraw Hill', topics: ['pol-1'] },
  { title: 'A Brief History of Modern India, Rajiv Ahir', publisher: 'Spectrum Books', topics: ['his-mod1'] },
  { title: 'Certificate Physical and Human Geography, G. C. Leong', publisher: 'Oxford University Press', topics: ['geo-land'] },
  { title: 'Indian Economy, Ramesh Singh', publisher: 'McGraw Hill', topics: [] },
];
