/** 对应 config.mjs 提供给文档主题的目录信息。 */
export interface DocsTheme {
  sidebar: {
    id: string
    title: string
    summary?: string
    items: { text: string; link: string; short?: string }[]
  }[]
}
