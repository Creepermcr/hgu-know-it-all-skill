function parseScalar(raw) {
  const s = raw.trim();
  if (s === '') return '';
  if (s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (
    (s.startsWith('"') && s.endsWith('"') && s.length >= 2) ||
    (s.startsWith("'") && s.endsWith("'") && s.length >= 2)
  ) {
    const inner = s.slice(1, -1);
    if (s.startsWith('"')) {
      return inner.replace(/\\(["\\nrt])/g, (_, c) => {
        if (c === 'n') return '\n';
        if (c === 't') return '\t';
        if (c === 'r') return '\r';
        return c;
      });
    }
    return inner.replace(/''/g, "'");
  }
  return s;
}

function splitInlineArray(inner) {
  const parts = [];
  let cur = '';
  let quote = '';
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      cur += ch;
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === ',') {
      parts.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim() !== '') parts.push(cur);
  return parts.map(parseScalar);
}

export function parseFrontmatter(raw) {
  const errors = [];
  const text = String(raw).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  if (lines[0].trim() !== '---') {
    return { data: null, body: text, errors: ['缺少 frontmatter（文件必须以 --- 开头）'] };
  }
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') {
      end = i;
      break;
    }
  }
  if (end === -1) {
    return { data: null, body: text, errors: ['frontmatter 未闭合（缺少结束的 ---）'] };
  }

  const data = {};
  let i = 1;
  while (i < end) {
    const line = lines[i];
    if (line.trim() === '' || line.trim().startsWith('#')) {
      i++;
      continue;
    }
    if (/^\s/.test(line)) {
      errors.push(`frontmatter 第 ${i + 1} 行缩进异常：${line.trim()}`);
      i++;
      continue;
    }
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*):(?:\s*(.*))?$/);
    if (!m) {
      errors.push(`frontmatter 第 ${i + 1} 行无法解析：${line}`);
      i++;
      continue;
    }
    const key = m[1];
    const rest = (m[2] ?? '').trim();
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      errors.push(`frontmatter 字段重复：${key}`);
    }
    if (rest === '') {
      const items = [];
      let j = i + 1;
      while (j < end) {
        const sub = lines[j];
        if (sub.trim() === '' || sub.trim().startsWith('#')) {
          j++;
          continue;
        }
        const item = sub.match(/^\s+-\s*(.*)$/);
        if (!item) break;
        items.push(parseScalar(item[1]));
        j++;
      }
      if (items.length > 0) {
        data[key] = items;
        i = j;
        continue;
      }
      data[key] = '';
      i++;
      continue;
    }
    if (rest.startsWith('[')) {
      if (!rest.endsWith(']')) {
        errors.push(`frontmatter 字段 ${key} 的数组未在同一行闭合`);
        data[key] = [];
      } else {
        data[key] = splitInlineArray(rest.slice(1, -1));
      }
      i++;
      continue;
    }
    data[key] = parseScalar(rest);
    i++;
  }

  const body = lines.slice(end + 1).join('\n').replace(/^\s*\n/, '').trimEnd() + '\n';
  return { data, body, errors };
}

export function extractSections(body) {
  const sections = [];
  const h1 = [];
  for (const line of body.split('\n')) {
    const m2 = line.match(/^##\s+(.+?)\s*$/);
    if (m2) {
      sections.push(m2[1]);
      continue;
    }
    const m1 = line.match(/^#\s+\S/);
    if (m1) h1.push(line);
  }
  return { sections, h1 };
}
