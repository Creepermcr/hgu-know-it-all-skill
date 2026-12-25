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
  --canvas-2: #eef0fa;
  --paper: rgba(255, 255, 255, .74);
  --paper-solid: #fbfbff;
  --ink: #23263c;
  --muted: #6f7390;
  --line: #dfe1f2;
  --accent: #5b5f9e;
  --accent-dark: #474b85;
  --accent-soft: #e7e8f7;
  --tag-bg: rgba(255, 255, 255, .55);
  --tag-ink: #62678c;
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
    --canvas-2: #181b27;
    --paper: rgba(35, 38, 58, .68);
    --paper-solid: #1e2132;
    --ink: #e9eaf6;
    --muted: #9da2c4;
    --line: #30344c;
    --accent: #a9aef0;
    --accent-dark: #c7cbf8;
    --accent-soft: rgba(124, 130, 196, .2);
    --tag-bg: rgba(124, 130, 196, .1);
    --tag-ink: #b0b5d8;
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

.hero { padding: 64px 0 42px; text-align: center; }
.hero-inner { display: flex; max-width: 620px; flex-direction: column; align-items: center; margin-inline: auto; }
.hero-icon { width: 138px; height: 138px; object-fit: contain; filter: drop-shadow(0 12px 26px var(--icon-shadow)); }
.hero-kicker { margin: 16px 0 0; color: var(--muted); font-size: 12px; letter-spacing: .08em; }
h1 { margin: 8px 0 10px; font-size: clamp(40px, 7vw, 58px); font-weight: 650; letter-spacing: -.07em; line-height: 1.12; }
.hero-subtitle { margin: 0; color: var(--muted); font-size: 16px; }
.hero-tags { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 18px; }
.hero-tag { padding: 5px 11px; border: 1px solid var(--line); border-radius: 999px; color: var(--tag-ink); background: var(--tag-bg); font-size: 11px; }
.hero-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 16px; margin-top: 24px; }
.download-link { display: inline-flex; min-height: 40px; align-items: center; gap: 7px; padding: 0 17px; border: 1px solid transparent; border-radius: 999px; color: var(--btn-ink); background: var(--btn-bg); font-size: 12.5px; font-weight: 600; transition: background 170ms ease, transform 170ms ease; }
.download-link:hover { transform: translateY(-1px); background: var(--btn-bg-hover); }
.text-link { display: inline-flex; align-items: center; gap: 5px; color: var(--muted); font-size: 12.5px; transition: color 160ms ease; }
.text-link:hover { color: var(--ink); }

.howto { width: 100%; max-width: 660px; margin: 30px auto 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; text-align: left; }
.howto li { display: flex; gap: 10px; align-items: flex-start; padding: 13px 14px; border: 1px solid var(--line); border-radius: 15px; background: var(--paper); box-shadow: 0 10px 26px var(--card-shadow); }
.howto .num { display: grid; flex: 0 0 auto; width: 22px; height: 22px; place-items: center; border-radius: 7px; color: var(--accent-dark); background: var(--accent-soft); font: 600 11px var(--mono); }
.howto .step-text { color: var(--ink); font-size: 12px; line-height: 1.55; }

.dashboard { padding: 14px 0 46px; }
.section-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 10px 20px; margin-bottom: 16px; }
.section-title { margin: 0; font-size: 22px; font-weight: 620; letter-spacing: -.05em; }
.section-note { color: var(--muted); font-size: 11px; }
.stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
.stat-card { display: flex; flex-direction: column; gap: 2px; padding: 16px 17px 14px; border: 1px solid var(--line); border-radius: 16px; background: var(--paper); box-shadow: 0 12px 30px var(--card-shadow); }
.stat-value { font-size: 30px; font-weight: 650; letter-spacing: -.045em; line-height: 1.15; font-variant-numeric: tabular-nums; }
.stat-value small { margin-left: 2px; font-size: 12px; font-weight: 550; color: var(--muted); letter-spacing: 0; }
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
.bar-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, var(--bar-a), var(--bar-b)); }
.bar-fill.alt { background: linear-gradient(90deg, var(--bar-alt-a), var(--bar-alt-b)); }
.bar-desc { margin-top: 4px; color: var(--muted); font-size: 10.5px; }
.panel-foot { margin: 4px 0 8px; padding-top: 10px; border-top: 1px solid var(--rule); color: var(--muted); font-size: 10.5px; }

.fineprint { padding: 0 0 44px; color: var(--muted); font-size: 10.5px; text-align: center; line-height: 1.9; }
.fineprint a { color: var(--accent-dark); }
.fineprint a:hover { text-decoration: underline; }

@media (max-width: 760px) {
  .wrap { width: calc(100% - 32px); }
  .hero { padding: 46px 0 32px; }
  .hero-icon { width: 112px; height: 112px; }
  .howto { grid-template-columns: 1fr; max-width: 420px; }
  .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .panel-grid { grid-template-columns: 1fr; }
}
@media (max-width: 460px) {
  .hero { padding-top: 38px; }
  h1 { font-size: 42px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
}
</style>
</head>
<body>
<div class="ambient ambient-blue" aria-hidden="true"></div>
<div class="ambient ambient-purple" aria-hidden="true"></div>
<main>
  <section class="hero">
    <div class="wrap hero-inner">
      <img class="hero-icon" src="/icon.png" width="138" height="138" alt="河地大万事通">
      <p class="hero-kicker">河北地质大学</p>
      <h1>河地大万事通</h1>
      <p class="hero-subtitle">校园信息，随手可查；交给 AI，也查得明白。</p>
      <div class="hero-tags" aria-label="知识库信息"><span class="hero-tag">${entries.length} 条已复核内容</span><span class="hero-tag">支持 AI Skill</span><span class="hero-tag">非官方 · 学生整理</span></div>
      <div class="hero-actions">
        <a class="download-link" href="/hgu-know-it-all.md" download><span aria-hidden="true">↓</span> 下载 Skill</a>
        <a class="text-link" href="https://github.com/Creepermcr/hgu-know-it-all-skill" target="_blank" rel="noopener noreferrer">查看 GitHub <span aria-hidden="true">↗</span></a>
      </div>
      <ol class="howto" aria-label="使用教程">
        <li><span class="num" aria-hidden="true">1</span><span class="step-text">下载 Skill 文件</span></li>
        <li><span class="num" aria-hidden="true">2</span><span class="step-text">打开你常用的 AI 聊天工具</span></li>
        <li><span class="num" aria-hidden="true">3</span><span class="step-text">把 Skill 文件上传到对话框，然后直接提出你的问题即可</span></li>
      </ol>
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

  <p class="fineprint wrap">非官方项目，内容由学生整理与复核，正式手续与政策以学校最新通知为准 · 内容采用 CC BY-SA 4.0 许可 · <a href="https://github.com/Creepermcr/hgu-know-it-all-skill" target="_blank" rel="noopener noreferrer">GitHub</a> · <a href="/llms.txt">llms.txt</a> · <a href="/api/entries.json">entries.json</a></p>
</main>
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
