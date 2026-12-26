import re, json, sys
lines = open(sys.argv[1]).read().splitlines()
PAPERS = {'English and English Essay': 'eng', 'Hindi and Hindi Essay': 'hin', 'General Studies Paper I': 'gs1', 'General Studies Paper II': 'gs2', 'General Studies Paper III': 'gs3', 'General Studies Paper IV': 'gs4'}
SUBJECTS = ['Indian Heritage & Culture', 'Modern Indian History & Freedom Struggle', 'World History', 'Indian Society', 'Geography', 'Haryana: History, Culture, Geography & Society',
 'Indian Constitution & Polity', 'Governance & Social Justice', 'International Relations', 'Haryana: Polity, Governance & Society', 'Indian Economy', 'Agriculture & Food Processing',
 'Science & Technology', 'Environment & Disaster Management', 'Internal Security', 'Haryana: Economy, Agriculture, Environment & Security', 'Ethics, Integrity and Aptitude']
start = next(i for i, l in enumerate(lines) if l.strip() == 'English and English Essay' and i > 60)
out = {'papers': []}
paper = subject = topic = sub = q = None
mode = None  # 'official', 'sub', 'q', 'aim'
page = 3
def new_subject(name):
    global subject
    subject = {'title': name, 'topics': []}; paper['subjects'].append(subject)
for i in range(start, len(lines)):
    l = lines[i]; s = l.strip()
    m = re.search(r'HCS Mains Syllabus with PYQs \| Page (\d+)', l)
    if m: page = int(m.group(1)) + 1; continue
    if not s: continue
    key = next((k for k in sorted(PAPERS, key=len, reverse=True) if (s == k or s.startswith(k + ' (')) and not re.search(r'\d+\s+\d+\s+\d+', s)), None)
    if key and not l.startswith(' '):
        paper = {'id': PAPERS[key], 'title': s, 'subjects': [], 'page': page}; out['papers'].append(paper)
        if paper['id'] in ('eng', 'hin'): new_subject(key)
        mode = None; continue
    if paper is None: continue
    if s in SUBJECTS and not l.startswith(' '):
        new_subject(s); mode = None; continue
    if re.match(r'^\d+ topics?, \d+ sub-topics', s) or re.match(r'^\d+ topics, \d+ sub-topics, \d+ past', s): continue
    m = re.match(r'^(\d+)\. (.+?) \((\d+) sub-topics\)$', s)
    if m and not l.startswith('      '):
        topic = {'n': int(m.group(1)), 'title': m.group(2), 'official': '', 'subs': [], 'page': page}; subject['topics'].append(topic); mode = None; continue
    if s.startswith('Official aim:'):
        paper['aim'] = s[len('Official aim:'):].strip(); mode = 'aim'; continue
    if s.startswith('Official:'):
        topic['official'] = s[9:].strip(); mode = 'official'; continue
    m = re.match(r'^(\d+)\.(\d+) (.+)$', s)
    if m and topic and int(m.group(1)) == topic['n'] and len(l) - len(l.lstrip()) <= 2:
        sub = {'id': f"{m.group(1)}.{m.group(2)}", 'text': m.group(3), 'qs': [], 'page': page}; topic['subs'].append(sub); mode = 'sub'; continue
    ind = len(l) - len(l.lstrip())
    m = re.match(r'^(\d{1,3}) (\S.*)$', s)
    if m and sub is not None and 3 <= ind <= 6 and int(m.group(1)) == len(sub['qs']) + 1:
        q = {'text': m.group(2), 'page': page}; sub['qs'].append(q); mode = 'q'; continue
    # continuation
    if mode == 'q': q['text'] += ' ' + s
    elif mode == 'sub': sub['text'] += ' ' + s
    elif mode == 'official': topic['official'] += ' ' + s
    elif mode == 'aim': paper['aim'] += ' ' + s
# post-process
nq = 0; uniq = {}
for p in out['papers']:
    for sj in p['subjects']:
        for t in sj['topics']:
            for sb in t['subs']:
                mm = re.search(r'\s*\[(none found|\d+ PYQs?[^\]]*)\]\s*$', sb['text'])
                sb['count_note'] = mm.group(1) if mm else ''
                sb['text'] = sb['text'][:mm.start()].strip() if mm else sb['text']
                if ':' in sb['text']: sb['title'], sb['desc'] = [x.strip() for x in sb['text'].split(':', 1)]
                else: sb['title'], sb['desc'] = sb['text'], ''
                del sb['text']
                for qq in sb['qs']:
                    txt = qq['text']
                    also = re.search(r'\[also under ([^\]]+)\]\s*$', txt)
                    qq['also'] = [x.strip() for x in also.group(1).split(',')] if also else []
                    if also: txt = txt[:also.start()].strip()
                    tag = re.search(r'\[((?:HCS|UPSC)[^\[\]]*?(\d{4})[^\[\]]*)\]\s*$', txt)
                    qq['tag'] = tag.group(1) if tag else ''
                    qq['year'] = int(tag.group(2)) if tag else None
                    qq['exam'] = re.split(r'\s\d{4}', tag.group(1))[0].strip() if tag else ''
                    if tag: txt = txt[:tag.start()].strip()
                    qq['q'] = txt; del qq['text']
                    nq += 1; uniq.setdefault(qq['q'][:160], 0); uniq[qq['q'][:160]] += 1
print(json.dumps(out, ensure_ascii=False))
import collections
sys.stderr.write(f"papers {len(out['papers'])}; questions (with repeats) {nq}; unique {len(uniq)}\n")
for p in out['papers']:
    sys.stderr.write(f"{p['id']}: subjects {len(p['subjects'])} topics {sum(len(s['topics']) for s in p['subjects'])} subs {sum(len(t['subs']) for s in p['subjects'] for t in s['topics'])} qs {sum(len(sb['qs']) for s in p['subjects'] for t in s['topics'] for sb in t['subs'])}\n")
notag = [qq for p in out['papers'] for s in p['subjects'] for t in s['topics'] for sb in t['subs'] for qq in sb['qs'] if not qq['tag']]
sys.stderr.write(f"no tag: {len(notag)}\n"); [sys.stderr.write('  ' + x['q'][:150] + '\n') for x in notag[:6]]
