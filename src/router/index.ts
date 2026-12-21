/**
 * @file 业务路由与开发环境演示路由注册。
 * @author SGJ
 */
import { title } from '@/config/app'

import type { RouteRecordRaw } from 'vue-router'

// 新增页面时在这里追加路由。页面按需加载，meta.title 用于浏览器标题。
export const routes: RouteRecordRaw[] = [
  { path: '/', component: () => import('@/views/PortalPage.vue'), meta: { title: 'JSJ 工作台' } },
  { path: '/theme', component: () => import('@/views/theme/index.vue'), meta: { title } },
]

// 仅开发环境注册演示。业务接入时，在 routes 中添加同样的父子结构即可。
if (import.meta.env.DEV) {
  /** 将旧版演示地址转换为当前布局路径，其他输入回退到布局入口。 */
  const legacyPath = (value: unknown) =>
    typeof value === 'string' && /^\/layout-demo(?:\/|$)/.test(value)
      ? value.replace(/^\/layout-demo/, '/layout')
      : '/layout'
  routes.push(
    {
      path: '/dock',
      component: () => import('@/views/dock-lab/index.vue'),
      meta: { title: '拖拽布局实验室' },
    },
    {
      path: '/icons',
      component: () => import('@/views/icons/IconGallery.vue'),
      meta: { title: '离线图标' },
    },
    { path: '/layout-demo/:rest(.*)*', redirect: (to) => legacyPath(to.path) },
    { path: '/layout-studio', redirect: (to) => ({ path: legacyPath(to.query.page), query: {} }) },
  )
  routes.push({
    path: '/layout',
    component: () => import('@/views/layout-demo/DemoLayout.vue'),
    redirect: '/layout/overview',
    children: [
      {
        path: 'overview',
        component: () => import('@/views/layout-demo/OverviewPage.vue'),
        meta: { title: '运行概览', icon: 'ion:layers-outline', affix: true },
      },
      {
        path: 'devices',
        meta: { title: '设备管理', icon: 'ion:desktop-outline' },
        redirect: '/layout/devices/list',
        children: [
          {
            path: 'list',
            component: () => import('@/views/layout-demo/DevicePage.vue'),
            meta: {
              title: '设备列表',
              icon: 'ion:list-outline',
              dock: {
                id: 'DeviceList',
                group: '路由组件',
                defaultMode: 'float',
                width: 760,
                height: 420,
              },
            },
          },
          {
            path: 'maintenance',
            component: () => import('@/views/layout-demo/DevicePage.vue'),
            props: { maintenance: true },
            meta: {
              title: '检修记录',
              icon: 'ion:construct-outline',
              dock: {
                id: 'Maintenance',
                group: '路由组件',
                defaultMode: 'float',
                width: 760,
                height: 420,
              },
            },
          },
        ],
      },
      {
        path: 'guide',
        component: () => import('@/views/layout-demo/GuidePage.vue'),
        meta: { title: '接入说明', icon: 'ion:sunny-outline' },
      },
      { path: 'home', redirect: '/', meta: { title: '返回首页', icon: 'ion:open-outline' } },
    ],
  })
}

routes.push({ path: '/:pathMatch(.*)*', redirect: '/' })
