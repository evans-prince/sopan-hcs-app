// Study materials per topic, hand-picked. Every NCERT chapter below was opened on 26 Dec 2026 to confirm
// the file is that chapter (book and chapter title noted). NCERT's site can be slow or refuse visitors outside India.
// Videos: no specific video is listed here because none could be watched to check quality; each topic gets
// YouTube search links instead, and the student saves the lectures he likes (kept per topic in his data).
const N = (code, book, chapter) => ({ type: 'ncert', title: `NCERT ${book}: ${chapter}`, url: `https://ncert.nic.in/textbook/pdf/${code}.pdf`, checked: '2026-12-26' });
const O = (title, url, note = '') => ({ type: 'official', title, url, note, checked: '2026-12-26' });
const C = (title, url, note = '') => ({ type: 'course', title, url, note, checked: '2026-12-26' });

const TIH1 = 'Themes in Indian History I (Class 12)', TIH2 = 'Themes in Indian History II (Class 12)', TIH3 = 'Themes in Indian History III (Class 12)';
const ICW = 'Indian Constitution at Work (Class 11)', IPE = 'India: Physical Environment (Class 11)', FPG = 'Fundamentals of Physical Geography (Class 11)';
const IED = 'Indian Economic Development (Class 11)', MAC = 'Introductory Macroeconomics (Class 12)', SC10 = 'Science (Class 10)', ART = 'An Introduction to Indian Art (Class 11)';

const ESH = O('Economic Survey of Haryana (all years)', 'https://esaharyana.gov.in/document-category/economic-survey-of-haryana-english', 'Haryana Economic and Statistical Affairs dept. #1 in your list');
const PRS = O('PRS: Haryana Budget Analysis 2026-27', 'https://prsindia.org/budgets/states/haryana-budget-analysis-2026-27', '#2 in your list');
const COI = O('Constitution of India, article by article (ConstitutionofIndia.net)', 'https://www.constitutionofindia.net', 'Free archive with debates. #35 in your list');
const KHAN = C('Khan Academy (free courses)', 'https://www.khanacademy.org', '#88 in your list');

