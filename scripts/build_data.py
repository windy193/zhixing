# -*- coding: utf-8 -*-
"""Build final bank JSONs, figures and manifest from parsed debug data."""
import json, os, re, sys, shutil
import pymupdf
sys.stdout.reconfigure(encoding='utf-8')
Z = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # zhixing/
ROOT = os.path.dirname(Z)  # workspace root (may hold raw/ with the original PDFs)
PDF = os.path.join(Z, 'data-src', '人智题库.pdf')
if not os.path.exists(PDF):
    PDF = os.path.join(ROOT, 'raw', '人智题库.pdf')
BANKS = os.path.join(Z, 'public', 'banks')
FIGS = os.path.join(BANKS, 'figs')
FILES = os.path.join(Z, 'public', 'files')
os.makedirs(FIGS, exist_ok=True); os.makedirs(FILES, exist_ok=True)

def norm(s): return re.sub(r'[\s,，。．.、;；:：()（）"“”]', '', s)

full = json.load(open(os.path.join(Z, 'scripts', 'out', '_ai_full_debug.json'), encoding='utf-8'))
lite = json.load(open(os.path.join(Z, 'scripts', 'out', '_ai_lite_debug.json'), encoding='utf-8'))
sz = json.load(open(os.path.join(Z, 'scripts', 'out', '_sz_debug.json'), encoding='utf-8'))

# ---- 1. crop Raptor figures from PDF pages 127..137 ----
doc = pymupdf.open(PDF)
img_items = [x for x in full if x['chapter'].startswith('Raptor') and '图' in x['stem']]
assert len(img_items) == 11, len(img_items)
for n, x in enumerate(img_items):
    page = doc[126 + n]
    info = page.get_image_info()
    assert len(info) == 1, (n + 127, len(info))
    x0, y0, x1, y1 = info[0]['bbox']
    rect = pymupdf.Rect(x0 - 16, y0 - 10, x1 + 16, y1 + 14) & page.rect
    pix = page.get_pixmap(clip=rect, matrix=pymupdf.Matrix(2.6, 2.6))
    fn = f'raptor-{n+1}.png'
    pix.save(os.path.join(FIGS, fn))
    x['image'] = f'banks/figs/{fn}'
    print('fig', fn, f'{pix.width}x{pix.height}', round(os.path.getsize(os.path.join(FIGS, fn)) / 1024), 'KB', '<=', x['stem'][:24])

# map lite raptor questions to full images by stem + options
for x in lite:
    if not x['chapter'].startswith('Raptor'): continue
    for f in full:
        if not f['chapter'].startswith('Raptor'): continue
        if f.get('image') and norm(f['stem']) == norm(x['stem']) and (x['type'] == 'fill' or [norm(o) for o in f['options']] == [norm(o) for o in x['options']]):
            x['image'] = f['image']; print('lite fig ->', x['id'], f['image']); break

# ---- 2. clean & finalize ----
def finalize(items, bank_id, subject, chapters_order):
    out = []
    for i, x in enumerate(items):
        it = {
            'id': f'{bank_id}-{i+1}', 'chapter': x['chapter'].strip(), 'type': x['type'],
            'stem': x['stem'].strip(), 'options': [o.strip() for o in x.get('options', [])],
            'answer': x.get('answer', []),
        }
        if x['type'] == 'fill': it['answerText'] = x.get('answerText', '').strip()
        if x.get('kp'): it['kp'] = x['kp'].strip()
        if x.get('explain'): it['explain'] = x['explain'].strip()
        if x.get('image'): it['image'] = x['image']
        out.append(it)
    chapters = []
    for c in chapters_order:
        qs = [q for q in out if q['chapter'] == c]
        if not qs: continue
        types = {}
        for q in qs: types[q['type']] = types.get(q['type'], 0) + 1
        chapters.append({'name': c, 'count': len(qs), 'types': types})
    return {'id': bank_id, 'subject': subject, 'count': len(out), 'chapters': chapters, 'questions': out}

