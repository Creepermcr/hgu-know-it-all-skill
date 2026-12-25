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
const sourceMeta = {
  official: { label: '学校官网 / 院系站点', hint: '官方来源' },
  wechat: { label: '微信公众号推文', hint: '多为学校官方公众号' },
  student: { label: '学生经验整理', hint: '非官方口径' },
  other: { label: '其他出处', hint: '项目归档等' },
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
const tags = new Set();
for (const e of entries) for (const t of e.tags || []) tags.add(t);
const kinds = { faq: 0, guide: 0, notice: 0, essay: 0 };
for (const e of entries) if (e.kind in kinds) kinds[e.kind]++;

const dates = entries.map((e) => e.updated_at).filter(Boolean).sort();
const latestDate = dates[dates.length - 1] || '';
const recent = [...entries]
  .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)) || a.title.localeCompare(b.title, 'zh-CN'))
  .slice(0, 6);
const expiring = entries.filter((e) => e.expires_at).length;

const skillBytes = fs.existsSync(path.join(outDir, 'hgu-know-it-all.md'))
  ? fs.statSync(path.join(outDir, 'hgu-know-it-all.md')).size
  : 0;
const skillKb = skillBytes ? Math.max(1, Math.round(skillBytes / 1024)) : 0;

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// ---------- 片段 ----------
const maxCat = Math.max(...byCat, 1);
const catRows = CATS.map(([k, label, desc], i) => {
  const n = byCat[i];
  const pct = Math.round((n / maxCat) * 100);
  return `<div class="bar-row">
  <div class="bar-head"><span class="bar-name">${label}</span><span class="bar-num">${n} 条</span></div>
  <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
  <div class="bar-desc">${desc}</div>
</div>`;
}).join('\n');

const srcTotal = entries.length || 1;
const srcCards = Object.keys(sourceMeta).map((k) => {
  const n = srcCounts[k];
  const meta = sourceMeta[k];
  return `<div class="src-card">
  <div class="src-top"><span class="src-label">${meta.label}</span><span class="src-num">${n}</span></div>
  <div class="bar-track sm"><div class="bar-fill alt" style="width:${Math.round((n / srcTotal) * 100)}%"></div></div>
  <div class="src-hint">${meta.hint}</div>
</div>`;
}).join('\n');

const recentRows = recent.map((e) => `<li>
  <a class="recent-link" href="/${esc(e.category)}/${esc(e.id)}.md" target="_blank" rel="noopener">
    <span class="recent-title">${esc(e.title)}</span>
    <span class="recent-meta"><span class="chip">${esc(catLabel[e.category] || e.category)}</span>${esc(e.updated_at)}</span>
  </a>
</li>`).join('\n');

