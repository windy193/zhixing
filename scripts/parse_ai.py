# -*- coding: utf-8 -*-
"""Parse 人工智能通识 question banks (full + lite) from extracted PDF text."""
import re, json, sys, os
sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TXT = os.path.join(ROOT, 'data-src', 'txt')
OUT = os.path.join(ROOT, 'scripts', 'out')
os.makedirs(OUT, exist_ok=True)

TYPE_MAP = {'单选题': 'single', '多选题': 'multiple', '判断题': 'judge', '填空题': 'fill'}
CH_RE = re.compile(r'^(第\s*\d+\s*章\s*\S.*?|Raptor\s*编程)\s*$')
PAGE_RE = re.compile(r'^\s*—\s*\d+\s*—\s*$')

def join(a, b):
    if not a: return b
    if not b: return a
    if a[-1].isascii() and a[-1].isalnum() and b[0].isascii() and b[0].isalnum():
        return a + ' ' + b
    return a + b

def clean_chapter(s):
    s = re.sub(r'^第\s*(\d+)\s*章\s*', lambda m: f'第{m.group(1)}章 ', s)
    return s.strip()

def parse(path, lite=False):
    raw = open(path, encoding='utf-8').read().splitlines()
    lines = []
    for ln in raw:
        if PAGE_RE.match(ln): continue
        ln = ln.replace('\u3000', ' ').rstrip()
        if lite and re.fullmatch(r'\s*\d{1,3}\s*', ln):
            continue  # standalone page numbers in lite PDF
        lines.append(ln)

    # locate start
    qstart = None
    if lite:
        sec_re = re.compile(r'^[一二三四]、\s*(单选题|多选题|判断题|填空题)\s*（共\s*\d+\s*题）')
        for i, ln in enumerate(lines):
            if sec_re.match(ln):
                qstart = i; break
        # chapter is nearest heading before qstart
        chapter = None
        for j in range(qstart, -1, -1):
            m = CH_RE.match(lines[j])
            if m: chapter = clean_chapter(m.group(1)); break
        cur_type = None
        q_re = re.compile(r'^(\d+)\s*[．.、]\s*(.*)$')
        ans_re = re.compile(r'^【答案】\s*(.*)$')
        kp_re = re.compile(r'^【考点】\s*(.*)$')
        exp_re = re.compile(r'^【解析】\s*(.*)$')
        opt_re = re.compile(r'^([A-F])\s*[.．、]\s*(.*)$')
        qs = []
        cur = None
        field = None
        for i in range(qstart, len(lines)):
            ln = lines[i]
            mch = CH_RE.match(ln)
            if mch and not re.match(r'^\d+', ln):
                chapter = clean_chapter(mch.group(1)); continue
            msec = sec_re.match(ln)
            if msec:
                cur_type = TYPE_MAP[msec.group(1)]; continue
            mq = q_re.match(ln)
            if mq and not ln.startswith(' '):
                if cur: qs.append(cur)
                cur = {'num': int(mq.group(1)), 'chapter': chapter, 'type': cur_type, 'stem': mq.group(2).strip(),
                       'options': [], 'answerRaw': '', 'kp': '', 'explain': ''}
                field = 'stem'; continue
            if cur is None: continue
            mo = opt_re.match(ln)
            if mo and cur['type'] in ('single', 'multiple', 'judge'):
                cur['options'].append(mo.group(2).strip()); field = 'opt'; continue
            ma = ans_re.match(ln)
            if ma:
                cur['answerRaw'] = ma.group(1).strip(); field = 'answer'; continue
            mk = kp_re.match(ln)
            if mk:
                cur['kp'] = mk.group(1).strip(); field = 'kp'; continue
            me = exp_re.match(ln)
            if me:
                cur['explain'] = me.group(1).strip(); field = 'explain'; continue
            # continuation
            if field == 'stem': cur['stem'] = join(cur['stem'], ln.strip())
            elif field == 'opt' and cur['options']: cur['options'][-1] = join(cur['options'][-1], ln.strip())
            elif field == 'answer': cur['answerRaw'] = join(cur['answerRaw'], ln.strip())
            elif field == 'kp': cur['kp'] = join(cur['kp'], ln.strip())
            elif field == 'explain': cur['explain'] = join(cur['explain'], ln.strip())
        if cur: qs.append(cur)
        return qs

    # ---- full bank ----
    q_re = re.compile(r'^(\d+)\s*[．.、]\s*【(单选题|多选题|判断题|填空题)】\s*(.*)$')
    ans_re = re.compile(r'^正确答案[：:]\s*(.*)$')
    kp_re = re.compile(r'^知识点[：:]\s*(.*)$')
    exp_re = re.compile(r'^解析[：:]\s*(.*)$')
    opt_re = re.compile(r'^([A-F])\s*[.．、]\s*(.*)$')
    qs = []
    chapter = None
    cur = None
    field = None
    for ln in lines:
        mch = CH_RE.match(ln)
        if mch and '题）' not in ln and '（' not in ln:
            chapter = clean_chapter(mch.group(1)); continue
        mq = q_re.match(ln)
        if mq:
            if cur: qs.append(cur)
            cur = {'num': int(mq.group(1)), 'chapter': chapter, 'type': TYPE_MAP[mq.group(2)],
                   'stem': mq.group(3).strip(), 'options': [], 'answerRaw': '', 'kp': '', 'explain': ''}
            field = 'stem'; continue
        if cur is None: continue
        mo = opt_re.match(ln)
        if mo and cur['type'] in ('single', 'multiple', 'judge'):
            cur['options'].append(mo.group(2).strip()); field = 'opt'; continue
        ma = ans_re.match(ln)
        if ma: cur['answerRaw'] = ma.group(1).strip(); field = 'answer'; continue
        mk = kp_re.match(ln)
        if mk: cur['kp'] = mk.group(1).strip(); field = 'kp'; continue
        me = exp_re.match(ln)
        if me: cur['explain'] = me.group(1).strip(); field = 'explain'; continue
        s = ln.strip()
        if not s: continue
        if field == 'stem': cur['stem'] = join(cur['stem'], s)
        elif field == 'opt' and cur['options']: cur['options'][-1] = join(cur['options'][-1], s)
        elif field == 'answer': cur['answerRaw'] = join(cur['answerRaw'], s)
        elif field == 'kp': cur['kp'] = join(cur['kp'], s)
        elif field == 'explain': cur['explain'] = join(cur['explain'], s)
    if cur: qs.append(cur)
    return qs

