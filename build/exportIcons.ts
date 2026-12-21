/**
 * @file 导出离线图标文件与索引。
 * @author SGJ
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { iconFiles } from './iconLibrary'
/** 命令行传入的图标标识，省略时导出全部资源。 */
const names = process.argv.slice(2)
/** 相对文件名与内容的映射，包含索引和许可证。 */
const files = iconFiles(names.length ? new Set(names) : undefined)
for (const [name, source] of files) {
  const path = resolve('dist/icon-library', name)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, source)
}
const count = [...files.keys()].filter((file) => file.endsWith('.svg')).length
process.stdout.write(`已导出 ${count} 个图标至 dist/icon-library\n`)
