// Starter library (update 7). Catalogue entries only: no book files are bundled, because the app and its
// repository are public. NCERT chapters come from the checked list in materials.js (each chapter PDF opened on
// 26 Dec 2026); a chapter is linked to the syllabus topics that use it. Paid, copyrighted books are left out entirely (Prince's choice, 26 Dec 2026).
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
  { id: 'lib-esi', title: 'Economic Survey of India 2025-26 (free PDF; the newest as of 26 Dec 2026, the 2026-27 Survey comes out just before the Union Budget)', url: 'https://www.indiabudget.gov.in/economicsurvey/', topics: ['eco-1', 'eco-3', 'eco-4', 'eco-5', 'eco-6', 'mn-gs3-1', 'mn-gs3-2'], source: 'Ministry of Finance, Government of India (page opened)', checked: '2026-12-26' },
  { id: 'lib-nios-sec', title: 'NIOS Secondary course material: Social Science (213), Indian Culture and Heritage (223), Economics (214), Science and Technology (212)', url: 'https://www.nios.ac.in/online-course-material/secondary-courses.aspx', topics: ['his-anc1', 'his-mod4', 'cul-1', 'cul-2', 'cul-3', 'eco-1', 'sci-phy', 'sci-bio', 'geo-ind1'], source: 'National Institute of Open Schooling (page opened; each subject downloads as a ZIP file, so open it outside the app)', checked: '2026-12-26' },
  { id: 'lib-ignou-pa', title: 'IGNOU eGyanKosh: Public Administration courses', url: 'https://egyankosh.ac.in/handle/123456789/52796', topics: ['mn-gs2-15', 'mn-gs2-16', 'pol-7', 'mn-gs2-22', 'mn-gs4-7'], source: 'IGNOU eGyanKosh, free to read on IGNOU\'s site; IGNOU keeps the copyright (page opened)', checked: '2026-12-26' },
  { id: 'lib-ignou-bpac134', title: 'IGNOU BPAC-134: Administrative System at State and District Levels', url: 'https://egyankosh.ac.in/handle/123456789/69440', topics: ['pol-5', 'mn-gs2-21', 'mn-gs2-22'], source: 'IGNOU eGyanKosh (page opened)', checked: '2026-12-26' },
  { id: 'lib-ignou-rti', title: 'IGNOU BPAE-141: Right to Information', url: 'https://egyankosh.ac.in/handle/123456789/77233', topics: ['mn-gs2-15', 'mn-gs4-8'], source: 'IGNOU eGyanKosh (listed on the opened Public Administration page)', checked: '2026-12-26' },
  { id: 'lib-ignou-pol', title: 'IGNOU eGyanKosh: Political Science courses (incl. Indian Government and Politics)', url: 'https://egyankosh.ac.in/handle/123456789/52792', topics: ['pol-1', 'pol-2', 'pol-3', 'pol-6', 'mn-gs2-1'], source: 'IGNOU eGyanKosh (page opened)', checked: '2026-12-26' },
  { id: 'lib-ignou-soc', title: 'IGNOU eGyanKosh: Sociology courses', url: 'https://egyankosh.ac.in/handle/123456789/52784', topics: ['mn-gs1-6', 'mn-gs1-7', 'mn-gs1-9'], source: 'IGNOU eGyanKosh (page opened)', checked: '2026-12-26' },
  { id: 'lib-ignou-eco', title: 'IGNOU eGyanKosh: Economics courses', url: 'https://egyankosh.ac.in/handle/123456789/52789', topics: ['eco-1', 'eco-2', 'eco-4', 'mn-gs3-1'], source: 'IGNOU eGyanKosh (page opened)', checked: '2026-12-26' },
  { id: 'lib-nios-his', title: 'NIOS Senior Secondary History (315): ancient, medieval and modern India, lesson by lesson, in English and Hindi', url: 'https://www.nios.ac.in/online-course-material/sr-secondary-courses/History-(315).aspx', topics: ['his-anc1', 'his-anc2', 'his-anc3', 'his-anc4', 'his-anc5', 'his-med1', 'his-med2', 'his-med3', 'his-mod1', 'his-mod2', 'his-mod3', 'his-mod4', 'his-mod5', 'his-mod6'], source: 'National Institute of Open Schooling (official page found by search, not opened)', checked: '2026-12-27' },
  { id: 'lib-ignou-his', title: 'IGNOU eGyanKosh: History courses (ancient to 1950)', url: 'https://egyankosh.ac.in/handle/123456789/53136', topics: ['his-anc1', 'his-anc4', 'his-med1', 'his-mod1', 'his-mod4', 'his-mod5', 'mn-gs1-2', 'mn-gs1-3'], source: 'IGNOU eGyanKosh (page opened)', checked: '2026-12-26' },
  { id: 'lib-coi', title: 'Constitution of India, article by article', url: 'https://www.constitutionofindia.net', topics: ['pol-1', 'pol-2'], source: 'ConstitutionofIndia.net (reference site; the official text is on legislative.gov.in)', checked: '2026-12-26' },
];
