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

const sourceType = (e) => {
  const u = String(e.source_url || '');
  if (!u) return 'student';
  if (/^https?:\/\/([a-z0-9.-]*\.)?hgu\.edu\.cn/i.test(u)) return 'official';
  if (/^https?:\/\/([a-z0-9.-]*\.)?mp\.weixin\.qq\.com/i.test(u)) return 'wechat';
  return 'other';
};

const byCat = CATS.map(([k]) => entries.filter((e) => e.category === k).length);
const maxCat = Math.max(...byCat, 1);

const srcCounts = { official: 0, wechat: 0, student: 0, other: 0 };
for (const e of entries) srcCounts[sourceType(e)]++;
const srcMeta = [
  ['official', '学校官网 / 院系站点', '官方来源'],
  ['wechat', '微信公众号推文', '多为学校官方公众号'],
  ['student', '学生经验整理', '非官方口径'],
  ['other', '其他出处', '项目归档等'],
];
const srcTotal = entries.length || 1;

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
const tags = new Set();
for (const e of entries) for (const t of e.tags || []) tags.add(t);
const kinds = { faq: 0, guide: 0, notice: 0, essay: 0 };
for (const e of entries) if (e.kind in kinds) kinds[e.kind]++;

const dates = entries.map((e) => e.updated_at).filter(Boolean).sort();
const latestDate = dates[dates.length - 1] || '';
const expiring = entries.filter((e) => e.expires_at).length;

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// ---------- 片段 ----------
const catRows = CATS.map(([key, label, desc], i) => {
  const n = byCat[i];
  const pct = Math.round((n / maxCat) * 100);
  return `<div class="bar-row">
  <div class="bar-head"><span class="bar-name">${label}</span><span class="bar-num">${n} 条</span></div>
  <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
  <div class="bar-desc">${desc}</div>
</div>`;
}).join('\n');

const srcRows = srcMeta.map(([key, label, hint]) => {
  const n = srcCounts[key];
  const pct = Math.round((n / srcTotal) * 100);
  return `<div class="src-row">
  <div class="bar-head"><span class="bar-name">${label}<em>${hint}</em></span><span class="bar-num">${n} 条</span></div>
  <div class="bar-track"><div class="bar-fill alt" style="width:${pct}%"></div></div>
</div>`;
}).join('\n');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f1f6f4">
<title>河地大万事通 · 河北地质大学校园知识库</title>
<meta name="description" content="河北地质大学校园知识库：${entries.length} 条已复核的学习、校园和生活指南，可下载为一份交给任何 AI 使用的 Skill。">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/icon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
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
  --width: 900px;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --serif: Georgia, "Times New Roman", serif;
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { position: relative; overflow-x: hidden; margin: 0; background: var(--canvas); color: var(--ink); font: 15px/1.65 var(--sans); -webkit-font-smoothing: antialiased; }
button { font: inherit; }
a { color: inherit; text-decoration: none; }
button:focus-visible, a:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
.wrap { width: min(var(--width), calc(100% - 42px)); margin-inline: auto; }
.ambient { position: fixed; z-index: -1; width: 250px; height: 250px; border-radius: 50%; filter: blur(48px); opacity: .48; pointer-events: none; }
.ambient-blue { top: 70px; right: -80px; background: var(--blue-soft); }
.ambient-green { top: 420px; left: -110px; width: 220px; height: 220px; background: var(--green-soft); }

.hero { padding: 74px 0 46px; text-align: center; }
.hero-inner { display: flex; max-width: 620px; flex-direction: column; align-items: center; margin-inline: auto; }
.hero-icon { width: 104px; height: 104px; object-fit: contain; filter: drop-shadow(0 10px 22px rgba(73, 101, 94, .14)); }
.hero-kicker { margin: 16px 0 0; color: var(--muted); font-size: 12px; letter-spacing: .08em; }
h1 { margin: 8px 0 10px; font-size: clamp(40px, 7vw, 58px); font-weight: 650; letter-spacing: -.07em; line-height: 1.12; }
.hero-subtitle { margin: 0; color: var(--muted); font-size: 16px; }
.hero-tags { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 18px; }
.hero-tag { padding: 5px 11px; border: 1px solid var(--line); border-radius: 999px; color: #647572; background: rgba(255,255,255,.48); font-size: 11px; }
.hero-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 16px; margin-top: 24px; }
.download-link { display: inline-flex; min-height: 39px; align-items: center; gap: 7px; padding: 0 16px; border: 1px solid var(--accent); border-radius: 999px; color: white; background: var(--accent); font-size: 12px; font-weight: 600; transition: background 170ms ease, border-color 170ms ease, transform 170ms ease; }
.download-link:hover { transform: translateY(-1px); border-color: var(--accent-dark); background: var(--accent-dark); }
.text-link { display: inline-flex; align-items: center; gap: 5px; color: var(--muted); font-size: 12px; transition: color 160ms ease; }
.text-link:hover { color: var(--ink); }

