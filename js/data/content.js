// Starter content shipped with the app.
// Every item names the page it was checked against. These are widely documented facts, written by the
// app's builder (Claude) as a starting point, not HPSC past questions. Check them against the source shown.

const W = p => ({ label: 'Wikipedia: ' + decodeURIComponent(p).replace(/_/g, ' '), url: 'https://en.wikipedia.org/wiki/' + p });

export const STARTER_QUESTIONS = [
  { id: 'sq1', topicId: 'har-his', q: 'On which date did Haryana become a separate state?', options: ['26 January 1950', '1 November 1956', '1 November 1966', '15 August 1947'], answer: 2, explain: 'Haryana was carved out of Punjab under the Punjab Reorganisation Act, 1966.', src: W('Haryana') },
  { id: 'sq2', topicId: 'his-anc1', q: 'Rakhigarhi, one of the largest Harappan sites, is in which district of Haryana?', options: ['Hansi', 'Hisar', 'Panipat', 'Sirsa'], answer: 0, explain: 'Rakhigarhi is in Hansi district, created from Hisar and notified on 22 Dec 2025. Books from before 2026 say Hisar, so read the question carefully (as of 26 Dec 2026).', src: W('Rakhigarhi') },
  { id: 'sq3', topicId: 'his-med2', q: 'In which year was the First Battle of Panipat fought?', options: ['1192', '1526', '1556', '1761'], answer: 1, explain: 'Babur defeated Ibrahim Lodi in 1526, founding the Mughal empire.', src: W('First_Battle_of_Panipat') },
  { id: 'sq4', topicId: 'har-his', q: 'The Third Battle of Panipat (1761) was fought between the Marathas and:', options: ['Nadir Shah', 'Ahmad Shah Durrani (Abdali)', 'Babur', 'The East India Company'], answer: 1, explain: 'Ahmad Shah Durrani defeated the Maratha army in 1761.', src: W('Third_Battle_of_Panipat') },
  { id: 'sq5', topicId: 'his-med1', q: 'Who won the Second Battle of Tarain in 1192?', options: ['Prithviraj Chauhan', 'Muhammad of Ghor', 'Qutb ud-Din Aibak', 'Mahmud of Ghazni'], answer: 1, explain: 'Muhammad of Ghor defeated Prithviraj Chauhan at Tarain, near present-day Karnal.', src: W('Second_Battle_of_Tarain') },
  { id: 'sq6', topicId: 'his-anc5', q: 'Harshavardhana began his rule from which city in present-day Haryana?', options: ['Thanesar', 'Hisar', 'Rohtak', 'Rewari'], answer: 0, explain: 'Harsha ruled first from Thanesar (Sthanvishvara) and later from Kannauj.', src: W('Harsha') },
  { id: 'sq7', topicId: 'his-mod4', q: 'In which year was the Indian National Congress founded?', options: ['1857', '1885', '1905', '1919'], answer: 1, explain: 'The first session met in Bombay in December 1885.', src: W('Indian_National_Congress') },
  { id: 'sq8', topicId: 'his-mod5', q: 'The Jallianwala Bagh massacre took place in:', options: ['1915', '1919', '1922', '1930'], answer: 1, explain: '13 April 1919, Amritsar.', src: W('Jallianwala_Bagh_massacre') },
  { id: 'sq9', topicId: 'pol-2', q: 'Fundamental Rights are listed in which Part of the Constitution?', options: ['Part II', 'Part III', 'Part IV', 'Part IVA'], answer: 1, explain: 'Part III (Articles 12 to 35).', src: W('Fundamental_rights_in_India') },
  { id: 'sq10', topicId: 'pol-2', q: 'Directive Principles of State Policy are in:', options: ['Part III', 'Part IV', 'Part V', 'Part IX'], answer: 1, explain: 'Part IV (Articles 36 to 51).', src: W('Directive_Principles') },
  { id: 'sq11', topicId: 'pol-2', q: 'Fundamental Duties were added by which amendment?', options: ['24th', '42nd', '44th', '73rd'], answer: 1, explain: 'The 42nd Amendment, 1976, added Part IVA.', src: W('Fundamental_Duties_of_India') },
  { id: 'sq12', topicId: 'pol-7', q: 'Panchayati Raj institutions got constitutional status through the:', options: ['42nd Amendment', '61st Amendment', '73rd Amendment', '86th Amendment'], answer: 2, explain: 'The 73rd Amendment (1992) added Part IX.', src: W('Seventy-third_Amendment_of_the_Constitution_of_India') },
  { id: 'sq13', topicId: 'geo-earth', q: 'What is the boundary between the crust and the mantle called?', options: ['Gutenberg discontinuity', 'Lehmann discontinuity', 'Mohorovičić discontinuity', 'Conrad discontinuity'], answer: 2, explain: 'The Moho separates crust from mantle; Gutenberg separates mantle from core.', src: W('Mohorovi%C4%8Di%C4%87_discontinuity') },
  { id: 'sq14', topicId: 'geo-earth', q: "Earth's outer core is:", options: ['Solid iron and nickel', 'Liquid, mostly iron and nickel', 'Molten silicate rock', 'Gas'], answer: 1, explain: 'The outer core is liquid; the inner core is solid.', src: W('Earth%27s_outer_core') },
  { id: 'sq15', topicId: 'geo-har', q: "Which river forms much of Haryana's eastern boundary with Uttar Pradesh?", options: ['Ghaggar', 'Yamuna', 'Markanda', 'Sahibi'], answer: 1, explain: 'The Yamuna runs along the eastern edge of the state.', src: W('Yamuna') },
  { id: 'sq16', topicId: 'pol-1', q: 'The Constitution of India came into force on:', options: ['15 August 1947', '26 November 1949', '26 January 1950', '1 November 1956'], answer: 2, explain: 'Adopted 26 November 1949, in force 26 January 1950.', src: W('Constitution_of_India') },
  { id: 'sq17', topicId: 'his-anc4', q: 'The Kalinga war is associated with which ruler?', options: ['Chandragupta Maurya', 'Bindusara', 'Ashoka', 'Samudragupta'], answer: 2, explain: 'Ashoka fought it around 261 BCE.', src: W('Kalinga_War') },
  { id: 'sq18', topicId: 'his-mod5', q: 'The Salt March (Dandi March) took place in:', options: ['1920', '1930', '1942', '1946'], answer: 1, explain: 'March to April 1930.', src: W('Salt_March') },
  { id: 'sq19', topicId: 'his-mod1', q: 'The Battle of Plassey was fought in:', options: ['1757', '1764', '1799', '1857'], answer: 0, explain: 'June 1757.', src: W('Battle_of_Plassey') },
  { id: 'sq20', topicId: 'har-his', q: 'Which leader of the 1857 revolt is associated with Rewari?', options: ['Rao Tula Ram', 'Kunwar Singh', 'Tantia Tope', 'Bakht Khan'], answer: 0, explain: 'Rao Tula Ram led the revolt in the Rewari area.', src: W('Rao_Tula_Ram') },
  { id: 'sq21', topicId: 'geo-har', q: 'Sultanpur National Park, known for migratory birds, is in which district?', options: ['Gurugram', 'Karnal', 'Hisar', 'Panchkula'], answer: 0, explain: 'It is in Gurugram district.', src: W('Sultanpur_National_Park') },
  { id: 'sq22', topicId: 'his-mod6', q: 'Indian independence and Partition took effect on:', options: ['15 August 1947', '26 January 1947', '14 April 1948', '30 January 1948'], answer: 0, explain: 'Under the Indian Independence Act, 1947.', src: W('Partition_of_India') },
];

