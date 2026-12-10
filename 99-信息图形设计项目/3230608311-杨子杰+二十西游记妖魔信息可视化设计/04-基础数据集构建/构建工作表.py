#!/usr/bin/env python3
"""从仓库现有20角工作表和两份证据表重建阶段04派生表。"""
from collections import Counter
from pathlib import Path
import argparse
import csv
import io
import re

STAGE = Path(__file__).resolve().parent
PROJECT = STAGE.parent
PROJECTS = PROJECT.parent
OLD = PROJECTS / "3230608311-杨子杰+西游记妖魔信息可视化设计"
SAMPLE = OLD / "03-数据集与统计派生/西游妖魔20角-研究样本表.csv"
HIST = OLD / "03-数据集与统计派生/西游妖魔20角-样本证据索引.csv"
EXTRA = PROJECT / "03-数据搜集/02-文本文献/20角-原文来源字段补充对照.csv"
OLD_TOTAL = OLD / "03-数据集与统计派生/西游妖魔20角-结局原表复算.csv"
RAW = OLD / "02-原始资料/用户原件-角色与边界名录.csv"

def read(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))

def output(headers, rows):
    stream = io.StringIO(newline="")
    writer = csv.writer(stream, lineterminator="\n")
    writer.writerow(headers)
    writer.writerows(rows)
    return stream.getvalue().encode("utf-8-sig")

def build():
    src, hist, extra, prior = map(read, (SAMPLE, HIST, EXTRA, OLD_TOTAL))
    ids = [r["记录ID"] for r in src]
    assert len(ids) == 20 and len(set(ids)) == 20, "样本非20个不同ID"
    raw = read(RAW)
    by_id = {r["记录ID"]: r for r in raw}
    assert len(raw) == 154 and len(by_id) == 154, "原始名录行数或ID发生变化"
    pairs = [
        ("名称", "名称"), ("原表关联章回_待逐项核", "关联章回"),
        ("原表本相线索_待逐项核", "本相或形态线索"),
        ("原表身份背景_非互斥_待核", "身份背景"),
        ("原表行动_待核", "行动或作用"), ("原表结局编码_待逐项核", "结局"),
    ]
    for row in src:
        original = by_id.get(row["记录ID"])
        if not original:
            raise ValueError(f"原始名录未找到角色: {row['记录ID']}")
        for sample_key, raw_key in pairs:
            if row[sample_key] != original[raw_key]:
                raise ValueError(f"工作表与原值不一致: {row['记录ID']} {sample_key}")
    assert len(hist) == 20 and {r["记录ID"] for r in hist} == set(ids), "旧证据索引不匹配"
    assert len(extra) == 7 and {r["角色ID"] for r in extra} <= set(ids), "补充证据不匹配"

    roles, segments, fields, evidence = [], [], [], []
    totals = Counter()
    for r in src:
        rid = r["记录ID"]
        roles.append([r["样本序号"], rid, r["名称"], "20角策展样本", "工作记录；逐字段待统一底本核验"])
        for n, part in enumerate(r["原表关联章回_待逐项核"].split("；"), 1):
            part = part.strip()
            m = re.fullmatch(r"(\d+)(?:[–-](\d+))?", part)
            if not m:
                raise ValueError(f"无法解析章回区间: {rid} {part!r}")
            start, end = int(m.group(1)), int(m.group(2) or m.group(1))
            if not 1 <= start <= end <= 100:
                raise ValueError(f"章回范围错误: {rid} {part}")
            segments.append([f"{rid}-C{n:02d}", rid, n, part, start, end, "原表关联区间；未确认事件或首次出场"])
        for label, key in [
            ("本相线索", "原表本相线索_待逐项核"),
            ("身份背景", "原表身份背景_非互斥_待核"),
            ("行动线索", "原表行动_待核"),
            ("结局编码", "原表结局编码_待逐项核"),
        ]:
            raw = r[key]
            if raw == "":
                raise ValueError(f"源字段为空，需记录缺失状态: {rid} {key}")
            parts = raw.split("；") if label == "行动线索" else [raw]
            for n, val in enumerate(parts, 1):
                val = val.strip()
                if not val:
                    raise ValueError(f"行动拆分为空: {rid} {key}")
                fields.append([f"{rid}-{label}-{n:02d}", rid, label, n, val, key,
                    "按全角分号拆分" if label == "行动线索" else "保留原文字面",
                    "原表工作值；未统一底本逐字段核验"])
        totals[r["原表结局编码_待逐项核"]] += 1

    for r in hist:
        evidence.append([f"HIST-{r['记录ID']}", r["记录ID"], "原20角证据索引", "原档摘要；未拆分为字段",
            r["本次链接只支持的内容"], r["对照链接"], "", "",
            "沿用原档的指定内容；本次未重新检验", r["风险"]])
    for r in extra:
        evidence.append([r["证据记录ID"], r["角色ID"], "03阶段新增字段对照", r["字段"],
            r["对照摘要_非引文"], r["稳定来源链接"], r["原文段落定位"], r["对照日期"],
            r["证据状态"], r["证据限制"]])
    assert len({r[0] for r in evidence}) == len(evidence), "证据ID重复"
    assert all(r[1] in set(ids) for r in evidence), "证据角色外键无匹配"
    assert len({r[0] for r in segments}) == len(segments), "章回区间ID重复"
    assert len({r[0] for r in fields}) == len(fields), "工作字段项ID重复"
    previous = {r["原表结局编码"]: int(r["角色条目数"]) for r in prior}
    assert dict(totals) == previous and sum(totals.values()) == 20, "与原复算表不一致"
    by_field = Counter(r[2] for r in fields)
    charts = [[r["原表结局编码"], totals[r["原表结局编码"]], 20,
               "原始编码复算；未逐项统一底本核验；仅用于内部试排"] for r in prior]
    result = {
        "20角-角色基础表.csv": output(["样本序号","角色ID","名称_源表","样本范围","记录状态"], roles),
        "20角-关联章回区间工作表.csv": output(["区间ID","角色ID","序号","原表区间文本","起始回","终止回","限定"], segments),
        "20角-工作字段长表.csv": output(["字段项ID","角色ID","字段名","序号","工作值","源列名","转换","状态"], fields),
        "20角-证据索引工作表.csv": output(["证据ID","角色ID","来源记录","字段或范围","摘要","原文链接","定位","对照日期","证据状态","限制"], evidence),
        "20角-结局编码内部试排.csv": output(["原表结局编码","角色条目数","样本分母","限定"], charts),
    }
    return result, (len(roles), len(segments), len(fields), len(evidence), dict(by_field), dict(totals))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="只比较已生成文件，不写入")
    args = parser.parse_args()
    data, stats = build()
    if args.check:
        errors = [name for name, value in data.items()
                  if not (STAGE / name).is_file() or (STAGE / name).read_bytes() != value]
        if errors:
            raise SystemExit("文件缺失或与复算不一致：" + "、".join(errors))
    else:
        for name, value in data.items():
            (STAGE / name).write_bytes(value)
    print("角色、区间、字段、证据行数：", *stats[:4])
    print("字段分布：", stats[4])
    print("结局工作编码：", stats[5])
    print("模式：", "只校验" if args.check else "已生成")

if __name__ == "__main__":
    main()
