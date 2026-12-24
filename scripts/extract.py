# -*- coding: utf-8 -*-
"""Extract plain text from the source PDF / DOCX / ZIP files into data-src/txt.

Usage:  python scripts/extract.py
Deps :  pymupdf, python-docx
"""
import glob
import os
import sys
import zipfile

import docx
import pymupdf

sys.stdout.reconfigure(encoding='utf-8')

Z = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # zhixing/
BASE = os.path.join(Z, 'data-src')
OUT = os.path.join(BASE, 'txt')
os.makedirs(OUT, exist_ok=True)

# 1. unzip archives in place (思政题库.zip -> 思政题库.docx + 章节题库/*.docx)
for zf in sorted(glob.glob(os.path.join(BASE, '*.zip'))):
    with zipfile.ZipFile(zf) as z:
        z.extractall(BASE)
    print('unzip', os.path.basename(zf))

# 2. PDF -> txt
for f in sorted(glob.glob(os.path.join(BASE, '*.pdf'))):
    d = pymupdf.open(f)
    t = '\n'.join(p.get_text() for p in d)
    name = os.path.splitext(os.path.basename(f))[0]
    open(os.path.join(OUT, name + '.txt'), 'w', encoding='utf-8').write(t)
    print(name, 'pages=', len(d), 'chars=', len(t))

# 3. DOCX -> txt, relative path flattened with '__' (e.g. 思政题库__章节题库__第一章.txt)
for f in sorted(glob.glob(os.path.join(BASE, '**', '*.docx'), recursive=True)):
    if os.path.basename(f).startswith('~$'):
        continue
    d = docx.Document(f)
    parts = [p.text for p in d.paragraphs]
    for tb in d.tables:
        for row in tb.rows:
            parts.append(' | '.join(c.text.replace('\n', ' ') for c in row.cells))
    t = '\n'.join(parts)
    rel = os.path.relpath(f, BASE).replace('\\', '__').replace('.docx', '.txt')
    open(os.path.join(OUT, rel), 'w', encoding='utf-8').write(t)
    print(rel, 'chars=', len(t), 'paras=', len(d.paragraphs), 'tables=', len(d.tables))
