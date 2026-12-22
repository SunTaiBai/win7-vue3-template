import { tabs, windowOf } from '../layout/tree'

import type { DockOptions, DockPanel, DockState, DockTab } from '../types'

/** 路由、手动注册、抽屉和布局恢复共用同一条实例规则。 */
export function instanceMode(panel: DockOptions) {
  if (panel.instanceMode) return panel.instanceMode
  if (panel.multiple === undefined) return 'window'
  return panel.multiple ? 'multiple' : 'global'
}

/** 重新固定中心、跨屏移动和整窗收回都需要包含悬浮、隐藏、最小化的实例。 */
export function instanceConflict(
  state: DockState,
  panels: Map<string, DockPanel>,
  incoming: DockTab[],
  host: string,
) {
  const moving = new Set(incoming.map((t) => t.id))
  const types = new Set(incoming.map((t) => t.type))
  function conflict(t: DockTab, windowId: string) {
    if (moving.has(t.id) || !types.has(t.type)) return false
    const mode = instanceMode(panels.get(t.type) ?? {})
    return mode === 'global' || (mode === 'window' && windowId === host)
  }
  const main = tabs(state.root).find((t) => conflict(t, ''))
  if (main) return main
  const screens = new Set(state.screens?.map((s) => s.id))
  for (const frame of state.windows) {
    const windowId = windowOf(frame, screens)
    const existing = tabs(frame.tree).find((t) => conflict(t, windowId))
    if (existing) return existing
  }
  return undefined
}
