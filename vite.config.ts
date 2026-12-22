/**
 * @file 开发服务器、资源插件与生产构建配置。
 * @author SGJ
 */
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

import { alias } from './build/aliases'
import { browserTarget } from './build/browser'
import { firstPaint } from './build/firstPaint'
import { iconLibrary } from './build/iconLibrary'
export default defineConfig({
  /** 依次启用 Vue、首屏主题与离线图标处理。 */
  plugins: [vue(), firstPaint(), iconLibrary()],
  resolve: { alias },
  /** 将项目版本号注入客户端。 */
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? 'dev') },
  /** 脚本与样式使用相同的浏览器兼容基线。 */
  build: { target: browserTarget, cssTarget: browserTarget },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
})
