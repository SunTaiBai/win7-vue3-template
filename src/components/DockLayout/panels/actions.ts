import { onScopeDispose } from 'vue'

import { allTabs, copy, group, insert, locate, oriented, uid, windowRoot } from '../layout/tree'
import { instanceMode } from './instances'

import type { DockProps } from '../types'
import type { Placement } from '../windows/placement'
import type { Workspace } from '../workspace/store'

/** 业务按钮、抽屉和标签栏使用同一套打开、定位与显示操作。 */
export function usePanelActions(props: DockProps, store: Workspace, placement: Placement) {
  const { state, panels, focused, locked, edit, allowed, max, peek, versions } = store
  const { popouts, owner, place, restore, rect, viewport } = placement
  function openInWindow(type: string, host: string, mode: 'dock' | 'float' = 'dock') {
    return open(type, undefined, undefined, { host, mode })
  }
  function activate(id: string) {
    const current = locate(state.value, id)
    if (current.tab) focused.value = id
    if (current.frame) popouts.targets.get(owner(current.frame))?.ownerDocument.defaultView?.focus()
    if (current.frame?.parked === 'bottom-bar') {
      if (locked.value) return
      // 恢复整个组合后仍需定位到指定标签，不能只显示最小化前的活动项。
      restore(current.frame.id)
    } else if (current.frame?.parked) show(current.frame.id)
    if (max.value && max.value !== current.frame?.id && max.value !== current.node?.id)
      max.value = ''
    edit((s) => {
      const { node, tab, frame } = locate(s, id)
      if (tab && node && 'tabs' in node) node.active = id
      if (frame) s.windows.push(...s.windows.splice(s.windows.indexOf(frame), 1))
    }, false)
  }
  function moveToWindow(id: string, host: string, mode: 'dock' | 'float' = 'dock') {
    if ((host && !popouts.targets.has(host)) || !allowed(id, 'move')) return
    const { frame, tab } = locate(state.value, id)
    if (!tab || owner(frame) === host) return
    const dockable = mode === 'dock' && !!windowRoot(state.value, host)
    if (dockable || mode === 'float')
      place(id, { ...rect(id, host), host: host || undefined, dockable })
    else place(id, { side: 'center', target: host || undefined })
    if (owner(locate(state.value, id).frame) === host) activate(id)
  }
  function open(
    type: string,
    params?: Record<string, unknown>,
    label?: string,
    destination?: { host: string; mode: 'dock' | 'float' },
  ) {
    const panel = panels.value.get(type)
    if (!panel) return
    const host = destination?.host ?? ''
    if (host && (!popouts.targets.has(host) || panel.floatable === false)) return
    // 空工作区只有一个落点，有分区后才需要用户手动选择停靠位置。
    const dockable =
      destination?.mode === 'dock' && panel.draggable !== false && !!windowRoot(state.value, host)
    const showWindow =
      panel.floatable !== false &&
      (dockable || (destination?.mode ?? panel.defaultMode) === 'float')
    const policy = instanceMode(panel)
    const instances = allTabs(state.value).filter((t) => t.type === type)
    const existing =
      policy === 'global'
        ? instances[0]
        : policy === 'window' &&
          instances.find((t) => owner(locate(state.value, t.id).frame) === host)
    if (existing) {
      activate(existing.id)
      return existing.id
    }
    if (locked.value) return
    const id =
      policy === 'multiple'
        ? uid()
        : locate(state.value, type).node || placement.screens.has(type)
          ? `window-${uid()}`
          : type
    if (locate(state.value, id).node) return
    focused.value = id
    const node = group({ id, type, params: params ? copy(params) : undefined, title: label })
    const side = panel.position ?? 'center'
    const hor = side === 'left' || side === 'right'
    const extent = hor ? panel.width : panel.height
    const size = viewport(host)
    const ratio = extent ? oriented(side, extent, hor ? size.w : size.h) : undefined
    edit((s) => {
      if (showWindow) {
        s.windows.push({
          ...rect(type, host),
          id: uid(),
          tree: node,
          dockable,
          host: host || undefined,
          origin: { side, ratio, target: host || undefined },
        })
      } else {
        insert(
          s,
          node,
          {
            side,
            ratio,
            target: host || (s.fixed && side === 'center' ? props.centerId : undefined),
          },
          host ? rect(type) : undefined,
        )
      }
    })
    return id
  }
  function maximize(id: string) {
    const { frame, node } = locate(state.value, id)
    const key = frame?.id === id ? id : node?.id
    if (key && allowed(id, 'maximize')) max.value = max.value === key ? '' : key
  }
  function refresh(id: string) {
    if (!locate(state.value, id).tab) return
    versions.value.set(id, (versions.value.get(id) ?? 0) + 1)
  }
  let timeout: number | undefined
  function hideSoon() {
    window.clearTimeout(timeout)
    timeout = window.setTimeout(() => (peek.value = ''), 350)
  }
  function show(id: string) {
    window.clearTimeout(timeout)
    peek.value = id
  }
  onScopeDispose(() => {
    if (timeout !== undefined) window.clearTimeout(timeout)
  })
  function focus(id: string) {
    const f = locate(state.value, id).frame
    if (f && !popouts.targets.has(f.id) && state.value.windows.at(-1)?.id !== f.id) activate(f.id)
    if (!f?.parked) show('')
  }
  return { open, openInWindow, moveToWindow, activate, focus, show, hideSoon, maximize, refresh }
}
