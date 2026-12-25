// 生成 docs.hgu.life 单页宣传页（含知识库数据统计看板）
// 输入依赖：dist/api/entries.json（由 scripts/export-ai.mjs 生成）；同时把 public/ 静态资源复制到产物目录。
// 用法：node scripts/build-site.mjs [--out dist]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function argValue(name, fallback) {
  const i = process.argv.indexOf(name);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const outDir = path.resolve(repoRoot, argValue('--out', 'dist'));
const entriesPath = path.join(outDir, 'api', 'entries.json');
if (!fs.existsSync(entriesPath)) {
  console.error('[site] 找不到 dist/api/entries.json，先跑 scripts/export-ai.mjs');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(entriesPath, 'utf8'));
const entries = manifest.entries || [];

const CATS = [
  ['entrance', '入学', '报到、迎新系统、军训、材料、防诈骗'],
  ['study', '学习', '选课、成绩、转专业、保研、考试纪律'],
  ['campus', '校园', '图书馆、场馆、社团、地图、部门电话'],
  ['life', '生活', '宿舍、食堂、水电、校园网、快递、校医院'],
  ['policy', '政策', '学籍、奖助学金、学费、请假与处分'],
  ['about', '关于', '知识库说明、官方文档归档'],
];
const catLabel = Object.fromEntries(CATS.map(([k, v]) => [k, v]));

const sourceType = (e) => {
  const u = String(e.source_url || '');
  if (!u) return 'student';
  if (/^https?:\/\/([a-z0-9.-]*\.)?hgu\.edu\.cn/i.test(u)) return 'official';
  if (/^https?:\/\/([a-z0-9.-]*\.)?mp\.weixin\.qq\.com/i.test(u)) return 'wechat';
  return 'other';
};
const byCat = CATS.map(([k]) => entries.filter((e) => e.category === k).length);
const srcCounts = { official: 0, wechat: 0, student: 0, other: 0 };
for (const e of entries) srcCounts[sourceType(e)]++;

const depts = new Set();
for (const e of entries) {
  for (const part of String(e.dept || '').split(/\s*\/\s*|、|，|,/)) {
    const d = part.trim();
    if (!d) continue;
    if (/非官方|学生经验|学生维护/.test(d)) continue;
    if (['校外', '河北地质大学'].includes(d)) continue;
    depts.add(d);
  }
}
const dates = entries.map((e) => e.updated_at).filter(Boolean).sort();
const latestDate = dates[dates.length - 1] || '';
const recent = [...entries]
  .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)) || a.title.localeCompare(b.title, 'zh-CN'))
  .slice(0, 6);
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// ---------- 页面片段 ----------
const catTiles = CATS.map(([key, label], index) => {
  const count = byCat[index];
  return `<button class="category-tile" type="button" data-category="${key}" aria-label="浏览${label}分类，${count}条">
    <span class="category-label">${label}<span class="category-arrow" aria-hidden="true">↗</span></span>
    <span class="category-count">${String(count).padStart(2, '0')} 条</span>
  </button>`;
}).join('\n');

const entryIndexJson = JSON.stringify(entries.map((entry) => ({
  id: entry.id,
  title: entry.title,
  summary: entry.summary,
  category: entry.category,
  tags: entry.tags || [],
  path: entry.path || `/${entry.category}/${entry.id}.md`,
  updated_at: entry.updated_at,
})))
  .replace(/</g, '\\u003c')
  .replace(/\u2028/g, '\\u2028')
  .replace(/\u2029/g, '\\u2029');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f8f7f3">
