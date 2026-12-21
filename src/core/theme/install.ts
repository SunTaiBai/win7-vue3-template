/**
 * @file 为独立的 Vue 应用安装主题作用域、令牌和根元素变量。
 * @author SGJ
 */
import { disposePinia, type Pinia } from 'pinia'
import { type App, watchEffect } from 'vue'

import { useTheme } from '../composables/useTheme'
import { useThemeStore } from '../stores/theme'
import { toCssVariables } from './adapters/css'
import { applyTheme } from './apply'
import { themeScopeKey, themeTokensKey } from './scope'

/** 宿主与内嵌预览各自维护 Pinia，卸载时释放同步监听。 */
export function installTheme(app: App, pinia: Pinia) {
  const store = useThemeStore(pinia)
  app.provide(themeScopeKey, store.enterScope)
  const { tokens } = useTheme()
  app.provide(themeTokensKey, tokens)
  const stop = watchEffect(
    () => applyTheme(document.documentElement, toCssVariables(tokens.value)),
    { flush: 'sync' },
  )
  app.onUnmount(() => {
    stop()
    disposePinia(pinia)
  })
  return store
}
