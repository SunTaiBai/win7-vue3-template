import { title } from '@/config/app'

import type { RouteRecordRaw } from 'vue-router'

// 新增页面时在这里追加路由。页面按需加载，meta.title 用于浏览器标题。
export const routes: RouteRecordRaw[] = [
  { path: '/', component: () => import('@/views/home/index.vue'), meta: { title } },
]
