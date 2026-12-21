import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: 'JSJ 开发文档',
  description: 'Vue 3 业务开发模板的页面、布局、主题与交付指南',
  markdown: {
    config(md) {
      // 独立部署时无法访问仓库文件，保留说明并展示可复制的项目路径。
      md.core.ruler.before('inline', 'source-paths', ({ tokens }) => {
        for (const token of tokens) {
          if (token.type === 'inline') {
            token.content = token.content.replace(
              /\[([^\]]+)\]\(\.\.\/([^)]+)\)/g,
              (_, label, path) => (label === path ? `\`${path}\`` : `${label}（\`${path}\`）`),
            )
          }
        }
      })
    },
  },
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '开发指南', link: '/development' },
      { text: '离线交付', link: '/offline' },
    ],
    sidebar: [
      {
        text: '业务开发',
        items: [
          { text: '业务开发指南', link: '/development' },
          { text: 'Layout 使用指南', link: '/layout' },
          { text: '拖拽布局工作台', link: '/dock-layout' },
        ],
      },
      {
        text: '主题',
        items: [
          { text: '主题配置速查', link: '/theme-guide' },
          { text: '主题开发与扩展', link: '/theme' },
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
