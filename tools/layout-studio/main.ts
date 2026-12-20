import './studio.css'

import { createApp, h, ref } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import BasicLayout from '@/layouts/BasicLayout.vue'

import PreviewPage from './PreviewPage.vue'
import StudioApp from './StudioApp.vue'

import type { LayoutConfig } from '@/layouts/types'

if (location.search === '?preview') {
  const config = ref<LayoutConfig>({})
  const names = ['工作台', '设备管理', '实时监控', '数据分析', '运行日志', '系统设置']
  const children = names.map((title, i) => ({
    path: `page${i}`,
    meta: { title, icon: ['⌂', '◫', '◉', '▥', '≡', '⚙'][i] },
    ...(i === 1
      ? {
          children: ['设备列表', '设备分组'].map((label, j) => ({
            path: `detail${j}`,
            component: PreviewPage,
            meta: { title: label },
          })),
        }
      : { component: PreviewPage }),
  }))
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: { setup: () => () => h(BasicLayout, { config: config.value }) },
        children,
      },
    ],
  })
  window.addEventListener('message', (event) => {
    if (
      event.source === parent &&
      event.origin === location.origin &&
      event.data?.type === 'layout-config'
    ) {
      config.value = event.data.config
      document.documentElement.classList.toggle('night', event.data.dark)
    }
  })
  void router.push('/page0').then(() => {
    createApp(RouterView).use(router).mount('#studio')
    parent.postMessage({ type: 'ready' }, location.origin)
  })
} else createApp(StudioApp).mount('#studio')
