import { MAINS_SECTIONS } from './mains.js';
// HCS (Executive Branch) syllabus tree used by the app.
//
// What is official and what is not:
// - Paper names and the "section" headings follow the HCS syllabus as summarised by the
//   sources in SOURCES below. The official text is in the HPSC notification at hpsc.gov.in,
//   which could not be opened from the build machine (it blocks visitors outside India).
//   Check the wording against the notification and edit it in Settings > Syllabus.
// - Every "topic" under a section is the app's own study breakdown (official: false).
// - Every prerequisite link is the app's suggestion. The student can edit it. Gemini never can.

export const SOURCES = {
  hpsc: { name: 'HPSC official website (notifications, syllabus, past papers)', url: 'https://hpsc.gov.in' },
  drishtiPre: { name: 'Drishti IAS: HCS Prelims syllabus (summary)', url: 'https://drishtiias.com/pdf/1738173153.pdf' },
  drishtiAll: { name: 'Drishti IAS: HPSC syllabus (Prelims and older Mains)', url: 'https://www.drishtiias.com/state-pcs/haryana-public-service-commission-hpsc-syllabus-state-pcs-english/print_manually' },
  lotus: { name: 'LotusArise: HPSC HCS exam pattern for the 2026 cycle', url: 'https://lotusarise.com/hpsc-hcs-exam/' },
  iashub: { name: 'The IAS Hub: HPSC HCS exam guide (Mains papers)', url: 'https://theiashub.com/upsc/hpsc-hcs-exam-guide/' },
  app: { name: 'App study breakdown (not official wording)', url: '' },
  pyqfile: { name: 'Your file "HCS Mains: Complete Syllabus with Past Year Questions" (follows HPSC notification of 7 Jan 2026)', url: '' },
};

// t(id, title, prereq, extra)
const T = (id, title, prereq = [], x = {}) => ({ id, title, prereq, kind: 'topic', official: false, est: 120, ...x });

