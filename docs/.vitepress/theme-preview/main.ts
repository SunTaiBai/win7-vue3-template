/** 复用业务实验室，页面样式、弹层和偏好仅在预览窗口内生效。 */
import '@/core/browser'
import '@/core/styles/index.css'

import { createPinia } from 'pinia'
import { createApp, h } from 'vue'

import AppProvider from '@/core/providers/AppProvider.vue'
import { installTheme } from '@/core/theme/install'
import { themePersistenceKey } from '@/core/theme/scope'
import ThemeLab from '@/views/theme/index.vue'

const app = createApp({
  render: () => h(AppProvider, null, { default: () => h(ThemeLab, { embedded: true }) }),
})
const pinia = createPinia()
app.provide(themePersistenceKey, false)
app.use(pinia)
installTheme(app, pinia)
app.mount('#app')
document.documentElement.setAttribute('data-preview-ready', '')
