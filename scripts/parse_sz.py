# -*- coding: utf-8 -*-
"""Parse 思想道德与法治 question bank (463 Qs) from docx-extracted text."""
import re, json, sys, os, collections
sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TXT = os.path.join(ROOT, 'data-src', 'txt', '思政题库.txt')
if not os.path.exists(TXT):
    TXT = os.path.join(ROOT, 'data-src', 'txt', '思政题库__思政题库.txt')
OUT = os.path.join(ROOT, 'scripts', 'out')
os.makedirs(OUT, exist_ok=True)

FW = str.maketrans('ＡＢＣＤＥＦ', 'ABCDEF')
L = [l.replace('\u3000', ' ').replace('\xa0', ' ').rstrip() for l in open(TXT, encoding='utf-8').read().splitlines()]
CH_RE = re.compile(r'^\s*第([一二三四五六七八九十]+)章\s*(.+?)\s*$')
SEC_SINGLE = re.compile(r'^\s*[一二三四五六七八九十]*、?\s*单项选择题\s*$')
SEC_MULTI = re.compile(r'^\s*[一二三四五六七八九十]*、?\s*多项选择题\s*$')
Q_RE = re.compile(r'^\s*(\d+)\s*[、.．,]+\s*(.+)$')
CN = {'一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10}

# manual answer overrides (source has no embedded answer)
OVERRIDES = {
    ('第1章', 'multiple', 21): 'ABCD',  # 正确的人生态度应当是
    ('第6章', 'single', 37): 'C',       # 公安机关执法
    ('第6章', 'multiple', 42): 'ABCD',  # 法治道路原则(五项原则并入D)
}
# manual fix for broken option layouts in source
OPT_FIX = {
    ('第4章', 13): ['中华优秀传统文化', '中国特色社会主义建设', '中国特色社会主义道路', '中国特色社会主义理论'],
}
# textual fixes for typos in source stems / options
STEM_FIX = {
    ('第6章', 'single', 3): '法律是由社会物质生活条件决定的。其中决定法的本质、内容和发展方向的因素是（　）',
}

def short_ch(ch): return re.match(r'^(第\d+章)', ch).group(1)

def parse_blocks():
    chapter = None; qtype = None
    blocks = []; cur = None
    for i, ln in enumerate(L):
        s = ln.strip()
        if not s: continue
        m = CH_RE.match(ln)
        if m:
            if cur: blocks.append(cur); cur = None
            num = CN.get(m.group(1), m.group(1))
            chapter = f'第{num}章 ' + re.sub(r'\s+', ' ', m.group(2)).strip()
            continue
        if SEC_SINGLE.match(ln): qtype = 'single'; continue
        if SEC_MULTI.match(ln): qtype = 'multiple'; continue
        q = Q_RE.match(ln)
        if q and qtype:
            if cur: blocks.append(cur)
            cur = {'chapter': chapter, 'type': qtype, 'num': int(q.group(1)), 'lines': [q.group(2).strip()], 'line': i}
            continue
        if cur is not None:
            cur['lines'].append(s)
    if cur: blocks.append(cur)
    return blocks

def looks_option_start(ln):
    s = ln.translate(FW).strip()
    if re.match(r'^[（(]?\s*[A-F]\s*[）)、.．:：]', s): return True
    if re.match(r'^[（(]\s*[A-F]\s*[《\u4e00-\u9fff]', s): return True
    if len(re.findall(r'[（(]\s*[A-F]\s*[）)]', s)) >= 2: return True
    if re.search(r'[A-F]\s*[、.．]\s*\S', s) and len(re.findall(r'[B-F]\s*[、.．]', s)) >= 1: return True
    if re.match(r'^[^\s]{0,12}\s+[B-F]\s*[、.．]', s): return True
    if len(re.findall(r'[A-F](?=[\u4e00-\u9fff])', s)) >= 3: return True
    if re.match(r'^[A-F][\u4e00-\u9fff]', s) and re.search(r'\s[B-F][\u4e00-\u9fff]', s): return True
    return False

NL = '\n'
def to_label_lines(text):
    t = text.translate(FW)
    t = re.sub(r'[（(]\s*([A-F])\s*[）)]', lambda m: f'\n{m.group(1)}、', t)
    t = re.sub(r'[（(]\s*([A-F])\s*(?=[《\u4e00-\u9fff])', lambda m: f'\n{m.group(1)}、', t)
    t = re.sub(r'(?<![A-Za-z])([A-F])\s*[）)]', lambda m: f'\n{m.group(1)}、', t)
    t = re.sub(r'([A-F])\s*[、.．:：]\s*', lambda m: f'\n{m.group(1)}、', t)
    t = re.sub(r'(^|[\s；;）)])([A-F])(?=[\u4e00-\u9fff])', lambda m: f'\n{m.group(2)}、', t)
    return t

def aggressive(p):
    """Split 'A公共生活B公共秩序C...' where letters are glued to CJK."""
    return re.sub(r'(^|[^\x00-\x7f]|^)([A-F])(?=[\u4e00-\u9fff])', lambda m: f'\n{m.group(2)}、', p) if False else re.sub(r'([A-F])(?=[\u4e00-\u9fff])', r'\n\1、', p)

def opts_from_text(text):
    t = to_label_lines(text)
    parts = [p.strip() for p in t.split('\n') if p.strip()]
    if parts and not re.match(r'^([A-F])、', parts[0]) and len(parts) > 1 and re.match(r'^B、', parts[1]):
        parts[0] = 'A、' + parts[0]
    # expand glued options inside parts that still contain B/C/D glued to CJK
    expanded = []
    for p in parts:
        m = re.match(r'^([A-F])、\s*(.*)$', p)
        if m and re.search(r'[A-F](?=[\u4e00-\u9fff])', m.group(2)):
            trial = aggressive(p)
            tparts = [x.strip() for x in trial.split('\n') if x.strip()]
            labels = [re.match(r'^([A-F])、', x).group(1) for x in tparts if re.match(r'^([A-F])、', x)]
            if labels == list('ABCDEF'[:len(labels)]) and len(labels) >= 2 and len(tparts) == len(labels):
                expanded.extend(tparts); continue
        expanded.append(p)
    opts = []; order = 'ABCDEF'
    for p in expanded:
        m = re.match(r'^([A-F])、\s*(.*)$', p)
        if m:
            letter, content = m.group(1), m.group(2).strip()
            if len(opts) == 0 and letter == 'B':
                opts.append(''); opts.append(content); continue
            expected = order[len(opts)] if len(opts) < 6 else None
            if letter == expected:
                opts.append(content); continue
            if opts:
                opts[-1] = (opts[-1] + ' ' + content).strip(); continue
            opts.append(content); continue
        if opts:
            opts[-1] = (opts[-1] + ' ' + p).strip()
    return opts

def split_options(lines, qtype):
    lines = [l.translate(FW) for l in lines]
    start = None
    for i in range(1, len(lines)):
        if looks_option_start(lines[i]):
            start = i; break
    if start is not None:
        stem = ' '.join(lines[:start]).strip()
        return opts_from_text('\n'.join(lines[start:])), stem
    # inline options appended after the answer paren on the first line
    ms = list(re.finditer(r'[（(]\s*[A-F]{1,6}\s*[）)]?', lines[0]))
    if ms:
        m = ms[-1]
        tail = lines[0][m.end():].strip()
        if tail and len(re.findall(r'[A-F]', tail)) >= 2:
            stem = lines[0][:m.end()].strip()
            return opts_from_text(tail + '\n' + '\n'.join(lines[1:])), stem
    return [], ' '.join(lines).strip()

ANS_PAREN = re.compile(r'[（(]\s*([A-F]{1,6})\s*[）)]?')
def extract_answer(stem, qtype, override=None):
    if override:
        clean = ANS_PAREN.sub('', stem)
        return re.sub(r'\s+', ' ', clean).strip(), override
    cands = [(m.start(), m.end(), m.group(1)) for m in ANS_PAREN.finditer(stem)]
    pick = None
    if qtype == 'single':
        for c in reversed(cands):
            if len(c[2]) == 1: pick = c; break
    else:
        for c in reversed(cands):
            if len(c[2]) >= 2: pick = c; break
        if pick is None and cands: pick = cands[-1]
    if pick is None:
        return stem, None
    a, b, letters = pick
    clean = (stem[:a] + stem[b:]).strip()
    clean = re.sub(r'\s+', ' ', clean)
    clean = re.sub(r'([，。；：、！？])\s+', r'\1', clean)
    return clean, letters


# Questions that lost their number in the source docx (chapter 4 single, merged into #10)
RECOVER_AFTER = {
    ('第4章', 'single', 10): [
        {'num': 11, 'type': 'single',
         'stem': '《共产党宣言》庄严指出：“过去的一切运动都是少数人的，或者为少数人谋利益的运动。无产阶级的运动是绝大多数人的，为绝大多数人谋利益的独立的运动。”与此相应，以马克思主义为理论基础、以社会主义运动为实践根据的社会主义核心价值观的根本特性应该是（　）',
         'options': ['先进性', '人民性', '真实性', '价值性'], 'answer': [1]},
        {'num': 12, 'type': 'single',
         'stem': '（　）是涵养社会主义核心价值观的重要源泉，是中华民族的精神命脉。',
         'options': ['儒家文化', '革命文化', '中华优秀传统文化', '道德'], 'answer': [2]},
    ],
}

def main():
    blocks = parse_blocks()
    out = []; problems = []
    for b in blocks:
        key = (short_ch(b['chapter']), b['type'], b['num'])
        opts, stem = split_options(b['lines'], b['type'])
        if ('第4章', 13) == (key[0], key[2]): opts = OPT_FIX[('第4章', 13)]
        clean_stem, letters = extract_answer(stem, b['type'], OVERRIDES.get(key))
        if key in STEM_FIX: clean_stem = STEM_FIX[key]
        qid = f"sz-{len(out)+1}"
        ans_idx = []
        if letters:
            ans_idx = [ord(c) - 65 for c in letters]
            if any(k >= len(opts) for k in ans_idx):
                problems.append(f"{qid} [{key}] OUT OF RANGE: {letters} opts={len(opts)} | {stem[:50]}")
                ans_idx = [k for k in ans_idx if k < len(opts)]
        if not opts: problems.append(f"{qid} [{key}] NO OPTIONS | {stem[:70]}")
        if letters is None: problems.append(f"{qid} [{key}] NO ANSWER | {stem[:70]}")
        if b['type'] == 'single' and len(ans_idx) != 1: problems.append(f"{qid} [{key}] SINGLE len={len(ans_idx)} ({letters}) | {stem[:60]}")
        if b['type'] == 'multiple' and len(ans_idx) < 2: problems.append(f"{qid} [{key}] MULTI len={len(ans_idx)} ({letters}) | {stem[:60]}")
        if opts and len(opts) != 4: problems.append(f"{qid} [{key}] NOPTS={len(opts)} | {stem[:40]} || {opts}")
        for idx, o in enumerate(opts):
            if not o or len(o) > 220: problems.append(f"{qid} [{key}] OPT{idx} suspicious len={len(o)}: {o[:60]}")
        if key == ('第4章', 'single', 10) and opts and opts[-1].startswith('力行'):
            opts[-1] = '力行'
        out.append({'id': qid, 'chapter': b['chapter'], 'type': b['type'], 'num': b['num'],
                    'stem': clean_stem, 'options': opts, 'answer': ans_idx, 'kp': '', 'explain': '',
                    'srcLine': b['line']})
        for extra in RECOVER_AFTER.get(key, []):
            out.append({'id': 'tmp', 'chapter': b['chapter'], 'type': extra['type'], 'num': extra['num'],
                        'stem': extra['stem'], 'options': extra['options'], 'answer': extra['answer'],
                        'kp': '', 'explain': '', 'srcLine': b['line']})
    for i, it in enumerate(out):
        it['id'] = f'sz-{i+1}'
    print('parsed', len(out))
    print(collections.Counter((short_ch(x['chapter']), x['type']) for x in out))
    print('problems:', len(problems))
    for p in problems: print('  !', p)
    json.dump(out, open(os.path.join(OUT, '_sz_debug.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
