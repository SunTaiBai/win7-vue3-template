import { computed, readonly } from 'vue'

import { useThemeStore } from '@/core/stores/theme'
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