AI_CH = ['第1章 计算机与计算思维','第2章 信息在计算机中的表示','第3章 系统思维','第4章 算法思维','第5章 数据思维','第6章 网络化思维','第7章 人工智能概述','第8章 机器学习与深度学习','第9章 计算机视觉','第10章 自然语言处理','第11章 智能语音','Raptor 编程']
SZ_CH = ['第1章 领悟人生真谛 把握人生方向','第2章 追求远大理想 坚定崇高信念','第3章 继承优良传统 弘扬中国精神','第4章 明确价值要求 践行价值准则','第5章 遵守道德规范 锤炼道德品格','第6章 学习法治思想 提升法治素养']
# verify chapter names
for name, chs, arr in [('ai', [x['chapter'] for x in full] + [x['chapter'] for x in lite], AI_CH), ('sz', [x['chapter'] for x in sz], SZ_CH)]:
    missing = sorted(set(chs) - set(arr)); extra = sorted(set(arr) - set(chs))
    if missing or extra: print('!! chapter mismatch', name, missing, extra)

ai_full = finalize(full, 'ai-full', 'ai', AI_CH)
ai_lite = finalize(lite, 'ai-lite', 'ai', AI_CH)
sz_full = finalize(sz, 'sz-full', 'sz', SZ_CH)

def dump(name, obj):
    p = os.path.join(BANKS, name)
    json.dump(obj, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(name, obj['count'], 'items', round(os.path.getsize(p) / 1024), 'KB')

dump('ai-full.json', ai_full); dump('ai-lite.json', ai_lite); dump('sz-full.json', sz_full)

# ---- 3. materials into public/files ----
src = os.path.join(Z, 'data-src')
if not os.path.isdir(src):
    src = os.path.join(ROOT, 'raw')
mats = [
    ('ai-recite.pdf', '人智最简背诵版.pdf'),
    ('sz-handbook.pdf', '政治大题开卷速查手册.pdf'),
    ('sz-essay.pdf', '政治大题复习资料.pdf'),
]
for dst, s in mats:
    shutil.copyfile(os.path.join(src, s), os.path.join(FILES, dst))
    print('file', dst, round(os.path.getsize(os.path.join(FILES, dst)) / 1024), 'KB')

# ---- 4. manifest for frontend ----
manifest = {
    'site': '知行', 'tagline': '期末刷题 · 考前速览', 'version': 'v1.0.0', 'updated': '2026-12-24',
    'contactEmail': '2772510971@qq.com',
    'subjects': [
        {'id': 'ai', 'name': '人工智能通识', 'short': '人智', 'color': 'blue', 'mark': 'AI',
         'desc': '11 章 + Raptor 编程',
         'banks': [
             {'id': 'ai-full', 'name': '完整版', 'desc': '全章节逐题精刷', 'count': ai_full['count'], 'file': 'banks/ai-full.json',
              'chapters': len(ai_full['chapters'])},
             {'id': 'ai-lite', 'name': '精简版', 'desc': '分层抽样核心题', 'count': ai_lite['count'], 'file': 'banks/ai-lite.json',
              'chapters': len(ai_lite['chapters'])},
         ],
         'recite': {'enabled': True, 'basedOn': 'ai-lite', 'title': '最简背诵版', 'desc': '只留题干与答案，考前 10 分钟过一遍'},
         'materials': [
             {'id': 'ai-recite', 'name': '最简背诵版 PDF', 'desc': '211 题精简背诵 · 可打印', 'file': 'files/ai-recite.pdf', 'filename': '人智最简背诵版.pdf', 'size': '287 KB'}
         ]},
        {'id': 'sz', 'name': '思想道德与法治', 'short': '思政', 'color': 'amber', 'mark': '德法',
         'desc': '6 章 · 单选 + 多选',
         'banks': [
             {'id': 'sz-full', 'name': '完整版', 'desc': '六章全覆盖', 'count': sz_full['count'], 'file': 'banks/sz-full.json',
              'chapters': len(sz_full['chapters'])},
         ],
         'recite': {'enabled': False},
         'materials': [
             {'id': 'sz-handbook', 'name': '开卷速查手册', 'desc': '随堂测 / 开卷查题 · 三步查题按点作答', 'file': 'files/sz-handbook.pdf', 'filename': '政治大题开卷速查手册.pdf', 'size': '3.4 MB', 'badge': '开卷必备'},
             {'id': 'sz-essay', 'name': '政治大题复习资料', 'desc': '高频大题答题要点 · 25 页', 'file': 'files/sz-essay.pdf', 'filename': '政治大题复习资料.pdf', 'size': '1.4 MB'},
         ]},
    ],
}
mp = os.path.join(BANKS, 'manifest.json')
json.dump(manifest, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# also copy for TS import
tsdir = os.path.join(Z, 'src', 'data'); os.makedirs(tsdir, exist_ok=True)
json.dump(manifest, open(os.path.join(tsdir, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('manifest ok')
