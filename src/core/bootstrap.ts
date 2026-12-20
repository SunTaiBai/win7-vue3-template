import './styles/index.css'

import { disposePinia } from 'pinia'
import { createApp, watchEffect } from 'vue'

import App from '../App.vue'
import { useTheme } from './composables/useTheme'
import { install } from './plugins'
import { useThemeStore } from './stores/theme'
import { toCssVariables } from './theme/adapters/css'
import { applyTheme } from './theme/apply'
import { themeScopeKey } from './theme/scope'
export function bootstrap() {
  const app = createApp(App)
  const pinia = install(app)
  app.provide(themeScopeKey, useThemeStore(pinia).enterScope)
  const { tokens } = useTheme()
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
