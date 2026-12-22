/** 与文档共用同一组示例源文件。各预览独立挂载，以免主题、路由和弹窗互相影响。 */
import '@/core/browser'
import '@/core/styles/index.css'

import { createPinia } from 'pinia'
import { createApp, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import AppProvider from '@/core/providers/AppProvider.vue'
import { installTheme } from '@/core/theme/install'
import { themePersistenceKey } from '@/core/theme/scope'

import ControlDesk from './ControlDesk.vue'
import DockingDesk from './DockingDesk.vue'
import EquipmentDesk from './EquipmentDesk.vue'
import FloatGroupDesk from './FloatGroupDesk.vue'
import FloatingDesk from './FloatingDesk.vue'
import JointDesk from './JointDesk.vue'
import JsonDesk from './JsonDesk.vue'
import LinkedDesk from './linkage/LinkedDesk.vue'
import MenuDesk from './MenuDesk.vue'
import MergeDesk from './MergeDesk.vue'
import QuickDesk from './quick/QuickDesk.vue'
import WindowApiDesk from './quick/WindowApiDesk.vue'
import RouteDesk from './RouteDesk.vue'
import { routes } from './routes'
import ScreenDesk from './ScreenDesk.vue'
import ChannelDesk from './signal/ChannelDesk.vue'
import SplitDesk from './SplitDesk.vue'
import WindowDesk from './WindowDesk.vue'

const demos = {
  quick: QuickDesk,
  basic: EquipmentDesk,
  routes: RouteDesk,
  controls: ControlDesk,
  menu: MenuDesk,
  json: JsonDesk,
  channels: ChannelDesk,
  linkage: LinkedDesk,
  docking: DockingDesk,
  floating: FloatingDesk,
  merge: MergeDesk,
  split: SplitDesk,
  'float-group': FloatGroupDesk,
  windows: WindowDesk,
  screens: ScreenDesk,
  'window-api': WindowApiDesk,
  joint: JointDesk,
}
const name = new URLSearchParams(location.search).get('demo')
const demo =
  name && Object.prototype.hasOwnProperty.call(demos, name)
    ? demos[name as keyof typeof demos]
    : demos.basic
const app = createApp({ render: () => h(AppProvider, null, { default: () => h(demo) }) })
const pinia = createPinia()
app.provide(themePersistenceKey, false)
app.use(pinia)
if (demo === RouteDesk) {
  app.use(
    createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: RouteDesk }, ...routes],
    }),
  )
}
const theme = installTheme(app, pinia)
window.addEventListener('message', ({ source, origin, data }) => {
  if (source === parent && origin === location.origin && data?.type === 'dock-docs-theme') {
    theme.setMode(data.dark ? 'dark' : 'light')
  }
})
app.mount('#app')
document.documentElement.setAttribute('data-preview-ready', '')