// Timelines: dated events with the page each date was checked against. "y" is a year (negative = BCE).
const E = (y, label, page, extra = {}) => ({ y, label, src: W(page), ...extra });
export const TIMELINES = {
  ancient: { title: 'Ancient India', topic: 'his-anc1', events: [
    E(-2600, 'Mature Harappan phase begins (c. 2600 BCE, to c. 1900 BCE)', 'Indus_Valley_Civilisation', { topic: 'his-anc1', end: -1900 }),
    E(-1500, 'Vedic period (c. 1500 to c. 500 BCE)', 'Vedic_period', { topic: 'his-anc2', end: -500 }),
    E(-600, 'Sixteen Mahajanapadas (c. 600 BCE)', 'Mahajanapadas', { topic: 'his-anc3' }),
    E(-326, 'Alexander at the Hydaspes (Jhelum), 326 BCE', 'Battle_of_the_Hydaspes', { topic: 'his-anc4' }),
    E(-321, 'Chandragupta Maurya founds the Mauryan empire (c. 321 BCE)', 'Maurya_Empire', { topic: 'his-anc4', end: -185 }),
    E(-261, 'Kalinga war under Ashoka (c. 261 BCE)', 'Kalinga_War', { topic: 'his-anc4' }),
    E(320, 'Gupta empire rises under Chandragupta I (c. 320 CE)', 'Gupta_Empire', { topic: 'his-anc5', end: 550 }),
    E(606, 'Harsha becomes king at Thanesar (606 CE)', 'Harsha', { topic: 'his-anc5' }),
  ]},
  medieval: { title: 'Medieval India', topic: 'his-med1', events: [
    E(1192, 'Second Battle of Tarain', 'Second_Battle_of_Tarain', { topic: 'his-med1' }),
    E(1206, 'Delhi Sultanate founded by Qutb ud-Din Aibak', 'Delhi_Sultanate', { topic: 'his-med1', end: 1526 }),
    E(1290, 'Khalji dynasty begins', 'Khalji_dynasty', { topic: 'his-med1' }),
    E(1320, 'Tughlaq dynasty begins', 'Tughlaq_dynasty', { topic: 'his-med1' }),
    E(1451, 'Lodi dynasty begins', 'Lodi_dynasty', { topic: 'his-med1' }),
    E(1526, 'First Battle of Panipat: Mughal rule begins', 'First_Battle_of_Panipat', { topic: 'his-med2' }),
    E(1556, 'Second Battle of Panipat: Akbar secures the throne', 'Second_Battle_of_Panipat', { topic: 'his-med2' }),
    E(1707, 'Death of Aurangzeb', 'Aurangzeb', { topic: 'his-med2' }),
    E(1761, 'Third Battle of Panipat', 'Third_Battle_of_Panipat', { topic: 'his-med2' }),
  ]},
  modern: { title: 'Modern India and the national movement', topic: 'his-mod1', events: [
    E(1498, 'Vasco da Gama reaches Calicut', 'Vasco_da_Gama', { topic: 'his-mod1' }),
    E(1600, 'East India Company chartered', 'East_India_Company', { topic: 'his-mod1' }),
    E(1757, 'Battle of Plassey', 'Battle_of_Plassey', { topic: 'his-mod1' }),
    E(1764, 'Battle of Buxar', 'Battle_of_Buxar', { topic: 'his-mod1' }),
    E(1857, 'Revolt of 1857 begins at Meerut (10 May)', 'Indian_Rebellion_of_1857', { topic: 'his-mod2' }),
    E(1885, 'Indian National Congress founded', 'Indian_National_Congress', { topic: 'his-mod4' }),
    E(1905, 'Partition of Bengal', 'Partition_of_Bengal_(1905)', { topic: 'his-mod4' }),
    E(1919, 'Jallianwala Bagh massacre (13 April)', 'Jallianwala_Bagh_massacre', { topic: 'his-mod5' }),
    E(1920, 'Non-cooperation movement', 'Non-cooperation_movement', { topic: 'his-mod5' }),
    E(1930, 'Salt March', 'Salt_March', { topic: 'his-mod5' }),
    E(1942, 'Quit India movement', 'Quit_India_Movement', { topic: 'his-mod5' }),
    E(1947, 'Independence and Partition (15 August)', 'Partition_of_India', { topic: 'his-mod6' }),
    E(1950, 'Constitution comes into force (26 January)', 'Constitution_of_India', { topic: 'pol-1' }),
  ]},
  haryana: { title: 'Haryana', topic: 'har-his', events: [
    E(-2600, 'Rakhigarhi flourishes as a Harappan city', 'Rakhigarhi', { topic: 'his-anc1' }),
    E(606, 'Harsha rules from Thanesar', 'Harsha', { topic: 'his-anc5' }),
    E(1192, 'Second Battle of Tarain, near Karnal', 'Second_Battle_of_Tarain', { topic: 'his-med1' }),
    E(1526, 'First Battle of Panipat', 'First_Battle_of_Panipat', { topic: 'his-med2' }),
    E(1556, 'Second Battle of Panipat', 'Second_Battle_of_Panipat', { topic: 'his-med2' }),
    E(1761, 'Third Battle of Panipat', 'Third_Battle_of_Panipat', { topic: 'his-med2' }),
    E(1857, 'Rao Tula Ram leads the revolt around Rewari', 'Rao_Tula_Ram', { topic: 'his-mod2' }),
    E(1966, 'Haryana becomes a state (1 November)', 'Haryana', { topic: 'har-his' }),
  ]},
};

