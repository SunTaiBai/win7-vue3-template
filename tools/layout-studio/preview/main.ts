/**
 * @file 静态文档内独立运行的真实布局，内存路由和主题均不写入宿主。
 * @author SGJ
 */
import '@/core/browser'
import '@/core/styles/index.css'
import '@/views/layout-demo/demo.css'

import { createPinia } from 'pinia'
import { type App, createApp, h, ref, shallowReactive } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import Root from '@/App.vue'
import { installTheme } from '@/core/theme/install'
import { themePersistenceKey } from '@/core/theme/scope'
import BasicLayout from '@/layouts/BasicLayout.vue'
import { editorHostKey } from '@/layouts/preferences/bridge'
import { type LayoutProject, modeTheme } from '@/layouts/project'
import { routeMenus } from '@/layouts/router/routes'
import DevicePage from '@/views/layout-demo/DevicePage.vue'
import GuidePage from '@/views/layout-demo/GuidePage.vue'
import OverviewPage from '@/views/layout-demo/OverviewPage.vue'

import type { PreferenceOverrides } from '@/core/theme/preferences'
import type { LayoutMode } from '@/layouts/types'

const focus = ref<{ key: string }>()
let app: App | undefined
let revision = 0

/** 限制消息范围，并移除响应式代理。 */
function send(type: string, value?: unknown) {
  window.parent.postMessage(
    JSON.parse(JSON.stringify({ channel: 'jsj-layout', revision, type, value })),
    location.origin,
  )
}

/** 每次外部替换 JSON 时销毁旧草稿，抽屉内的连续操作保持同一实例。 */
function render(project: LayoutProject, design: boolean) {
  app?.unmount()
  focus.value = undefined
  const base = project.preferences
  const policy = typeof base === 'object' ? { allow: base.allow, modes: base.modes } : base
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/layout',
        component: {
          render: () => h(BasicLayout, { project, preferences: design ? true : policy }),
        },
        children: [
          {
            path: 'overview',
            component: OverviewPage,
            meta: { title: '运行概览', icon: 'ion:layers-outline', affix: true },
          },
          {
            path: 'devices',
            redirect: '/layout/devices/list',
            meta: { title: '设备管理', icon: 'ion:desktop-outline' },
            children: [
              {
                path: 'list',
                component: DevicePage,
                meta: { title: '设备列表', icon: 'ion:list-outline' },
              },
              {
                path: 'maintenance',
                component: DevicePage,
                props: { maintenance: true },
                meta: { title: '检修记录', icon: 'ion:construct-outline' },
              },
            ],
          },
          {
            path: 'maintenance',
            component: DevicePage,
            props: { maintenance: true },
            meta: { title: '检修任务', icon: 'ion:construct-outline' },
          },
          {
            path: 'guide',
            component: GuidePage,
            meta: { title: '接入说明', icon: 'ion:sunny-outline' },
          },
        ],
      },
      {
        path: '/',
        redirect: project.mode === 'mixed' ? '/layout/devices/list' : '/layout/overview',
      },
    ],
  })
  const pinia = createPinia()
  app = createApp(Root)
  app.provide(themePersistenceKey, false)
  app.use(pinia)
  const theme = installTheme(app, pinia)
  if (design) {
    let current = project.mode ?? 'sidebar'
    const themes = shallowReactive<Partial<Record<LayoutMode, PreferenceOverrides>>>({})
    /** 主题面板的个人修改作为对应布局默认值交付，不复制解析后的全部颜色。 */
    function prepare(value: LayoutProject) {
      if (!Object.keys(themes).length) return value
      const modes = { ...value.modes }
      for (const mode of Object.keys(themes) as LayoutMode[]) {
        const defaults = modeTheme(mode, project)
        Object.assign(modes, {
          [mode]: { ...modes[mode], theme: { ...(defaults || {}), ...themes[mode] } },
        })
      }
      return { ...value, modes }
    }
    app.provide(editorHostKey, {
      focus,
      prepare,
      inspect: (key) => send('inspect', key),
      changed: (value) => {
        current = value.mode ?? 'sidebar'
        send('change', value)
      },
    })
    theme.$onAction(({ name, after }) => {
      if (name === 'enterScope') return
      after(() => {
        const mode = current
        if (name === 'resetTheme') delete themes[mode]
        else themes[mode] = theme.overrides
      })
    })
  }
  app.use(router)
  app.mount('#app')
  void router
    .isReady()
    .then(() => send('mounted', routeMenus(router.options.routes[0]?.children ?? [], '/layout')))
}

/** 只接受同源父文档发送的当前版本消息。 */
window.addEventListener('message', (event) => {
  if (
    event.source !== window.parent ||
    event.origin !== location.origin ||
    event.data?.channel !== 'jsj-layout'
  )
    return
  const data = event.data
  if (data.type === 'render') {
    revision = data.revision
    render(data.project, data.design)
  } else if (data.revision === revision && data.type === 'focus' && typeof data.key === 'string')
    focus.value = { key: data.key }
})
send('ready')
