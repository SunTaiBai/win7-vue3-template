/**
 * @file 安装应用级状态管理和路由插件。
 * @author SGJ
 */
import { createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'

import { routes } from '@/router'

import type { App } from 'vue'
/** 安装 Pinia 和路由，同步页面标题并返回应用的状态容器。 */
export function install(app: App) {
  const pinia = createPinia()
  const router = createRouter({ history: createWebHistory(), routes })
  router.afterEach((route) => {
    document.title = route.meta.title
  })
  app.use(pinia).use(router)
  return pinia
}
