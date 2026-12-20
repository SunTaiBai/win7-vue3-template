import { computed, readonly } from 'vue'

import { useThemeStore } from '@/stores/modules/theme'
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
