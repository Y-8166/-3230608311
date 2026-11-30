#!/usr/bin/env python3
"""Validate the initial infographic knowledge base without third-party packages."""
from __future__ import annotations
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent.parent
LOGIC = ROOT / '01-信息图形数据逻辑'
CASE = ROOT / '02-信息图形类型案例'
issues = []

files = sorted(ROOT.rglob('*.md'))
logic_files = sorted(LOGIC.glob('*.md'))
if len(logic_files) != 5:
    issues.append(f'01/ expected exactly 5 .md files, got {len(logic_files)}')
for path in LOGIC.rglob('*'):
    if path.is_file() and path.suffix.lower() in ('.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp'):
        issues.append(f'image not allowed in logic directory: {path.relative_to(ROOT)}')

for f in logic_files:
    text=f.read_text('utf-8')
    for name in ('## A.', '## B.', '## C.', '## D.', '## E.'):
        if name not in text:
            issues.append(f'missing {name} section in {f.relative_to(ROOT)}')
    if '../02-信息图形类型案例/' not in text:
        issues.append(f'missing 02/ case cross-reference in {f.relative_to(ROOT)}')

pattern = re.compile(r'!?\[[^\]\n]*\]\(([^\)\n]+)\)')
# Guard against stale paths when infographic type directories are renamed.
# These literal directory names have been retired; keep the check alongside
# the existing whole-repository relative-link validation.
RETIRED_DIRECTORY_NAMES = (
    '02-文字型与列表型信息图形-Informational-List',
    '11-可视化文本型-Visualized-Text',
)

for f in files:
    src=f.read_text(encoding='utf-8')
    for retired in RETIRED_DIRECTORY_NAMES:
        if retired in src:
            issues.append(f'retired directory reference: {f.relative_to(ROOT)} -> {retired}')

for f in files:
    src=f.read_text(encoding='utf-8')
    # Avoid interpreting example markdown in fenced code and inline code as real links.
    src=re.sub(r'^\s*(```|~~~)[\s\S]*?^\s*\1[^\n]*(?:\n|$)', '', src, flags=re.MULTILINE)
    src=re.sub(r'`[^`\n]*`', '', src)
    for link in pattern.findall(src):
        link=link.strip()
        if not link:
            continue
        if link.startswith('<') and link.endswith('>'):
            link=link[1:-1]
        # Plain path; authored links do not use optional markdown titles.
        if link.startswith('#'):
            continue
        scheme=urlparse(link).scheme.lower()
        if scheme or link.startswith('//') or link.startswith('mailto:'):
            continue
        pure=unquote(link.split('#',1)[0].split('?',1)[0])
        target=(f.parent/pure).resolve()
        if not target.is_relative_to(ROOT.resolve()):
            issues.append(f'link escapes repository: {f.relative_to(ROOT)} -> {link}')
        elif not target.exists():
            issues.append(f'broken link: {f.relative_to(ROOT)} -> {link}')

label_dirs = sorted(
    path for path in CASE.glob('[0-9][0-9]-*')
    if path.is_dir() and re.fullmatch(r'\d{2}-.+', path.name)
)
expected_label_ids = [f'{number:02d}' for number in range(1, 18)]
label_ids = [path.name[:2] for path in label_dirs]
if label_ids != expected_label_ids:
    issues.append(f'02/ expected one label directory for each number 01–17, got {", ".join(label_ids)}')

for label_dir in label_dirs:
    for needed in ('00-标签说明.md', '案例/README.md'):
        if not (label_dir / needed).is_file():
            location = (label_dir / needed).relative_to(ROOT)
            issues.append(f'missing 02/ label document: {location}')

for needed in ('README.md', '案例索引.md', '案例分析模板.md'):
    if not (CASE / needed).is_file():
        issues.append(f'missing 02/ document: {needed}')

if issues:
    for i in issues:
        print('ERROR:',i)
    sys.exit(1)
print(f'OK: {len(files)} markdown documents, {len(logic_files)} logic definitions, {len(label_dirs)} case labels, no broken local links, no images in 01/.')
