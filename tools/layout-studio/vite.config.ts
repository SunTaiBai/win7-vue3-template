import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

import { alias } from '../../build/aliases'
export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'layout-studio-entry',
      transformIndexHtml(_, context) {
        if (context.path.startsWith('/tools/layout-studio/')) {
          return [
            {
              tag: 'script',
              attrs: { type: 'module', src: '/tools/layout-studio/main.ts' },
              injectTo: 'body',
            },
          ]
        }
        return []
      },
    },
  ],
  optimizeDeps: { entries: ['tools/layout-studio/main.ts'] },
  resolve: { alias },
  server: { host: '127.0.0.1' },
  cacheDir: 'node_modules/.vite-layout',
})
