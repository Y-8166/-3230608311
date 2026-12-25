#!/usr/bin/env python3
"""Validate the initial infographic knowledge base without third-party packages."""
from __future__ import annotations
import re
import sys
import json
import csv
import hashlib
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent.parent
LOGIC = ROOT / '01-信息图形数据逻辑'
CASE = ROOT / '02-信息图形类型案例'
issues = []

files = sorted(ROOT.rglob('*.md'))
logic_files = sorted(LOGIC.glob('0[1-5]-*.md'))
if len(logic_files) != 5 or {p.name[:2] for p in logic_files} != {'01', '02', '03', '04', '05'}:
    issues.append(f'01/ expected one definition each for 01–05, got {[p.name for p in logic_files]}')
for filename in ('00-五类数据逻辑判型决策树.md', '06-数据挖掘与逆向视觉转换法.md'):
    if not (LOGIC / filename).is_file():
        issues.append(f'missing data-logic method file: {filename}')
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

# P2 CASE metadata and cross-reference validation (no YAML dependency).
# This checks a deliberately narrow, stable subset of our simple frontmatter.
CASE_RECORD_DIR = CASE / '案例记录'
case_docs = sorted(CASE_RECORD_DIR.glob('CASE-*.md'))
case_docs += sorted(p for d in label_dirs for p in (d / '案例').glob('CASE-*/00-案例概览与原图来源.md'))
known_logic = {'编年', '层级', '编目', '字母表', '地理'}
case_meta = {}

def _yaml_inline_value(value):
    """Read the repository's single-line YAML subset, preserving URL fragments."""
    quote = None
    escaped = False
    for i, char in enumerate(value):
        if quote == '"' and char == '\\' and not escaped:
            escaped = True
            continue
        if char in "\"'" and not escaped:
            if quote == char:
                quote = None
            elif quote is None:
                quote = char
        elif char == '#' and quote is None and (i == 0 or value[i - 1].isspace()):
            value = value[:i]
            break
        escaped = False
    return value.strip()


def _yaml_scalar(value):
    value = _yaml_inline_value(value)
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        value = value[1:-1]
    return value


def fm_scalar(front, key):
    match = re.search(rf'(?m)^{re.escape(key)}:[ \t]*(.*)$', front)
    return _yaml_scalar(match.group(1)) if match else None


def fm_string_array(front, key):
    match = re.search(rf'(?m)^{re.escape(key)}:[ \t]*(.*)$', front)
    value = _yaml_inline_value(match.group(1)) if match else ''
    if not (value.startswith('[') and value.endswith(']')):
        return None
    return [_yaml_scalar(v) for v in value[1:-1].split(',') if v.strip()]

