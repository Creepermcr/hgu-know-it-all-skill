# 条目拆分清单（P0）

> 目标：把现有 25 篇文档稿拆成「一条 = 一个原子问题 / 一件事」的条目，供 `docs.hgu.life` 人读与 AI/App 调用。
> 规范真源：`schema/entry.schema.json` + `scripts/validate-entries.mjs`；模板 `schema/entry-template.md`。
> 当前状态：规范、校验、导出脚本已就绪；P1 落 19 条 `draft`；2026-12-24 从社区知识库清洗迁入 79 条（见 `migration/kb-import-2026-12-24.md`），现共 87 条 `draft`，全部待人工复核。

## 1. 规则

- 文件名与 `id` 一致：`content/<category>/<id>.md`；`id` 一旦发布不改，改标题不改 id。
- 正文不要写 `#` 一级标题，标题由 `title` 生成；第一个二级小节必须是 `## 结论`。
- 小节要求：
  - `faq` / `guide`：`## 结论` + `## 怎么办`（说明类可用 `## 说明`）+ `## 依据`，可加 `## 去哪 / 什么时候`、`## 注意`。
  - `notice`：`## 结论` + `## 依据` + 必填 `expires_at`（涉及 deadline 时）。
  - `essay`：仅保留极少量长文（目前只有《致新生的你》候选），不混进主检索。
- 状态流转：`draft`（`status: draft` + `draft: true`，可进仓库、不渲染到生产站、不进对外导出）→ `reviewed`（填 `verified_by`、`dept`，删掉 `draft: true`，进入人读站与 llms.txt / entries.json / 每条 `.md`）→ `deprecated`（加回 `draft: true`，保留 id 不删文件，导出自动跳过）。
- 时效事实（价格、时间、政策、驿站安排）必须填 `expires_at` 并在 `## 依据` 写明出处。
- 试点条目里 `2026-12-24` 只是录入日期，复核时要改成实际核验日期。

## 2. 拆分清单

状态：`试点` 已落文件 / `可拆` 源稿有内容可直接改写 / `待补` 旧稿为空需重新采集 / `合并` 旧稿空页并入其他条目 / `非条目` 站点页面不迁。

### 关于（about）与《致新生的你》

| id | 标题 | 来源 | 状态 |
|---|---|---|---|
| `school-overview` | 学校概况与校训 | `campus/intro.md` 概况 + 校训 | 可拆 |
| `school-history` | 学校历史沿革 | `campus/intro.md` 时间线 | 可拆 |
| `advise` | 致新生的你（长文，`essay`） | `begin/advise.md` | 可拆（候选保留，整篇重排） |
| `information-gap` | 大学里的信息差 | `begin/advise.md` §信息差 | 可拆 |
| `continuous-learning` | 持续性学习 | `begin/advise.md` §持续学习 | 可拆 |
| `social-relationships` | 人情社会与有效社交 | `begin/advise.md` §社交组成的人情社会 | 可拆 |
| `computer-basics` | 大学必备的电脑与工具基础 | `begin/advise.md` §CS 必备知识 | 可拆（删去与条目无关的吐槽） |

`begin/index.md`「关于本书」、根 `index.md` 为站点页面，不建条目。

### 入学（entrance）

| id | 标题 | 来源 | 状态 |
|---|---|---|---|
| `preparation-documents` | 入学要带哪些证件 | `entrance/preparation.md` §必备证件 | 可拆 |
| `preparation-skills` | 入学前要练好的独立生活与反诈能力 | `entrance/preparation.md` §必要能力 | 可拆 |
| `preparation-daily-supplies` | 宿舍生活用品清单 | `entrance/preparation.md` 洗护用品 + 宿舍相关用品 | 可拆 |
| `preparation-bedding` | 床上用品怎么准备（宿舍床 1.9m×0.9m） | `entrance/preparation.md` §床上用品 | 可拆 |
| `preparation-military-gear` | 军训用品清单 | `entrance/preparation.md` §军训用品 | 可拆 |
| `preparation-electronics` | 电脑与电子产品准备 | `entrance/preparation.md` §电子产品相关 | 可拆 |
| `arrive-by-train` | 坐火车 / 高铁到石家庄 | `entrance/registration.md` §火车 / 高铁 | 可拆 |
| `arrive-by-plane` | 坐飞机到石家庄 | `entrance/registration.md` §飞机 | 可拆 |
| `registration-taxi` | 从车站打车到学校 | `entrance/registration.md` §打车 | 可拆 |
| `registration-public-transit` | 坐公共交通到学校 | `entrance/registration.md` §公共交通 | 可拆 |
| `campus-map` | 校园地图与在线地图 | `entrance/maphgu.md` | 可拆（链接改到 map.hgu.life） |
| `campus-sim-card` | 校园流量卡 / 校园卡要不要办 | `entrance/calling_card.md` 除校园网外全文 | 可拆（价格加 `expires_at`） |
| `campus-network` | 校园网怎么用 | `entrance/calling_card.md` §校园网 | 可拆 |
| `military-training` | 军训怎么安排 | `entrance/military_training.md`（空） | 待补 |
| `anti-fraud-principles` | 防诈骗三条底线 | `entrance/anti_fraud.md` 开头 warning | 可拆 |
| `anti-fraud-common-scams` | 常见骗局：门口推销、进群邀请、假邮件 | `entrance/anti_fraud.md` §常见骗局 | 可拆 |
| `anti-fraud-other-scams` | 其他高发骗局（刷单 / 租卡 / 杀猪盘等） | `entrance/anti_fraud.md` §其他形式 | 可拆 |

