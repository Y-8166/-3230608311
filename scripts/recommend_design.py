#!/usr/bin/env python3
"""P3 cross-system infographic candidate router.

Uses repository CASE frontmatter and verified module entrypoints.
Opt-in visual research also searches existing module evidence indexes.
Its output is a design-review proposal, never proof of statistical validity.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CASE_DIR = ROOT / "02-信息图形类型案例" / "案例记录"
TYPE_ROOT = ROOT / "02-信息图形类型案例"
CHART_DOC = "04-统计图形分析/图表与视觉编码.md"
STYLE_DOC = "06-通用视觉风格克隆系统/01-风格克隆系统.md"
SPATIAL_DOC = "00-信息图形设计链路/05-判型与数据血缘速查.md"
SPATIAL_BASES = {"verified-geography", "relative-position", "unverified-or-decorative"}
MODULE_DIR = ROOT / "04-统计图形分析" / "专题研究" / "SCMP-复杂图表与插画关联"
MODULE_INDEX = MODULE_DIR / "第三批32图_225模块索引.csv"
VISUAL_INDEX = MODULE_DIR / "第三批32图_225条视觉关联证据索引.csv"
MODULE_FIELDS = ("模块", "职责", "编码", "连接", "边界风险")
VISUAL_FIELDS = ("实际位置", "可见视觉线索", "阅读机制", "数据连接键", "删改风险", "判断边界")
# These summary fields repeat at the CASE level, not at individual module level.
CONTEXT_FIELDS = ("本质", "插画", "关系", "版式", "反事实", "迁移")
ROLES = {"time", "category", "measure", "region", "hierarchy", "source",
         "target", "term", "weight", "start", "end", "step", "x", "y"}
TASKS = {"trend", "compare", "spatial", "hierarchy", "flow",
         "distribution", "text", "lookup", "composition", "association"}
TYPE_BY_TASK = {
    "trend": "03-时间轴型信息图形-Timeline",
    "compare": "06-比较型-Comparison",
    "spatial": "07-地标型-Location",
    "hierarchy": "09-层级表现型-Hierarchical",
    "flow": "05-流程图型-Process",
    "distribution": "10-单一图表型-Single-Chart",
    "text": "11-文字可视化",
    "lookup": "02-文本型信息图形",
    "composition": "01-混合型信息图形-Mixed-Charts",
    "association": "10-单一图表型-Single-Chart",
}
GESTALT = {
    "trend": [("04-良好连续律-Good-Continuation.md", "检查趋势线断点是否被误连"),
              ("11-元素连接-Element-Connectedness.md", "检查标注与数据点的连线语义")],
    "compare": [("02-相似律-Similarity.md", "同类别颜色/形状一致，不同类别可区分"),
                ("01-接近律-Proximity.md", "分组、轴标签和数据条的对应关系")],
    "spatial": [("02-相似律-Similarity.md", "地区分类色和图例一致"),
                ("13-图形背景组织-Figure-Ground.md", "底图与数据色块的图底对比")],
    "hierarchy": [("10-共同区域-Common-Region.md", "父子范围的分组边界"),
                  ("01-接近律-Proximity.md", "相邻节点是否产生虚假父子关系")],
    "flow": [("11-元素连接-Element-Connectedness.md", "边是否真实表示来源与去向"),
             ("04-良好连续律-Good-Continuation.md", "交叉处能否追踪正确的线")],
    "distribution": [("02-相似律-Similarity.md", "组间使用一致统计和标记语法")],
    "text": [("02-相似律-Similarity.md", "同等级字词的字号或色彩规则"),
             ("01-接近律-Proximity.md", "词语靠近不应被误认成已测相关性")],
    "lookup": [("01-接近律-Proximity.md", "条目与说明应就近分组"),
               ("10-共同区域-Common-Region.md", "分组边界和索引对象一致")],
    "composition": [("10-共同区域-Common-Region.md", "构成部分与所属总体正确配对")],
    "association": [("13-图形背景组织-Figure-Ground.md", "点集密集处保持背景区分"),
                    ("02-相似律-Similarity.md", "类别编码与图例一致")],
}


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


def _frontmatter(text: str) -> dict[str, str]:
    match = re.match(r"\A---\s*\n(.*?)\n---\s*\n", text, re.S)
    if not match:
        return {}
    result = {}
    for line in match.group(1).splitlines():
        key, sep, value = line.partition(":")
        if sep and key.strip():
            result[key.strip()] = _yaml_scalar(value)
    return result


def _candidates(logic: str, type_name: str) -> list[dict]:
    ranked = []
    files = list(CASE_DIR.glob("CASE-*.md"))
    files += list(TYPE_ROOT.glob("[0-9][0-9]-*/案例/CASE-*/00-案例概览与原图来源.md"))
    for file in sorted(files):
        meta = _frontmatter(file.read_text(encoding="utf-8"))
        if (meta.get("classification_status"), meta.get("image_status")) not in {
            ("slide-supported", "slide-thumbnail"), ("verified", "documented-original")
        }:
            continue  # Unverified classification or missing image remains outside recommendations.
        matched = []
        if logic != "待判" and meta.get("logic_primary") == logic:
            matched.append("主数据逻辑相同")
        if type_name and meta.get("type_primary") == type_name:
            matched.append("主表现类型相同")
        if not matched:
            continue
        ranked.append({
            "case_id": meta["case_id"],
            "case_title": meta.get("case_title"),
            "path": file.relative_to(ROOT).as_posix(),
            "matched_on": matched,
            "classification_status": meta["classification_status"],
            "image_status": meta["image_status"],
            "data_status": meta.get("data_status", "unknown"),
            "_rank": len(matched),
        })
    ranked.sort(key=lambda x: (-x["_rank"], x["case_id"]))
    for r in ranked:
        r.pop("_rank")
    return ranked[:5]


def _module_rows(path: Path) -> dict:
    """Index unique CASE/module pairs and keep the original CSV line references."""
    if not path.is_file():
        return {}
    rows, duplicate = {}, set()
    with path.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        _ = reader.fieldnames  # Consume the header before tracking physical line numbers.
        previous = reader.line_num
        for row in reader:
            reference = {"path": path.relative_to(ROOT).as_posix(),
                         "line_start": previous + 1, "line_end": reader.line_num}
            previous = reader.line_num
            key = (row.get("case_id"), row.get("模块"))
            if not all(key):
                continue
            if key in rows:
                duplicate.add(key)
            rows[key] = (row, reference)
    return {k: v for k, v in rows.items() if k not in duplicate}


def _module_evidence_by_case() -> dict:
    """Join the two existing indexes without multiplying their module counts."""
    evidence = _module_rows(VISUAL_INDEX)
    by_case = {}
    for key, (row, ref) in _module_rows(MODULE_INDEX).items():
        if key not in evidence:
            continue
        visual, visual_ref = evidence[key]
        if not row.get("主档相对路径") or row.get("用户原图") != visual.get("原图"):
            continue
        by_case.setdefault(key[0], []).append((row, visual, ref, visual_ref))
    return by_case


def _research_references(logic: str, type_name: str, keyword: str = "") -> list[dict]:
    """A separate, opt-in visual study shelf; never promotes the strict CASE gate."""
    result = []
    modules = _module_evidence_by_case() if keyword else {}
    word = keyword.casefold()
    files = TYPE_ROOT.glob("[0-9][0-9]-*/案例/CASE-*/00-案例概览与原图来源.md")
    for file in sorted(files):
        meta = _frontmatter(file.read_text(encoding="utf-8"))
        if (meta.get("classification_status"), meta.get("image_status")) != (
            "verified", "user-provided-reference"
        ):
            continue
        # Only case-local images and an actual visual analysis qualify.
        image = (file.parent / meta.get("image_path", "")).resolve()
        visual = file.parent / "07-Gestalt分析.md"
        if not (image.is_file() and image.is_relative_to(file.parent.resolve()) and visual.is_file()):
            continue
        if meta.get("visual_evidence_status") != "module-specific-observation":
            continue
        title = " ".join([meta.get("case_id", ""), meta.get("case_title", ""),
                          meta.get("source_title", ""), meta.get("type_primary", ""),
                          meta.get("type_secondary", "")])
        title_hit = bool(word and word in title.casefold())
        module_hits, case_context, all_modules = [], {}, []
        module_rank = 0
        for row, observation, ref, observation_ref in modules.get(meta.get("case_id"), []):
            # Require the indexed CASE path and image to match the qualifying main record.
            if ((MODULE_DIR / row["主档相对路径"]).resolve() != file.resolve()
                    or row.get("用户原图") != image.name):
                continue
            fields = {k: row.get(k) or "" for k in MODULE_FIELDS}
            observed = {k: observation.get(k) or "" for k in VISUAL_FIELDS}
            # Some analysis describes the complete CASE and repeats on every module row.
            # Keep such matches separate so a keyword cannot inflate module hit counts.
            for key in CONTEXT_FIELDS:
                value = row.get(key) or ""
                if word in value.casefold():
                    case_context.setdefault((key, value), {"field": key, "value": value, "source": ref})
            matched_fields = [key for key, value in fields.items() if word in value.casefold()]
            matched_fields += [key for key, value in observed.items() if word in value.casefold()]
            item = {
                "module": row["模块"],
                "module_number": observation.get("模块序号"),
                "role": fields["职责"],
                "encoding": fields["编码"],
                "connection_key": observation.get("数据连接键") or fields["连接"],
                "index_connection": fields["连接"],
                "boundary": observation.get("判断边界") or fields["边界风险"],
                "index_boundary": fields["边界风险"],
                "location": observation.get("实际位置"),
                "visual_cue": observation.get("可见视觉线索"),
                "reading_mechanism": observation.get("阅读机制"),
                "risk_if_changed": observation.get("删改风险"),
                "matched_fields": matched_fields,
                "sources": [ref, observation_ref],
            }
            all_modules.append(item)
            if matched_fields:
                module_hits.append(item)
                module_rank = max(module_rank, 3 if row["模块"].casefold() == word
                                  else 2 if "模块" in matched_fields else 1)
        if word and not (title_hit or module_hits or case_context):
            continue
        matched = []
        rank = 0
        if logic != "待判" and meta.get("logic_primary") == logic:
            matched.append("主数据逻辑相同")
            rank += 2
        if type_name and meta.get("type_primary") == type_name:
            matched.append("主表现类型相同")
            rank += 2
        elif type_name:
            try:
                secondary = json.loads(meta.get("type_secondary", "[]"))
            except (ValueError, TypeError):
                secondary = []
            if isinstance(secondary, list) and type_name in secondary:
                matched.append("辅助表现类型相同")
                rank += 1
        if title_hit:
            matched.append("题名／CASE ID／类型检索命中")
        if module_hits:
            matched.append("模块证据检索命中")
        if case_context:
            matched.append("案例整体关联／迁移分析检索命中")
        if not matched:
            continue
        result.append({
            "case_id": meta["case_id"],
            "case_title": meta.get("case_title"),
            "path": file.relative_to(ROOT).as_posix(),
            "image_path": image.relative_to(ROOT).as_posix(),
            "visual_analysis": visual.relative_to(ROOT).as_posix(),
            "matched_on": matched,
            "module_evidence": module_hits or (all_modules if title_hit or case_context else []),
            "module_match_count": len(module_hits),
            "case_context_matches": list(case_context.values()),
            "classification_status": meta["classification_status"],
            "image_status": meta["image_status"],
            "source_verification_status": meta.get("source_verification_status", "unverified"),
            "data_status": meta.get("data_status", "unknown"),
            "rights_status": meta.get("rights_status", "unverified"),
            "reference_status": "visual-study-only",
            "case_gate": "not-strictly-qualified",
            "caution": "仅供视觉逻辑与版面参考；非已验证源数据、可商用许可或项目验收证据；不进入 case_candidates。模块命中数不是案例数，整体分析命中不计作模块命中。",
            "_rank": (max(module_rank, 2 if title_hit else 0), rank),
        })
    result.sort(key=lambda x: (-x["_rank"][0], -x["_rank"][1], x["case_id"]))
    unique = {}
    for item in result:
        item.pop("_rank")
        unique.setdefault(item["case_id"], item)
    return list(unique.values())[:10]


def _chart(name: str, why: str, caution: str, *, external: bool = False) -> dict:
    return {
        "name": name,
        "source": "external-or-custom" if external else "RAWGraphs builtin (source-reviewed)",
        "basis": why,
        "risk": caution,
        "reference": CHART_DOC,
    }


def _choose_charts(task: str, count: dict[str, int],
                   spatial_basis: str = "unverified-or-decorative") -> tuple[list[dict], list[str]]:
    has = lambda role: count.get(role, 0) > 0
    charts, gaps = [], []
    if task == "trend":
        if has("time") and has("measure"):
            charts.append(_chart("Line chart", "时间字段作 x、数量字段作 y",
                                 "须核对时间粒度、聚合函数与断点"))
        elif has("start") and has("end"):
            charts.append(_chart("Gantt chart", "开始和结束两个字段表达区间",
                                 "区间端点需同单位且真实存在"))
        else:
            gaps.append("折线图需 time + measure；区间图需 start + end")
    elif task == "compare":
        if has("category"):
            charts.append(_chart("Bar chart", "类别为 Bars，Size 可映射 measure",
                                 "缺 measure 时图中量是按组行数，必须确认统计口径"))
        else:
            gaps.append("Bar chart 至少需要 category")
    elif task == "distribution":
        if has("measure"):
            charts.append(_chart("Box plot", "量值为 Value，可选 category 分组",
                                 "核对缺失值、异常值与样本量"))
        else:
            gaps.append("Box plot 需要 measure（数值）")
    elif task == "association":
        if has("x") and has("y"):
            charts.append(_chart("Bubble chart", "x 与 y 定义二维数值/日期位置",
                                 "Size 非必需；位置关系不表示因果"))
        else:
            gaps.append("Bubble chart 需要两个明确的 x、y 字段")
    elif task == "hierarchy":
        if has("hierarchy"):
            charts.append(_chart("Linear dendrogram", "Hierarchy 表达父子层次",
                                 "分支长度一般不能直接解释为统计数量"))
            if has("measure"):
                charts.append(_chart("Treemap", "Hierarchy 加 measure 使叶值映射矩形面积",
                                     "面积比较须核对叶值、聚合与负值处理"))
        else:
            gaps.append("层级图需要真实 hierarchy 路径/父子字段")
    elif task == "flow":
        if has("source") and has("target"):
            charts.append(_chart("Sankey Diagram", "Source 与 Target 表示真实关系对",
                                 "没有可验证的权重时不得声称流带宽度代表数量"))
        if count.get("step", 0) >= 2:
            charts.append(_chart("Alluvial Diagram", "至少两个有序 Steps 字段",
                                 "阶段顺序和转移频数须有数据依据"))
        if not charts:
            gaps.append("Sankey 需要 source + target；Alluvial 需要至少两个 step")
    elif task == "spatial":
        if not has("region"):
            gaps.append("空间可视化需要 region 字段及明确的空间参照依据")
        elif spatial_basis == "verified-geography":
            charts.append(_chart("地理设色图／地理点图", "已声明真实坐标或对应行政区界，并提供证据位置",
                                 "RAWGraphs 本库所审32个内置图表不含专用设色地图；仍须核验地理编码、底图、投影和区域版本",
                                 external=True))
        elif spatial_basis == "relative-position":
            charts.append(_chart("非测绘方位示意／拓扑关系图", "仅依据来源中可回指的相对方位、地点连接或篇章路径",
                                 "必须标明示意非测绘；不得虚构经纬度、绝对距离或现代区界；不能凭篇章次序补造位置关系，不自动满足真实地图要求",
                                 external=True))
        else:
            gaps.append("空间选型需要确认空间参照：真实地理依据或原文相对方位；未知或装饰底图不得直接生成地图候选")
    elif task == "text":
        if has("term") and has("weight"):
            charts.append(_chart("Bar chart", "以词项为 Bars，weight 为 Size 核对排序",
                                 "必须注明词频/权重来源与统计口径"))
            charts.append(_chart("统计词云", "词项与权重可用于视觉字号编码",
                                 "RAWGraphs 32项内置图中没有词云；字号函数和语料必须另行核实",
                                 external=True))
        elif has("term"):
            gaps.append("缺 weight：只能做非统计的文字布局，不能宣称词频词云")
        else:
            gaps.append("文字可视化需要 term；统计词云还需 weight")
    elif task == "composition":
        if has("category") and count.get("measure", 0) >= 2:
            charts.append(_chart("Stacked bar chart", "Stacks 加至少两列 Bars（数值列）",
                                 "各组成部分须具备相同总体、单位和加总口径"))
        else:
            gaps.append("此版本 Stacked bar chart 需要 category + 至少两列 measure")
    elif task == "lookup":
        gaps.append("文本列表优先验证排序键和查找任务；不强制选择定量图表")
    return charts, gaps


def recommend(query: dict) -> dict:
    if not isinstance(query, dict):
        return {"status": "invalid_input", "errors": ["输入必须是 JSON 对象"]}
    task = query.get("task")
    if task not in TASKS:
        return {"status": "invalid_input", "errors": ["task 必须是: " + ", ".join(sorted(TASKS))]}
    include_research = query.get("include_research_references", False)
    reference_keyword = query.get("reference_query", "")
    if not isinstance(include_research, bool) or not isinstance(reference_keyword, str):
        return {"status": "invalid_input", "errors": ["include_research_references 必须为布尔值；reference_query 必须为字符串"]}
    if reference_keyword.strip() and not include_research:
        return {"status": "invalid_input", "errors": ["reference_query 需同时显式开启 include_research_references"]}
    # Old callers remain valid, but a region field alone no longer asserts real geography.
    spatial_basis = query.get("spatial_basis", "unverified-or-decorative")
    spatial_ref = query.get("spatial_evidence_ref", "")
    if not isinstance(spatial_basis, str) or spatial_basis not in SPATIAL_BASES:
        return {"status": "invalid_input", "errors": ["spatial_basis 必须是: " + ", ".join(sorted(SPATIAL_BASES))]}
    if not isinstance(spatial_ref, str):
        return {"status": "invalid_input", "errors": ["spatial_evidence_ref 必须为字符串来源位置"]}
    spatial_ref = spatial_ref.strip()
    supplied = query.get("fields", [])
    if not isinstance(supplied, list):
        return {"status": "invalid_input", "errors": ["fields 必须是数组"]}
    fields, errors = [], []
    for pos, field in enumerate(supplied):
        if not isinstance(field, dict) or not isinstance(field.get("name"), str) or not field["name"].strip():
            errors.append(f"fields[{pos}] 需要非空 name")
            continue
        role = field.get("role")
        if role not in ROLES:
            errors.append(f"fields[{pos}] 的 role 不在已知字段角色中")
            continue
        kind = field.get("type")
        if kind is not None and (not isinstance(kind, str) or not kind.strip()):
            errors.append(f"fields[{pos}].type 必须是非空字符串")
            continue
        fields.append({"name": field["name"].strip(), "role": role, "type": kind})
    if errors:
        return {"status": "invalid_input", "errors": errors}
    count = {r: sum(f["role"] == r for f in fields) for r in ROLES}
    has = lambda role: count.get(role, 0) > 0
    has_data = query.get("has_data") is True
    has_source = query.get("has_source") is True
    spatial_ready = (task == "spatial" and has("region") and has_data and has_source
                     and spatial_basis != "unverified-or-decorative" and bool(spatial_ref))
    effective_spatial_basis = spatial_basis if spatial_ready else "unverified-or-decorative"
    logic = "待判"
    if spatial_ready:
        logic = "地理"
    elif task == "trend" and (has("time") or (has("start") and has("end"))):
        logic = "编年"
    elif task == "hierarchy" and has("hierarchy"):
        logic = "层级"
    elif task == "lookup" and has("category"):
        logic = "字母表" if query.get("alphabetical_index_verified") is True else "编目"
    elif task in {"compare", "distribution", "composition", "association"} and fields:
        logic = "编目"  # Candidate only; task is not itself a proof of data organization.
    elif task == "text" and has("term"):
        logic = "编目"  # Provisional, depends on the actual corpus and source.
    # Source-target flow is a network relation, not automatically one of the five.
    typ = TYPE_BY_TASK[task]
    if task == "spatial" and not spatial_ready:
        typ = ""  # A decorative/unknown reference does not establish a primary location type.
    if task == "text" and has("term") and has("weight"):
        typ = "17-词云信息图-Word-Cloud-Infographic"
    elif task == "lookup" and query.get("alphabetical_index_verified") is True:
        typ = "02-文本型信息图形"
    charts, gaps = _choose_charts(task, count, effective_spatial_basis)
    if task == "spatial" and spatial_basis != "unverified-or-decorative" and not spatial_ref:
        gaps.append("已声明空间关系，但需要 spatial_evidence_ref 指向坐标、区界或原文方位依据")
    if logic == "待判":
        gaps.insert(0, "缺少足够关系依据，五类主数据逻辑待人工判定")
    if query.get("alphabetical_index_verified") is True and task != "lookup":
        gaps.append("只有真正的字母/音序查找任务才能将 alphabetic 索引判为主逻辑")
    if not has_data:
        gaps.append("未确认实际数据：这里只给选型候选，不可声称已复原原作/完成统计")
    if not has_source:
        gaps.append("未确认来源、数据口径和许可：不得将候选升级为验证通过")
    if typ and not (TYPE_ROOT / typ / "00-标签说明.md").is_file():
        return {"status": "invalid_repository", "errors": ["主类型目录不存在: " + typ]}
    gestalt = []
    for file, risk in GESTALT[task]:
        path = "05-Gestalt视觉组织原则/" + file
        if not (ROOT / path).is_file():
            return {"status": "invalid_repository", "errors": ["Gestalt 文件不存在: " + path]}
        gestalt.append({"reference": path, "check": risk, "status": "untested"})
    pictograms = {"requested": query.get("use_pictograms") is True, "status": "not_requested"}
    if pictograms["requested"]:
        unit = query.get("pictogram_unit")
        valid_unit = isinstance(unit, (int, float)) and not isinstance(unit, bool) and unit > 0
        if has("measure") and valid_unit and has_data and has_source:
            pictograms["status"] = "requires_encoding_review"
            pictograms["unit"] = unit
        else:
            pictograms["status"] = "blocked_pending_unit_data_or_source"
            gaps.append("ISOTYPE 定量重复图符需要真实数值、来源及正的单枚单位")
        pictograms["reference"] = "03-ISOTYPE信息图/README.md"
    style_id = query.get("style_id")
    style = {
        "style_id": style_id if isinstance(style_id, str) and style_id.strip() else None,
        "reference": STYLE_DOC,
        "status": "requires_reference_and_version_check" if style_id else "not_selected",
        "constraints": [
            "VSCF locked/adaptive 不能改变数据数值、坐标、比例尺、图例或图符单位",
            "纸感、纹理、装饰仅在不降低读数及标签可辨性时适配",
        ],
    }
    cases = _candidates(logic, typ)
    research_references = _research_references(logic, typ, reference_keyword.strip()) if include_research else []
    if not cases:
        gaps.append("仓库当前没有已观察且主逻辑/主类型相符的 CASE，禁止虚构参考案例")
    if task == "text" and typ.startswith("17-"):
        gaps.append("CASE-0017 已补艺术排版用户参考图，源语料和统计词频映射未核，不属于已验证统计词云案例")
    if task == "spatial" and not spatial_ready:
        status = "needs_input"
    elif gaps and any(("需要" in x or "缺少足够" in x) for x in gaps if
                    "没有已观察" not in x and "未确认" not in x and "ISOTYPE" not in x):
        status = "needs_input"
    elif not has_data or not has_source:
        status = "candidate_only"
    elif task == "flow":
        status = "requires_human_review"
    else:
        status = "candidate_for_review"
    return {
        "status": status,
        "task": task,
        "question": query.get("question", ""),
        "fields": fields,
        "has_data": has_data,
        "has_source": has_source,
        "spatial_basis": ({"declared": spatial_basis, "evidence_ref": spatial_ref,
                           "effective": effective_spatial_basis,
                           "status": "candidate-basis-requires-review" if spatial_ready else "needs-evidence",
                           "reference": SPATIAL_DOC}
                          if task == "spatial" else None),
        "primary_logic": logic,
        "primary_type": typ,
        "type_parent": "11-文字可视化" if typ.startswith("17-") else None,
        "classification_status": "provisional" if logic == "待判" or task == "text" else "candidate",
        "case_candidates": cases,
        "research_reference_candidates": research_references,
        "research_reference_status": "enabled-visual-study-only" if include_research else "not-requested",
        "chart_candidates": charts,
        "gestalt_checks": gestalt,
        "isotype": pictograms,
        "vscf": style,
        "needs_review": gaps,
        "references": {
            "logic": "01-信息图形数据逻辑/",
            "case_index": "02-信息图形类型案例/案例索引.md",
            "charts": CHART_DOC,
            "orchestrator": "00-信息图形设计链路/01-跨系统协同与调度.md",
            "project_registry": "99-信息图形设计项目/00-项目索引与建档规范.md",
        },
        "project_handling": "仅在真实立项后保存至 99 的该 PROJECT 专属目录；本工具不创建项目",
    }


def self_test() -> None:
    parsed = _frontmatter('---\ncase_id: 05-CASE-0001  # id\n'
                          'source_url: "https://example.org/image#detail" # source\n'
                          'case_title: "Title #1" # comment\nempty: "" # unknown\n---\n')
    assert parsed == {"case_id": "05-CASE-0001", "source_url": "https://example.org/image#detail",
                      "case_title": "Title #1", "empty": ""}, parsed
    scenarios = [
        ({"task": "trend", "fields": [{"name": "year", "role": "time"},
                                       {"name": "cases", "role": "measure"}],
          "has_data": True, "has_source": True}, "编年", "Line chart"),
        ({"task": "compare", "fields": [{"name": "kind", "role": "category"}],
          "has_data": True, "has_source": True}, "编目", "Bar chart"),
        ({"task": "hierarchy", "fields": [{"name": "parent", "role": "hierarchy"},
                                           {"name": "value", "role": "measure"}],
          "has_data": True, "has_source": True}, "层级", "Treemap"),
        ({"task": "spatial", "fields": [{"name": "county", "role": "region"}],
          "has_data": True, "has_source": True, "spatial_basis": "verified-geography",
          "spatial_evidence_ref": "测试：已核县级行政区界与区域代码"}, "地理", "地理设色图／地理点图"),
        ({"task": "spatial", "fields": [{"name": "经文山名", "role": "region"}],
          "has_data": True, "has_source": True, "spatial_basis": "relative-position",
          "spatial_evidence_ref": "测试：可回指古籍篇章方位原文"}, "地理", "非测绘方位示意／拓扑关系图"),
        ({"task": "text", "fields": [{"name": "token", "role": "term"},
                                      {"name": "frequency", "role": "weight"}],
          "has_data": False, "has_source": False}, "编目", "统计词云"),
        ({"task": "flow", "fields": [{"name": "s", "role": "source"},
                                      {"name": "t", "role": "target"}],
          "has_data": True, "has_source": True}, "待判", "Sankey Diagram"),
    ]
    mapping = (ROOT / CHART_DOC).read_text(encoding="utf-8")
    for query, expect_logic, chart in scenarios:
        output = recommend(query)
        assert output["primary_logic"] == expect_logic, output
        assert chart in [x["name"] for x in output["chart_candidates"]], output
        for item in output["chart_candidates"]:
            if item["source"].startswith("RAWGraphs"):
                assert item["name"] in mapping, item["name"]
            else:
                assert item["source"] == "external-or-custom"
        for item in output["case_candidates"]:
            assert (ROOT / item["path"]).is_file()
            assert (item["classification_status"], item["image_status"]) in {
                ("slide-supported", "slide-thumbnail"), ("verified", "documented-original")
            }
        assert (ROOT / output["references"]["project_registry"]).is_file()
    assert recommend({"task": "text", "fields": [{"name": "a", "role": "term"}]})["primary_type"] == "11-文字可视化"
    assert recommend({"task": "lookup", "fields": [{"name": "x", "role": "category"}],
                      "alphabetical_index_verified": True})["primary_logic"] == "字母表"
    assert recommend({"task": "compare", "fields": [{"name": "x", "role": "unknown"}]})["status"] == "invalid_input"
    spatial_base = {"task": "spatial", "fields": [{"name": "经文山名", "role": "region"}],
                    "has_data": True, "has_source": True}
    for extra in ({}, {"spatial_basis": "unverified-or-decorative", "spatial_evidence_ref": "背景装饰"},
                  {"spatial_basis": "verified-geography"},
                  {"spatial_basis": "relative-position", "spatial_evidence_ref": "   "},
                  {"spatial_basis": "verified-geography", "spatial_evidence_ref": "已声明区界",
                   "has_source": False},
                  {"spatial_basis": "relative-position", "spatial_evidence_ref": "已声明原文",
                   "has_data": False},
                  {"spatial_basis": "verified-geography", "spatial_evidence_ref": "已声明区界",
                   "fields": []}):
        unresolved = recommend({**spatial_base, **extra})
        assert unresolved["status"] == "needs_input", unresolved
        assert unresolved["primary_logic"] == "待判" and not unresolved["primary_type"], unresolved
        assert not unresolved["chart_candidates"] and not unresolved["case_candidates"], unresolved
        assert unresolved["spatial_basis"]["status"] == "needs-evidence"
    assert recommend({**spatial_base, "spatial_basis": []})["status"] == "invalid_input"
    assert recommend({**spatial_base, "spatial_evidence_ref": True})["status"] == "invalid_input"
    base = {"task": "compare", "fields": [{"name": "对象", "role": "category"}]}
    strict = recommend(base)
    assert not strict["research_reference_candidates"]
    opted = recommend({**base, "include_research_references": True})
    assert strict["case_candidates"] == opted["case_candidates"], "研究参考不得改变严格推荐池"
    for item in opted["research_reference_candidates"]:
        assert item["image_status"] == "user-provided-reference"
        assert item["case_gate"] == "not-strictly-qualified"
        assert (ROOT / item["path"]).is_file() and (ROOT / item["visual_analysis"]).is_file()
    named = recommend({**base, "include_research_references": True, "reference_query": "世界杯教练"})
    assert len(named["research_reference_candidates"]) == 1
    assert named["research_reference_candidates"][0]["case_id"] == "06-CASE-0004"
    assert named["research_reference_candidates"][0]["module_evidence"], named
    assert named["research_reference_candidates"][0]["module_match_count"] == 0
    for keyword, expected_case, expected_module, match_field in [
        ("局部放大", "10-CASE-0003", "白圆局部放大", "模块"),
        ("矩阵", "01-CASE-0008", "蛇形12月带", "职责"),
    ]:
        hits = recommend({**base, "include_research_references": True, "reference_query": keyword})
        assert hits["case_candidates"] == strict["case_candidates"], hits
        candidates = hits["research_reference_candidates"]
        assert len({item["case_id"] for item in candidates}) == len(candidates)
        for item in candidates:
            assert item["reference_status"] == "visual-study-only"
            assert item["case_gate"] == "not-strictly-qualified"
            assert item["case_id"] not in {x["case_id"] for x in strict["case_candidates"]}
            assert len({m["module"] for m in item["module_evidence"]}) == len(item["module_evidence"])
            assert item["module_match_count"] == sum(bool(m["matched_fields"]) for m in item["module_evidence"])
        selected = next(item for item in candidates if item["case_id"] == expected_case)
        module = next(m for m in selected["module_evidence"] if m["module"] == expected_module)
        assert match_field in module["matched_fields"], module
        assert module["connection_key"] and module["boundary"] and len(module["sources"]) == 2, module
        for source in module["sources"]:
            lines = (ROOT / source["path"]).read_text(encoding="utf-8-sig").splitlines()
            original = "\n".join(lines[source["line_start"] - 1:source["line_end"]])
            assert expected_case in original and expected_module in original, source
        if keyword == "局部放大":
            assert "不能重复累计" in module["boundary"], module

    absent = recommend({**base, "include_research_references": True, "reference_query": "不存在的测试关键词"})
    assert not absent["research_reference_candidates"]
    assert recommend({**base, "include_research_references": "true"})["status"] == "invalid_input"
    assert recommend({**base, "reference_query": "世界杯教练"})["status"] == "invalid_input"
    print("OK: P3 router scenarios, spatial evidence gates, strict/research separation and module citations, graph names, CASE and Gestalt paths")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--query", help="JSON object with task and fields; if omitted, read stdin")
    parser.add_argument("--self-test", action="store_true", help="Run source-grounded smoke tests")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return 0
    try:
        query = json.loads(args.query if args.query is not None else sys.stdin.read())
    except (json.JSONDecodeError, UnicodeError) as error:
        print(json.dumps({"status": "invalid_input", "errors": [str(error)]}, ensure_ascii=False))
        return 2
    output = recommend(query)
    print(json.dumps(output, ensure_ascii=False, indent=2))
    return 2 if output["status"].startswith("invalid") else 0


if __name__ == "__main__":
    raise SystemExit(main())