for f in case_docs:
    body = f.read_text(encoding='utf-8')
    parts = body.split('---', 2)
    if len(parts) < 3 or parts[0].strip():
        issues.append(f'CASE missing frontmatter: {f.relative_to(ROOT)}')
        continue
    front = parts[1]
    case_id = fm_scalar(front, 'case_id')
    # A moved case keeps its public ID and old entrypoint. A redirect is not a
    # second case: verify its target and identity, then exclude it from counts.
    if fm_scalar(front, 'kind') == 'case-redirect':
        target_name = fm_scalar(front, 'redirect_to')
        target = (f.parent / target_name).resolve() if target_name else None
        if not target or not target.is_relative_to(CASE.resolve()) or not target.is_file():
            issues.append(f'CASE redirect target missing or outside 02/: {f.relative_to(ROOT)}')
            continue
        target_parts = target.read_text(encoding='utf-8').split('---', 2)
        if (target.name != '00-案例概览与原图来源.md' or len(target_parts) < 3
                or target_parts[0].strip() or fm_scalar(target_parts[1], 'kind') == 'case-redirect'
                or not case_id or fm_scalar(target_parts[1], 'case_id') != case_id):
            issues.append(f'CASE redirect identity mismatch: {f.relative_to(ROOT)}')
        continue
    filename_id = re.search(r'CASE-\d{4}', f.name if f.parent == CASE_RECORD_DIR else f.parent.name)
    origin_type = fm_scalar(front, 'id_origin_type')
    if origin_type:
        origin_dir = CASE / origin_type
        if (f.parent == CASE_RECORD_DIR or not re.fullmatch(r'\d{2}-[^/\\\\]+', origin_type)
                or not origin_dir.is_dir() or origin_type == f.parent.parent.parent.name):
            issues.append(f'CASE invalid original type for migrated ID: {f.relative_to(ROOT)}')
            continue
        old_entry = origin_dir / '案例' / f.parent.name / '00-案例概览与原图来源.md'
        old_parts = old_entry.read_text(encoding='utf-8').split('---', 2) if old_entry.is_file() else []
        old_target = fm_scalar(old_parts[1], 'redirect_to') if len(old_parts) >= 3 and not old_parts[0].strip() else None
        if (not old_target or fm_scalar(old_parts[1], 'kind') != 'case-redirect'
                or fm_scalar(old_parts[1], 'case_id') != case_id
                or (old_entry.parent / old_target).resolve() != f.resolve()):
            issues.append(f'CASE migrated ID lacks matching origin redirect: {f.relative_to(ROOT)}')
            continue
    id_prefix = origin_type[:2] if origin_type else f.parent.parent.parent.name[:2]
    expected_id = (filename_id.group() if f.parent == CASE_RECORD_DIR else id_prefix + '-' + filename_id.group()) if filename_id else None
    if not expected_id or case_id != expected_id:
        issues.append(f'CASE ID disagrees with filename: {f.relative_to(ROOT)}')
        continue
    if case_id in case_meta:
        issues.append(f'duplicate CASE ID: {case_id}')
        continue
    case_meta[case_id] = (f, front)
    required = ('case_title', 'source_id', 'logic_primary', 'type_primary',
                'classification_status', 'image_status', 'data_status', 'evidence_level', 'updated')
    for key in required:
        if not fm_scalar(front, key):
            issues.append(f'CASE {case_id} missing field: {key}')
    for key in ('logic_secondary', 'type_secondary', 'related_cases', 'project_refs'):
        if fm_string_array(front, key) is None:
            issues.append(f'CASE {case_id} missing list field: {key}')
    logic = fm_scalar(front, 'logic_primary')
    if logic not in known_logic and not (logic == '未判定' and fm_scalar(front, 'classification_status') == 'review-needed'):
        issues.append(f'CASE {case_id} invalid primary logic: {logic}')
    typ = fm_scalar(front, 'type_primary')
    if f.parent != CASE_RECORD_DIR and typ != f.parent.parent.parent.name:
        issues.append(f'CASE {case_id} primary type differs from folder: {typ}')
    if typ and not (CASE / typ / '00-标签说明.md').is_file():
        issues.append(f'CASE {case_id} unknown primary type: {typ}')
    status = fm_scalar(front, 'classification_status')
    if status not in {'slide-supported', 'review-needed', 'provisional-no-image', 'verified'}:
        issues.append(f'CASE {case_id} invalid classification status: {status}')
    if fm_scalar(front, 'image_status') == 'slide-thumbnail':
        img = fm_scalar(front, 'image_path')
        if not img or not (f.parent / img).is_file():
            issues.append(f'CASE {case_id} thumbnail missing: {img}')
    if f.parent != CASE_RECORD_DIR and status == 'verified' and fm_scalar(front, 'image_status') == 'documented-original':
        img = fm_scalar(front, 'image_path')
        url = fm_scalar(front, 'source_url')
        has_file = bool(img and (f.parent / img).is_file())
        has_url = bool(url and urlparse(url).scheme in {'http', 'https'} and urlparse(url).netloc)
        if not has_file and not has_url:
            issues.append(f'CASE {case_id} verified original needs an existing image or source URL')
    for ref in fm_string_array(front, 'logic_secondary') or []:
        if ref not in known_logic:
            issues.append(f'CASE {case_id} unknown secondary logic: {ref}')

expected_case_ids = {f'CASE-{n:04d}' for n in range(1, 17)}
if not expected_case_ids.issubset(case_meta):
    issues.append(f'02/ missing legacy CASE files: {sorted(expected_case_ids - set(case_meta))}')
if 'CASE-0017' in case_meta:
    issues.append('CASE-0017 remains in the existing type document')

case_index = CASE / '案例索引.md'
index_text = case_index.read_text(encoding='utf-8') if case_index.is_file() else ''
index_ids = re.findall(r'(?m)^\|[^\n]*?\[((?:\d{2}-)?CASE-\d{4})\]\(', index_text)
for case_id in sorted(set(case_meta) | {'CASE-0017'}):
    if index_ids.count(case_id) != 1:
        issues.append(f'case index must contain one row for {case_id}')
for case_id in index_ids:
    if case_id not in case_meta and case_id != 'CASE-0017':
        issues.append(f'case index references missing case record: {case_id}')

