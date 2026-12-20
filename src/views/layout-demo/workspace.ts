import { ref, watch } from 'vue'

import { defaults, mergeLayoutConfig } from '@/layouts/config'

import type { LayoutConfig } from '@/layouts/types'

// 仅供开发工作台和演示路由使用。业务 Layout 不依赖此模块。
export const embedded = window.parent !== window && window.name === 'jsj-layout-preview'
const presets: Record<string, LayoutConfig> = { 默认后台: {} }
const names: Record<string, string> = {
  industrial: '工业布局',
  horizontal: '顶部导航',
  mixed: '混合导航',
  screen: '全屏内容',
}
const modules = import.meta.glob<Record<string, LayoutConfig>>('../../layout-presets/*.ts', {
  eager: true,
})
for (const module of Object.values(modules)) {
  for (const [name, value] of Object.entries(module)) presets[names[name] ?? name] = value
}
export const presetNames = Object.keys(presets)
const key = 'jsj:layout-demo:v1'
function readDraft(): { preset: string; config: LayoutConfig } | undefined {
  try {
    const draft = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (draft?.config && presetNames.includes(draft.preset)) return draft
  } catch {
    /* 浏览器可能禁用存储 */
  }
  return undefined
}
const initial = readDraft()
export const preset = ref(initial?.preset ?? '默认后台')
export function createConfig() {
  return mergeLayoutConfig(defaults, presets[preset.value] ?? {}, {
    brand: { title: '园区运维中心' },
    content: { keepAlive: true },
  })
}
export const config = ref<LayoutConfig>(initial?.config ?? createConfig())
export const saved = ref(true)
if (!embedded)
  watch(
    config,
    () => {
      try {
        sessionStorage.setItem(key, JSON.stringify({ preset: preset.value, config: config.value }))
        saved.value = true
      } catch {
        saved.value = false
      }
    },
    { deep: true },
  )
