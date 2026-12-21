/**
 * @file 中文文档导航、本地搜索与仓库路径展示。
 * @author SGJ
 */
import { defineConfig } from 'vitepress'

import { buildPreview, previewDev } from './preview.mjs'

export default defineConfig({
  lang: 'zh-CN',
  title: 'JSJ 开发文档',
  description: 'Vue 3 业务开发模板的页面、布局、主题与交付指南',
  head: [['link', { rel: 'icon', href: '/layers.svg', type: 'image/svg+xml' }]],
  async buildEnd({ outDir }) {
    await buildPreview(outDir)
  },
  vite: {
    server: { port: 5186 },
    plugins: [
      previewDev,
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
    config(md) {
      // 为表格保留表头，窄屏时每条记录按字段纵向排列。
      md.core.ruler.after('inline', 'field-labels', ({ tokens }) => {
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
      { text: '开发指南', link: '/development' },
      { text: '页面布局', link: '/layout', activeMatch: '^/layout(?:/|$|\\.)' },
      {
        text: '接口参考',
        items: [
          { text: 'Layout 组件 API', link: '/layout/api' },
          { text: '布局配置 API', link: '/layout/config' },
          { text: 'DockLayout 组件 API', link: '/dock-layout/api' },
          { text: '主题 API', link: '/theme/api' },
          { text: '离线图标', link: '/icons' },
        ],
      },
      { text: '离线交付', link: '/offline' },
    ],
    sidebar: [
      {
        text: '业务开发',
        items: [
          { text: '业务开发指南', link: '/development' },
          { text: '离线图标', link: '/icons' },
        ],
      },
      {
        text: '拖拽布局 · DockLayout',
        items: [
          { text: '使用示例与操作', link: '/dock-layout' },
          { text: '拖拽操作示例', link: '/dock-layout/drag' },
          { text: '联动组与独立窗口', link: '/dock-layout/linkage' },
          { text: '组件与方法 API', link: '/dock-layout/api' },
        ],
      },
      {
        text: '页面布局 · Layout',
        items: [
          { text: '布局对比与试用', link: '/layout' },
          { text: '布局设计器', link: '/layout/designer' },
          { text: '接入路由布局', link: '/layout/quick-start' },
          { text: '菜单与页面缓存', link: '/layout/menus' },
          { text: '普通布局外观', link: '/layout/appearance' },
          { text: '工业导航与背景', link: '/layout/industrial' },
          { text: '偏好设置与主题', link: '/layout/preferences' },
          { text: '组件 API', link: '/layout/api' },
          { text: '配置 API', link: '/layout/config' },
          { text: '生产打包与排错', link: '/layout/release' },
        ],
      },
      {
        text: '主题',
        items: [
          { text: '调试与发布', link: '/theme-guide' },
          { text: '主题实验室', link: '/theme/lab' },
          { text: '配置与主题 API', link: '/theme/api' },
          { text: '页面接入与扩展', link: '/theme' },
        ],
      },
      {
        text: '维护与交付',
        items: [
          { text: '基础架构维护', link: '/architecture' },
          { text: '离线安装与排错', link: '/offline' },
          { text: '验收记录', link: '/acceptance' },
        ],
      },
    ],
    outline: { label: '本页目录', level: [2, 3] },
    docFooter: { prev: '上一页', next: '下一页' },
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    darkModeSwitchLabel: '外观',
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
