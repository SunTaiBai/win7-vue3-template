import { watch } from 'vue'

import { anchor, appendScreen, copy, detach, locate, move, tabs, uid } from '../layout/tree'

import type { DockScreen, DockState, DockWindowInfo, DockWindowOptions } from '../types'
import type { Workspace } from '../workspace/store'
import type { Placement } from './placement'

/** 布局持有副屏内容，浏览器只提供挂载点。加载 JSON、撤销和重做均不会偷偷打开弹窗。 */
export function createWindowActions(store: Workspace, placement: Placement) {
  const { state, edit, commit, allowed, notify, locked, ready } = store
  const { popouts, owner, rect, canReceive } = placement

  const screen = (id: string) => state.value.screens?.find((s) => s.id === id)
  const windowTabs = (id: string) =>
    state.value.windows.filter((f) => owner(f) === id).flatMap((f) => tabs(f.tree))
  const getWindows = (): DockWindowInfo[] =>
    (state.value.screens ?? []).map((s) => ({
      ...s,
      open: popouts.targets.has(s.id),
      panelIds: windowTabs(s.id).map((t) => t.id),
    }))
  function canOpenWindow(id?: string) {
    if (!ready.value || (id !== undefined && !screen(id))) return false
    if (id && popouts.targets.has(id)) return true
    return popouts.targets.size < popouts.limit.value && (id !== undefined || !locked.value)
  }
  function present(options: DockScreen, next?: DockState) {
    if (!canOpenWindow(next ? undefined : options.id)) {
      if (popouts.targets.size >= popouts.limit.value)
        notify(
          popouts.limit.value
            ? `最多打开 ${popouts.limit.value} 个独立窗口，请先收回或关闭已有副屏`
            : '当前工作台已禁用独立窗口',
        )
      return
    }
    if (!popouts.show(options)) return
    if (next) commit(next)
    return options.id
  }
  function openWindow(options: string | DockWindowOptions = {}) {
    const id = typeof options === 'string' ? options : options.id
    const existing = id && screen(id)
    if (existing) return present(existing)
    if (typeof options === 'string' || locked.value) return
    const next = copy(state.value)
    let created: DockScreen, valid: DockState
    try {
      if (id && (locate(next, id).node || next.windows.some((f) => f.id === id)))
        throw new Error('窗口 ID 已使用')
      created = appendScreen(next, options)
      valid = store.parse(next)
    } catch {
      notify('副屏配置无效，请检查窗口 ID、组件注册和实例范围')
      return
    }
    return present(created, valid)
  }
  function popout(id: string) {
    if (!allowed(id, 'float')) return
    const before = state.value
    const { frame, node, tab } = locate(before, id)
    if (!node) return
    const whole = frame && node === frame.tree && (!tab || tabs(node).length === 1)
    if (frame && whole && screen(frame.id)) return openWindow(frame.id)
    const next = copy(before)
    const key = uid()
    const created = appendScreen(next, { id: key })
    if (frame && whole && !frame.parked) {
      const current = locate(next, frame.id).frame
      if (!current) return
      current.id = key
      delete current.host
      created.floating = true
    } else {
      const tree = detach(next, id)
      if (!tree) return
      next.windows.push({ ...rect(id), id: key, tree, origin: anchor(before, id) })
    }
    return present(created, next)
  }
  // 窗口被系统关闭时，未通过关闭检查的内容留在副屏方案，可再次打开。
  async function closeWindow(id: string) {
    const before = state.value
    if (!screen(id) || locked.value) return false
    const list = windowTabs(id)
    const target = popouts.targets.get(id)
    if (
      !list.every((t) => allowed(t.id, 'close')) ||
      !(await store.mayClose(list)) ||
      before !== state.value ||
      target !== popouts.targets.get(id)
    )
      return false
    edit((s) => {
      s.windows = s.windows.filter((f) => owner(f) !== id)
      removeScreen(s, id)
    })
    return true
  }
  function recallWindow(id: string) {
    const config = screen(id)
    if (!config || locked.value || !canReceive(windowTabs(id), '')) return false
    edit((s) => {
      removeScreen(s, id)
      for (const f of s.windows) if (f.host === id) delete f.host
      const frame = locate(s, id).frame
      if (!frame || config.floating) return
      const origin = frame.origin ?? { side: 'right' }
      const where =
        (origin.target && locate(s, origin.target).frame) ||
        ('axis' in frame.tree && origin.side === 'center')
          ? { side: 'right' as const }
          : origin
      move(s, id, where)
    })
    return true
  }
  function removeScreen(s: DockState, id: string) {
    s.screens = s.screens?.filter((w) => w.id !== id)
    if (!s.screens?.length) delete s.screens
  }
  watch(
    () => state.value.screens,
    () => {
      for (const id of popouts.targets.keys()) if (!screen(id)) popouts.release(id)
    },
    { flush: 'sync' },
  )
  return { getWindows, canOpenWindow, openWindow, popout, closeWindow, recallWindow }
}
