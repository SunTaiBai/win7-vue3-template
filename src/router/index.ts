import { title } from '@/config/app'

import type { Component } from 'vue'
import type { RouteRecordRaw } from 'vue-router'

// 新增页面时在这里追加路由。页面按需加载，meta.title 用于浏览器标题。
export const routes: RouteRecordRaw[] = [
  { path: '/', component: () => import('@/views/PortalPage.vue'), meta: { title: 'JSJ 工作台' } },
  { path: '/theme', component: () => import('@/views/home/index.vue'), meta: { title } },
]

// 仅开发环境注册演示。业务接入时，在 routes 中添加同样的父子结构即可。
if (import.meta.env.DEV) {
  const [studio] = Object.values(
    import.meta.glob<Component>('../../tools/layout-studio/StudioApp.vue', { import: 'default' }),
  )
  if (studio)
    routes.push({
      path: '/layout-studio',
      name: 'layout-studio',
      component: studio,
      meta: { title: '布局工作台' },
    })
  routes.push({
    path: '/layout-demo',
    component: () => import('@/views/layout-demo/DemoLayout.vue'),
    redirect: '/layout-demo/overview',
    children: [
      {
        path: 'overview',
        component: () => import('@/views/layout-demo/OverviewPage.vue'),
        meta: { title: '运行概览', icon: 'layers', affix: true },
      },
      {
        path: 'devices',
        meta: { title: '设备管理', icon: 'system' },
        redirect: '/layout-demo/devices/list',
        children: [
          {
            path: 'list',
            component: () => import('@/views/layout-demo/DevicePage.vue'),
            meta: { title: '设备列表' },
          },
          {
            path: 'maintenance',
            component: () => import('@/views/layout-demo/DevicePage.vue'),
            props: { maintenance: true },
            meta: { title: '检修记录' },
          },
        ],
      },
      {
        path: 'guide',
        component: () => import('@/views/layout-demo/GuidePage.vue'),
        meta: { title: '接入说明', icon: 'light' },
      },
      { path: 'home', redirect: '/', meta: { title: '返回首页', icon: 'open' } },
    ],
  })
}

routes.push({ path: '/:pathMatch(.*)*', redirect: '/' })
