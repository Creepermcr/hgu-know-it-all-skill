# 条目拆分清单（P0，已废弃）

> 状态：**历史档案，已废弃**。本文件是 2026-12-24 早期 P0 阶段按旧 VitePress 源稿拟定的拆分计划，其中大量 id（`arrive-by-train`、`anti-fraud-principles`、`campus-sim-card`、`canteens`、`library` 等）已被后续清洗合并或由社区知识库迁移条目替代，不再作为录入依据。
>
> **现行真源**：`content/` 下 109 条已审阅条目；规范见 `schema/entry.schema.json` 与 `scripts/validate-entries.mjs`；迁移与补录记录见 `migration/kb-import-2026-12-24.md`。

## 现行条目清单

按分类查看 `content/<category>/`：

| 分类 | 数量 | 说明 |
|---|---|---|
| `about` | 1 | 新校区概览 |
| `entrance` | 13 | 入学准备、报到、军训、迎新、反诈 |
| `study` | 23 | 学籍、选课、绩点、学位、推免、第二课堂、大类分流、课堂管理 |
| `campus` | 18 | 楼宇、食堂、图书馆、场馆、社团、访客、投诉渠道 |
| `life` | 32 | 宿舍、水电、快递、校医院、医保、校园网、支付、出行、租房 |
| `policy` | 22 | 收费、违纪处分、奖助学金、困难认定、勤工助学、申诉、评优 |

合计 **109 条**，全部 `status: reviewed`，`verified_by: 灵宇`；校验与构建命令见 `readme.md`。

## 历史备注

原 P0 计划的规则（`id` 与文件名一致、正文不写 `#`、首节 `## 结论`、`draft` 门禁、时效事实标 `expires_at`）已固化到 `scripts/validate-entries.mjs`，不再需要人工对照本清单。
