/**
 * @file 将隔离的布局预览随静态文档发布。开发时只在首次访问示例时编译。
 * @author SGJ
 */
import vue from '@vitejs/plugin-vue'
import { extname, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { build } from 'vite'

import { alias } from '../../build/aliases'
import { iconLibrary } from '../../build/iconLibrary'

const root = fileURLToPath(new URL('../../tools/layout-studio/preview', import.meta.url))
/** 使用相对资源地址，兼容部署在任意文档子目录。 */
export function buildPreview(outDir) {
  return build({
    root,
    configFile: false,
    publicDir: false,
    base: './',
    logLevel: 'error',
    resolve: { alias },
    plugins: [vue(), iconLibrary('')],
    build: {
      write: !!outDir,
      outDir: outDir && resolve(outDir, 'layout-preview'),
      emptyOutDir: true,
      target: 'chrome92',
      minify: !!outDir,
    },
  })
}
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
}
/** 开发服务只提供内存构建中的文件，布局或主题源码变化后重新生成。 */
export const previewDev = {
  name: 'layout-preview',
  apply: 'serve',
  configureServer(server) {
    let pending
    server.watcher.add([root, alias['@']])
    server.watcher.on('change', (file) => {
      if (file.startsWith(root) || file.startsWith(alias['@'])) pending = undefined
    })
    server.middlewares.use('/layout-preview/', async (req, res, next) => {
      try {
        pending ??= buildPreview().then(
          (result) => new Map(result.output.map((f) => [f.fileName, f])),
        )
        const path = req.url.slice(1).split('?')[0] || 'index.html'
        const file = (await pending).get(path)
        if (!file) return next()
        res.setHeader('Content-Type', types[extname(path)] ?? 'application/octet-stream')
        res.end(file.type === 'asset' ? file.source : file.code)
      } catch (error) {
        pending = undefined
        next(error)
      }
    })
  },
}
