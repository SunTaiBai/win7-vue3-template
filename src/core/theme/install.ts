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
  const root = document.documentElement
  let frame: number | undefined
  let previous: typeof tokens.value | undefined
  /** 等新配色绘制一帧后再恢复交互过渡。连续切换时只保留最后一次回调。 */
  function resume() {
    if (frame === undefined) return
    cancelAnimationFrame(frame)
    frame = undefined
    root.classList.remove('theme-switching')
  }
  const stop = watchEffect(
    () => {
      const next = tokens.value
      if (
        previous &&
        (previous.dark !== next.dark || previous.colors.primary !== next.colors.primary)
      ) {
        if (frame !== undefined) cancelAnimationFrame(frame)
        root.classList.add('theme-switching')
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(resume)
        })
      }
      previous = next
      applyTheme(root, toCssVariables(next))
    },
    { flush: 'sync' },
  )
  app.onUnmount(() => {
    stop()
    resume()
    disposePinia(pinia)
  })
  return store
}
