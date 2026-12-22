import { detach, locate, tabs } from '../layout/tree'

import type { DockPanel, DockProps, DockState, DockTab } from '../types'
import type { Ref } from 'vue'

/** 单个标签、组合和整窗关闭共用权限与业务检查。 */
export function createPanelAccess(
  props: DockProps,
  panels: Ref<Map<string, DockPanel>>,
  state: Ref<DockState>,
  ready: Ref<boolean>,
  edit: (update: (state: DockState) => void) => void,
) {
  const title = (t: DockTab) => t.title ?? panels.value.get(t.type)?.title ?? t.type
  function selected(id: string) {
    const { node, tab } = locate(state.value, id)
    return tab ? [tab] : tabs(node)
  }
  function allowed(id: string, action: 'move' | 'float' | 'close' | 'resize' | 'maximize') {
    const list = selected(id)
    if (!list.length || !ready.value || (action !== 'maximize' && state.value.locked)) return false
    return list.every((t) => {
      const p = panels.value.get(t.type)
      if (action === 'maximize') return p?.maximizable !== false
      if (action === 'resize') return p?.resizable !== false
      if (t.pinned || (state.value.fixed && props.centerId === t.id)) return false
      if (action === 'close') return p?.closable !== false
      return p?.draggable !== false && (action !== 'float' || p?.floatable !== false)
    })
  }
  async function mayClose(list: DockTab[]) {
    for (const t of list) {
      const guard = panels.value.get(t.type)?.beforeClose
      if (guard && !(await guard(t))) return false
      if (props.beforeClose && !(await props.beforeClose(t))) return false
    }
    return true
  }
  async function close(id: string, others = false) {
    const target = others
      ? tabs(locate(state.value, id).node).filter((t) => t.id !== id && allowed(t.id, 'close'))
      : selected(id)
    return closeTabs(target)
  }
  async function closeTabs(target: DockTab[]) {
    const before = state.value
    if (
      !target.length ||
      !target.every((t) => allowed(t.id, 'close')) ||
      !(await mayClose(target)) ||
      state.value !== before
    )
      return false
    edit((s) => {
      for (const t of target) detach(s, t.id)
    })
    return true
  }
  return { title, selected, allowed, mayClose, close, closeTabs }
}
