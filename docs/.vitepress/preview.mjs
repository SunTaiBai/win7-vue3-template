/**
 * @file 将各实验室的预览随文档发布。开发时按入口独立编译、缓存。
 * @author SGJ
 */
import vue from '@vitejs/plugin-vue'
import { extname, resolve } from 'node:path'
import { env } from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { build } from 'vite'

import { alias } from '../../build/aliases'
import { iconLibrary } from '../../build/iconLibrary'

const roots = {
  'dock-preview': fileURLToPath(new URL('./dock-preview', import.meta.url)),
  'layout-preview': fileURLToPath(new URL('../../tools/layout-studio/preview', import.meta.url)),
  'theme-preview': fileURLToPath(new URL('./theme-preview', import.meta.url)),
}

export async function buildPreview(outDir) {
  for (const name of Object.keys(roots)) await buildEntry(name, outDir)
}

/** 使用相对资源地址，兼容部署在任意文档子目录。 */
function buildEntry(name, outDir) {
  return build({
    root: roots[name],
    define: { __APP_VERSION__: JSON.stringify(env.npm_package_version ?? 'dev') },
    envDir: alias['~'],
    configFile: false,
    publicDir: false,
    base: './',
    logLevel: 'error',
    resolve: { alias },
    plugins: [vue(), iconLibrary('')],
    build: {
      write: !!outDir,
      outDir: outDir && resolve(outDir, name),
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
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
}
/** 开发服务只提供内存构建中的文件，布局或主题源码变化后重新生成。 */
export const previewDev = {
  name: 'docs-previews',
  apply: 'serve',
  configureServer(server) {
    for (const [name, root] of Object.entries(roots)) {
      let pending
      server.watcher.add([root, alias['@']])
      server.watcher.on('change', (file) => {
        if (file.startsWith(root) || file.startsWith(alias['@'])) pending = undefined
      })
      server.middlewares.use(`/${name}/`, async (req, res, next) => {
        try {
          pending ??= buildEntry(name).then(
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
    }
  },
}
