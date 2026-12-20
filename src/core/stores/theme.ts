import { usePreferredDark } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, shallowRef, watch } from 'vue'

import { resolveTheme } from '@/core/theme'
import { normalize, pickPreferences } from '@/core/theme/preferences'
import { readOverrides, save, themeStorage } from '@/core/theme/storage'

import type { ThemePreferences as P } from '@/core/theme'
import type { PreferenceOverrides } from '@/core/theme/preferences'

export const useThemeStore = defineStore('theme', () => {
  const storage = themeStorage()
  const system = usePreferredDark()
  // 只有 overrides 可写。preferences 是补齐项目默认值后提供给页面的完整只读偏好。
  const overrides = shallowRef(readOverrides(storage))
  const preferences = computed(() => normalize(overrides.value))
  const resolved = computed(() => resolveTheme(preferences.value, system.value))

  function update(patch: PreferenceOverrides) {
    overrides.value = pickPreferences({ ...overrides.value, ...patch })
  }

  // 非空对象仅更新指定字段，传入 {} 或 undefined 保留旧版的全部撤销行为。
  function setComponents(components?: P['components']) {
    const next =
      components && Object.keys(components).length
        ? { ...overrides.value.components, ...components }
        : undefined
    update({ components: next })
  }

  function resetComponent(key: keyof NonNullable<P['components']>) {
    setComponents({ [key]: undefined })
  }

  watch(
    overrides,
    (changes) => {
      save(storage, changes)
    },
    { flush: 'sync' },
  )
  return {
    overrides,
    preferences,
    resolved,
    setEdits: (edits: P['edits']) => update({ edits }),
    setMode: (mode: P['mode']) => update({ mode }),
    setPreset: (preset: P['preset']) => update({ preset, primaryColor: undefined }),
    setPrimaryColor: (primaryColor: P['primaryColor']) => update({ primaryColor }),
    setRadius: (radius: number) => update({ radius }),
    setFontSize: (fontSize: number) => update({ fontSize }),
    setDensity: (density: P['density']) => update({ density }),
    setComponents,
    resetComponent,
    resetTheme: () => {
      overrides.value = {}
    },
  }
})
