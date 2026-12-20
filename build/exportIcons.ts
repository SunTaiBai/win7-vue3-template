import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { iconFiles } from './iconLibrary'
const names = process.argv.slice(2)
const files = iconFiles(names.length ? new Set(names) : undefined)
for (const [name, source] of files) {
  const path = resolve('dist/icon-library', name)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, source)
}
process.stdout.write(`已导出 ${files.size - 2} 个图标至 dist/icon-library\n`)
