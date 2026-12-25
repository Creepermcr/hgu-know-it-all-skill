import { defineConfig } from 'vitepress'
import timeline from 'vitepress-markdown-timeline';
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const contentDir = path.resolve(__dirname, '../content');

const time = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) + ' GMT+8:00';

const CATEGORIES = [
  { dir: 'entrance', label: '入学' },
  { dir: 'study', label: '学习' },
  { dir: 'campus', label: '校园' },
  { dir: 'life', label: '生活' },
  { dir: 'policy', label: '政策' },
  { dir: 'about', label: '关于' },
];

function readMeta(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = m ? m[1] : '';
  const pick = (key) => {
    const mm = fm.match(new RegExp(`^${key}:\\s*(.*)$`, 'm'));
    if (!mm) return '';
    return mm[1].trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
  };
  return {
    title: pick('title'),
    summary: pick('summary'),
    status: pick('status'),
    draft: /^draft:\s*true\s*$/m.test(fm),
  };
}

const sidebar = [];
const draftExcludes = [];
for (const cat of CATEGORIES) {
  const dir = path.join(contentDir, cat.dir);
  if (!fs.existsSync(dir)) continue;
  const items = [];
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith('.md')) continue;
    const meta = readMeta(path.join(dir, name));
    if (meta.status !== 'reviewed') {
      draftExcludes.push(`${cat.dir}/${name}`);
      continue;
    }
    const slug = name.replace(/\.md$/, '');
    items.push({ text: meta.title || slug, link: `/${cat.dir}/${slug}` });
  }
  items.sort((a, b) => a.text.localeCompare(b.text, 'zh-CN'));
  if (items.length) sidebar.push({ text: cat.label, collapsed: true, items });
}

// 生产构建时屏蔽非 reviewed 条目（与 validator 的 draft 门禁一致）
const isBuild = process.argv.includes('build');

export default defineConfig({
  base: "/",
  srcDir: './content',
  cleanUrls: true,
  srcExclude: isBuild ? draftExcludes : [],
  title: "河地大知识库",
  description: "河地大知识库 · 每条一个原子问题：结论、步骤、依据",
  head: [
    ['link', { rel: 'icon', href: '/head.png' }],
    ['link', { rel: 'apple-touch-icon', href: '/head.png' }],
    ['link', { rel: 'describedby', href: '/llms.txt' }],
    ['meta', { name: 'mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'apple-mobile-web-app-title', content: '河地大知识库' }],
    [
      'meta',
      { name: 'apple-mobile-web-app-status-bar-style', content: 'black' },
    ],
  ],
  lang: "zh-CN",
  vite: {
    publicDir: path.resolve(__dirname, '../public'),
  },

  markdown: {
    container: {
      tipLabel: '💡 提示',
      warningLabel: '⚠️ 注意',
      dangerLabel: '‼️ 警告',
      infoLabel: '📖 信息',
      detailsLabel: '📜 详细信息',
    },
    config: (md) => {
      md.use(timeline)
    }
  },

  themeConfig: {
    outline: {
      label: '页面导航',
      level: [2, 3],
    },
    sidebar,

    docFooter: {
      prev: false,
      next: false
    },

    darkModeSwitchLabel: '外观',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '返回顶部',

    editLink: {
      pattern: "https://github.com/Creepermcr/maphgu-knowledgebase/edit/main/content/:path",
      text: "在 GitHub 上编辑此页",
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/Creepermcr/maphgu-knowledgebase' }
    ],

    footer: {
      message: '使用 VitePress 构建，基于 <a href="https://survive-hfut.cc/">Survive-HFUT</a> 改编<br>' + '最后更新：' + time,
      copyright: '原作品采用 CC BY-SA 4.0 授权，未做特别声明的内容，均按照此协议进行分发<br><a href="https://beian.miit.gov.cn/">吉ICP备2025033116号-1</a><br><a href="https://www.beian.gov.cn/portal/registerSystemInfo?recordcode=22038102000335">吉公网安备22038102000335号</a>'
    }
  }
})
