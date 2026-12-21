/**
 * @file 创建应用、安装插件并同步根节点主题。
 * @author SGJ
 */
import './styles/index.css'

import { disposePinia } from 'pinia'
import { createApp, watchEffect } from 'vue'

import App from '../App.vue'
import { useTheme } from './composables/useTheme'
import { install } from './plugins'
import { useThemeStore } from './stores/theme'
import { toCssVariables } from './theme/adapters/css'
import { applyTheme } from './theme/apply'
import { themeDarkKey, themeScopeKey } from './theme/scope'
/** 创建应用并同步文档主题，卸载时释放监听和状态容器。 */
export function bootstrap() {
  const app = createApp(App)
  const pinia = install(app)
  app.provide(themeScopeKey, useThemeStore(pinia).enterScope)
  const { tokens, dark } = useTheme()
  app.provide(themeDarkKey, dark)
  const stop = watchEffect(
    () => applyTheme(document.documentElement, toCssVariables(tokens.value)),
    { flush: 'sync' },
  )
  app.onUnmount(() => {
    stop()
    disposePinia(pinia)
  })
  app.mount('#app')
}
