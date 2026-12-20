import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

import { alias } from './build/aliases'
import { firstPaint } from './build/firstPaint'
import { iconLibrary } from './build/iconLibrary'
export default defineConfig({
  plugins: [vue(), firstPaint(), iconLibrary()],
  resolve: { alias },
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? 'dev') },
  build: { target: 'chrome92', cssTarget: 'chrome92' },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
})