const catLegend = CATS.map(([k, label, desc]) =>
  `<div class="legend-item"><b>${label} <span class="legend-count">${entries.filter((e) => e.category === k).length}</span></b><span>${desc}</span></div>`
).join('\n');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>河地大万事通 · 河北地质大学校园知识库 Skill</title>
<meta name="description" content="河地大万事通（HGU Know-It-All）：把河北地质大学校园知识库打包成一份给 AI 用的 Markdown Skill。${entries.length} 条已复核条目，带结论、步骤与来源，交给任意 AI 即可查校园事务。">
<link rel="icon" href="/favicon.ico">
<link rel="alternate" type="text/markdown" href="/hgu-know-it-all.md" title="河地大万事通 Skill">
<link rel="alternate" type="text/plain" href="/llms.txt" title="知识库目录">
<style>
:root{
  --bg:#f6f6fb; --card:#ffffff; --text:#1b1b2f; --muted:#5c5c78; --border:#e5e5ef;
  --accent:#4f46e5; --accent-2:#6366f1; --accent-soft:rgba(79,70,229,.08); --ok:#047857;
  --code-bg:#eef0f8; --shadow:0 10px 30px rgba(30,30,80,.08);
}
@media (prefers-color-scheme: dark){
  :root{
    --bg:#0e0f1a; --card:#17182b; --text:#eef0ff; --muted:#a0a0c0; --border:#2a2c48;
    --accent:#818cf8; --accent-2:#a5b4fc; --accent-soft:rgba(129,140,248,.12); --ok:#34d399;
    --code-bg:#22243c; --shadow:0 10px 30px rgba(0,0,0,.35);
  }
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.7 system-ui,-apple-system,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
.wrap{max-width:1060px;margin:0 auto;padding:0 22px}
code{background:var(--code-bg);padding:.12em .4em;border-radius:6px;font-size:.9em;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
header.top{position:sticky;top:0;z-index:20;backdrop-filter:blur(12px);background:color-mix(in srgb,var(--bg) 82%,transparent);border-bottom:1px solid var(--border)}
.top-in{display:flex;align-items:center;justify-content:space-between;height:58px}
.brand{display:flex;align-items:center;gap:9px;font-weight:700;color:var(--text);letter-spacing:.2px}
.brand .dot{width:10px;height:10px;border-radius:50%;background:linear-gradient(135deg,var(--accent),var(--accent-2));box-shadow:0 0 0 4px var(--accent-soft)}
.navlinks{display:flex;gap:20px;font-size:14px}
.navlinks a{color:var(--muted)}
.navlinks a:hover{color:var(--accent);text-decoration:none}
@media(max-width:640px){.navlinks{display:none}}

.hero{padding:72px 0 46px;background:
  radial-gradient(900px 380px at 8% -10%,var(--accent-soft),transparent 65%),
  radial-gradient(700px 320px at 95% 0%,rgba(16,185,129,.09),transparent 62%)}
.badge{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--accent);background:var(--accent-soft);border:1px solid color-mix(in srgb,var(--accent) 22%,transparent);padding:5px 13px;border-radius:999px;margin-bottom:20px}
.hero h1{margin:0 0 6px;font-size:clamp(34px,5.4vw,56px);line-height:1.15;letter-spacing:-.5px}
.hero h1 .en{display:block;font-size:.32em;letter-spacing:.24em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-top:12px}
.hero .lead{font-size:clamp(16px,2vw,19px);color:var(--muted);max-width:720px;margin:20px 0 30px}
.hero .lead b{color:var(--text)}
.cta{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:26px}
.btn{display:inline-flex;align-items:center;gap:8px;padding:11px 20px;border-radius:12px;font-weight:600;font-size:15px;border:1px solid transparent;cursor:pointer;transition:.15s;font-family:inherit}
.btn:hover{transform:translateY(-1px);text-decoration:none}
.btn.primary{background:linear-gradient(135deg,var(--accent),var(--accent-2));color:#fff;box-shadow:0 8px 22px color-mix(in srgb,var(--accent) 32%,transparent)}
.btn.ghost{background:var(--card);border-color:var(--border);color:var(--text)}
.btn.small{padding:8px 14px;font-size:13.5px;border-radius:10px}
.hero-stats{display:flex;flex-wrap:wrap;gap:10px 28px;color:var(--muted);font-size:14px}
.hero-stats b{color:var(--text);font-size:19px;margin-right:4px;font-variant-numeric:tabular-nums}

section{padding:54px 0}
section.alt{background:color-mix(in srgb,var(--card) 55%,var(--bg));border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
h2{font-size:clamp(22px,3vw,30px);margin:0 0 8px;letter-spacing:-.2px}
.sub{color:var(--muted);margin:0 0 30px;max-width:720px}
.kicker{font-size:12.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);margin-bottom:10px}

.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
@media(max-width:800px){.steps{grid-template-columns:1fr}}
.step{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:22px;box-shadow:var(--shadow)}
.step .n{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent);font-weight:800;font-size:14px;margin-bottom:12px}
.step h3{margin:0 0 6px;font-size:17px}
.step p{margin:0;color:var(--muted);font-size:14.5px}

.prompt-box{margin-top:18px;background:var(--card);border:1px dashed color-mix(in srgb,var(--accent) 35%,var(--border));border-radius:14px;padding:16px 18px}
.prompt-box .lbl{font-size:12.5px;color:var(--muted);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:12px}
.prompt-box pre{margin:0;white-space:pre-wrap;word-break:break-word;font:14px/1.75 ui-monospace,SFMono-Regular,Menlo,Consolas,"Microsoft YaHei",monospace;color:var(--text)}

.stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:26px}
@media(max-width:820px){.stats-grid{grid-template-columns:repeat(2,1fr)}}
.stat{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:20px 20px 16px;box-shadow:var(--shadow)}
.stat .v{font-size:32px;font-weight:800;line-height:1.1;letter-spacing:-.5px;font-variant-numeric:tabular-nums}
.stat .v small{font-size:14px;font-weight:600;color:var(--muted);margin-left:3px}
.stat .k{color:var(--muted);font-size:13.5px;margin-top:6px}

