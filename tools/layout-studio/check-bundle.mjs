/**
 * @file 未接入 Layout 时检查生产依赖图，包含异步块，不改写已有 dist。
 * @author SGJ
 */
import process from 'node:process'
import { build } from 'vite'

const result = await build({ logLevel: 'error', build: { write: false } })
const outputs = Array.isArray(result) ? result : [result]
const modules = new Set()
const images = new Set()
/** 以源文件路径识别布局，避免将业务中同名的 title.png 和 menu.png 误报为布局资源。 */
const layout =
  /\/src\/(layouts\/|layout-presets\/|views\/layout-demo\/|config\/layout(Themes|Style)\.ts)/
for (const { output } of outputs) {
  for (const file of output) {
    const chunk = file.type === 'chunk'
    const ids = chunk ? Object.keys(file.modules) : file.originalFileNames
    for (const id of ids) {
      const path = `/${id.replaceAll('\\', '/')}`
      if (!layout.test(path)) continue
      const source = path.slice(path.lastIndexOf('/src/') + 1).split('?')[0]
      if (chunk) modules.add(source)
      else images.add(source)
    }
  }
}
process.stdout.write(`${JSON.stringify({ modules: [...modules], images: [...images] }, null, 2)}\n`)
if (modules.size || images.size) {
  process.stderr.write('生产构建中检测到 Layout。若计划交付带布局的页面，可跳过此项检查。\n')
  process.exitCode = 1
}
