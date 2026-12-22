/**
 * @file 首屏主题内联脚本插件。
 * @author SGJ
 */
// 在开发服务器启动和生产构建时执行项目配置校验，避免把错误配置发布到浏览器。
import '../src/config/theme'
import '../src/config/themes/common'

import { buildSync } from 'esbuild'

import { browserTarget } from './browser'

import type { Plugin } from 'vite'
/** 将主题恢复逻辑放在字符集声明之后，确保页面绘制前已有底色。 */
export function firstPaint(): Plugin {
  return {
    name: 'first-paint',
    /** 在内存中构建独立脚本并插入 HTML，缺少输出时终止构建。 */
    transformIndexHtml(html) {
      const code = buildSync({
        entryPoints: ['src/core/theme/first.ts'],
        bundle: true,
        write: false,
        target: browserTarget,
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