.panels{display:grid;grid-template-columns:1.15fr .85fr;gap:18px}
@media(max-width:880px){.panels{grid-template-columns:1fr}}
.panel{background:var(--card);border:1px solid var(--border);border-radius:18px;padding:22px 22px 10px;box-shadow:var(--shadow)}
.panel h3{margin:0 0 4px;font-size:16px}
.panel .p-sub{color:var(--muted);font-size:13px;margin:0 0 18px}
.bar-row{margin-bottom:16px}
.bar-head{display:flex;justify-content:space-between;font-size:14px;margin-bottom:5px}
.bar-name{font-weight:600}
.bar-num{color:var(--muted);font-variant-numeric:tabular-nums}
.bar-track{height:8px;border-radius:99px;background:var(--code-bg);overflow:hidden}
.bar-track.sm{height:6px}
.bar-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,var(--accent),var(--accent-2))}
.bar-fill.alt{background:linear-gradient(90deg,#0ea5e9,#22c55e)}
.bar-desc{color:var(--muted);font-size:12.5px;margin-top:4px}
.src-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px}
.src-card{border:1px solid var(--border);border-radius:12px;padding:11px 12px;background:color-mix(in srgb,var(--bg) 55%,var(--card))}
.src-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.src-label{font-size:12.5px;color:var(--muted)}
.src-num{font-size:20px;font-weight:800;font-variant-numeric:tabular-nums}
.src-hint{font-size:11.5px;color:var(--muted);margin-top:5px}
.recent{list-style:none;margin:0;padding:0}
.recent li{border-top:1px solid var(--border)}
.recent li:first-child{border-top:0}
.recent-link{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding:10px 0;color:var(--text)}
.recent-link:hover{text-decoration:none;color:var(--accent)}
.recent-title{font-size:14px;line-height:1.5}
.recent-meta{flex:none;font-size:12px;color:var(--muted);white-space:nowrap;display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}
.chip{font-size:11px;padding:1px 7px;border-radius:99px;background:var(--accent-soft);color:var(--accent);font-weight:600}

.legend{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
@media(max-width:760px){.legend{grid-template-columns:1fr 1fr}}
.legend-item{background:var(--card);border:1px solid var(--border);border-radius:13px;padding:13px 15px;display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}
.legend-item b{color:var(--text);font-size:14.5px;display:flex;justify-content:space-between;gap:8px}
.legend-count{color:var(--accent);font-variant-numeric:tabular-nums}

.table-wrap{overflow-x:auto;background:var(--card);border:1px solid var(--border);border-radius:16px;box-shadow:var(--shadow)}
table{border-collapse:collapse;width:100%;font-size:14px}
th,td{text-align:left;padding:12px 18px;border-bottom:1px solid var(--border);vertical-align:top}
tr:last-child td{border-bottom:0}
th{font-size:12.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);font-weight:600;background:color-mix(in srgb,var(--bg) 55%,var(--card))}
td:first-child{white-space:nowrap;font-weight:600}
td code{white-space:nowrap}

.note{background:var(--card);border:1px solid var(--border);border-left:4px solid var(--accent);border-radius:12px;padding:16px 20px;color:var(--muted);font-size:14px}
.note b{color:var(--text)}

footer{padding:34px 0 46px;border-top:1px solid var(--border);color:var(--muted);font-size:13.5px}
.foot-in{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px}
.foot-links{display:flex;flex-wrap:wrap;gap:18px}
.copy-ok{color:var(--ok)!important}
</style>
</head>
<body>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="#"><span class="dot"></span>河地大万事通</a>
    <nav class="navlinks">
      <a href="#how">怎么用</a>
      <a href="#data">数据看板</a>
      <a href="#ask">能问什么</a>
      <a href="#api">数据入口</a>
      <a href="https://github.com/Creepermcr/hgu-know-it-all-skill" target="_blank" rel="noopener">GitHub</a>
    </nav>
  </div>
</header>

<main>
  <section class="hero">
    <div class="wrap">
      <span class="badge">河北地质大学 · 校园知识库 · 非官方项目</span>
      <h1>河地大万事通<span class="en">HGU Know-It-All Skill</span></h1>
      <p class="lead">把河北地质大学校园里的<a href="#data">${entries.length} 条</a>校务与生活知识，打包成<b>一份 Markdown Skill</b>。下载后丢给任何问答 AI，它就知道怎么查：<b>先查库，再回答；官方来源给官方链接，学生经验如实说明非官方；查不到就直说不编造。</b></p>
      <div class="cta">
        <a class="btn primary" href="/hgu-know-it-all.md" download>⬇ 下载 Skill（Markdown${skillKb ? ' · ' + skillKb + ' KB' : ''}）</a>
        <button class="btn ghost" id="copy-prompt" data-copy="请先阅读我给你的《河地大万事通》Skill 文件（hgu-know-it-all.md），严格按里面的规则查询和回答；回答时不要给知识库链接，只给官方来源或注明非官方来源。我的问题是：">复制给 AI 的开场白</button>
        <a class="btn ghost" href="https://github.com/Creepermcr/hgu-know-it-all-skill" target="_blank" rel="noopener">GitHub 仓库</a>
      </div>
      <div class="hero-stats">
        <span><b>${entries.length}</b>条已复核条目</span>
        <span><b>${depts.size}</b>个归口 / 涉及单位</span>
        <span><b>${tags.size}</b>个标签</span>
        <span>最近更新 <b style="font-size:14px">${esc(latestDate)}</b></span>
      </div>
    </div>
  </section>

  <section id="how" class="alt">
    <div class="wrap">
      <div class="kicker">How it works</div>
      <h2>三步用上</h2>
      <p class="sub">不需要装 App，不需要 API Key，不需要注册。只要有能联网（或用内嵌索引）的问答 AI。</p>
      <div class="steps">
        <div class="step">
          <div class="n">1</div>
          <h3>下载 skill 文件</h3>
          <p>一个 <code>hgu-know-it-all.md</code>（约 ${skillKb || '30'} KB）。里面有查询规则、回答格式、来源判定和 ${entries.length} 条内嵌索引。</p>
        </div>
        <div class="step">
          <div class="n">2</div>
          <h3>丢给任意 AI</h3>
          <p>上传文件、直接粘贴全文，或放进支持 Agent Skills 的客户端（Claude / ChatGPT / Cursor / Codex 等）。</p>
        </div>
        <div class="step">
          <div class="n">3</div>
          <h3>直接问校园事务</h3>
          <p>能联网的 AI 会自己去知识库抓对应条目；不能联网的会用内嵌索引兜底，并请你贴入原文。</p>
        </div>
      </div>
      <div class="prompt-box">
        <div class="lbl">
          <span>开场白（先发这段，再问问题）</span>
          <button class="btn ghost small" id="copy-prompt2" data-copy="请先阅读我给你的《河地大万事通》Skill 文件（hgu-know-it-all.md），严格按里面的规则查询和回答；回答时不要给知识库链接，只给官方来源或注明非官方来源。我的问题是：">复制</button>
        </div>
        <pre>请先阅读我给你的《河地大万事通》Skill 文件（hgu-know-it-all.md），严格按里面的规则查询和回答；回答时不要给知识库链接，只给官方来源或注明非官方来源。我的问题是：…</pre>
      </div>
    </div>
  </section>

  <section id="data">
    <div class="wrap">
      <div class="kicker">Knowledge Dashboard</div>
      <h2>知识库数据看板</h2>
      <p class="sub">以下数字在每次构建时从条目文件实时统计，和线上 <code>llms.txt</code>、<code>api/entries.json</code> 完全一致。</p>
      <div class="stats-grid">
        <div class="stat"><div class="v">${entries.length}<small>条</small></div><div class="k">已复核条目（全部 reviewed）</div></div>
        <div class="stat"><div class="v">${depts.size}<small>个</small></div><div class="k">归口 / 涉及单位</div></div>
        <div class="stat"><div class="v">${srcCounts.official}<small>条</small></div><div class="k">直接附学校官网来源链接</div></div>
        <div class="stat"><div class="v">${esc(latestDate)}</div><div class="k">最近一次内容更新（${kinds.faq} 问答 · ${kinds.guide} 指南）</div></div>
      </div>

      <div class="panels">
        <div class="panel">
          <h3>分类分布</h3>
          <p class="p-sub">6 个分类，共 ${entries.length} 条${expiring ? '；其中 ' + expiring + ' 条带有效期（有效期至）' : ''}</p>
          ${catRows}
        </div>
        <div class="panel">
          <h3>来源结构</h3>
          <p class="p-sub">回答时 AI 会按这里区分官方与非官方口径</p>
          <div class="src-grid">
            ${srcCards}
          </div>
          <h3 style="margin-top:6px">最近更新</h3>
          <p class="p-sub">点击查看该条的 Markdown 原文</p>
          <ul class="recent">
            ${recentRows}
          </ul>
        </div>
      </div>
    </div>
  </section>

  <section id="ask" class="alt">
    <div class="wrap">
      <div class="kicker">What you can ask</div>
      <h2>能问什么</h2>
      <p class="sub">每条都是「结论 + 怎么办 + 依据」的原子条目，适合直接问具体问题。</p>
      <div class="legend">
        ${catLegend}
      </div>
    </div>
  </section>

  <section id="api">
    <div class="wrap">
      <div class="kicker">Endpoints</div>
      <h2>数据入口（给 AI 与开发者）</h2>
      <p class="sub">整站是纯静态文件 + 一个只读开放接口，没有登录，没有 API Key 门槛（有匿名限流）。</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>入口</th><th>地址</th><th>说明</th></tr></thead>
          <tbody>
            <tr><td>Skill 文件</td><td><a href="/hgu-know-it-all.md"><code>/hgu-know-it-all.md</code></a></td><td>给 AI 的使用说明 + ${entries.length} 条内嵌索引，本文推荐入口</td></tr>
            <tr><td>全量目录</td><td><a href="/llms.txt"><code>/llms.txt</code></a></td><td>全部条目标题、一句话摘要与 <code>.md</code> 链接</td></tr>
            <tr><td>结构化元数据</td><td><a href="/api/entries.json"><code>/api/entries.json</code></a></td><td>JSON：id / category / tags / audience / updated_at / path / content_hash，便于增量同步</td></tr>
            <tr><td>单条全文</td><td><code>/&lt;category&gt;/&lt;id&gt;.md</code></td><td>每条一个 Markdown 文件，含元信息与依据</td></tr>
            <tr><td>全文合订</td><td><a href="/llms-full.txt"><code>/llms-full.txt</code></a></td><td>全部条目合并，体积较大，按需使用</td></tr>
            <tr><td>实时数据 API</td><td><code>https://api.hgu.life/v1/public/</code></td><td>食堂窗口 / 菜品、驿站网点、校历、地图图层；<a href="https://api.hgu.life/v1/meta" target="_blank" rel="noopener">/v1/meta</a> 可看清单</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <section>
    <div class="wrap">
      <h2>说明</h2>
      <div class="note">
        <p style="margin:0 0 8px"><b>非官方项目。</b>内容由学生整理与复核，不是河北地质大学官方发布；涉及正式手续、政策、时间节点，请以学校官网、官方公众号和辅导员通知为准。</p>
        <p style="margin:0"><b>来源如实标注。</b>每条条目都写明依据：来自官网 / 官方通知的直接给官方链接，属学生经验的明确标注「非官方口径」。内容采用 CC BY-SA 4.0 许可，欢迎纠错与补充。</p>
      </div>
    </div>
  </section>
</main>

<footer>
  <div class="wrap foot-in">
    <div>河地大万事通（HGU Know-It-All）· 非官方校园知识库 · 更新于 ${esc(latestDate || latestDate)}</div>
    <div class="foot-links">
      <a href="/hgu-know-it-all.md">下载 Skill</a>
      <a href="/llms.txt">llms.txt</a>
      <a href="/api/entries.json">entries.json</a>
      <a href="https://github.com/Creepermcr/hgu-know-it-all-skill" target="_blank" rel="noopener">GitHub</a>
    </div>
  </div>
</footer>

<script>
(function(){
  function fallbackCopy(text){
    var ta=document.createElement('textarea');
    ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';
    document.body.appendChild(ta);ta.select();
    var ok=false;try{ok=document.execCommand('copy');}catch(e){}
    document.body.removeChild(ta);return ok;
  }
  function flash(btn){
    var old=btn.textContent;btn.textContent='已复制 ✓';btn.classList.add('copy-ok');
    setTimeout(function(){btn.textContent=old;btn.classList.remove('copy-ok');},1600);
  }
  var btns=document.querySelectorAll('[data-copy]');
  for(var i=0;i<btns.length;i++){
    btns[i].addEventListener('click',function(){
      var text=this.getAttribute('data-copy');
      var self=this;
      if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(function(){flash(self);},function(){if(fallbackCopy(text))flash(self);});
      }else if(fallbackCopy(text)){flash(self);}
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
