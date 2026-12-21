/**
 * @file 跟踪已打开的路由标签、固定状态和最近访问顺序。
 * @author SGJ
 */
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
/** 已打开路由对应的标签记录。 */
export interface Tab {
  /** 路由完整路径，包含查询参数。 */
  key: string
  /** 路由标题，缺省时显示路径。 */
  title: string
  /** 来自路由元信息的图标名称。 */
  icon?: string
  /** 固定后禁止关闭并优先展示。 */
  fixed: boolean
  /** 刷新时递增，用于重建页面实例。 */
  version: number
}
/** 根据路由变化维护标签和受容量限制的最近访问列表。 */
export function useTabs(enabled: () => boolean, limit: () => number) {
  const route = useRoute(),
    router = useRouter()
  /** 分别记录已打开标签与受容量限制的最近访问路径。 */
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
  /** 从打开列表和最近访问列表同步删除指定路径。 */
  function remove(keys: string[]) {
    tabs.value = tabs.value.filter((t) => !keys.includes(t.key))
    recent.value = recent.value.filter((k) => !keys.includes(k))
  }
  /** 关闭当前标签前先跳转至相邻页，跳转失败时保留原标签。 */
  async function close(tab: Tab) {
    if (tab.fixed || tabs.value.length < 2) return
    if (tab.key === route.fullPath) {
      const i = tabs.value.indexOf(tab)
      const next = tabs.value[i + 1] ?? tabs.value[i - 1]
      if (!next || (await router.push(next.key)) || route.fullPath === tab.key) return
    }
    remove([tab.key])
  }
  /** 切换到目标页后关闭其余未固定标签。 */
  async function others(tab: Tab) {
    if (route.fullPath !== tab.key && (await router.push(tab.key))) return
    remove(tabs.value.filter((t) => !t.fixed && t.key !== route.fullPath).map((t) => t.key))
  }
  return { tabs, recent, close, others }
}
