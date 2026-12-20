import { createRouter, createWebHistory } from 'vue-router'

import { title } from '@/config/app'
export const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/', component: () => import('@/views/home/index.vue'), meta: { title } }],
})
router.afterEach((route) => {
  document.title = route.meta.title
})
