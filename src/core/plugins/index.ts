import { createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'

import { routes } from '@/router'

import type { App } from 'vue'
export function install(app: App) {
  const pinia = createPinia()
  const router = createRouter({ history: createWebHistory(), routes })
  router.afterEach((route) => {
    document.title = route.meta.title
  })
  app.use(pinia).use(router)
  return pinia
}
