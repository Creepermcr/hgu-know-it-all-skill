import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'https://docs.hgu.life',
  integrations: [
    starlight({
      title: '河地大知识库',
      description: '河北地质大学校园知识条目：每条一个原子问题，人能读，AI 能调。',
      favicon: '/head.png',
      locales: {
        root: { label: '简体中文', lang: 'zh-CN' },
      },
      sidebar: [
        { label: '入学', items: [{ autogenerate: { directory: 'entrance' } }] },
        { label: '生活', items: [{ autogenerate: { directory: 'life' } }] },
      ],
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/Creepermcr/maphgu-knowledgebase',
        },
      ],
      head: [
        { tag: 'link', attrs: { rel: 'describedby', href: '/llms.txt' } },
      ],
    }),
  ],
});