// Earth's interior. Depths in km, from the USGS and the Wikipedia article on Earth's structure.
export const EARTH_LAYERS = [
  { id: 'crust', name: 'Crust', from: 0, to: 35, label: '0 to about 5-70 km', state: 'Solid rock', detail: 'Oceanic crust is about 5-10 km thick (basalt); continental crust about 30-70 km (granite-like). Ends at the Mohorovičić (Moho) discontinuity.', color: '#C98B4A' },
  { id: 'mantle', name: 'Mantle', from: 35, to: 2900, label: 'about 35 to 2,900 km', state: 'Solid, but flows slowly', detail: 'Silicate rock rich in iron and magnesium. The upper part includes the asthenosphere, which lets plates move. Ends at the Gutenberg discontinuity.', color: '#D9603B' },
  { id: 'outer', name: 'Outer core', from: 2900, to: 5150, label: 'about 2,900 to 5,150 km', state: 'Liquid', detail: "Mostly liquid iron and nickel. Its flow makes Earth's magnetic field. S-waves cannot pass through it, which is how we know it is liquid.", color: '#F0A030' },
  { id: 'inner', name: 'Inner core', from: 5150, to: 6371, label: 'about 5,150 to 6,371 km', state: 'Solid', detail: 'Solid iron and nickel under huge pressure. Separated from the outer core by the Lehmann discontinuity.', color: '#F7D154' },
];
export const EARTH_SRC = [{ label: 'USGS: The interior of the Earth', url: 'https://pubs.usgs.gov/gip/interior/' }, W('Structure_of_Earth')];

