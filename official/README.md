# 河北地质大学官方文档归档分区

> 本分区与 `../content/`（109 条精校知识库条目）**完全隔离**：不参与 Astro Starlight 构建、不进入 `llms.txt` / `api/entries.json`、不参与 `scripts/validate-entries.mjs` 校验。
> 这里存的是**学校及各学院、各部门官网发布的通知、公告、规章制度、公示、文件下载原文**，供检索与溯源。

## 来源与标注规则

- **有原链接的**：frontmatter `source_url` 与 `## 出处` 均标明官网原链接，并附发布单位、栏目、采集日期。
- **无原链接的**（如年级群/内部文件转录）：`source_url` 留空，`source_note` 写具体出处，正文 `## 出处` 说明来源。
- **附件**：正文内的 PDF / DOC / XLS 等附件（≤10MB）下载到 `attachments/<host>/<文章id>/`，同时在条目里保留附件原下载链接；超限或下载失败的只保留原链接。
- 官方原文可能存在失效、修订或口径变化，**办理业务请以学校最新通知为准**。
- **脱敏说明**：公开仓库中的正文已对手机号（中间 4 位打码）与对公银行账号做脱敏处理；原始未脱敏副本保存在本地 `_diag/official-archive/`，不随仓库提交。需要完整信息时请访问 `source_url` 原链接。

## 目录结构

```
official/
  README.md                 # 本说明
  INDEX.md                  # 站点与文档总索引（由 scripts/build_index.py 生成）
  manifest.json             # 全量元数据索引（source_url / 单位 / 栏目 / 附件）
  docs/<host>/<yyyy>/<id>.md # 官方文档 Markdown 原文
  attachments/<host>/<id>/   # 下载归档的附件
  scripts/crawl.py          # 增量爬虫（可复现）
  scripts/build_index.py    # 生成 INDEX.md
```

## 复现命令

```bash
cd official/scripts
python crawl.py --discover   # 统计站点/栏目/规模
python crawl.py              # 全量增量抓取（按 source_url 去重）
python build_index.py        # 重建 INDEX.md
```

爬虫只访问 `*.hgu.edu.cn` 域内通知公告、规章制度、公示、文件下载等栏目，不做全站新闻抓取；请求带 UA 标识，失败不重试刷屏，已归档链接自动跳过。
