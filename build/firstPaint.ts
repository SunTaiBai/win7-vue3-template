// 在开发服务器启动和生产构建时执行项目配置校验，避免把错误配置发布到浏览器。
import '../src/config/theme'
import '../src/config/themes/common'

import { buildSync } from 'esbuild'

import type { Plugin } from 'vite'
export function firstPaint(): Plugin {
  return {
    name: 'first-paint',
    transformIndexHtml(html) {
      const code = buildSync({
        entryPoints: ['src/core/theme/first.ts'],
        bundle: true,
        write: false,
        target: 'chrome92',
        minify: true,
      }).outputFiles[0]?.text
      if (!code) {
        throw new Error('Missing theme bootstrap')
      }
      // Keep the encoding declaration inside the first 1024 bytes.
      return html.replace(
        /<meta charset="UTF-8"\s*\/?>/i,
        (meta) => `${meta}\n    <script>${code}</script>`,
      )
    },
  }
}