// Geologic time, million years ago, from the International Chronostratigraphic Chart.
export const GEO_TIME = [
  { name: 'Hadean', from: 4567, to: 4031, color: '#AE027E' },
  { name: 'Archean', from: 4031, to: 2500, color: '#F0047F' },
  { name: 'Proterozoic', from: 2500, to: 538.8, color: '#F73563' },
  { name: 'Paleozoic', from: 538.8, to: 251.9, color: '#99C08D' },
  { name: 'Mesozoic', from: 251.9, to: 66, color: '#67C5CA' },
  { name: 'Cenozoic', from: 66, to: 0, color: '#F2F91D' },
];
export const GEO_EVENTS = [
  { ma: 4540, label: 'Earth forms', src: W('Age_of_Earth') },
  { ma: 335, label: 'Pangaea assembles (c. 335 Ma)', src: W('Pangaea') },
  { ma: 200, label: 'Pangaea starts breaking up (c. 200 Ma)', src: W('Pangaea') },
  { ma: 66, label: 'End-Cretaceous extinction (dinosaurs)', src: W('Cretaceous%E2%80%93Paleogene_extinction_event') },
  { ma: 50, label: 'India meets Asia; Himalaya begins to rise (c. 50 Ma)', src: W('Geology_of_the_Himalayas') },
];
export const GEO_TIME_SRC = { label: 'International Commission on Stratigraphy: chart', url: 'https://stratigraphy.org/chart' };

// Map practice: places in and around Haryana. Coordinates are approximate (town centre), from public map data.
export const MAP_SETS = {
  haryana: { title: 'Haryana: cities and sites', center: [29.2, 76.4], zoom: 7, places: [
    { name: 'Chandigarh (shared capital)', ll: [30.733, 76.779], topic: 'har-his' },
    { name: 'Panchkula', ll: [30.691, 76.861] }, { name: 'Ambala', ll: [30.378, 76.777] },
    { name: 'Yamunanagar', ll: [30.129, 77.268] }, { name: 'Kurukshetra', ll: [29.969, 76.878] },
    { name: 'Karnal', ll: [29.686, 76.990] }, { name: 'Panipat', ll: [29.391, 76.969], topic: 'his-med2' },
    { name: 'Sonipat', ll: [28.993, 77.016] }, { name: 'Kaithal', ll: [29.801, 76.399] },
    { name: 'Jind', ll: [29.316, 76.316] }, { name: 'Rohtak', ll: [28.895, 76.607] },
    { name: 'Hisar', ll: [29.149, 75.721] }, { name: 'Hansi', ll: [29.1, 75.97] }, { name: 'Sirsa', ll: [29.534, 75.029] },
    { name: 'Fatehabad', ll: [29.515, 75.455] }, { name: 'Bhiwani', ll: [28.793, 76.139] },
    { name: 'Rewari', ll: [28.197, 76.619], topic: 'har-his' }, { name: 'Narnaul', ll: [28.044, 76.108] },
    { name: 'Gurugram', ll: [28.459, 77.027] }, { name: 'Faridabad', ll: [28.408, 77.318] },
    { name: 'Rakhigarhi (Harappan site)', ll: [29.288, 76.115], topic: 'his-anc1' },
    { name: 'Sultanpur National Park', ll: [28.463, 76.893], topic: 'geo-har' },
  ]},
};
