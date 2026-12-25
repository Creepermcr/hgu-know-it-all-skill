# 河地大万事通（HGU Know-It-All Skill）

河北地质大学校园知识库：每条 = 一个原子问题或一件事，带结论、步骤与来源依据。仓库同时提供一份给 AI 用的单文件 Skill（`hgu-know-it-all.md`）和一份单页宣传站（`docs.hgu.life`）。

- 站点：<https://docs.hgu.life>
- Skill 下载：<https://docs.hgu.life/hgu-know-it-all.md>
- AI 目录：<https://docs.hgu.life/llms.txt> · <https://docs.hgu.life/api/entries.json>

非官方项目，内容由学生整理与复核；内容采用 CC BY-SA 4.0 许可。

## 构建

确保已安装 [Node.js](https://nodejs.org/) 和 [pnpm](https://pnpm.io/)。整个站点与导出不依赖任何运行时框架，只用 Node 脚本生成。

```sh
pnpm install

# 校验 content/ 下的条目
pnpm run validate

# 生成站点与全部 AI 入口，产物在 dist/
pnpm run build
```

`pnpm run build` 依次执行：

1. `scripts/export-ai.mjs`：只导出 `status: reviewed` 条目 → `dist/<category>/<id>.md`、`dist/llms.txt`、`dist/llms-full.txt`、`dist/api/entries.json`
2. `scripts/build-skill.mjs`：从条目生成单文件 Skill → `dist/hgu-know-it-all.md`
3. `scripts/build-site.mjs`：生成单页宣传页与统计看板 → `dist/index.html`，并复制 `public/` 静态资源

`pnpm run build:preview` 会把 draft 条目也导进 `.md` 与 `entries.json`（仅本地检查用，Skill 和看板仍只统计 reviewed）。

## 目录

- `content/`：条目 Markdown，唯一真源
- `schema/`：条目规范与模板
- `scripts/`：校验、AI 导出、Skill 生成、单页站点生成
- `migration/`：迁移报告与拆分清单
- `official/`：官方通知/制度原文归档（不参与构建）
- `public/`：站点静态资源（favicon 等）
- `begin/`、`campus/`、`entrance/`、`life/`、`index.md`：旧 VitePress 版底稿，已不再构建，待清理

## 条目规范

frontmatter 必填：`id`、`title`、`summary`、`kind`、`category`、`tags`、`audience`、`updated_at`、`status`；`reviewed` 还需 `dept`、`verified_by` 和正文 `## 依据`。`draft` 条目必须带 `draft: true`，不会进入线上产物。

## LICENSE

[![CC BY-SA 4.0][cc-by-sa-shield]][cc-by-sa]

This work is licensed under a [Creative Commons Attribution-ShareAlike 4.0
International License][cc-by-sa].

[![CC BY-SA 4.0][cc-by-sa-image]][cc-by-sa]

[cc-by-sa]: http://creativecommons.org/licenses/by-sa/4.0/
[cc-by-sa-image]: https://licensebuttons.net/l/by-sa/4.0/88x31.png
[cc-by-sa-shield]: https://img.shields.io/badge/License-CC%20BY--SA%204.0-lightgrey.svg
