# 河地大知识库

maphgu-knowledgebase

河北地质大学校园知识条目库：每条 = 一个原子问题或一件事，人读顺手，AI 与 App 可直接调用。

使用 VitePress（原新生手册主题）构建，导出 `llms.txt`、每条 `.md` 与 `api/entries.json`。

## 安装依赖并运行

确保已安装 [Node.js](https://nodejs.org/) 和 [pnpm](https://pnpm.io/)。

```sh
# 进入目录
cd maphgu-knowledgebase/

# 安装依赖
pnpm install

# 启动开发服务器（默认 http://localhost:5173，草稿条目在 dev 下可见）
pnpm run dev

# 校验 content/ 下的条目
pnpm run validate

# 生产构建：产物在 .vitepress/dist/，不渲染 draft 条目，AI 文件只导出 reviewed
pnpm run build

# 本地预览构建产物
pnpm run preview

# 含草稿的 AI 文件导出（仅本地检查用）
pnpm run build:preview
```

## 目录

- `content/`：条目 Markdown，唯一真源（`index.md` 为首页，不参与条目校验）
- `.vitepress/`：VitePress 配置与原主题样式（`theme/styles/`）
- `schema/`：条目规范与模板
- `scripts/`：校验与 AI 文件导出
- `migration/`：迁移报告与拆分清单
- `official/`：官方通知/制度原文归档（不参与站点构建）
- `public/`：站点静态资源（head.png 等）

## LICENSE

[![CC BY-SA 4.0][cc-by-sa-shield]][cc-by-sa]

This work is licensed under a [Creative Commons Attribution-ShareAlike 4.0
International License][cc-by-sa].

[![CC BY-SA 4.0][cc-by-sa-image]][cc-by-sa]

[cc-by-sa]: http://creativecommons.org/licenses/by-sa/4.0/
[cc-by-sa-image]: https://licensebuttons.net/l/by-sa/4.0/88x31.png
[cc-by-sa-shield]: https://img.shields.io/badge/License-CC%20BY--SA%204.0-lightgrey.svg