### 校园（campus）

| id | 标题 | 来源 | 状态 |
|---|---|---|---|
| `canteens` | 食堂与窗口 | `campus/canteen.md`（空） | 待补；后续对接食堂窗口公共数据 |
| `academic-buildings` | 教学楼与教室分布 | `campus/academic_building.md`（空） | 待补 |
| `1953-block` | 1953 街区 | `campus/1953block.md`（空） | 待补 |
| `gym-playground` | 体育馆与操场 | `campus/gym.md`（空） | 待补 |
| `library` | 图书馆 | `campus/library.md`（空） | 待补 |
| `other-buildings` | 其他建筑 | `campus/other_building.md`（空） | 待补 |
| `campus-animals` | 校园小动物 | `campus/animals.md`（空） | 待补（低优先级） |

`campus/dormitory.md` 为空页，不单独建条：宿舍居住信息归入 `life` 下 6 条宿舍条目，楼宇信息待补后并入 `other-buildings` 或另立。

### 生活（life）

| id | 标题 | 来源 | 状态 |
|---|---|---|---|
| `living-cost` | 每月生活费大概多少 | `life/alimony.md` | 可拆 |
| `app-campus-platforms` | 校园综合平台：企业微信 / 智慧河地大 / 几何地图 | `life/app.md` §综合信息与管理平台 | 可拆（旧网址改 `map.hgu.life`） |
| `app-learning-platforms` | 课程学习平台一览 | `life/app.md` §课程学习与教学平台 | 可拆 |
| `app-daily-services` | 生活与出行小程序 | `life/app.md` §生活与健康服务 | 可拆 |
| `courier-address` | 学校快递地址怎么填 | `life/couriers.md` §地址 + 邮编 | **试点** |
| `courier-stations` | 校内驿站位置与对应快递 | `life/couriers.md` §代收点位置 | 可拆 |
| `courier-pickup` | 取件码格式与取件流程 | `life/couriers.md` §取件流程 + 身份码 | 可拆 |
| `courier-problems` | 快递丢了 / 拿错别人的怎么办 | `life/couriers.md` §丢失 + §拿错 | 可拆 |
| `courier-sending` | 怎么寄快递 | `life/couriers.md` §寄快递 | 可拆（内容仅一句，补齐流程后再 reviewed） |
| `dorm-room-layout` | 宿舍几人间、床多大 | `life/dormitory.md` §人数 + §床位尺寸 | 可拆 |
| `dorm-electricity` | 宿舍用电和电费怎么算 | `life/dormitory.md` §用电 | **试点** |
| `dorm-air-conditioning` | 空调怎么收费 | `life/dormitory.md` §空调 | 可拆 |
| `dorm-access-control` | 门禁与查寝 | `life/dormitory.md` §门禁 + §查寝 | 可拆 |
| `dorm-bathroom-laundry` | 卫生间、浴室与洗衣机 | `life/dormitory.md` 卫生间 & 浴室 + 洗衣机 | 可拆 |
| `dorm-hot-water` | 热水与直饮水怎么用 | `life/dormitory.md` 热水 & 直饮水 + 取水教程 | 可拆（旧稿计费段缺失，待补） |
| `morning-exercise-evening-study` | 早操和晚自习怎么安排 | `life/exercise.md` | 可拆 |
| `campus-transport` | 校内交通 | `life/transport.md`（仅标题） | 待补 |
| `medical-insurance` | 大学生医保 | `life/medical_insurance.md`（空） | 待补 |
| `public-transport` | 校外公共交通 | `life/public_transportation.md`（空） | 待补 |

### 学习（study）与政策（policy）

目前无独立源稿：`study` 仅从《致新生的你》拆出的 4 条；`policy` 暂无可迁移内容，等工单池/新采集再建。注意原 `life/medical_insurance` 归生活更合适，医保政策细节多时再拆。

## 3. 迁移时必须顺手修正的旧内容

- 旧站链接 `https://huh.creepermcr.top/maphgu/` 全部改为 `https://map.hgu.life/`。
- 旧稿「2026 年 3 月」价格、套餐、驿站安排、门禁熄灯时间等均为易过期信息：迁入时统一补 `expires_at`，并在 `## 依据` 写清来源。
- 「新校区 2025 年整体搬迁」「博物馆新馆 2026.01」等时间线表述需对照学校官网复核后再 `reviewed`。
- 旧稿中带 `~~删除线~~`、废话、玩梗的句子在条目里删掉，只留事实与必要提醒。
- `begin/advise.md` 最后 60 行是 VitePress 组件示例（“这是一个二级标题”等），直接丢弃。

## 4. P1 录入顺序建议

1. 入学（entrance）17 条：新生最常用、旧稿最完整。
2. 生活（life）19 条 + 校园概况（about）2 条。
3. 校园空页待补的 7 条 + policy 新条目。
4. 最后处理 `advise` 长文与 4 条拆出的 essay。

## 5. 命令

```bash
node scripts/validate-entries.mjs                 # 校验 content/
node scripts/export-ai.mjs --out dist-ai          # 只导出 reviewed（对外）
node scripts/export-ai.mjs --out dist-ai --include-drafts   # 含 draft，本地预览
```
