import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEntries, validateEntry } from './lib/entries.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const contentDir = path.resolve(process.argv.includes('--content')
  ? process.argv[process.argv.indexOf('--content') + 1]
  : path.join(repoRoot, 'content'));

const entries = loadEntries(contentDir);
if (entries.length === 0) {
  console.log(`[validate] content 目录暂无条目：${contentDir}`);
  process.exit(0);
}

const allIds = new Set(entries.map((e) => e.data?.id).filter(Boolean));
const seenIds = new Map();
const allErrors = [];
const allWarnings = [];
let reviewed = 0;
let draft = 0;
let deprecated = 0;

for (const entry of entries) {
  const id = entry.data?.id;
  if (id) {
    if (seenIds.has(id)) {
      allErrors.push(`${entry.file}: id 重复（另一处：${seenIds.get(id)}）`);
    } else {
      seenIds.set(id, entry.file);
    }
  }
  if (entry.data?.status === 'reviewed') reviewed++;
  else if (entry.data?.status === 'deprecated') deprecated++;
  else draft++;

  const { errors, warnings } = validateEntry(entry, allIds);
  for (const msg of errors) allErrors.push(`${entry.file}: ${msg}`);
  for (const msg of warnings) allWarnings.push(`${entry.file}: ${msg}`);
}

for (const w of allWarnings) console.warn(`WARN  ${w}`);
for (const e of allErrors) console.error(`ERROR ${e}`);

console.log(
  `[validate] 条目 ${entries.length}：reviewed ${reviewed} / draft ${draft} / deprecated ${deprecated}；` +
  `错误 ${allErrors.length}，警告 ${allWarnings.length}`,
);

if (allErrors.length > 0) process.exit(1);
