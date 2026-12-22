/**
 * @file 中文文档导航、本地搜索与仓库路径展示。
 * @author SGJ
 */
import { transformWithEsbuild } from 'vite'
import { defineConfig } from 'vitepress'

import { browserTarget } from '../../build/browser'
import { buildPreview, previewDev } from './preview.mjs'

// 侧栏决定阅读顺序。顶栏从同一份目录提取入口，工具页仍留在所属专题内。
const guides = [
  {
    id: 'start',
    text: '入门指南',
    collapsed: false,
    items: [
      { text: '快速开始', link: '/getting-started' },
      { text: '业务开发指南', link: '/development' },
      { text: '离线图标', link: '/icons' },
    ],
  },
  {
    id: 'layout',
    text: '页面布局',
    summary: '配置导航、菜单和标签页。',
    collapsed: false,
    items: [
      { text: '布局对比与试用', link: '/layout' },
      { text: '接入路由布局', link: '/layout/quick-start' },
      { text: '菜单与页面缓存', link: '/layout/menus' },
      { text: '普通布局外观', link: '/layout/appearance' },
      { text: '工业导航与背景', link: '/layout/industrial' },
      { text: '偏好设置与主题', link: '/layout/preferences' },
      { text: '布局设计器', link: '/layout/designer', tool: true },
    ],
  },
  {
    id: 'dock',
    text: '拖拽工作台',
    summary: '组合面板，跨窗口拖放与联动。',
    collapsed: false,
    items: [
      { text: '工作台接入', link: '/dock-layout' },
      { text: '菜单、副屏与默认布局', link: '/dock-layout/integration' },
      { text: '拖拽操作示例', link: '/dock-layout/drag' },
      { text: '联动组与独立窗口', link: '/dock-layout/linkage' },
    ],
  },
  {
    id: 'theme',
    text: '主题样式',
    summary: '调试组件配色，导出默认主题。',
    collapsed: true,
    items: [
      { text: '调试与发布', link: '/theme-guide' },
      { text: '页面接入与扩展', link: '/theme' },
      { text: '主题实验室', link: '/theme/lab', tool: true },
    ],
  },
]
const api = {
  id: 'api',
  text: 'API 参考',
  collapsed: true,
  items: [
    { text: 'Layout 组件 API', short: 'Layout 组件', link: '/layout/api' },
    { text: '布局配置 API', short: '布局配置', link: '/layout/config' },
    { text: 'DockLayout 组件 API', short: 'DockLayout', link: '/dock-layout/api' },
    { text: '主题 API', short: '主题', link: '/theme/api' },
  ],
}
const delivery = {
  id: 'delivery',
  text: '工程交付',
  collapsed: true,
  items: [
    { text: '基础架构维护', short: '基础架构', link: '/architecture' },
    { text: '生产打包与排错', short: '生产打包', link: '/layout/release' },
    { text: '离线安装与排错', short: '离线安装', link: '/offline' },
    { text: '验收记录', short: '验收记录', link: '/acceptance' },
  ],
}

