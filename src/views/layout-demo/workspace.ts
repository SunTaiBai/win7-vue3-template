import { ref, watch } from 'vue'

import { defaults, mergeLayoutConfig } from '@/layouts/config'

import type { LayoutConfig } from '@/layouts/types'

const key = 'jsj:layout-demo:v1'
export function initialConfig() {
  return mergeLayoutConfig(defaults, {
    brand: { title: '园区运维中心' },
    content: { keepAlive: true },
    footer: { enabled: false },
  })
}
export function useDemoConfig(enabled: boolean) {
  const config = ref<LayoutConfig>(initialConfig())
  const preset = ref('默认后台')
  const saved = ref(true)
  if (enabled) {
    try {
      const draft = JSON.parse(sessionStorage.getItem(key) ?? 'null')
      if (draft?.config && typeof draft.config === 'object') {
        config.value = mergeLayoutConfig(initialConfig(), draft.config)
        preset.value = draft.preset ?? '默认后台'
      }
    } catch {
      saved.value = false
    }
    watch(
      config,
      () => {
        try {
          sessionStorage.setItem(
            key,
            JSON.stringify({ config: config.value, preset: preset.value }),
          )
          saved.value = true
        } catch {
          saved.value = false
        }
      },
      { flush: 'sync' },
    )
  }
  function clear() {
    preset.value = '默认后台'
    config.value = initialConfig()
    try {
      sessionStorage.removeItem(key)
    } catch {
      saved.value = false
    }
  }
  return { config, preset, saved, clear }
}
