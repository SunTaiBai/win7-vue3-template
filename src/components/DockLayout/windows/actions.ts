import { anchor, copy, detach, locate, move, tabs, uid } from '../layout/tree'

import type { DockTab } from '../types'
import type { Workspace } from '../workspace/store'
import type { Placement } from './placement'

/** 窗口生命周期对应的布局操作。浏览器弹窗、样式同步和监听清理在 popout.ts。 */
export function createWindowActions(
  store: Workspace,
  placement: Placement,
  closeTabs: (tabs: DockTab[]) => Promise<boolean>,
) {
  const { state, edit, commit, allowed, selected, title } = store
  const { popouts, owner, rect } = placement
  function returnToDock(id: string) {
    const frame = locate(state.value, id).frame
    if (!frame || state.value.locked || !frame.origin) return
    // 主动收回时回到原停靠点。多分区组合保留结构，不能在中心合并时压成单个标签组。
    const target = frame.origin.target
    const where =
      (target && locate(state.value, target).frame) ||
      ('axis' in frame.tree && frame.origin.side === 'center')
        ? { side: 'right' as const }
        : frame.origin
    edit((s) => move(s, id, where))
  }
  async function dismissWindow(id: string) {
    const target = state.value.windows.filter((f) => owner(f) === id).flatMap((f) => tabs(f.tree))
    return !target.length || closeTabs(target)
  }
  function popout(id: string) {
    if (!allowed(id, 'float')) return
    const before = state.value
    const { frame, node, tab } = locate(before, id)
    if (!node) return
    const whole = frame && node === frame.tree && (!tab || tabs(node).length === 1)
    const name = selected(id).map(title).join(' · ')
    if (frame && whole && !frame.parked) {
      if (popouts.targets.has(frame.id)) {
        popouts.show(frame.id, name)
        return
      }
      // 每次弹出都分配独立标识，避免再次弹出时带走已收回的悬浮面板。
      const key = uid()
      if (!popouts.show(key, name, true)) return
      edit((s) => {
        const current = locate(s, frame.id).frame
        if (current) {
          current.id = key
          delete current.host
        }
      })
      return
    }
    const next = copy(before)
    const tree = detach(next, id)
    if (!tree) return
    const key = uid()
    if (!popouts.show(key, name)) return
    next.windows.push({ ...rect(id), id: key, tree, origin: anchor(before, id) })
    commit(next)
  }
  return { popout, returnToDock, dismissWindow }
}