<title>河地大万事通 · 河北地质大学校园知识库</title>
<meta name="description" content="河北地质大学校园知识库：${entries.length} 条已复核的学习、校园和生活指南，支持直接搜索并查看条目原文。">
<link rel="icon" href="/favicon.ico">
<link rel="alternate" type="text/markdown" href="/hgu-know-it-all.md" title="河地大万事通 Skill">
<link rel="alternate" type="text/plain" href="/llms.txt" title="知识库目录">
<style>
:root {
  color-scheme: light;
  --canvas: #f1f6f4;
  --paper: rgba(255, 255, 255, .72);
  --paper-solid: #fbfdfb;
  --ink: #263437;
  --muted: #72817f;
  --line: #dce7e3;
  --accent: #5f7e76;
  --accent-dark: #46675f;
  --accent-soft: #e4efeb;
  --blue-soft: #e1edf1;
  --green-soft: #e4eee5;
  --yellow-soft: #f1eedf;
  --width: 940px;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 78px; }
body { position: relative; overflow-x: hidden; margin: 0; background: var(--canvas); color: var(--ink); font: 15px/1.65 var(--sans); -webkit-font-smoothing: antialiased; }
button, input { font: inherit; }
a { color: inherit; text-decoration: none; }
button:focus-visible, a:focus-visible, input:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
.wrap { width: min(var(--width), calc(100% - 42px)); margin-inline: auto; }
.ambient { position: fixed; z-index: -1; width: 250px; height: 250px; border-radius: 50%; filter: blur(48px); opacity: .48; pointer-events: none; }
.ambient-blue { top: 70px; right: -80px; background: var(--blue-soft); }
.ambient-green { top: 360px; left: -110px; width: 220px; height: 220px; background: var(--green-soft); }
.top { position: sticky; z-index: 5; top: 0; border-bottom: 1px solid color-mix(in srgb, var(--line) 82%, transparent); background: color-mix(in srgb, var(--canvas) 82%, transparent); backdrop-filter: blur(16px); }
.top-in { display: flex; height: 64px; align-items: center; justify-content: space-between; }
.brand { display: inline-flex; align-items: center; gap: 9px; font-size: 14px; font-weight: 650; letter-spacing: -.035em; }
.brand-mark { display: grid; width: 29px; height: 29px; place-items: center; border: 1px solid #ccdcd6; border-radius: 10px; color: var(--accent-dark); background: rgba(255,255,255,.45); font-family: Georgia, serif; font-size: 15px; }
.navlinks { display: flex; align-items: center; gap: 14px; color: var(--muted); font-size: 12px; }
.navlinks a { transition: color 160ms ease, transform 160ms ease; }
.navlinks a:hover { color: var(--ink); }
.nav-cta { padding: 7px 12px; border: 1px solid #cbded7; border-radius: 999px; color: var(--accent-dark) !important; background: rgba(255,255,255,.5); }
.nav-cta:hover { transform: translateY(-1px); background: var(--paper-solid); }
.hero { position: relative; padding: 66px 0 40px; text-align: center; }
.hero-inner { display: flex; max-width: 620px; flex-direction: column; align-items: center; margin-inline: auto; }
.hero-symbol { display: grid; width: 62px; height: 62px; place-items: center; border: 1px solid #cbded7; border-radius: 21px; color: var(--accent-dark); background: rgba(255,255,255,.48); box-shadow: 0 12px 32px rgba(91, 119, 110, .09); font-family: Georgia, serif; font-size: 28px; }
.hero-kicker { margin: 17px 0 0; color: var(--muted); font-size: 12px; letter-spacing: .08em; }
h1 { margin: 10px 0 12px; font-size: clamp(42px, 7vw, 64px); font-weight: 650; letter-spacing: -.09em; line-height: 1.12; }
.hero-subtitle { margin: 0; color: var(--muted); font-size: 16px; }
.hero-tags { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 18px; }
.hero-tag { padding: 5px 11px; border: 1px solid var(--line); border-radius: 999px; color: #647572; background: rgba(255,255,255,.48); font-size: 11px; }
.hero-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 16px; margin-top: 24px; }
.download-link { display: inline-flex; min-height: 39px; align-items: center; gap: 7px; padding: 0 16px; border: 1px solid var(--accent); border-radius: 999px; color: white; background: var(--accent); font-size: 12px; font-weight: 600; transition: background 170ms ease, border-color 170ms ease, transform 170ms ease; }
.download-link:hover { transform: translateY(-1px); border-color: var(--accent-dark); background: var(--accent-dark); }
.text-link { display: inline-flex; align-items: center; gap: 5px; color: var(--muted); font-size: 12px; transition: color 160ms ease; }
.text-link:hover { color: var(--ink); }
.lookup-section { padding: 0 0 44px; }
.lookup-card { max-width: 720px; margin-inline: auto; padding: 14px; border: 1px solid var(--line); border-radius: 22px; background: var(--paper); box-shadow: 0 18px 50px rgba(73, 101, 94, .07); backdrop-filter: blur(16px); }
.search-box { display: flex; min-height: 54px; align-items: center; gap: 11px; padding: 0 15px; border: 1px solid #d4e2dd; border-radius: 15px; background: rgba(255,255,255,.75); transition: border-color 150ms ease, box-shadow 150ms ease; }
.search-box:focus-within { border-color: #9bb9ad; box-shadow: 0 0 0 4px rgb(95 126 118 / 9%); }
.search-icon { flex: 0 0 auto; color: var(--accent); }
.search-box input { width: 100%; min-width: 0; padding: 10px 0; border: 0; outline: 0; color: var(--ink); background: transparent; font-size: 14px; }
.search-box input::placeholder { color: #a3b0ad; }
.key-hint { padding: 2px 6px; border: 1px solid var(--line); border-radius: 6px; color: #9aa9a5; font: 10px var(--mono); }
.filters { display: flex; flex-wrap: wrap; gap: 7px; margin: 12px 2px 4px; }
.filter-chip { min-height: 28px; padding: 3px 10px; border: 1px solid transparent; border-radius: 999px; color: var(--muted); background: transparent; cursor: pointer; font-size: 11px; transition: background 150ms ease, color 150ms ease, border-color 150ms ease; }
.filter-chip:hover { border-color: var(--line); color: var(--ink); }
.filter-chip[aria-pressed="true"] { color: var(--accent-dark); background: var(--accent-soft); }
.result-label { min-height: 21px; margin: 10px 4px 3px; color: var(--muted); font-size: 10.5px; }
.results { display: grid; gap: 1px; }
.result-item { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; align-items: center; padding: 11px 9px; border-top: 1px solid #e9f0ed; border-radius: 9px; transition: background 150ms ease, transform 150ms ease; }
.result-item:hover { background: rgba(246, 250, 248, .9); transform: translateX(2px); }
.result-title { grid-column: 1; font-size: 13px; font-weight: 560; line-height: 1.45; }
.result-summary { grid-column: 1; display: -webkit-box; overflow: hidden; color: var(--muted); font-size: 10.5px; line-height: 1.55; -webkit-box-orient: vertical; -webkit-line-clamp: 1; }
.result-meta { grid-column: 2; grid-row: 1 / span 2; color: #8b9a96; font-size: 10px; white-space: nowrap; }
.empty-results { padding: 20px 10px; color: var(--muted); text-align: center; font-size: 12px; }
.library-section { padding: 43px 0 56px; border-top: 1px solid var(--line); }
.section-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 20px; margin-bottom: 17px; }
.section-title { margin: 0; font-size: 22px; font-weight: 620; letter-spacing: -.06em; }
.section-action { color: var(--muted); font-size: 11px; transition: color 160ms ease; }
.section-action:hover { color: var(--ink); }
.category-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.category-tile { display: flex; min-height: 82px; flex-direction: column; align-items: flex-start; justify-content: space-between; padding: 14px 15px; border: 1px solid var(--line); border-radius: 16px; color: var(--ink); background: rgba(255,255,255,.45); text-align: left; cursor: pointer; transition: background 170ms ease, border-color 170ms ease, transform 170ms ease; }
.category-tile:hover { border-color: #c5dad2; background: rgba(255,255,255,.8); transform: translateY(-2px); }
.category-label { display: flex; width: 100%; align-items: center; justify-content: space-between; font-size: 14px; font-weight: 570; }
.category-arrow { color: #9baaa6; font-size: 12px; transition: color 160ms ease, transform 160ms ease; }
.category-tile:hover .category-arrow { transform: translate(2px, -2px); color: var(--accent-dark); }
.category-count { color: var(--muted); font: 11px var(--mono); }
.recent-block { max-width: 720px; margin: 33px auto 0; }
.recent { display: grid; margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
.recent-item { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 12px; align-items: center; padding: 12px 2px; border-bottom: 1px solid #e5eeea; transition: color 160ms ease, padding 160ms ease; }
.recent-item:hover { padding-inline: 6px; color: var(--accent-dark); }
.recent-name { overflow: hidden; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.recent-info { color: #8b9a96; font-size: 10px; white-space: nowrap; }
.ai-strip { padding: 0 0 54px; }
.ai-card { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 19px 21px; border: 1px solid var(--line); border-radius: 18px; background: rgba(255,255,255,.47); }
.ai-kicker { display: block; margin-bottom: 3px; color: var(--accent); font: 10px var(--mono); letter-spacing: .12em; }
.ai-title { margin: 0; font-size: 16px; font-weight: 590; letter-spacing: -.035em; }
.ai-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 10px; }
.ai-actions .download-link { min-height: 34px; padding-inline: 13px; }
.copy-button { min-height: 34px; padding: 0 12px; border: 1px solid #cbded7; border-radius: 999px; color: var(--accent-dark); background: rgba(255,255,255,.55); cursor: pointer; font-size: 11px; transition: background 150ms ease, border-color 150ms ease; }
.copy-button:hover { border-color: #abc8bc; background: var(--paper-solid); }
.copy-button.copy-ok { border-color: #a9c7b9; color: var(--accent-dark); }
.footer { padding: 17px 0 22px; border-top: 1px solid var(--line); color: var(--muted); font-size: 10.5px; }
.foot-in { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 18px; }
.foot-links { display: flex; flex-wrap: wrap; gap: 15px; }
.foot-links a { transition: color 160ms ease; }
.foot-links a:hover { color: var(--ink); }
@media (max-width: 760px) {
  .wrap { width: calc(100% - 32px); }
  .hero { padding: 49px 0 32px; }
  .lookup-card { border-radius: 18px; }
  .library-section { padding-top: 37px; }
  .category-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ai-card { align-items: flex-start; flex-direction: column; }
  .ai-actions { justify-content: flex-start; }
}
@media (max-width: 460px) {
  .top-in { height: 58px; }
  .navlinks a[href="#lookup"] { display: none; }
  .brand { font-size: 13px; }
  .hero { padding-top: 40px; }
  h1 { font-size: 45px; }
  .hero-subtitle { font-size: 15px; }
  .hero-actions { gap: 13px; }
  .search-box { min-height: 50px; }
  .key-hint { display: none; }
  .result-item { grid-template-columns: minmax(0, 1fr); gap: 3px; }
  .result-meta { grid-column: 1; grid-row: auto; }
  .recent-item { grid-template-columns: minmax(0,1fr); gap: 2px; }
  .category-tile { min-height: 76px; padding: 13px; }
  .ai-actions { width: 100%; }
  .ai-actions .download-link, .copy-button { flex: 1; justify-content: center; }
  .foot-in { display: grid; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; }
}</style>
</head>
<body>
<div class="ambient ambient-blue" aria-hidden="true"></div>
<div class="ambient ambient-green" aria-hidden="true"></div>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="#top" aria-label="河地大万事通，返回首页"><span class="brand-mark" aria-hidden="true">山</span><span>河地大万事通</span></a>
    <nav class="navlinks" aria-label="页面导航">
      <a href="#lookup">查找</a>
      <a class="nav-cta" href="/hgu-know-it-all.md" download>下载 Skill</a>
    </nav>
  </div>
</header>
<main id="top">
  <section class="hero">
    <div class="wrap hero-inner">
      <div class="hero-symbol" aria-hidden="true">山</div>
      <p class="hero-kicker">河北地质大学</p>
      <h1>河地大万事通</h1>
      <p class="hero-subtitle">校园信息，随时可查。</p>
      <div class="hero-tags" aria-label="知识库信息"><span class="hero-tag">${entries.length} 条内容</span><span class="hero-tag">支持 AI Skill</span></div>
      <div class="hero-actions">
        <a class="download-link" href="/hgu-know-it-all.md" download><span aria-hidden="true">↓</span> 下载 Skill</a>
        <a class="text-link" href="#lookup">开始查找 <span aria-hidden="true">↘</span></a>
      </div>
    </div>
  </section>
  <section class="lookup-section" id="lookup">
    <div class="wrap">
      <div class="lookup-card" aria-label="搜索校园知识库">
        <label class="search-box" for="entry-search"><svg class="search-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" stroke-width="1.6"/><path d="m16 16 4.1 4.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><input id="entry-search" type="search" maxlength="120" placeholder="搜索宿舍、选课、校园网……" autocomplete="off" aria-controls="search-results" aria-label="搜索校园知识库条目"><span class="key-hint" aria-hidden="true">⌕</span></label>
        <div class="filters" role="group" aria-label="筛选知识库分类"><button class="filter-chip" type="button" data-filter="all" aria-pressed="true">全部</button>${CATS.map(([key, label]) => `<button class="filter-chip" type="button" data-filter="${key}" aria-pressed="false">${label}</button>`).join('')}</div>
        <p class="result-label" id="result-count" aria-live="polite">最近更新</p>
        <div class="results" id="search-results" role="list"></div>
      </div>
    </div>
  </section>
  <section class="library-section" id="library">
    <div class="wrap">
      <div class="section-heading"><h2 class="section-title">浏览分类</h2><a class="section-action" href="/llms.txt">查看完整目录 ↗</a></div>
      <div class="category-grid">${catTiles}</div>
      <div class="recent-block">
        <div class="section-heading"><h2 class="section-title">最近更新</h2><span class="section-action">${esc(latestDate)}</span></div>
        <ul class="recent">${recent.map((entry) => `<li><a class="recent-item" href="/${esc(entry.category)}/${esc(entry.id)}.md"><span class="recent-name">${esc(entry.title)}</span><span class="recent-info">${esc(catLabel[entry.category] || entry.category)} · ${esc(entry.updated_at)}</span></a></li>`).join('')}</ul>
      </div>
    </div>
  </section>
  <section class="ai-strip" id="use">
    <div class="wrap">
      <div class="ai-card">
        <div><span class="ai-kicker">AI</span><h2 class="ai-title">把知识库交给 AI</h2></div>
        <div class="ai-actions"><a class="download-link" href="/hgu-know-it-all.md" download>下载 Skill</a><button class="copy-button" type="button" data-copy="请先阅读我给你的《河地大万事通》Skill 文件（hgu-know-it-all.md），严格按里面的规则查询和回答；回答时不要给知识库链接，只给官方来源或注明非官方来源。我的问题是：">复制开场白</button></div>
      </div>
    </div>
  </section>
</main>
<footer class="footer"><div class="wrap foot-in"><span>河地大万事通 · 非官方</span><div class="foot-links"><a href="/llms.txt">知识目录</a><a href="/api/entries.json">JSON</a><a href="https://github.com/Creepermcr/hgu-know-it-all-skill" target="_blank" rel="noopener noreferrer">GitHub ↗</a></div></div></footer>
<script type="application/json" id="entry-index">${entryIndexJson}</script>
<script>
(() => {
  'use strict';
  const indexElement = document.getElementById('entry-index');
  const searchInput = document.getElementById('entry-search');
  const resultList = document.getElementById('search-results');
  const resultCount = document.getElementById('result-count');
  const filterButtons = Array.from(document.querySelectorAll('[data-filter]'));
  const entries = indexElement ? JSON.parse(indexElement.textContent) : [];
  const categoryLabels = ${JSON.stringify(Object.fromEntries(CATS.map(([key, label]) => [key, label])))};
  let selectedCategory = 'all';
  const normalize = (value) => String(value || '').toLocaleLowerCase('zh-CN').replace(/[\\s\\p{P}\\p{S}]/gu, '');

  function renderResults() {
    const query = normalize(searchInput.value.trim());
    const matching = entries.filter((entry) => {
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) return false;
      if (!query) return true;
      return normalize([entry.title, entry.summary, ...(entry.tags || [])].join(' ')).includes(query);
    });
    const display = query ? matching.slice(0, 6) : matching.slice(0, 4);
    resultList.replaceChildren();
    resultCount.textContent = query
      ? (matching.length ? matching.length + ' 条结果' : '没有结果')
      : selectedCategory === 'all' ? '最近更新' : (categoryLabels[selectedCategory] || '校园') + ' · ' + matching.length + ' 条';

    if (!display.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-results';
      empty.textContent = '没有找到内容';
      resultList.append(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const entry of display) {
      const link = document.createElement('a');
      link.className = 'result-item';
      link.href = entry.path;
      link.setAttribute('role', 'listitem');
      const title = document.createElement('span');
      title.className = 'result-title';
      title.textContent = entry.title;
      const summary = document.createElement('span');
      summary.className = 'result-summary';
      summary.textContent = String(entry.summary || '').replace(/\\s+/g, ' ').slice(0, 145);
      const meta = document.createElement('span');
      meta.className = 'result-meta';
      meta.textContent = categoryLabels[entry.category] || entry.category;
      link.append(title, summary, meta);
      fragment.append(link);
    }
    resultList.append(fragment);
  }

  searchInput.addEventListener('input', renderResults);
  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      selectedCategory = button.dataset.filter;
      for (const chip of filterButtons) chip.setAttribute('aria-pressed', String(chip === button));
      renderResults();
    });
  }
  for (const button of document.querySelectorAll('.category-tile')) {
    button.addEventListener('click', () => {
      const categoryButton = filterButtons.find((chip) => chip.dataset.filter === button.dataset.category);
      if (!categoryButton) return;
      selectedCategory = button.dataset.category;
      for (const chip of filterButtons) chip.setAttribute('aria-pressed', String(chip === categoryButton));
      searchInput.value = '';
      renderResults();
      document.getElementById('lookup').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
      searchInput.focus({ preventScroll: true });
    });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.activeElement === searchInput) {
      searchInput.value = '';
      selectedCategory = 'all';
      for (const chip of filterButtons) chip.setAttribute('aria-pressed', String(chip.dataset.filter === 'all'));
      renderResults();
      searchInput.blur();
    }
  });
  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
    document.body.append(textarea);
    textarea.select();
    let successful = false;
    try { successful = document.execCommand('copy'); } catch {}
    textarea.remove();
    return successful;
  }
  for (const button of document.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', async () => {
      const originalText = button.textContent;
      const text = button.dataset.copy || '';
      let successful = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          successful = true;
        } else successful = fallbackCopy(text);
      } catch { successful = fallbackCopy(text); }
      if (!successful) { button.textContent = '复制失败'; return; }
      button.textContent = '已复制 ✓';
      button.classList.add('copy-ok');
      window.setTimeout(() => { button.textContent = originalText; button.classList.remove('copy-ok'); }, 1700);
    });
  }
  renderResults();
})();
</script>
</body>
</html>
`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
console.log(`[site] wrote index.html entries=${entries.length} depts=${depts.size}`);

// 复制 public/ 静态资源（favicon 等）
const publicDir = path.join(repoRoot, 'public');
if (fs.existsSync(publicDir)) {
  for (const name of fs.readdirSync(publicDir)) {
    const src = path.join(publicDir, name);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, path.join(outDir, name));
    }
  }
}
