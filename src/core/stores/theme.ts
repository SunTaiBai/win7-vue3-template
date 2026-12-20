import { usePreferredDark } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, shallowReactive } from 'vue'

import { resolveTheme } from '@/core/theme'
import { normalize, pickPreferences } from '@/core/theme/preferences'
import { key, readOverrides, save, themeStorage } from '@/core/theme/storage'

import type { ThemePreferences as P } from '@/core/theme'
import type { PreferenceOverrides } from '@/core/theme/preferences'

export const useThemeStore = defineStore('theme', () => {
  const storage = themeStorage()
  const system = usePreferredDark()
  // 每个作用域只保存用户改过的字段。关闭持久化时仍可在本次会话内切换。
  const profiles = shallowReactive(
    new Map<string, PreferenceOverrides>([[key, readOverrides(storage)]]),
  )
  const scopes = shallowReactive<{ storageKey: string; defaults: P }[]>([])
  const active = computed(() => scopes[scopes.length - 1])
  const overrides = computed({
    get: () => profiles.get(active.value?.storageKey ?? key) ?? {},
    set(changes: PreferenceOverrides) {
      const storageKey = active.value?.storageKey ?? key
      profiles.set(storageKey, changes)
      save(storage, changes, undefined, storageKey)
    },
  })
  const preferences = computed(() => normalize(overrides.value, undefined, active.value?.defaults))
  const resolved = computed(() => resolveTheme(preferences.value, system.value))

  function enterScope(name: string, defaults: PreferenceOverrides) {
    const storageKey = `${key}:${name}`
    if (!profiles.has(storageKey)) profiles.set(storageKey, readOverrides(storage, storageKey))
    const scope = { storageKey, defaults: normalize(defaults) }
    scopes.push(scope)
    return () => {
      const index = scopes.indexOf(scope)
      if (index >= 0) scopes.splice(index, 1)
    }
  }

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

  return {
    enterScope,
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