.dashboard { padding: 12px 0 50px; }
.section-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 10px 20px; margin-bottom: 16px; }
.section-title { margin: 0; font-size: 22px; font-weight: 620; letter-spacing: -.05em; }
.section-note { color: var(--muted); font-size: 11px; }
.stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
.stat-card { display: flex; flex-direction: column; gap: 2px; padding: 16px 17px 14px; border: 1px solid var(--line); border-radius: 16px; background: var(--paper); box-shadow: 0 12px 30px rgba(73, 101, 94, .05); }
.stat-value { font-size: 30px; font-weight: 650; letter-spacing: -.045em; line-height: 1.15; font-variant-numeric: tabular-nums; }
.stat-value small { margin-left: 2px; font-size: 12px; font-weight: 550; color: var(--muted); letter-spacing: 0; }
.stat-value.is-date { font-size: 21px; padding-top: 8px; }
.stat-label { color: var(--muted); font-size: 11.5px; }
.panel-grid { display: grid; grid-template-columns: 1.1fr .9fr; gap: 12px; }
.panel { padding: 20px 22px 12px; border: 1px solid var(--line); border-radius: 18px; background: var(--paper); box-shadow: 0 12px 30px rgba(73, 101, 94, .05); }
.panel h3 { margin: 0 0 2px; font-size: 15px; font-weight: 600; letter-spacing: -.02em; }
.panel .panel-sub { margin: 0 0 16px; color: var(--muted); font-size: 11px; }
.bar-row { margin-bottom: 14px; }
.bar-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 12.5px; margin-bottom: 5px; }
.bar-name { font-weight: 570; }
.bar-name em { margin-left: 6px; font-style: normal; font-weight: 400; color: var(--muted); font-size: 10.5px; }
.bar-num { color: var(--muted); font-size: 11px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.bar-track { height: 7px; border-radius: 99px; background: var(--accent-soft); overflow: hidden; }
.bar-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, #6f8f86, #93b0a6); }
.bar-fill.alt { background: linear-gradient(90deg, #7d9aa0, #a8c1bd); }
.bar-desc { margin-top: 4px; color: var(--muted); font-size: 10.5px; }
.panel-foot { margin: 4px 0 8px; padding-top: 10px; border-top: 1px solid #e7efec; color: var(--muted); font-size: 10.5px; }

.ai-strip { padding: 0 0 26px; }
.ai-card { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 19px 21px; border: 1px solid var(--line); border-radius: 18px; background: rgba(255,255,255,.47); }
.ai-kicker { display: block; margin-bottom: 3px; color: var(--accent); font: 10px var(--mono); letter-spacing: .12em; }
.ai-title { margin: 0; font-size: 16px; font-weight: 590; letter-spacing: -.035em; }
.ai-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 10px; }
.ai-actions .download-link { min-height: 34px; padding-inline: 13px; }
.copy-button { min-height: 34px; padding: 0 12px; border: 1px solid #cbded7; border-radius: 999px; color: var(--accent-dark); background: rgba(255,255,255,.55); cursor: pointer; font-size: 11px; transition: background 150ms ease, border-color 150ms ease; }
.copy-button:hover { border-color: #abc8bc; background: var(--paper-solid); }
.copy-button.copy-ok { border-color: #a9c7b9; color: var(--accent-dark); }

.fineprint { padding: 0 0 44px; color: var(--muted); font-size: 10.5px; text-align: center; line-height: 1.9; }
.fineprint a { color: var(--accent-dark); }
.fineprint a:hover { text-decoration: underline; }

@media (max-width: 760px) {
  .wrap { width: calc(100% - 32px); }
  .hero { padding: 52px 0 34px; }
  .hero-icon { width: 88px; height: 88px; }
  .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .panel-grid { grid-template-columns: 1fr; }
  .ai-card { align-items: flex-start; flex-direction: column; }
  .ai-actions { justify-content: flex-start; }
}
@media (max-width: 460px) {
  .hero { padding-top: 42px; }
  h1 { font-size: 42px; }
  .ai-actions { width: 100%; }
  .ai-actions .download-link, .copy-button { flex: 1; justify-content: center; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
}
</style>
</head>
<body>
<div class="ambient ambient-blue" aria-hidden="true"></div>
<div class="ambient ambient-green" aria-hidden="true"></div>
<main>
  <section class="hero">
    <div class="wrap hero-inner">
      <img class="hero-icon" src="/icon.png" width="104" height="104" alt="河地大万事通">
      <p class="hero-kicker">河北地质大学</p>
      <h1>河地大万事通</h1>
      <p class="hero-subtitle">校园信息，随手可查；交给 AI，也查得明白。</p>
      <div class="hero-tags" aria-label="知识库信息"><span class="hero-tag">${entries.length} 条已复核内容</span><span class="hero-tag">支持 AI Skill</span><span class="hero-tag">非官方 · 学生整理</span></div>
      <div class="hero-actions">
        <a class="download-link" href="/hgu-know-it-all.md" download><span aria-hidden="true">↓</span> 下载 Skill</a>
        <a class="text-link" href="#data">查看数据看板 <span aria-hidden="true">↘</span></a>
      </div>
    </div>
  </section>

  <section class="dashboard" id="data">
    <div class="wrap">
      <div class="section-head">
        <h2 class="section-title">知识库数据看板</h2>
        <span class="section-note">构建时实时统计 · 与 llms.txt、api/entries.json 同步</span>
      </div>
      <div class="stat-grid">
        <div class="stat-card"><span class="stat-value">${entries.length}<small>条</small></span><span class="stat-label">已复核条目（全部 reviewed）</span></div>
        <div class="stat-card"><span class="stat-value">${depts.size}<small>个</small></span><span class="stat-label">归口 / 涉及单位</span></div>
        <div class="stat-card"><span class="stat-value">${srcCounts.official}<small>条</small></span><span class="stat-label">直接附学校官网来源</span></div>
        <div class="stat-card"><span class="stat-value is-date">${esc(latestDate)}</span><span class="stat-label">最近一次内容更新</span></div>
      </div>
      <div class="panel-grid">
        <div class="panel">
          <h3>分类分布</h3>
          <p class="panel-sub">6 个分类，共 ${entries.length} 条${expiring ? '；其中 ' + expiring + ' 条带有效期' : ''}</p>
          ${catRows}
        </div>
        <div class="panel">
          <h3>来源结构</h3>
          <p class="panel-sub">回答时按此区分官方与非官方口径</p>
          ${srcRows}
          <p class="panel-foot">内容形态：${kinds.faq} 条问答 · ${kinds.guide} 条指南 · ${tags.size} 个标签</p>
        </div>
      </div>
    </div>
  </section>

  <section class="ai-strip" id="use">
    <div class="wrap">
      <div class="ai-card">
        <div><span class="ai-kicker">AI SKILL</span><h2 class="ai-title">把知识库交给 AI</h2></div>
        <div class="ai-actions"><a class="download-link" href="/hgu-know-it-all.md" download>下载 Skill</a><button class="copy-button" type="button" data-copy="请先阅读我给你的《河地大万事通》Skill 文件（hgu-know-it-all.md），严格按里面的规则查询和回答；回答时不要给知识库链接，只给官方来源或注明非官方来源。我的问题是：">复制开场白</button></div>
      </div>
    </div>
  </section>

  <p class="fineprint wrap">非官方项目，内容由学生整理与复核，正式手续与政策以学校最新通知为准 · 内容采用 CC BY-SA 4.0 许可 · <a href="https://github.com/Creepermcr/hgu-know-it-all-skill" target="_blank" rel="noopener noreferrer">GitHub</a> · <a href="/llms.txt">llms.txt</a> · <a href="/api/entries.json">entries.json</a></p>
</main>
<script>
(() => {
  'use strict';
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
})();
</script>
</body>
</html>
`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
console.log(`[site] wrote index.html entries=${entries.length} depts=${depts.size} tags=${tags.size}`);

// 复制 public/ 静态资源（favicon、icon 等）
const publicDir = path.join(repoRoot, 'public');
if (fs.existsSync(publicDir)) {
  for (const name of fs.readdirSync(publicDir)) {
    const src = path.join(publicDir, name);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, path.join(outDir, name));
    }
  }
}
