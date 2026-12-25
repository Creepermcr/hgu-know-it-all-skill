// https://vitepress.dev/guide/custom-theme
import { h } from 'vue'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { useData } from 'vitepress'
import './styles/index.css'
import './styles/entry.css'
// 引入时间线样式
import 'vitepress-markdown-timeline/dist/theme/index.css';

/** 条目页顶部显示 frontmatter.title / summary（正文按 schema 不写 H1） */
const EntryHeader = () => {
  const { frontmatter } = useData()
  if (!frontmatter.value || !frontmatter.value.kind) return null
  return h('header', { class: 'hgu-entry-head' }, [
    h('h1', { class: 'hgu-entry-title' }, String(frontmatter.value.title ?? '')),
    frontmatter.value.summary
      ? h('p', { class: 'hgu-entry-summary' }, String(frontmatter.value.summary))
      : null,
  ])
}

export default {
  extends: DefaultTheme,
  Layout: () => {
    return h(DefaultTheme.Layout, null, {
      'doc-before': () => h(EntryHeader),
    })
  },
  enhanceApp({ app, router, siteData }) {
  }
} satisfies Theme
