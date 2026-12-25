<p align="center"><img src="public/icon.png" alt="河地大万事通" width="150"></p>

# 河地大万事通 · HGU Know-It-All Skill

把河北地质大学校园里的 110 条校务与生活知识，打包成**一份 Markdown Skill**。下载后丢给任何问答 AI，它就知道怎么查：先查库，再回答；官方来源给官方链接，学生经验如实说明非官方；查不到就直说，不编造。

> 非官方项目，内容由学生整理与复核，不是学校官方发布。正式手续与政策以学校最新通知为准。

## 下载

- Skill 文件（推荐）：<https://docs.hgu.life/hgu-know-it-all.md>
- 介绍页与数据看板：<https://docs.hgu.life>
- AI 目录：<https://docs.hgu.life/llms.txt> · <https://docs.hgu.life/api/entries.json>

文件约 40 KB，包含查询规则、回答格式、来源判定和 110 条内嵌索引，每次更新自动重新生成。

## 怎么用

1. 下载 `hgu-know-it-all.md`。
2. 交给你的 AI：上传文件、直接粘贴全文，或放进支持 Agent Skills 的客户端（Claude / ChatGPT / Cursor / Codex 等）。
3. 先发一句开场白，再问问题：

```text
请先阅读我给你的《河地大万事通》Skill 文件（hgu-know-it-all.md），严格按里面的规则查询和回答；回答时不要给知识库链接，只给官方来源或注明非官方来源。我的问题是：…
```

能联网的 AI 会自己去知识库抓对应条目；不能联网的 AI 用内嵌索引兜底，并请你把条目原文贴进来。

## 能问什么

- 迎新系统什么时候开、怎么填？入学要带哪些证件？
- 宿舍限电多少瓦、怎么交电费、能住几人？
- 校医院能洗牙吗？医保怎么报？
- 转专业、保研、奖学金各要什么条件？
- 快递驿站在哪、怎么查取件码？
- 校园网怎么连、一卡通丢了怎么补？

覆盖 6 个分类：入学、学习、校园、生活、政策、关于。

## 它会怎么答

- 先给结论，再给步骤和注意事项，最后交代来源。
- 依据来自学校官网 / 官方通知 / 操作指南的，直接给官方链接或官方文件信息。
- 属性为同学经验整理的，明确标注「非官方口径」，不包装成学校规定。
- 查不到就写「知识库未收录」，不编造电话、价格、时间、地点。
- 成绩、课表、取件码、证件号等个人数据一律不查。
- 回答里不出现知识库链接，来源只给官方来源或来源说明。

## 参与纠错

发现条目过时、有错或想补充，直接来 [Issues](https://github.com/Creepermcr/hgu-know-it-all-skill/issues) 提。

## LICENSE

[![CC BY-SA 4.0][cc-by-sa-shield]][cc-by-sa]

内容采用 [CC BY-SA 4.0](http://creativecommons.org/licenses/by-sa/4.0/) 许可。

[cc-by-sa-shield]: https://img.shields.io/badge/License-CC%20BY--SA%204.0-lightgrey.svg
[cc-by-sa]: http://creativecommons.org/licenses/by-sa/4.0/