export const MATERIALS = {
  'sci-phy': [N('jesc111', SC10, 'ch 11 Electricity'), N('jesc112', SC10, 'ch 12 Magnetic Effects of Electric Current'), C('Khan Academy Physics', 'https://www.khanacademy.org/science/physics')],
  'sci-chem': [N('jesc102', SC10, 'ch 2 Acids, Bases and Salts'), KHAN],
  'sci-bio': [N('jesc105', SC10, 'ch 5 Life Processes'), KHAN],
  'sci-body': [N('jesc105', SC10, 'ch 5 Life Processes')],
  'cur-nat': [O('Press Information Bureau (PIB)', 'https://pib.gov.in', 'Official government releases. #78'), O('Sansad TV', 'https://sansadtv.nic.in', 'Parliament debates and explainers. #39')],
  'cur-int': [O('CFR Global Conflict Tracker', 'https://www.cfr.org/global-conflict-tracker', '#63')],
  'cur-har': [ESH, PRS],
  'cur-sch': [O('myScheme (official scheme finder)', 'https://www.myscheme.gov.in', '#40'), O('Press Information Bureau (PIB)', 'https://pib.gov.in')],
  'his-anc1': [N('lehs101', TIH1, 'Theme 1 Bricks, Beads and Bones: The Harappan Civilisation'), O('Harappa.com', 'https://www.harappa.com', 'Photos and essays on Indus sites. #32')],
  'his-anc3': [N('lehs102', TIH1, 'Theme 2 Kings, Farmers and Towns (c. 600 BCE-600 CE)'), N('lehs104', TIH1, 'Theme 4 Thinkers, Beliefs and Buildings')],
  'his-anc4': [N('lehs102', TIH1, 'Theme 2 Kings, Farmers and Towns (Mauryas, Ashoka)')],
  'his-anc5': [N('lehs102', TIH1, 'Theme 2 Kings, Farmers and Towns (to 600 CE)'), N('lehs104', TIH1, 'Theme 4 Thinkers, Beliefs and Buildings (stupas, temples)')],
  'his-med2': [N('lehs204', TIH2, 'Theme 8 Peasants, Zamindars and the State (Mughal empire)')],
  'his-med3': [N('lehs202', TIH2, 'Theme 6 Bhakti-Sufi Traditions')],
  'his-mod1': [N('lehs301', TIH3, 'Theme 9 Colonialism and the Countryside')],
  'his-mod2': [N('lehs302', TIH3, 'Theme 10 Rebels and the Raj: the Revolt of 1857')],
  'his-mod5': [N('lehs303', TIH3, 'Theme 11 Mahatma Gandhi and the Nationalist Movement')],
  'his-mod6': [O('1947 Partition Archive', 'https://www.1947partitionarchive.org', 'Oral histories. #34')],
  'geo-earth': [N('kegy203', FPG, 'ch 3 Interior of the Earth'), O('USGS: The Interior of the Earth', 'https://pubs.usgs.gov/gip/interior/')],
  'geo-land': [N('kegy205', FPG, 'ch 5 Geomorphic Processes'), N('kegy206', FPG, 'ch 6 Landforms and their Evolution')],
  'geo-clim': [N('kegy208', FPG, 'ch 8 Solar Radiation, Heat Balance and Temperature')],
  'geo-ind1': [N('kegy102', IPE, 'ch 2 Structure and Physiography')],
  'geo-ind2': [N('kegy103', IPE, 'ch 3 Drainage System')],
  'geo-ind3': [N('kegy104', IPE, 'ch 4 Climate')],
  'geo-ind4': [N('kegy105', IPE, 'ch 5 Natural Vegetation')],
  'geo-har': [ESH],
  'pol-1': [N('keps201', ICW, 'ch 1 Constitution: Why and How?'), COI],
  'pol-2': [N('keps202', ICW, 'ch 2 Rights in the Indian Constitution'), COI],
  'pol-3': [N('keps204', ICW, 'ch 4 Executive'), N('keps205', ICW, 'ch 5 Legislature')],
  'pol-4': [N('keps206', ICW, 'ch 6 Judiciary'), O('Supreme Court Observer', 'https://www.scobserver.in', 'Plain-language case tracking. #38')],
  'pol-5': [N('keps204', ICW, 'ch 4 Executive'), N('keps205', ICW, 'ch 5 Legislature')],
  'pol-6': [N('keps207', ICW, 'ch 7 Federalism')],
  'pol-7': [N('keps208', ICW, 'ch 8 Local Governments')],
  'eco-1': [N('leec101', MAC, 'ch 1 Introduction'), O('Our World in Data: economic growth', 'https://ourworldindata.org', 'Charts with sources. #48')],
  'eco-2': [N('leec103', MAC, 'ch 3 Money and Banking'), O('RBI database (DBIE)', 'https://data.rbi.org.in', '#46')],
  'eco-3': [N('leec105', MAC, 'ch 5 Government Budget and the Economy'), PRS],
  'eco-4': [N('keec102', IED, 'ch 2 Indian Economy 1950-1990 (planning)')],
  'eco-5': [N('keec102', IED, 'ch 2 Indian Economy 1950-1990 (agriculture section)'), O('Open Government Data', 'https://data.gov.in', '#45')],
  'eco-6': [N('keec103', IED, 'ch 3 Liberalisation, Privatisation and Globalisation')],
  'cul-1': [N('kefa101', ART, 'Prehistoric Rock Paintings'), O('Impart (formerly MAP Academy) encyclopedia', 'https://imp-art.org', '#30'), O('Google Arts & Culture: Wonders of India', 'https://artsandculture.google.com/project/wonders-of-india', '#27')],
  'cul-2': [N('lehs104', TIH1, 'Theme 4 Thinkers, Beliefs and Buildings'), N('lehs202', TIH2, 'Theme 6 Bhakti-Sufi Traditions')],
  'cul-3': [O('Indian Culture Portal (Ministry of Culture)', 'https://indianculture.gov.in', '#28'), O('CCRT', 'https://ccrtindia.gov.in', '#33')],
  'har-his': [O('Harappa.com (Rakhigarhi and Indus sites)', 'https://www.harappa.com', '#32')],
  'har-eco': [ESH, PRS],
  'har-ppl': [O('Indian Culture Portal (Ministry of Culture)', 'https://indianculture.gov.in', '#28')],
  'csat-num': [C('Khan Academy Math', 'https://www.khanacademy.org', '#88'), C('GeoGebra', 'https://www.geogebra.org', '#89')],
  'csat-di': [C('Khan Academy (statistics and data)', 'https://www.khanacademy.org', '#88')],
  'csat-comp': [C('Vocabulary.com', 'https://www.vocabulary.com', '#98')],
  'mn-eng-3': [C('Vocabulary.com', 'https://www.vocabulary.com', '#98')],
  'mn-eng-4': [C('Vocabulary.com', 'https://www.vocabulary.com', '#98')],
  'mn-hin-5': [C('HinKhoj dictionary', 'https://www.hinkhoj.com', '#97'), C('Shabdkosh', 'https://www.shabdkosh.com', '#96')],
  'mn-hin-1': [C('HinKhoj dictionary', 'https://www.hinkhoj.com', '#97'), C('Shabdkosh', 'https://www.shabdkosh.com', '#96')],
  'mn-gs3-15': [N('kegy106', IPE, 'ch 6 Natural Hazards and Disasters'), O('Global Nature Watch (formerly Global Forest Watch)', 'https://globalnaturewatch.org', '#51')],
  'mn-gs4-6': [C('Ethics Unwrapped (UT Austin)', 'https://ethicsunwrapped.utexas.edu', '#64')],
  'mn-eng-1': [C('Vocabulary.com', 'https://www.vocabulary.com', '#98')],
  'mn-gs3-14': [O('Global Nature Watch (formerly Global Forest Watch)', 'https://globalnaturewatch.org', '#51'), O('Protected Planet', 'https://www.protectedplanet.net', '#53')],
  'mn-gs4-1': [C('Ethics Unwrapped (UT Austin)', 'https://ethicsunwrapped.utexas.edu', 'Short free videos. #64')],
  'mn-gs4-9': [C('Ethics Unwrapped case studies', 'https://ethicsunwrapped.utexas.edu', '#64')],
};
// Topics where no checked NCERT chapter or strong official source was found yet (shown to the student as such).
export const NEEDS_MATERIAL = ['sci-space', 'his-anc2', 'his-med1', 'his-mod3', 'his-mod4', 'geo-ocean', 'geo-world', 'geo-ind5', 'pol-8', 'gma-1', 'csat-int', 'csat-log', 'csat-dec', 'csat-gma'];
export const ytId = u => { const m = String(u).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? m[1] : null; };
