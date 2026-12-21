/**
 * @file 向组件提供只读主题状态与修改入口。
 * @author SGJ
 */
import { computed, readonly } from 'vue'

import { useThemeStore } from '@/core/stores/theme'
/** 提供当前作用域的只读主题、派生令牌和修改操作。 */
export function useTheme() {
  const s = useThemeStore()
  const {
    setMode,
    setPreset,
    setPrimaryColor,
    setRadius,
    setFontSize,
    setDensity,
    setComponents,
    resetComponent,
    resetTheme,
  } = s
  return {
    preferences: computed(() => readonly(s.preferences)),
    dark: computed(() => s.resolved.dark),
    tokens: computed(() => s.resolved.tokens),
    setEdits: s.setEdits,
    setMode,
    setPreset,
    setPrimaryColor,
    setRadius,
    setFontSize,
    setDensity,
    setComponents,
    resetComponent,
    resetTheme,
  }
}
