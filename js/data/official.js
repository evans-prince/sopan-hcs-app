// Official HCS documents (update 28). Links read on hpsc.gov.in and csharyana.gov.in on 27 Dec 2026.
export const OFF_ASOF = '27 Dec 2026';
const P = 'https://hpsc.gov.in/Portals/0/', W = 'https://hpsc.gov.in/en-us/';
// [group, [[title, date of the document, link, what is in it, size or pages], ...]]
export const OFFICIAL = [
  ['Syllabus and rules', [
    ['HCS syllabus, Prelims and Mains (in force)', '7 Jan 2026', P + 'Syllabus_HCS_2025_28_01_2026.pdf', 'The official wording of every paper. HPSC’s copy.', '5 pages'],
    ['The same syllabus in the Haryana Gazette', '7 Jan 2026', 'https://csharyana.gov.in/WriteReadData/Notifications-&-Orders/Services-II/15732.pdf', 'Notification No. 42/1/2018-5SII, on the Chief Secretary’s site. It replaced the syllabus of 9 February 2021.', 'PDF'],
    ['Scheme of the exam: HCS (Ex. Br.) Amendment Rules, 2025', '29 Dec 2025', P + 'Scheme_Pattern_HCS_2025_28_01_2026.pdf', 'Marks, hours, pass marks and language rules for the new six-paper Mains. The English text is on pages 3 and 4.', '4 pages'],
  ]],
  ['HCS 2025 cycle (Advt. No. 22 of 2026)', [
    ['Advertisement', '30 Jan 2026', P + 'Advt_22_2026_HCS_Ex_Br_30_01_2026_1.pdf', 'Posts, who can apply, fees, scheme and instructions. Closed now, but the best guide to what the next one will ask for.', '31 pages'],
    ['Correction to the advertisement', '5 Feb 2026', P + 'Corr_HCS_Ex_Br_2025_05_02_2026.pdf', 'Read it with the advertisement.', 'PDF'],
    ['Prelims Paper I with final key', '2 May 2026', P + 'Master_QP_Ans_Key_HCS_GS_Paper1_02_05_2026.pdf', 'Master booklet, General Studies.', 'PDF'],
    ['Prelims Paper II (CSAT) with final key', '2 May 2026', P + 'Master_QP_AnsKey_HCS_CSAT_Paper2_02_05_2026.pdf', 'Master booklet, CSAT.', '49 pages'],
    ['Marks of everyone who wrote Prelims', '2 May 2026', P + 'Pre_Marks_HCS_02_05_2026.pdf', 'Useful to see what scores people get.', 'PDF'],
    ['Mains result', '17 Sept 2026', P + 'Mains_Result_HCS_17_09_2026.pdf', '', 'PDF'],
    ['Final result and services given', '17 Oct 2026', P + 'HCS_ALLOCATION_17_10_26.pdf', 'Some services were changed on 10 Dec 2026 (next line).', 'PDF'],
    ['Changed list of services', '10 Dec 2026', P + 'Revised_allocation_HCS_10_12_2026.pdf', '', 'PDF'],
  ]],
  ['Pages to check for new notices', [
    ['Advertisements and corrections', '', W + 'Instructions', 'The next HCS advertisement will come here first.', 'page'],
    ['Exam dates', '', W + 'Examination/Exam-Schedule', '', 'page'],
    ['Syllabus', '', W + 'Examination/Syllabus', '', 'page'],
    ['Scheme and pattern', '', W + 'Examination/Scheme-Pattern-of-Exam', '', 'page'],
    ['Admit cards', '', W + 'Examination/Admit-card', '', 'page'],
    ['Answer keys', '', W + 'Examination/Answer-Keys', '', 'page'],
    ['Results', '', W + 'Examination/Results', '', 'page'],
    ['Old question papers', '', W + 'Previous-Question-Papers', 'HCS Mains papers up to 2023. The June 2026 Mains papers were not there on 27 Dec 2026.', 'page'],
  ]],
];
// Rules read from the scheme (Gazette of 29 Dec 2025, PDF pages 3 and 4).
export const MAINS_RULES = [
  'Six papers of 100 marks and 3 hours each: English, Hindi, GS I, GS II, GS III, GS IV. Total 600.',
  'To reach the personality test (75 marks): 45% in all papers together, and 33% each in English and Hindi.',
  'The merit list is out of 675: Mains 600 and personality test 75. Prelims marks are not added.',
  'GS papers may be answered in English or in Hindi, but one paper must not mix the two.',
  'Twelve times the number of posts are called to Mains, and three times to the personality test.',
];
export const PRE_RULES = [
  'Paper I General Studies and Paper II CSAT: 100 marks and 2 hours each, objective, in English and Hindi.',
  'Every wrong answer costs 0.25 mark.',
  'Each question has five circles. Fill E if you are not answering. If all five are left empty, you lose 0.25 mark.',
  'Leaving all five circles empty in more than 10% of the questions means disqualification.',
  'CSAT only has to be passed, with 33%. The Mains list is made from Paper I marks alone.',
];
