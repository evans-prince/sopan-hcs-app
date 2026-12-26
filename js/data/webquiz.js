// Free quiz pages on other sites, per subject (update 18). Links only: the app does not copy their questions.
// GKToday's quiz index (gktoday.in/quizbase) was opened on 26 Dec 2026 and these category links were read from it.
const G = p => 'https://www.gktoday.in/quizbase/' + p;
const LINKS = {
  ancient: ['GKToday: Ancient Indian History MCQs', G('ancient-indian-history-multiple-choice-questions')],
  medieval: ['GKToday: Medieval Indian History MCQs', G('medieval-indian-history')],
  modern: ['GKToday: Modern Indian History and Freedom Struggle MCQs', G('modern-indian-history-freedom-struggle')],
  world: ['GKToday: World History MCQs', G('world-history-quiz-questions')],
  indgeo: ['GKToday: Indian Geography MCQs', G('indian-geography-mcqs')],
  wgeo: ['GKToday: World Geography MCQs', G('world-geography')],
  polity: ['GKToday: Indian Polity and Constitution MCQs', G('indian-polity-constitution-mcqs')],
  eco: ['GKToday: Indian Economy MCQs', G('indian-economy-mcqs')],
  culture: ['GKToday: Indian Art and Culture MCQs', G('indian-culture-general-studies-mcqs')],
  env: ['GKToday: Environment, Ecology and Biodiversity MCQs', G('environment-ecology-biodiversity-mcqs')],
  phy: ['GKToday: Physics MCQs', G('general-science-physics-mcqs')],
  chem: ['GKToday: Chemistry MCQs', G('general-science-chemistry')],
  bio: ['GKToday: Biology MCQs', G('general-science-biology-mcqs')],
  sci: ['GKToday: General Science MCQs', G('general-science-for-competitive-examinations')],
  scica: ['GKToday: Science and Technology current affairs MCQs', G('science-technology-current-affairs')],
  haryana: ['GKToday: Haryana GK questions for HPSC exams', G('haryana-gk-questions-for-hpsc-examinations')],
  ca: ['GKToday: Daily current affairs quiz', 'https://www.gktoday.in/gk-current-affairs-quiz-questions-answers/'],
  schemes: ['GKToday: Government schemes MCQs', G('government-schemes-current-affairs')],
  reports: ['GKToday: Reports and indices MCQs', G('reports-and-indices-current-affairs')],
};
const RULES = [
  [/^his-anc/, ['ancient']], [/^his-med/, ['medieval']], [/^his-mod/, ['modern']], [/^cul-/, ['culture']],
  [/^geo-(ind|har)/, ['indgeo']], [/^geo-/, ['wgeo', 'indgeo']], [/^pol-/, ['polity']], [/^eco-/, ['eco', 'schemes']],
  [/^sci-phy/, ['phy']], [/^sci-chem/, ['chem']], [/^sci-(bio|body)/, ['bio']], [/^sci-space/, ['scica', 'sci']], [/^sci/, ['sci']],
  [/^cur/, ['ca', 'schemes', 'reports']], [/^har-/, ['haryana']],
  [/^mn-gs1-(1|12)$/, ['culture', 'ancient']], [/^mn-gs1-[234]$/, ['modern']], [/^mn-gs1-5$/, ['world']], [/^mn-gs1-1[0-2]$/, ['wgeo', 'indgeo']],
  [/^mn-gs1-1[3-6]$/, ['haryana']], [/^mn-gs2-(2[1-7])$/, ['haryana', 'polity']], [/^mn-gs2-(1[7-9]|20)$/, []], [/^mn-gs2-/, ['polity', 'schemes']],
  [/^mn-gs3-(1[4-5])$/, ['env']], [/^mn-gs3-(2[1-5])$/, ['haryana']], [/^mn-gs3-(1[1-3])$/, ['scica', 'sci']], [/^mn-gs3-(1[6-9]|20)$/, []], [/^mn-gs3-/, ['eco', 'schemes']], [/^mn-gs4-/, []],
];
export function webQuizFor(id) {
  for (const [rx, keys] of RULES) if (rx.test(id)) return keys.map(k => ({ label: LINKS[k][0], url: LINKS[k][1] }));
  return [];
}
export const WEBQUIZ_NOTE = 'Free quiz pages on GKToday (with ads). They open inside the app; use the arrow to open them outside if the page will not load. The app does not copy their questions.';
