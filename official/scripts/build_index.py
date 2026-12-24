# -*- coding: utf-8 -*-
"""根据 manifest.json 生成 official/INDEX.md。"""
import collections
import json
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(BASE, "manifest.json")
INDEX = os.path.join(BASE, "INDEX.md")

m = json.load(open(MANIFEST, encoding="utf-8"))
by_host = collections.defaultdict(list)
for url, d in m.items():
    by_host[d["host"]].append(d)

lines = [
    "# 河北地质大学官方文档总索引",
    "",
    f"> 采集日期：2026-12-24 · 共 **{len(m)}** 篇官方文档，覆盖 **{len(by_host)}** 个站点 · 元数据见 `manifest.json`",
    "",
    "## 站点分布",
    "",
    "| 站点 | 发布单位 | 文档数 | 附件数 |",
    "|---|---|---:|---:|",
]
total_att = 0
for host, docs in sorted(by_host.items(), key=lambda x: (-len(x[1]), x[0])):
    att = sum(len(d.get("attachments", [])) for d in docs)
    total_att += att
    unit = docs[0]["unit"]
    lines.append(f"| `{host}` | {unit} | {len(docs)} | {att} |")
lines += ["", f"**合计**：{len(m)} 篇文档，{total_att} 个附件原链接。", "", "## 文档清单", ""]

for host, docs in sorted(by_host.items(), key=lambda x: x[0]):
    lines.append(f"### {docs[0]['unit']}（`{host}`）")
    lines.append("")
    for d in sorted(docs, key=lambda x: (x.get("published_at") or "", x["title"]), reverse=True):
        rel = d["file"].replace("\\", "/")
        label = d["title"].replace("|", "｜")
        pub = d.get("published_at") or "日期未标"
        att = f" · {len(d.get('attachments', []))} 附件" if d.get("attachments") else ""
        lines.append(f"- [{label}]({rel}) — {pub} · {d['column']}{att} · [原链接]({d['source_url']})")
    lines.append("")

with open(INDEX, "w", encoding="utf-8", newline="\n") as f:
    f.write("\n".join(lines))
print(f"[index] {len(m)} docs / {len(by_host)} sites / {total_att} attachments -> {INDEX}")