export default defineConfig({
  lang: 'zh-CN',
  title: 'JSJ 开发文档',
  description: 'Vue 3 业务开发模板的页面、布局、主题与交付指南',
  head: [['link', { rel: 'icon', href: '/layers.svg', type: 'image/svg+xml' }]],
  async buildEnd({ outDir }) {
    await buildPreview(outDir)
  },
  vite: {
    build: { target: browserTarget, cssTarget: browserTarget },
    optimizeDeps: { exclude: ['tabbable'], esbuildOptions: { target: browserTarget } },
    server: { host: '127.0.0.1', port: 5186 },
    plugins: [
      previewDev,
      {
        // build.target 不处理开发服务的 HMR 客户端和 Vue、Markdown 编译结果。
        name: 'docs-dev-chromium72',
        apply: 'serve',
        enforce: 'post',
        transform(code, id, options) {
          const file = id.split('?')[0]
          if (options?.ssr || id.includes('type=style') || !/\.(?:[cm]?[jt]s|vue|md)$/.test(file))
            return
          // Chromium 72 展开 Vue 的只读代理时可能丢失属性，导致开发页的导航和侧栏为空。
          const mergesTheme = file.endsWith('/vitepress/dist/client/shared.js')
          if (!mergesTheme && !/\?\.|\?\?|&&=|\|\|=/.test(code)) return
          return transformWithEsbuild(code, id, {
            loader: 'js',
            target: browserTarget,
            supported: mergesTheme ? { 'object-rest-spread': false } : undefined,
          })
        },
      },
      {
        // 72 的 :not() 不支持后代选择器。保留 tabbable 的 inert 祖先检查。
        name: 'docs-search-chromium72',
        transform(code, id) {
          if (!id.split('?')[0].endsWith('/tabbable/dist/index.esm.js')) return
          if (!code.includes('candidates.filter(filter)') || !code.includes('var _isInert =')) {
            this.error('tabbable 已变更，请复核搜索框的 Chromium 72 焦点兼容处理')
          }
          return code
            .replaceAll(':not([inert] *)', '')
            .replace(
              'candidates.filter(filter)',
              'candidates.filter(node => !_isInert(node) && filter(node))',
            )
        },
      },
      {
        // VitePress 1.6.4 用 :where() 查询大纲标题，Chromium 72 会直接抛出异常。
        name: 'docs-outline-chromium72',
        transform(code, id) {
          const file = id.split('?')[0]
          if (!file.endsWith('/vitepress/dist/client/theme-default/composables/outline.js')) return
          return code.replace(
            '.VPDoc :where(h1,h2,h3,h4,h5,h6)',
            '.VPDoc h1, .VPDoc h2, .VPDoc h3, .VPDoc h4, .VPDoc h5, .VPDoc h6',
          )
        },
      },
      {
        // 开发页的 head 在客户端挂载，浏览器可能先请求默认站点图标。
        name: 'docs-dev-favicon',
        configureServer(server) {
          server.middlewares.use((request, response, next) => {
            if (request.url === '/favicon.ico') request.url = '/layers.svg'
            next()
          })
        },
      },
    ],
  },
  markdown: {
    lineNumbers: true,
    config(md) {
      // 为表格保留表头，窄屏时每条记录按字段纵向排列。
      md.core.ruler.after('inline', 'field-labels', ({ tokens, env }) => {
        let headers = []
        let column = 0
        for (const [index, token] of tokens.entries()) {
          if (token.type === 'table_open') {
            headers = []
          } else if (token.type === 'th_open') {
            headers.push(tokens[index + 1].content.replaceAll('`', ''))
          } else if (token.type === 'tr_open') {
            column = 0
          } else if (token.type === 'td_open') {
            // 工作台接口表的首列既是检索名称，也是指向具体方法或字段的链接。
            if (column === 0 && env.frontmatter?.pageClass === 'dock-reference') {
              const name = tokens[index + 1].children
                ?.find((part) => part.type === 'code_inline')
                ?.content.match(/^[\w-]+/)?.[0]
              if (name) {
                const row = tokens[index - 1]
                row.attrSet('id', `${headers[0]}-${name}`)
                row.attrSet('tabindex', '-1')
              }
            }
            token.attrSet('data-label', headers[column++])
          }
        }
      })
      // 独立部署时无法访问仓库文件，保留说明并展示可复制的项目路径。
      md.core.ruler.before('inline', 'source-paths', ({ tokens }) => {
        for (const token of tokens) {
          if (token.type === 'inline') {
            token.content = token.content.replace(
              /\[([^\]]+)\]\((?:\.\.\/)+((?:(?:src|build|types|tools|tests|\.vscode)\/[^)]+)|(?:tailwind\.config\.ts|tsconfig\.json))\)/g,
              (_, label, path) => (label === path ? `\`${path}\`` : `${label}（\`${path}\`）`),
            )
          }
        }
      })
    },
  },
  themeConfig: {
    logo: '/layers.svg',
    skipToContentLabel: '跳转到正文',
    nav: [
      { text: '首页', link: '/' },
      {
        text: '开发指南',
        items: guides.map(({ text, items }) => ({
          text,
          items: items.filter((item) => !item.tool),
        })),
      },
      { text: api.text, items: api.items },
      {
        text: '在线工具',
        items: guides.flatMap(({ items }) => items.filter((item) => item.tool)),
      },
      { text: delivery.text, items: delivery.items },
    ],
    // 默认侧栏允许标题内嵌 HTML，保留纯文本供首页和面包屑复用。
    sidebar: [...guides, api, delivery].map((group) => ({
      ...group,
      title: group.text,
      text: `<svg class="topic-icon ${group.id}" aria-hidden="true"><use href="#topic-${group.id}"/></svg>${group.text}`,
    })),
    outline: { label: '本页目录', level: [2, 3] },
    docFooter: { prev: '上一页', next: '下一页' },
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    darkModeSwitchLabel: '外观',
    darkModeSwitchTitle: '切换到深色模式',
    lightModeSwitchTitle: '切换到浅色模式',
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            noResultsText: '未找到相关内容',
            resetButtonTitle: '清空搜索',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
          },
        },
      },
    },
  },
})
