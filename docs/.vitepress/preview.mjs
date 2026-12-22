/**
 * @file 开发时复用文档的 Vite 服务，发布时为各实验室生成独立的静态站点。
 * @author SGJ
 */
import vue from '@vitejs/plugin-vue'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { env } from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { build, normalizePath } from 'vite'

import { alias } from '../../build/aliases'
import { browserTarget } from '../../build/browser'
import { iconLibrary } from '../../build/iconLibrary'

const roots = {
  'dock-preview': fileURLToPath(new URL('./dock-preview', import.meta.url)),
  'layout-preview': fileURLToPath(new URL('../../tools/layout-studio/preview', import.meta.url)),
  'theme-preview': fileURLToPath(new URL('./theme-preview', import.meta.url)),
}
const define = { __APP_VERSION__: JSON.stringify(env.npm_package_version ?? 'dev') }

/** 使用相对资源地址，兼容部署在任意文档子目录。 */
export async function buildPreview(outDir) {
  for (const [name, root] of Object.entries(roots)) {
    await build({
      root,
      define,
      envDir: alias['~'],
      configFile: false,
      publicDir: false,
      base: './',
      logLevel: 'error',
      resolve: { alias },
      plugins: [vue(), iconLibrary('')],
      build: {
        outDir: resolve(outDir, name),
        emptyOutDir: true,
        target: browserTarget,
        cssTarget: browserTarget,
      },
    })
  }
}

/** iframe 保留独立的页面上下文，模块转换、依赖预构建和热更新交给同一个 Vite 实例。 */
export const previewDev = [
  { ...iconLibrary(''), apply: 'serve' },
  {
    name: 'docs-previews',
    apply: 'serve',
    config() {
      const entries = Object.fromEntries(
        Object.entries(roots).map(([name, root]) => [
          `/${name}/main.ts`,
          normalizePath(resolve(root, 'main.ts')),
        ]),
      )
      return {
        define,
        envDir: alias['~'],
        resolve: { alias: { ...alias, ...entries } },
        optimizeDeps: {
          include: [
            'naive-ui',
            'pinia',
            'vue-router',
            '@ctrl/tinycolor',
            '@vueuse/core',
            'clsx',
            'tailwind-merge',
            'katex',
          ],
        },
      }
    },
    // VitePress 的数据加载器可能保留已失效的模块 ID，仅把仍在模块图中的更新交给 Vite。
    handleHotUpdate: {
      order: 'post',
      handler({ modules }) {
        if (modules.some((mod) => !mod)) return modules.filter(Boolean)
      },
    },
    configureServer(server) {
      for (const [name, root] of Object.entries(roots)) {
        server.middlewares.use(`/${name}/`, async (req, res, next) => {
          const path = req.url.split('?')[0]
          if (path !== '/' && path !== '/index.html') return next()
          try {
            const html = await readFile(resolve(root, 'index.html'), 'utf8')
            const page = await server.transformIndexHtml(`/${name}/index.html`, html)
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(page)
          } catch (error) {
            next(error)
          }
        })
      }
    },
  },
]
