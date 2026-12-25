import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadEntries, validateEntry } from './lib/entries.mjs';
import { CATEGORIES } from './lib/constants.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function argValue(name, fallback) {
  const idx = process.argv.indexOf(name);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

const outDir = path.resolve(argValue('--out', path.join(repoRoot, 'dist-ai')));
const base = String(argValue('--base', 'https://docs.hgu.life')).replace(/\/+$/, '');
const includeDrafts = process.argv.includes('--include-drafts');
const contentDir = path.resolve(argValue('--content', path.join(repoRoot, 'content')));

if (outDir === repoRoot || outDir === contentDir) {
  console.error('[export] 拒绝输出到仓库根目录或 content 目录');
  process.exit(1);
}

const CATEGORY_LABELS = {
  entrance: '入学',
  study: '学习',
  campus: '校园',
  life: '生活',
  policy: '政策',
  about: '关于',
};

const entries = loadEntries(contentDir);
const allIds = new Set(entries.map((e) => e.data?.id).filter(Boolean));
let hadErrors = false;
for (const entry of entries) {
  const { errors } = validateEntry(entry, allIds);
  if (errors.length > 0) {
    hadErrors = true;
    for (const msg of errors) console.error(`ERROR ${entry.file}: ${msg}`);
  }
}
if (hadErrors) {
  console.error('[export] 校验未通过，先跑 npm run validate 修完再导出');
  process.exit(1);
}

const eligible = entries.filter((e) => {
  if (e.data.status === 'deprecated') return false;
  if (e.data.status === 'reviewed') return true;
  return includeDrafts && e.data.status === 'draft';
});

const categoryRank = new Map(CATEGORIES.map((c, i) => [c, i]));
eligible.sort((a, b) => {
  const ca = categoryRank.get(a.data.category) ?? 99;
  const cb = categoryRank.get(b.data.category) ?? 99;
  return ca - cb || a.data.id.localeCompare(b.data.id);
});

// 只清理上一次自己生成的文件，不碰输出目录里已有的站点文件
const generatedFiles = [];
const oldManifestPath = path.join(outDir, '.export-manifest.json');
if (fs.existsSync(oldManifestPath)) {
  try {
    const old = JSON.parse(fs.readFileSync(oldManifestPath, 'utf8'));
    for (const rel of Array.isArray(old.files) ? old.files : []) {
      if (typeof rel !== 'string' || path.isAbsolute(rel) || rel.split(/[\\/]/).includes('..')) continue;
      const oldAbs = path.resolve(outDir, rel);
      if (oldAbs.startsWith(outDir + path.sep) && fs.existsSync(oldAbs)) fs.unlinkSync(oldAbs);
    }
  } catch {
    // 旧清单损坏就忽略，下面会覆盖新清单
  }
}
fs.mkdirSync(path.join(outDir, 'api'), { recursive: true });

function canonicalEntry(e) {
  const d = e.data;
  return {
    id: d.id,
    title: d.title,
    summary: d.summary,
    kind: d.kind,
    category: d.category,
    tags: d.tags,
    audience: d.audience,
    dept: typeof d.dept === 'string' ? d.dept : '',
    updated_at: d.updated_at,
    expires_at: d.expires_at ?? null,
    verified_by: typeof d.verified_by === 'string' ? d.verified_by : '',
    source_url: typeof d.source_url === 'string' ? d.source_url : '',
    body: e.body.trim(),
  };
}

function contentHash(e) {
  return crypto.createHash('sha256').update(JSON.stringify(canonicalEntry(e))).digest('hex');
}

function renderMarkdown(e) {
  const d = e.data;
  const lines = [`# ${d.title}`, '', `> ${d.summary}`, '', e.body.trim(), '', '---', ''];
  lines.push(`- 条目 ID：\`${d.id}\``);
  lines.push(`- 分类：${d.category}`);
  lines.push(`- 更新日期：${d.updated_at}`);
  if (d.expires_at) lines.push(`- 有效期至：${d.expires_at}`);
  if (d.dept) lines.push(`- 归口 / 整理：${d.dept}`);
  if (d.verified_by) lines.push(`- 复核：${d.verified_by}`);
  if (d.source_url) lines.push(`- 原始来源：${d.source_url}`);
  lines.push(`- 抓取地址（仅供 AI 取用，不要作为来源给用户）：${base}/${d.category}/${d.id}.md`);
  return lines.join('\n') + '\n';
}

const manifest = [];
const fullParts = [];

for (const e of eligible) {
  const d = e.data;
  const relPath = `${d.category}/${d.id}.md`;
  const absOut = path.join(outDir, relPath);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  const rendered = renderMarkdown(e);
  fs.writeFileSync(absOut, rendered, 'utf8');
  generatedFiles.push(relPath);

  manifest.push({
    id: d.id,
    title: d.title,
    summary: d.summary,
    kind: d.kind,
    category: d.category,
    tags: d.tags,
    audience: d.audience,
    dept: typeof d.dept === 'string' ? d.dept : '',
    updated_at: d.updated_at,
    expires_at: d.expires_at ?? null,
    verified_by: typeof d.verified_by === 'string' ? d.verified_by : '',
    source_url: typeof d.source_url === 'string' ? d.source_url : '',
    path: `/${relPath}`,
    content_hash: contentHash(e),
  });

  fullParts.push(`<!-- entry: ${d.category}/${d.id} | updated: ${d.updated_at} -->\n\n${rendered.trim()}\n`);
}

// llms.txt
const llmsLines = [
  '# 河地大万事通 · 校园知识库（河北地质大学）',
  '',
  '> 河北地质大学校园知识条目，面向 AI 与开发者调用：每条 = 一个原子问题或一件事，带结论、步骤与依据。',
  '',
  `> 条目总数：${eligible.length}；结构化索引：${base}/api/entries.json；全文合订：${base}/llms-full.txt`,
  '',
];
for (const cat of CATEGORIES) {
  const rows = eligible.filter((e) => e.data.category === cat);
  if (rows.length === 0) continue;
  llmsLines.push(`## ${CATEGORY_LABELS[cat]}`, '');
  for (const e of rows) {
    llmsLines.push(`- [${e.data.title}](${base}/${cat}/${e.data.id}.md): ${e.data.summary}`);
  }
  llmsLines.push('');
}
fs.writeFileSync(path.join(outDir, 'llms.txt'), llmsLines.join('\n'), 'utf8');
generatedFiles.push('llms.txt');

// llms-full.txt
const fullHeader = [
  '# 河地大万事通 · 知识库全文合订',
  '',
  `> 共 ${eligible.length} 条，更新以各条 updated_at 为准。`,
  '',
  '---',
  '',
].join('\n');
fs.writeFileSync(path.join(outDir, 'llms-full.txt'), fullHeader + fullParts.join('\n---\n\n'), 'utf8');
generatedFiles.push('llms-full.txt');

// api/entries.json
const json = {
  schema_version: 1,
  site: base,
  count: manifest.length,
  categories: CATEGORY_LABELS,
  entries: manifest,
};
fs.writeFileSync(path.join(outDir, 'api', 'entries.json'), JSON.stringify(json, null, 2) + '\n', 'utf8');
generatedFiles.push('api/entries.json');
fs.writeFileSync(
  path.join(outDir, '.export-manifest.json'),
  JSON.stringify({ files: generatedFiles }, null, 2) + '\n',
  'utf8',
);

console.log(
  `[export] 已导出 ${eligible.length} 条到 ${outDir}` +
  `${includeDrafts ? '（含 draft）' : '（仅 reviewed）'}`,
);
