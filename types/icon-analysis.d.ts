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

/** 真正执行生产构建后得到的结果。字节数只统计 SVG 原文件。 */
export interface IconReport extends IconUsage {
  total: number
  missing: string[]
  retained: string[]
  sizes: Record<string, number>
  error?: string
}
