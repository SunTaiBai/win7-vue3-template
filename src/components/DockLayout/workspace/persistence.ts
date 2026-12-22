import { computed, ref, watch } from 'vue'

import type { DockProps, DockState } from '../types'
import type { ShallowRef } from 'vue'

export function usePersistence(
  props: DockProps,
  state: ShallowRef<DockState>,
  parse: (s: string) => DockState,
  reset: (s?: DockState) => void,
  notify: (msg: string) => void,
) {
  const plans = ref<{ name: string; layout: string }[]>([])
  const ready = ref(false)
  let saving = Promise.resolve()
  const key = computed(
    () =>
      `jsj:dock:${JSON.stringify([props.userId ?? '', props.storageKey ?? (typeof location === 'undefined' ? '' : location.pathname)])}`,
  )
  watch(
    [key, () => props.storage],
    ([id, storage], _, cleanup) => {
      let cancelled = false
      cleanup(() => {
        cancelled = true
      })
      ready.value = false
      plans.value = []
      reset()
      if (storage === false) {
        ready.value = true
        return
      }
      async function restore() {
        try {
          await saving
          if (cancelled) return
          const raw = storage ? await storage.load(id) : localStorage.getItem(id)
          if (cancelled || !raw) return
          const data = JSON.parse(raw) as { current: string; plans: typeof plans.value }
          if (Array.isArray(data.plans))
            plans.value = data.plans.filter(
              (p) => p && typeof p.name === 'string' && typeof p.layout === 'string',
            )
          if (data.current) reset(parse(data.current))
        } catch {
          if (!cancelled) notify('读取布局失败，已使用默认布局')
        } finally {
          if (!cancelled) ready.value = true
        }
      }
      void restore()
    },
    { immediate: true },
  )
  const getLayoutJSON = (pretty = false) => JSON.stringify(state.value, null, pretty ? 2 : 0)
  const storageEnabled = computed(() => props.storage !== false)
  function saveLayout(name?: string) {
    if (!ready.value || props.storage === false) return saving
    const current = getLayoutJSON()
    if (name?.trim()) {
      const label = name.trim()
      plans.value = [
        ...plans.value.filter((p) => p.name !== label),
        { name: label, layout: current },
      ]
    }
    const id = key.value,
      storage = props.storage,
      data = JSON.stringify({ current, plans: plans.value })
    if (!storage) {
      try {
        localStorage.setItem(id, data)
        if (name !== undefined) notify('布局已保存')
      } catch {
        notify('保存失败，请检查浏览器存储空间')
      }
    } else {
      saving = saving
        .then(() => storage.save(id, data))
        .then(() => {
          if (name !== undefined) notify('布局已保存')
        })
        .catch(() => notify('布局保存失败'))
    }
    return saving
  }
  function removePlan(name: string) {
    plans.value = plans.value.filter((p) => p.name !== name)
    void saveLayout()
  }
  return { ready, storageEnabled, getLayoutJSON, plans, saveLayout, removePlan }
}
