// 生成 docs.hgu.life 单页宣传页（含知识库数据情况看板）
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
  <div class="bar-track"><div class="bar-fill" style="width:${pct}%;transition-delay:${i * 70}ms"></div></div>
  <div class="bar-desc">${desc}</div>
</div>`;
}).join('\n');

const srcRows = srcMeta.map(([key, label, hint], i) => {
  const n = srcCounts[key];
  const pct = Math.round((n / srcTotal) * 100);
  return `<div class="src-row">
  <div class="bar-head"><span class="bar-name">${label}<em>${hint}</em></span><span class="bar-num">${n} 条</span></div>
  <div class="bar-track"><div class="bar-fill alt" style="width:${pct}%;transition-delay:${i * 70}ms"></div></div>
</div>`;
}).join('\n');

const githubIcon = `<svg class="gh-icon" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>`;

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f3f4fb">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#14161f">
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
  --canvas: #f3f4fb;
  --paper: rgba(255, 255, 255, .74);
  --paper-solid: #fbfbff;
  --ink: #23263c;
  --muted: #6f7390;
  --line: #dfe1f2;
  --accent: #5b5f9e;
  --accent-dark: #474b85;
  --accent-soft: #e7e8f7;
  --tag-bg: rgba(255, 255, 255, .55);
  --btn-bg: #5b5f9e;
  --btn-bg-hover: #474b85;
  --btn-ink: #ffffff;
  --bar-a: #7c82c4;
  --bar-b: #aab2e6;
  --bar-alt-a: #8e93cc;
  --bar-alt-b: #b9bfe9;
  --ambient-a: #dfe7fb;
  --ambient-b: #ece3fb;
  --icon-shadow: rgba(72, 72, 144, .18);
  --card-shadow: rgba(72, 72, 144, .07);
  --track: #e7e8f7;
  --rule: #e4e6f4;
  --width: 900px;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
    --canvas: #14161f;
    --paper: rgba(35, 38, 58, .68);
    --paper-solid: #1e2132;
    --ink: #e9eaf6;
    --muted: #9da2c4;
    --line: #30344c;
    --accent: #a9aef0;
    --accent-dark: #c7cbf8;
    --accent-soft: rgba(124, 130, 196, .2);
    --tag-bg: rgba(124, 130, 196, .1);
    --btn-bg: #7b81d0;
    --btn-bg-hover: #8f95de;
    --btn-ink: #ffffff;
    --bar-a: #7b81d0;
    --bar-b: #aab2f0;
    --bar-alt-a: #858bd4;
    --bar-alt-b: #b8bff2;
    --ambient-a: rgba(92, 108, 190, .28);
    --ambient-b: rgba(126, 92, 190, .24);
    --icon-shadow: rgba(0, 0, 0, .45);
    --card-shadow: rgba(0, 0, 0, .28);
    --track: rgba(124, 130, 196, .18);
    --rule: #2a2d44;
  }
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { position: relative; overflow-x: hidden; margin: 0; background: var(--canvas); color: var(--ink); font: 15px/1.65 var(--sans); -webkit-font-smoothing: antialiased; }
a { color: inherit; text-decoration: none; }
a:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
.wrap { width: min(var(--width), calc(100% - 42px)); margin-inline: auto; }
.ambient { position: fixed; z-index: -1; width: 250px; height: 250px; border-radius: 50%; filter: blur(48px); opacity: .55; pointer-events: none; }
.ambient-blue { top: 70px; right: -80px; background: var(--ambient-a); }
.ambient-purple { top: 420px; left: -110px; width: 220px; height: 220px; background: var(--ambient-b); }

.hero { padding: 64px 0 40px; }
.hero-top { display: grid; grid-template-columns: minmax(0, 1fr) 300px; align-items: center; gap: 36px; max-width: 840px; margin: 0 auto; }
.hero-copy { text-align: left; }
.hero-art { display: flex; justify-content: center; }
.hero-icon { width: 280px; height: 280px; max-width: 100%; object-fit: contain; filter: drop-shadow(0 16px 34px var(--icon-shadow)); }
h1 { margin: 0 0 12px; font-size: clamp(40px, 5.6vw, 62px); font-weight: 650; letter-spacing: -.07em; line-height: 1.1; }
.hero-subtitle { margin: 0; color: var(--muted); font-size: 16px; }
.hero-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-start; gap: 12px; margin-top: 26px; }
.download-link { display: inline-flex; min-height: 40px; align-items: center; gap: 7px; padding: 0 18px; border: 1px solid transparent; border-radius: 999px; color: var(--btn-ink); background: var(--btn-bg); font-size: 12.5px; font-weight: 600; transition: background 170ms ease, transform 170ms ease; }
.download-link:hover { transform: translateY(-1px); background: var(--btn-bg-hover); }
.gh-link { display: inline-flex; min-height: 40px; align-items: center; gap: 7px; padding: 0 18px; border: 1px solid var(--line); border-radius: 999px; color: var(--ink); background: var(--tag-bg); font-size: 12.5px; font-weight: 600; transition: border-color 170ms ease, transform 170ms ease, color 170ms ease; }
.gh-link:hover { transform: translateY(-1px); border-color: var(--accent); color: var(--accent-dark); }
.gh-icon { flex: 0 0 auto; }

.howto-block { margin-top: 38px; text-align: center; }
.howto-title { margin: 0 0 12px; font-size: 14px; font-weight: 600; letter-spacing: -.01em; }
.howto { width: 100%; max-width: 720px; margin: 0 auto; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; text-align: left; }
.howto li { display: flex; gap: 10px; align-items: flex-start; padding: 13px 14px; border: 1px solid var(--line); border-radius: 15px; background: var(--paper); box-shadow: 0 10px 26px var(--card-shadow); }
.howto .num { display: grid; flex: 0 0 auto; width: 22px; height: 22px; place-items: center; border-radius: 7px; color: var(--accent-dark); background: var(--accent-soft); font: 600 11px var(--mono); }
.howto .step-text { color: var(--ink); font-size: 12px; line-height: 1.55; }

.dashboard { padding: 14px 0 42px; }
.section-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 10px 20px; margin-bottom: 16px; }
.section-title { margin: 0; font-size: 22px; font-weight: 620; letter-spacing: -.05em; }
.stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
.stat-card { display: flex; flex-direction: column; gap: 2px; padding: 16px 17px 14px; border: 1px solid var(--line); border-radius: 16px; background: var(--paper); box-shadow: 0 12px 30px var(--card-shadow); }
.stat-value { font-size: 30px; font-weight: 650; letter-spacing: -.045em; line-height: 1.15; font-variant-numeric: tabular-nums; }
.stat-value small { margin-left: 2px; font-size: 12px; font-weight: 550; color: var(--muted); letter-spacing: 0; }
.stat-value .num { display: inline-block; }
.stat-value.is-date { font-size: 21px; padding-top: 8px; }
.stat-label { color: var(--muted); font-size: 11.5px; }
.panel-grid { display: grid; grid-template-columns: 1.1fr .9fr; gap: 12px; }
.panel { padding: 20px 22px 12px; border: 1px solid var(--line); border-radius: 18px; background: var(--paper); box-shadow: 0 12px 30px var(--card-shadow); }
.panel h3 { margin: 0 0 2px; font-size: 15px; font-weight: 600; letter-spacing: -.02em; }
.panel .panel-sub { margin: 0 0 16px; color: var(--muted); font-size: 11px; }
.bar-row { margin-bottom: 14px; }
.bar-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 12.5px; margin-bottom: 5px; }
.bar-name { font-weight: 570; }
.bar-name em { margin-left: 6px; font-style: normal; font-weight: 400; color: var(--muted); font-size: 10.5px; }
.bar-num { color: var(--muted); font-size: 11px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.bar-track { height: 7px; border-radius: 99px; background: var(--track); overflow: hidden; }
.bar-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, var(--bar-a), var(--bar-b)); transform-origin: left center; transition: transform 1.05s cubic-bezier(.22, .82, .25, 1); }
html.js .bar-fill:not(.grown) { transform: scaleX(0); }
.bar-fill.alt { background: linear-gradient(90deg, var(--bar-alt-a), var(--bar-alt-b)); }
.bar-desc { margin-top: 4px; color: var(--muted); font-size: 10.5px; }
.panel-foot { margin: 4px 0 8px; padding-top: 10px; border-top: 1px solid var(--rule); color: var(--muted); font-size: 10.5px; }

.fineprint { padding: 0 0 44px; color: var(--muted); font-size: 10.5px; text-align: center; line-height: 1.9; }
.fineprint a { color: var(--accent-dark); }
.fineprint a:hover { text-decoration: underline; }

@media (max-width: 820px) {
  .wrap { width: calc(100% - 32px); }
  .hero { padding: 38px 0 30px; }
  .hero-top { grid-template-columns: 1fr; gap: 16px; }
  .hero-art { order: -1; }
  .hero-icon { width: 148px; height: 148px; }
  .hero-copy { text-align: center; }
  .hero-actions { justify-content: center; }
  .howto { grid-template-columns: 1fr; max-width: 420px; }
  .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .panel-grid { grid-template-columns: 1fr; }
}
@media (max-width: 460px) {
  h1 { font-size: 42px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
}
</style>
<script>document.documentElement.classList.add('js');</script>
</head>
<body>
<div class="ambient ambient-blue" aria-hidden="true"></div>
<div class="ambient ambient-purple" aria-hidden="true"></div>
<main>
  <section class="hero">
    <div class="wrap">
      <div class="hero-top">
        <div class="hero-copy">
          <h1>河地大万事通</h1>
          <p class="hero-subtitle">校园信息，随手可查；交给 AI，也查得明白。</p>
          <div class="hero-actions">
            <a class="download-link" href="/hgu-know-it-all.md" download><span aria-hidden="true">↓</span> 下载 Skill</a>
            <a class="gh-link" href="https://github.com/Creepermcr/hgu-know-it-all-skill" target="_blank" rel="noopener noreferrer">${githubIcon} 查看 GitHub</a>
          </div>
        </div>
        <div class="hero-art">
          <img class="hero-icon" src="/icon.png" width="280" height="280" alt="河地大万事通">
        </div>
      </div>
      <div class="howto-block">
        <h2 class="howto-title">如何使用Skill？</h2>
        <ol class="howto" aria-label="使用教程">
          <li><span class="num" aria-hidden="true">1</span><span class="step-text">下载 Skill 文件</span></li>
          <li><span class="num" aria-hidden="true">2</span><span class="step-text">打开你常用的 AI 聊天工具</span></li>
          <li><span class="num" aria-hidden="true">3</span><span class="step-text">把 Skill 文件上传到对话框，然后直接提出你的问题即可</span></li>
        </ol>
      </div>
    </div>
  </section>

  <section class="dashboard" id="data">
    <div class="wrap">
      <div class="section-head">
        <h2 class="section-title">知识库数据情况</h2>
      </div>
      <div class="stat-grid">
        <div class="stat-card"><span class="stat-value"><span class="num" data-count="${entries.length}">${entries.length}</span><small>条</small></span><span class="stat-label">已复核条目（全部 reviewed）</span></div>
        <div class="stat-card"><span class="stat-value"><span class="num" data-count="${depts.size}">${depts.size}</span><small>个</small></span><span class="stat-label">归口 / 涉及单位</span></div>
        <div class="stat-card"><span class="stat-value"><span class="num" data-count="${srcCounts.official}">${srcCounts.official}</span><small>条</small></span><span class="stat-label">直接附学校官网来源</span></div>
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

  <p class="fineprint wrap">非官方项目，内容由学生整理与复核，正式手续与政策以学校最新通知为准 · 内容采用 CC BY-SA 4.0 许可 · <a href="https://github.com/Creepermcr/hgu-know-it-all-skill" target="_blank" rel="noopener noreferrer">GitHub</a> · <a href="/llms.txt">llms.txt</a> · <a href="/api/entries.json">entries.json</a></p>
</main>
<script>
(function () {
  'use strict';
  var root = document.getElementById('data');
  if (!root) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function animateNumbers() {
    var nums = root.querySelectorAll('[data-count]');
    for (var i = 0; i < nums.length; i++) {
      (function (el) {
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        if (reduce || !window.requestAnimationFrame) { el.textContent = String(target); return; }
        var start = null;
        var dur = 950;
        el.textContent = '0';
        function tick(ts) {
          if (start === null) start = ts;
          var p = Math.min(1, (ts - start) / dur);
          el.textContent = String(Math.round(target * easeOut(p)));
          if (p < 1) window.requestAnimationFrame(tick);
        }
        window.requestAnimationFrame(tick);
      })(nums[i]);
    }
  }

  function growBars() {
    var bars = root.querySelectorAll('.bar-fill');
    for (var i = 0; i < bars.length; i++) bars[i].classList.add('grown');
  }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    animateNumbers();
    growBars();
  }

  if (reduce || !('IntersectionObserver' in window)) { start(); return; }
  var io = new IntersectionObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].isIntersecting) { start(); io.disconnect(); break; }
    }
  }, { threshold: 0.15 });
  io.observe(root);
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
