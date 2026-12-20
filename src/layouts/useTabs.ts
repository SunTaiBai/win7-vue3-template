import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
export interface Tab {
  key: string
  title: string
  icon?: string
  fixed: boolean
  version: number
}
export function useTabs(enabled: () => boolean, limit: () => number) {
  const route = useRoute(),
    router = useRouter()
  const tabs = ref<Tab[]>([]),
    recent = ref<string[]>([])
  watch(
    [() => route.fullPath, enabled, limit],
    () => {
      const key = route.fullPath
      if (!enabled()) {
        tabs.value = []
        recent.value = []
        return
      }
      if (!tabs.value.some((t) => t.key === key))
        tabs.value.push({
          key,
          title: route.meta.title ?? route.path,
          icon: typeof route.meta.icon === 'string' ? route.meta.icon : undefined,
          fixed: !!route.meta.affix,
          version: 0,
        })
      recent.value = [key, ...recent.value.filter((k) => k !== key)].slice(0, Math.max(1, limit()))
    },
    { immediate: true },
  )
  function remove(keys: string[]) {
    tabs.value = tabs.value.filter((t) => !keys.includes(t.key))
    recent.value = recent.value.filter((k) => !keys.includes(k))
  }
  async function close(tab: Tab) {
    if (tab.fixed || tabs.value.length < 2) return
    if (tab.key === route.fullPath) {
      const i = tabs.value.indexOf(tab)
      const next = tabs.value[i + 1] ?? tabs.value[i - 1]
      if (!next || (await router.push(next.key)) || route.fullPath === tab.key) return
    }
    remove([tab.key])
  }
  async function others(tab: Tab) {
    if (route.fullPath !== tab.key && (await router.push(tab.key))) return
    remove(tabs.value.filter((t) => !t.fixed && t.key !== route.fullPath).map((t) => t.key))
  }
  return { tabs, recent, close, others }
}