for f in logic_files:
    front_parts = f.read_text(encoding='utf-8').split('---', 2)
    if len(front_parts) < 3:
        issues.append(f'logic definition missing metadata: {f.relative_to(ROOT)}')
        continue
    support = fm_string_array(front_parts[1], 'supporting_cases')
    if support is None:
        issues.append(f'logic definition missing supporting_cases: {f.relative_to(ROOT)}')
        continue
    for case_id in support:
        if case_id not in case_meta:
            issues.append(f'logic supporting CASE missing: {case_id}')
        elif fm_scalar(case_meta[case_id][1], 'logic_primary') != {
            '01': '编年', '02': '层级', '03': '编目', '04': '字母表', '05': '地理'
        }[f.name[:2]]:
            issues.append(f'logic supporting CASE does not match main logic: {f.name} -> {case_id}')

word_cloud = CASE / '11-文字可视化' / '00-标签说明.md'
cloud_text = word_cloud.read_text(encoding='utf-8') if word_cloud.is_file() else ''
for needed in ('case_id=CASE-0017', 'type_primary=17-词云信息图-Word-Cloud-Infographic',
               'type_parent=11-文字可视化', 'classification_status=review-needed',
               'image_status=user-provided-reference'):
    if needed not in cloud_text:
        issues.append(f'CASE-0017 inline metadata missing: {needed}')
cloud_image = re.search(r'`image_path=([^`]+)`', cloud_text)
if not cloud_image or not (word_cloud.parent / cloud_image.group(1)).is_file():
    issues.append('CASE-0017 inline image_path must resolve to the user reference image')
if list(CASE_RECORD_DIR.glob('CASE-0017*.md')):
    issues.append('CASE-0017 must remain inline in the existing type document')

# Four-document VSCF architecture and local relative-link coverage.
vscf_dir = ROOT / '06-通用视觉风格克隆系统'
expected_vscf_docs = {
    '00-风格系统说明.md', '01-风格克隆系统.md',
    '02-网页大模型记忆.md', '03-风格库索引.md', '04-字段参数词典.md',
}
actual_vscf_docs = {path.name for path in vscf_dir.glob('*.md')}
if actual_vscf_docs != expected_vscf_docs:
    issues.append(f'VSCF expects the five core Markdown files: {sorted(actual_vscf_docs)}')
for name in expected_vscf_docs:
    if not (vscf_dir / name).is_file():
        issues.append(f'VSCF missing component: {name}')
for md in files:
    if 'AI视觉风格克隆系统_VSCF.md' in md.read_text(encoding='utf-8'):
        issues.append(f'VSCF retired file name referenced: {md.relative_to(ROOT)}')

# VSCF structural regression checks: reference three-output contract plus optional legacy example.
vscf = ROOT / '06-通用视觉风格克隆系统' / '01-风格克隆系统.md'
if not vscf.is_file():
    issues.append('VSCF main rule file missing')
else:
    body = vscf.read_text(encoding='utf-8')
    expected_systems = {
        'style_identity', 'color_system', 'lighting_system', 'composition_system',
        'scale_system', 'painting_language', 'edge_hierarchy', 'finish_control',
        'information_density', 'material_system', 'subject_system',
        'anchor_system', 'tension_system',
    }
    examples = []
    for snippet in re.findall(r'(?ms)^\x60\x60\x60json\s*\n(.*?)\n\x60\x60\x60', body):
        try:
            example = json.loads(snippet)
        except json.JSONDecodeError as error:
            issues.append(f'VSCF JSON example invalid: {error}')
            continue
        if isinstance(example, dict) and 'style_profile' in example:
            examples.append(example)
    if len(examples) < 2:
        issues.append('VSCF requires Chinese and English JSON examples')
    for example in examples[:2]:
        systems = example.get('style_profile', {}).get('systems', {})
        if set(systems) != expected_systems:
            issues.append('VSCF example missing or changed 13 stable system keys')
        for name, entry in systems.items():
            if not isinstance(entry, dict) or not isinstance(entry.get('locked'), list) or not isinstance(entry.get('adaptive'), list):
                issues.append(f'VSCF invalid locked/adaptive entry: {name}')
    if len(examples) >= 2:
        one, two = examples[:2]
        if {one.get('locale'), two.get('locale')} != {'zh-CN', 'en'}:
            issues.append('VSCF example locales must be zh-CN and en')
        if (one.get('style_profile', {}).get('id'), one.get('style_profile', {}).get('version')) != (two.get('style_profile', {}).get('id'), two.get('style_profile', {}).get('version')):
            issues.append('VSCF Chinese/English style identity or version mismatch')
    for heading in ('### 1. 中文 JSON', '### 2. 英文 JSON', '### 3. 中文简易提示词（可选旧示例）', '### 4. 自然语言提示词（默认第 3 版示例）'):
        if heading not in body:
            issues.append(f'VSCF required or optional example section missing: {heading}')
    if '参考仓库对照升级' not in body:
        issues.append('VSCF 01 core transfer rules missing')
    for name, needle in (
        ('00-风格系统说明.md', '## 三种调用场景'),
        ('02-网页大模型记忆.md', '## 一、精简调用指令'),
        ('03-风格库索引.md', '## 一、风格档案登记与证据状态'),
    ):
        page = vscf_dir / name
        if page.is_file() and needle not in page.read_text(encoding='utf-8'):
            issues.append(f'VSCF section missing from {name}: {needle}')


