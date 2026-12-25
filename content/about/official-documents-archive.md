---
id: "official-documents-archive"
title: "河北地质大学官方文档归档库：2306 篇通知与制度原文"
summary: "仓库 official/ 分区收录全校 42 个官网站点的 2306 篇通知、公告、规章制度与文件下载原文，逐篇标注原链接与出处。"
kind: "guide"
category: "about"
tags:
  - "官方文档"
  - "制度原文"
  - "通知公告"
  - "归档库"
  - "原链接"
audience:
  - "all"
dept: "河北地质大学"
updated_at: 2026-12-24
source_url: "https://github.com/Creepermcr/hgu-know-it-all-skill/tree/main/official"
verified_by: "灵宇"
status: reviewed
---

## 结论

`hgu-know-it-all-skill` 仓库的 `official/` 分区收录了河北地质大学主站及学院、部门官网的 **2306 篇官方文档**，覆盖 **42 个站点**、归档 **1285 个附件**。每篇均标明原链接、发布单位、栏目与采集日期，有原链接的给原链接，无原链接的标出处。

## 说明

- **收录范围**：通知公告、规章制度、公示、文件下载、办事指南、收费政策、奖助资助、招生与培养方案等官方栏目；不含新闻动态、人物专访与图片轮播。
- **目录结构**：`official/docs/<站点域名>/<年份>/<id>.md` 为文档原文，`official/attachments/<站点域名>/<文章id>/` 为下载的附件，`official/INDEX.md` 为按站点分组的总索引，`official/manifest.json` 为全量元数据。
- **与精校条目的关系**：本分区与 `content/` 下的 109 条精校知识条目**完全隔离**，不参与 Starlight 页面构建与 `llms.txt` / `api/entries.json` 导出，避免未经逐条复核的原始公文混入对外问答。
- **时效与脱敏**：公文可能修订或失效，办理业务以学校最新通知为准；公开版正文已对手机号中间四位与对公账号打码，完整原件按原链接查阅。
- **复现**：`official/scripts/crawl.py` 支持增量重抓，`official/scripts/build_index.py` 重建索引。

## 依据

- 官方文档归档库：`https://github.com/Creepermcr/hgu-know-it-all-skill/tree/main/official`（总索引 `official/INDEX.md`，元数据 `official/manifest.json`）。
- 原始来源：河北地质大学主站 <https://www.hgu.edu.cn/> 及 `zzjg.htm` 所列各学院、各部门官网，逐篇 `source_url` 见归档条目。
- 复核：灵宇于 2026-12-24 核验归档范围与脱敏口径。
