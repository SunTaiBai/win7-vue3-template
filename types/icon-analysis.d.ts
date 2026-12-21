/** 开发页和命令行共享的图标引用数据。不进入业务运行时。 */
export interface IconSite {
  name: string
  file: string
  line: number
  column: number
  snippet: string
  editor: string
}

export interface IconUsage {
  references: IconSite[]
  dynamic: IconSite[]
  extra: string[]
}