def finalize(qs, bank_id, problems):
    out = []
    for i, q in enumerate(qs):
        t = q['type']
        if not t: problems.append(f"[{i}] no type: {q['stem'][:30]}"); continue
        qid = f"{bank_id}-{len(out)+1}"
        item = {'id': qid, 'chapter': q['chapter'] or '', 'type': t, 'stem': q['stem'].strip(),
                'kp': q['kp'].strip(), 'explain': q['explain'].strip()}
        raw = q['answerRaw'].strip()
        if t == 'fill':
            if not raw: problems.append(f"{qid} no answer: {q['stem'][:30]}")
            item['options'] = []; item['answer'] = []; item['answerText'] = raw
        else:
            opts = [o.strip() for o in q['options']]
            if t == 'judge' and len(opts) != 2:
                problems.append(f"{qid} judge opts={opts}")
            if len(opts) < 2: problems.append(f"{qid} opts<2: {opts} | raw={raw[:20]}")
            if t == 'judge':
                if raw.startswith('对'): idx = [0]
                elif raw.startswith('错'): idx = [1]
                elif raw[:1] in 'AB' and len(raw) <= 2: idx = [0 if raw[0] == 'A' else 1]
                else: idx = None; problems.append(f"{qid} judge ans raw={raw[:20]}")
            else:
                m = re.match(r'^([A-F]+)', raw)
                if not m:
                    idx = None; problems.append(f"{qid} bad ans raw={raw[:20]} opts={len(opts)}")
                else:
                    letters = m.group(1)
                    idx = [ord(c) - 65 for c in letters]
                    if any(k >= len(opts) for k in idx):
                        problems.append(f"{qid} ans out of range: {letters} opts={len(opts)}")
                        idx = [k for k in idx if k < len(opts)]
                if t == 'single' and idx is not None and len(idx) != 1:
                    problems.append(f"{qid} single with {len(idx)} ans: {raw[:20]}")
            if idx is None:
                if t == 'judge': idx = [0]
                else: idx = []
            item['options'] = opts; item['answer'] = idx
        out.append(item)
    return out

def stats(items, name):
    from collections import Counter
    print(f"== {name}: {len(items)} questions")
    print("types:", dict(Counter(i['type'] for i in items)))
    chs = Counter(i['chapter'] for i in items)
    for k, v in chs.items(): print(f"  {k}: {v}")
    # kp stats
    nokp = sum(1 for i in items if not i['kp'])
    print("no kp:", nokp)

if __name__ == '__main__':
    probs = []
    full = finalize(parse(os.path.join(TXT, '人智题库.txt'), lite=False), 'ai-full', probs)
    lite = finalize(parse(os.path.join(TXT, '人智题库精简版200题.txt'), lite=True), 'ai-lite', probs)
    stats(full, 'full'); stats(lite, 'lite'); print('problems:', len(probs))
    for p in probs[:40]: print('  !', p)
    json.dump(full, open(os.path.join(OUT, '_ai_full_debug.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(lite, open(os.path.join(OUT, '_ai_lite_debug.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
