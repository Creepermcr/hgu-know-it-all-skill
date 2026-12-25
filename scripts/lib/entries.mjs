import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter, extractSections } from './frontmatter.mjs';
import {
  KINDS,
  CATEGORIES,
  AUDIENCES,
  STATUSES,
  REQUIRED_FIELDS,
  ALLOWED_FIELDS,
  REQUIRED_SECTIONS,
  ID_PATTERN,
  DATE_PATTERN,
} from './constants.mjs';

export function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function loadEntries(contentDir) {
  const root = path.resolve(contentDir);
  const files = [];
  if (!fs.existsSync(root)) return files;
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir).sort()) {
      if (name.startsWith('.')) continue;
      const abs = path.join(dir, name);
      const st = fs.statSync(abs);
      if (st.isDirectory()) {
        walk(abs);
      } else if (name.endsWith('.md') && !name.startsWith('_') && !(dir === root && name === 'index.md')) {
        files.push(abs);
      }
    }
  };
  walk(root);
  return files.map((file) => {
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = parseFrontmatter(raw);
    const rel = path.relative(root, file).split(path.sep).join('/');
    return {
      file: rel,
      raw,
      data: parsed.data,
      body: parsed.body,
      parseErrors: parsed.errors,
    };
  });
}

export function validateEntry(entry, allIds) {
  const errors = [];
  const warnings = [];
  const { file, data, body } = entry;

  errors.push(...entry.parseErrors);
  if (!data || typeof data !== 'object') {
    return { errors, warnings };
  }

  for (const key of Object.keys(data)) {
    if (!ALLOWED_FIELDS.includes(key)) {
      errors.push(`未知字段：${key}`);
    }
  }
  for (const key of REQUIRED_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(data, key)) {
      errors.push(`缺少必填字段：${key}`);
    }
  }

  const id = data.id;
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
    errors.push(`id 必须是 kebab-case：${JSON.stringify(id)}`);
  } else if (id.length > 64) {
    errors.push('id 超过 64 字符');
  }

  if (typeof data.title !== 'string' || data.title.length < 4 || data.title.length > 60) {
    errors.push('title 长度需在 4–60 字之间');
  }
  if (typeof data.summary !== 'string' || data.summary.length < 8 || data.summary.length > 120) {
    errors.push('summary 长度需在 8–120 字之间');
  }
  if (!KINDS.includes(data.kind)) {
    errors.push(`kind 取值非法：${JSON.stringify(data.kind)}`);
  }
  if (!CATEGORIES.includes(data.category)) {
    errors.push(`category 取值非法：${JSON.stringify(data.category)}`);
  }
  if (!STATUSES.includes(data.status)) {
    errors.push(`status 取值非法：${JSON.stringify(data.status)}`);
  }

  if (!Array.isArray(data.tags) || data.tags.length < 1 || data.tags.length > 8) {
    errors.push('tags 需为 1–8 个字符串的数组');
  } else {
    if (data.tags.some((t) => typeof t !== 'string' || t.length < 1 || t.length > 20)) {
      errors.push('tags 单项需为 1–20 字的字符串');
    }
    if (new Set(data.tags).size !== data.tags.length) {
      errors.push('tags 存在重复项');
    }
  }

  if (!Array.isArray(data.audience) || data.audience.length < 1) {
    errors.push('audience 至少需要一项');
  } else {
    if (data.audience.some((a) => !AUDIENCES.includes(a))) {
      errors.push('audience 只能取 all / freshman / undergraduate / graduate');
    }
    if (new Set(data.audience).size !== data.audience.length) {
      errors.push('audience 存在重复项');
    }
  }

  if (!isValidDate(data.updated_at)) {
    errors.push(`updated_at 需为 YYYY-MM-DD：${JSON.stringify(data.updated_at)}`);
  }
  if (data.expires_at !== undefined && data.expires_at !== null && data.expires_at !== '') {
    if (!isValidDate(data.expires_at)) {
      errors.push(`expires_at 需为 YYYY-MM-DD 或 null：${JSON.stringify(data.expires_at)}`);
    } else if (isValidDate(data.updated_at) && data.expires_at < data.updated_at) {
      warnings.push('expires_at 早于 updated_at');
    }
  }

  if (data.source_url !== undefined && data.source_url !== null && data.source_url !== '') {
    if (typeof data.source_url !== 'string' || !/^https?:\/\//i.test(data.source_url)) {
      errors.push('source_url 必须为空或 http(s) 链接');
    }
  }
  // 与 Starlight 的 draft 字段同步：非 reviewed 的条目不允许进入生产构建
  if (data.status !== 'reviewed' && data.draft !== true) {
    errors.push('非 reviewed 条目必须写 draft: true（Starlight 生产构建不渲染草稿）');
  }
  if (data.status === 'reviewed' && data.draft === true) {
    errors.push('status=reviewed 时不能保留 draft: true');
  }
  if (data.related !== undefined) {
    if (!Array.isArray(data.related)) {
      errors.push('related 需为 id 数组');
    } else {
      for (const rel of data.related) {
        if (typeof rel !== 'string' || !ID_PATTERN.test(rel)) {
          errors.push(`related 中的 id 非法：${JSON.stringify(rel)}`);
        } else if (!allIds.has(rel)) {
          errors.push(`related 指向不存在的条目：${rel}`);
        }
      }
    }
  }

  // 路径约束：content/<category>/<id>.md
  const parts = file.split('/');
  if (parts.length !== 2) {
    errors.push('条目必须放在 content/<category>/<id>.md，不支持多级嵌套');
  } else {
    if (data.category && parts[0] !== data.category) {
      errors.push(`目录 ${parts[0]}/ 与 category=${data.category} 不一致`);
    }
    if (id && parts[1] !== `${id}.md`) {
      errors.push(`文件名 ${parts[1]} 与 id=${id} 不一致`);
    }
  }

  // 正文结构约束
  const { sections, h1 } = extractSections(body);
  if (h1.length > 0) {
    errors.push('正文不要写一级标题（# ），标题由 frontmatter.title 生成');
  }
  if (body.trim().length === 0) {
    errors.push('正文为空');
  }
  const requiredGroups = REQUIRED_SECTIONS[data.kind] ?? [];
  for (const group of requiredGroups) {
    if (!group.some((name) => sections.includes(name))) {
      errors.push(`kind=${data.kind} 缺少二级小节：${group.map((n) => '## ' + n).join(' 或 ')}`);
    }
  }
  if (requiredGroups.length > 0 && sections[0] !== '结论') {
    errors.push('第一个二级小节必须是「## 结论」');
  }

  // 复核要求
  if (data.status === 'reviewed') {
    if (typeof data.verified_by !== 'string' || data.verified_by.trim() === '') {
      errors.push('status=reviewed 时 verified_by 必填');
    }
    if (typeof data.dept !== 'string' || data.dept.trim() === '') {
      errors.push('status=reviewed 时 dept 必填');
    }
    const basis = body.split(/^##\s+依据\s*$/m)[1] ?? '';
    const hasSource =
      (typeof data.source_url === 'string' && data.source_url.trim() !== '') ||
      /https?:\/\//i.test(basis) ||
      /旧文档|原始资料|官方|通知/.test(basis);
    if (!hasSource) {
      errors.push('status=reviewed 时「## 依据」需写明可核验的出处或链接');
    }
  }

  return { errors, warnings };
}
