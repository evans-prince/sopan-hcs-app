import json, re, sys
d = json.load(open(sys.argv[1]))
PAPER_LABEL = {'eng': 'Paper I: English', 'hin': 'Paper II: Hindi', 'gs1': 'Paper III: GS I', 'gs2': 'Paper IV: GS II', 'gs3': 'Paper V: GS III', 'gs4': 'Paper VI: GS IV'}
SUBJ_PRE = {'English and English Essay': ['csat-comp'], 'Hindi and Hindi Essay': [], 'Indian Heritage & Culture': ['cul-1', 'cul-2'], 'Modern Indian History & Freedom Struggle': ['his-mod6'],
 'World History': [], 'Indian Society': [], 'Geography': ['geo-ind5', 'geo-world'], 'Haryana: History, Culture, Geography & Society': ['har-his', 'geo-har'],
 'Indian Constitution & Polity': ['pol-4', 'pol-6'], 'Governance & Social Justice': ['pol-7'], 'International Relations': ['cur-int'], 'Haryana: Polity, Governance & Society': ['pol-5', 'pol-7'],
 'Indian Economy': ['eco-4'], 'Agriculture & Food Processing': ['eco-5'], 'Science & Technology': ['sci-space'], 'Environment & Disaster Management': ['geo-ind4'], 'Internal Security': [],
 'Haryana: Economy, Agriculture, Environment & Security': ['har-eco'], 'Ethics, Integrity and Aptitude': []}
def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:24]
sections, questions, seen = [], [], {}
for p in d['papers']:
    for sj in p['subjects']:
        sid = f"mn-{p['id']}-{slug(sj['title'])}"
        sec = {'id': sid, 'paper': p['id'], 'title': f"{PAPER_LABEL[p['id']]} · {sj['title']}", 'aim': p.get('aim', ''), 'topics': []}
        for t in sj['topics']:
            tid = f"mn-{p['id']}-{t['n']}"
            title = t['title']
            hindi = p['id'] == 'hin'
            if hindi:
                m = re.search(r'\(([^()]+)\)\s*$', title); title = (m.group(1) if m else f'Hindi topic {t["n"]}') + ' (Hindi)'
            pre = list(SUBJ_PRE.get(sj['title'], []))
            if p['id'] == 'gs1' and t['n'] == 4: pre.append('mn-gs1-3')
            if p['id'] == 'gs4' and t['n'] == 9: pre += ['mn-gs4-1', 'mn-gs4-7']
            top = {'id': tid, 'title': title, 'officialText': t['official'], 'page': t['page'], 'prereq': pre, 'subs': []}
            for sb in t['subs']:
                sub = {'id': f"{p['id']}-{sb['id']}", 'title': sb['title'] if not hindi else f"Sub-topic {sb['id']}", 'desc': sb['desc'] if not hindi else '', 'note': sb['count_note'], 'page': sb['page'], 'q': []}
                for q in sb['qs']:
                    key = q['q'][:200] + '|' + q['tag']
                    if key in seen:
                        questions[seen[key]]['alsoIn'].append(sub['id']); sub['q'].append(seen[key]); continue
                    garbled = hindi or bool(re.search(r'[\u0900-\u097F]', q['q']))
                    qq = {'q': q['q'] if not garbled else '', 'hindi': garbled, 'tag': q['tag'], 'exam': q['exam'], 'year': q['year'], 'page': q['page'], 'topic': tid, 'sub': sub['id'], 'alsoIn': [], 'also': q['also']}
                    seen[key] = len(questions); questions.append(qq); sub['q'].append(seen[key])
                top['subs'].append(sub)
            sec['topics'].append(top)
        sections.append(sec)
src = {'title': 'HCS Mains: Complete Syllabus with Past Year Questions', 'by': "Prince's compiled file (94 pages)",
 'notification': 'Haryana Government, Personnel Department, Notification No. 42/1/2018-5SII dated 7 January 2026 (replaces the notification of 9 February 2021)',
 'notes': ['Official items keep the notification\'s wording. Sub-topic breakdowns are a study aid, not official wording.', 'Marks (100 per paper, 600 in all) and 3 hours per paper are as reported by Testbook and Careers360; the notification gives none.',
  'UPSC Mains GS I-IV questions (2013-2026) are from InsightsIAS reproductions; HCS Prelims GS 2026 from StudyIQ\'s reproduction; HCS Mains 2022 GS from a Sleepy Classes scan; HCS Mains 2023 English from Drishti IAS; UPSC Prelims GS 2026 from KPIAS Academy; UPSC compulsory English/Hindi papers from IAS Exam Portal, Plutus IAS and AglaSem. None are official copies.',
  'No answers are given: the official keys could not be checked.', 'Hindi text in the file could not be read cleanly by the app\'s converter, so Hindi questions show their tag and the page of your PDF instead.']}
out = 'export const MAINS_SRC = ' + json.dumps(src, ensure_ascii=False) + ';\nexport const MAINS_SECTIONS = ' + json.dumps(sections, ensure_ascii=False, separators=(',', ':')) + ';\nexport const MAINS_Q = ' + json.dumps(questions, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(sys.argv[2], 'w').write('// Generated from Prince\'s file "HCS Mains: Complete Syllabus with Past Year Questions" by scripts/build_mains.py. Do not edit by hand.\n' + out)
print(len(sections), sum(len(s['topics']) for s in sections), sum(len(t['subs']) for s in sections for t in s['topics']), len(questions), sum(1 for q in questions if q['hindi']))
