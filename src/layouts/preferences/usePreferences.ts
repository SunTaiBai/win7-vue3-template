import { computed, ref, shallowRef, watch } from 'vue'

import { access, displayConfig, type Draft, type Preferences } from './access'

import type { LayoutConfig } from '../types'

export function usePreferences(
  base: () => LayoutConfig | undefined,
  options: () => Preferences | undefined,
) {
  const policy = computed(() => access(options()))
  const saved = ref(true)
  const initial = (): Draft => ({ mode: base()?.mode ?? 'sidebar', configs: {} })
  const draft = shallowRef(initial())
  const key = computed(() => policy.value.storageKey)
  watch(
    [key, () => base()?.mode],
    ([k]) => {
      saved.value = true
      draft.value = initial()
      if (!k) return
      try {
        const value = JSON.parse(sessionStorage.getItem(k) ?? 'null')
        if (value?.configs && typeof value.configs === 'object') draft.value = value
      } catch {
        saved.value = false
      }
    },
    { immediate: true },
  )
  const config = computed(() => displayConfig(base() ?? {}, draft.value, options()))
  function update(value: Draft | null) {
    draft.value = value ?? initial()
    if (!key.value) return
    try {
      if (value) sessionStorage.setItem(key.value, JSON.stringify(value))
      else sessionStorage.removeItem(key.value)
      saved.value = true
    } catch {
      saved.value = false
    }
  }
  return { draft, config, policy, saved, update }
}