# Research-reference re-review: visually observed evidence is distinct from a data join.
# Scope is opt-in metadata only; teaching/legacy cases keep their existing rules.
def _table_rows_with_heading(doc, first_col, width):
    lines = doc.splitlines()
    out = []
    active = False
    for line in lines:
        if line.startswith("| " + first_col + " |"):
            active = True
            continue
        if not active:
            continue
        if not line.startswith("|"):
            break
        fields = [x.strip() for x in line.strip().strip("|").split("|")]
        if all(re.fullmatch(r":?-+:?", x) for x in fields):
            continue
        if len(fields) != width or not all(fields):
            raise ValueError(f"malformed table row: {line[:100]}")
        out.append(fields)
    return out

visual_counts = {}
for cid, (f, front) in case_meta.items():
    if fm_scalar(front, "visual_evidence_status") != "module-specific-observation":
        continue
    status = fm_scalar(front, "source_verification_status")
    allowed = {
        "confirmed-same-print-page", "confirmed-digital-project",
        "confirmed-author-portfolio", "confirmed-independent-project",
        "archive-locator-unreachable", "award-or-index-only",
        "confirmed-partial-companion", "unverified",
    }
    if status not in allowed:
        issues.append(f"{cid}: missing/invalid source verification status")
    for k in ("archive_authorization", "rights_status"):
        if not fm_scalar(front, k):
            issues.append(f"{cid}: missing separated {k}")
    img = (f.parent / (fm_scalar(front, "image_path") or "")).resolve()
    if not (img.is_file() and img.is_relative_to(f.parent.resolve())):
        issues.append(f"{cid}: case-local reference image missing")
    elif fm_scalar(front, "image_sha256") != hashlib.sha256(img.read_bytes()).hexdigest():
        issues.append(f"{cid}: source reference image SHA256 mismatch")
    try:
        a = _table_rows_with_heading((f.parent / "03-统计图形分析.md").read_text(encoding="utf-8"), "模块原型／名称", 5)
        b = _table_rows_with_heading((f.parent / "07-Gestalt分析.md").read_text(encoding="utf-8"), "图面模块", 7)
        if not a or [r[0] for r in a] != [r[0] for r in b]:
            issues.append(f"{cid}: visual evidence modules do not match chart analysis modules")
        else:
            for ar, br in zip(a, b):
                if br[4] != ar[3]:
                    issues.append(f"{cid}: separate link key differs for {ar[0]}")
                if br[2] == ar[3] or br[3] == ar[3] or br[2] == br[3]:
                    issues.append(f"{cid}: visual evidence duplicates data key/reading for {ar[0]}")
            visual_counts[cid] = len(b)
        lineage = (f.parent / "02-基础数据集.md").read_text(encoding="utf-8")
        if "| L2-方法建议 |" in lineage:
            issues.append(f"{cid}: planned L2 method mislabeled as actual dataset")
    except (OSError, ValueError) as error:
        issues.append(f"{cid}: visual evidence parse failed: {error}")

review_index = ROOT / "04-统计图形分析/专题研究/SCMP-复杂图表与插画关联/第三批32图_225条视觉关联证据索引.csv"
if review_index.is_file():
    with review_index.open(encoding="utf-8-sig", newline="") as fh:
        evidence = list(csv.DictReader(fh))
    counts = {}
    for row in evidence:
        cid = row.get("case_id")
        counts[cid] = counts.get(cid, 0) + 1
    if len(counts) != 32 or len(evidence) != 225:
        issues.append("third-batch visual evidence index must contain 32 cases and 225 modules")
    for cid, count in counts.items():
        if visual_counts.get(cid) != count:
            issues.append(f"{cid}: visual evidence index count differs from 07")
    print(f"OK: research-reference visual evidence index {len(counts)} cases / {len(evidence)} module rows")

if issues:
    for i in issues:
        print('ERROR:',i)
    sys.exit(1)
print(f'OK: {len(files)} markdown documents, {len(logic_files)} logic definitions, {len(label_dirs)} case labels, no broken local links, no images in 01/.')