export const SYLLABUS = [
  { id: 'pre', title: 'Prelims: General Studies (Paper I)', kind: 'paper', official: true, src: ['drishtiPre', 'lotus'],
    note: '100 marks. Decides who is called to Mains (per LotusArise, 2026 cycle).',
    children: [
      { id: 'sci', title: 'General Science', kind: 'section', official: true, src: ['drishtiPre'], children: [
        T('sci-phy', 'Physics basics: motion, energy, light, sound, electricity', [], { tools: [56, 88] }),
        T('sci-chem', 'Chemistry basics: matter, reactions, acids and bases', [], { tools: [56, 57] }),
        T('sci-bio', 'Biology basics: cell, plants, animals, genetics', [], { tools: [57, 88] }),
        T('sci-body', 'Human body, health and diseases', ['sci-bio'], { tools: [60] }),
        T('sci-space', 'Space, ICT and technology in daily life', ['sci-phy'], { tools: [58, 59] }),
      ]},
      { id: 'cur', title: 'Current events of national and international importance', kind: 'section', official: true, src: ['drishtiPre'], children: [
        T('cur-nat', 'National current affairs', [], { tools: [78, 39], est: 60, news: true }),
        T('cur-int', 'International current affairs', [], { tools: [63, 61], est: 60, news: true }),
        T('cur-har', 'Haryana current affairs', [], { tools: [1, 2], est: 60, news: true }),
        T('cur-sch', 'Government schemes (India and Haryana)', ['cur-nat'], { tools: [40], est: 60, news: true }),
      ]},
      { id: 'his', title: 'History of India and Indian National Movement', kind: 'section', official: true, src: ['drishtiPre'], children: [
        T('his-anc1', 'Prehistory and the Harappan civilisation', [], { tools: [32, 24], visual: 'timeline:ancient' }),
        T('his-anc2', 'Vedic period', ['his-anc1'], { visual: 'timeline:ancient' }),
        T('his-anc3', 'Mahajanapadas, Buddhism and Jainism', ['his-anc2'], { visual: 'timeline:ancient' }),
        T('his-anc4', 'Mauryan empire', ['his-anc3'], { tools: [25], visual: 'timeline:ancient' }),
        T('his-anc5', 'Post-Mauryan period and the Guptas', ['his-anc4'], { visual: 'timeline:ancient' }),
        T('his-med1', 'Delhi Sultanate', ['his-anc5'], { tools: [26], visual: 'timeline:medieval' }),
        T('his-med2', 'Mughal empire', ['his-med1'], { visual: 'timeline:medieval' }),
        T('his-med3', 'Bhakti and Sufi movements', ['his-med1'], { visual: 'timeline:medieval' }),
        T('his-mod1', 'Arrival of Europeans and British expansion', ['his-med2'], { visual: 'timeline:modern' }),
        T('his-mod2', 'Revolt of 1857', ['his-mod1'], { visual: 'timeline:modern' }),
        T('his-mod3', 'Social and religious reform movements', ['his-mod1'], { visual: 'timeline:modern' }),
        T('his-mod4', 'National movement 1885 to 1919', ['his-mod2', 'his-mod3'], { visual: 'timeline:modern' }),
        T('his-mod5', 'Gandhian era 1919 to 1947', ['his-mod4'], { visual: 'timeline:modern' }),
        T('his-mod6', 'Independence and Partition', ['his-mod5'], { tools: [34], visual: 'timeline:modern' }),
      ]},
      { id: 'geo', title: 'Indian and World Geography', kind: 'section', official: true, src: ['drishtiPre'], children: [
        T('geo-earth', 'The Earth: interior, rocks and plate tectonics', [], { tools: [56, 15], visual: 'earth' }),
        T('geo-land', 'Landforms and their making', ['geo-earth'], { tools: [15], visual: 'earth' }),
        T('geo-clim', 'Atmosphere, climate and weather', [], { tools: [16, 17, 18], visual: 'earth' }),
        T('geo-ocean', 'Oceans and water', ['geo-earth'], { tools: [16] }),
        T('geo-world', 'World regional geography', ['geo-land', 'geo-clim'], { tools: [19, 22], visual: 'maps' }),
        T('geo-ind1', 'India: relief and physiographic divisions', ['geo-land'], { tools: [10, 13], visual: 'maps' }),
        T('geo-ind2', 'India: rivers and drainage', ['geo-ind1'], { tools: [11, 10], visual: 'maps' }),
        T('geo-ind3', 'India: climate and monsoon', ['geo-clim', 'geo-ind1'], { tools: [17] }),
        T('geo-ind4', 'India: soils, vegetation and wildlife', ['geo-ind3'], { tools: [53, 52] }),
        T('geo-ind5', 'India: agriculture, minerals and industries', ['geo-ind4'], { tools: [12, 41] }),
        T('geo-har', 'Haryana: relief, rivers, climate and resources', ['geo-ind2', 'geo-ind3'], { tools: [10, 1], visual: 'maps' }),
      ]},
      { id: 'pol', title: 'Indian Polity', kind: 'section', official: true, src: ['drishtiPre'], children: [
        T('pol-1', 'Making of the Constitution and the Preamble', [], { tools: [35, 36] }),
        T('pol-2', 'Fundamental Rights, Directive Principles and Duties', ['pol-1'], { tools: [35, 38] }),
        T('pol-3', 'Union executive and Parliament', ['pol-1'], { tools: [39] }),
        T('pol-4', 'Judiciary', ['pol-2', 'pol-3'], { tools: [38] }),
        T('pol-5', 'State government (with Haryana)', ['pol-3']),
        T('pol-6', 'Federalism and centre-state relations', ['pol-3', 'pol-5']),
        T('pol-7', 'Local government: Panchayati Raj and municipalities', ['pol-5']),
        T('pol-8', 'Constitutional and statutory bodies', ['pol-3']),
      ]},
      { id: 'eco', title: 'Indian Economy', kind: 'section', official: true, src: ['drishtiPre'], children: [
        T('eco-1', 'Basic concepts: GDP, growth, inflation', [], { tools: [48, 47] }),
        T('eco-2', 'Money, banking and the RBI', ['eco-1'], { tools: [46] }),
        T('eco-3', 'Budget and fiscal policy', ['eco-1'], { tools: [2] }),
        T('eco-4', 'Planning, NITI Aayog and development', ['eco-3'], { tools: [41] }),
        T('eco-5', 'Agriculture and rural economy', ['eco-1', 'geo-ind5'], { tools: [45] }),
        T('eco-6', 'External sector and trade', ['eco-2'], { tools: [48] }),
      ]},
      { id: 'cul', title: 'Indian Culture', kind: 'section', official: true, src: ['drishtiPre'], children: [
        T('cul-1', 'Art and architecture', ['his-anc5'], { tools: [27, 30, 29] }),
        T('cul-2', 'Religion and philosophy', ['his-anc3'], { tools: [28, 31] }),
        T('cul-3', 'Performing arts, festivals and crafts', [], { tools: [33, 28] }),
      ]},
      { id: 'har', title: 'Haryana Economy and People', kind: 'section', official: true, src: ['drishtiPre'], children: [
        T('har-his', 'Haryana history: from Rakhigarhi to statehood (1966)', ['his-anc1', 'his-med2', 'his-mod2'], { tools: [32], visual: 'timeline:haryana' }),
        T('har-eco', 'Haryana economy: sectors, budget, Economic Survey', ['eco-1', 'geo-har'], { tools: [1, 2] }),
        T('har-ppl', 'Haryana people, society, language and culture', ['har-his'], { tools: [28] }),
      ]},
      { id: 'gma', title: 'General Mental Ability', kind: 'section', official: true, src: ['drishtiPre'], children: [
        T('gma-1', 'Reasoning and mental ability (shared with CSAT)', ['csat-log'], { est: 60 }),
      ]},
    ]},
  { id: 'csat', title: 'Prelims: CSAT (Paper II)', kind: 'paper', official: true, src: ['drishtiPre', 'lotus'],
    note: '100 marks, qualifying: 33% needed (HPSC Advertisement No. 22 of 2026, page 12).',
    children: [
      { id: 'csat-s', title: 'CSAT', kind: 'section', official: true, src: ['drishtiPre'], children: [
        T('csat-comp', 'Comprehension', [], { official: true, tools: [98] }),
        T('csat-int', 'Interpersonal skills including communication skills', [], { official: true }),
        T('csat-log', 'Logical reasoning and analytical ability', [], { official: true, tools: [88] }),
        T('csat-dec', 'Decision making and problem solving', ['csat-log'], { official: true }),
        T('csat-gma', 'General mental ability', ['csat-log'], { official: true }),
        T('csat-num', 'Basic numeracy (Class X level)', [], { official: true, tools: [88, 90, 89] }),
        T('csat-di', 'Data interpretation (Class X level)', ['csat-num'], { official: true, tools: [88, 89] }),
      ]},
    ]},
  { id: 'mains', title: 'Mains (written, 6 papers)', kind: 'paper', official: true, src: ['pyqfile'],
    note: 'Official topics and wording from your syllabus file, which follows HPSC notification No. 42/1/2018-5SII of 7 January 2026. Sub-topics on each topic page are a study aid. 100 marks and 3 hours per paper are from the HCS (Ex. Br.) Amendment Rules, 2025 (Haryana Gazette, 29 December 2025).',
    children: MAINS_SECTIONS.map(sec => ({ id: sec.id, title: sec.title, kind: 'section', official: true, src: ['pyqfile'], children: sec.topics.map(t => T(t.id, t.title, t.prereq, { official: true, mains: true, officialText: t.officialText, page: t.page, est: 180 })) })) },
];
