import { ref } from 'vue'

import { centeredRect } from '../layout/geometry'
import { detach, locate, move, tabs, uid, windowFrames, windowOf, windowRoot } from '../layout/tree'
import { instanceMode } from '../panels/instances'

import type { Anchor, DockTab, FloatTarget, Frame, Position, Rect } from '../types'
import type { Workspace } from '../workspace/store'
import type { usePopouts } from './popout'

export type Placement = ReturnType<typeof usePlacement>

/** 根据所属工作区的尺寸和停靠树安排面板位置，保留最小化前的窗口状态。 */
export function usePlacement(store: Workspace, popouts: ReturnType<typeof usePopouts>) {
  const { state, panels, focused, selected, edit, allowed } = store
  const area = ref({ w: 0, h: 0 })
  const sizes = new Map<string, { w: number; h: number }>()
  const viewport = (host: string) => sizes.get(host) ?? area.value
  const owner = (frame?: Frame) => windowOf(frame, popouts.targets)
  // 组合及整窗收回要一次检查全部标签，包括最小化和隐藏的浮窗。冲突时两边都不改。
  function canReceive(incoming: DockTab[], host: string) {
    const types = new Set(
      incoming
        .filter((t) => {
          const panel = panels.value.get(t.type)
          return panel && instanceMode(panel) === 'window'
        })
        .map((t) => t.type),
    )
    if (!types.size) return true
    const local = [
      ...tabs(windowRoot(state.value, host)),
      ...windowFrames(state.value, popouts.targets, host).flatMap((f) => tabs(f.tree)),
    ]
    const conflict = local.find((t) => types.has(t.type))
    if (!conflict) return true
    store.notify(`目标窗口已有「${store.title(conflict)}」，请先关闭其中一份再移入`)
    return false
  }
  function recall(host: string) {
    const incoming = state.value.windows
      .filter((f) => owner(f) === host)
      .flatMap((f) => tabs(f.tree))
    if (canReceive(incoming, '')) popouts.recall(host)
  }
  function rect(id: string, host = ''): Rect {
    const t = selected(id)[0]
    const panel = panels.value.get(t?.type ?? id)
    return centeredRect(panel, viewport(host))
  }
  function float(id: string, host = owner(locate(state.value, id).frame)) {
    place(id, { ...rect(id, host), host: host || undefined, dockable: false })
  }
  function setMode(id: string, mode: 'dock' | 'float') {
    if (!allowed(id, 'float')) return
    const { frame, node, tab } = locate(state.value, id)
    if (tab) focused.value = tab.id
    const host = owner(frame)
    if (frame && frame.id !== host && (!frame.parked || frame.wasFloating)) {
      const dockable = mode === 'dock'
      if (dockable && !windowRoot(state.value, host)) {
        place(id, { side: 'center', target: host || undefined })
        return
      }
      if (node === frame.tree && (!tab || tabs(node).length === 1)) {
        edit((s) => {
          const current = locate(s, id).frame
          if (current) {
            current.dockable = dockable
            delete current.parked
            delete current.wasFloating
          }
        })
      } else {
        // 只切换选中的组件，组合中其他面板仍保持原来的拖动方式。
        place(id, { ...rect(id, host), host: host || undefined, dockable })
      }
    } else if (mode === 'float') float(id, host)
    else if (frame?.parked) restore(id)
  }
  function place(id: string, where: Anchor | FloatTarget) {
    const toPopup = 'side' in where && where.target && popouts.targets.has(where.target)
    const toWindow =
      'w' in where
        ? !where.parked
        : toPopup || (where.target && locate(state.value, where.target).frame)
    if (!allowed(id, toWindow ? 'float' : 'move')) return
    const source = locate(state.value, id).frame
    const destination =
      'w' in where
        ? (where.host ?? '')
        : where.target && popouts.targets.has(where.target)
          ? where.target
          : owner(where.target ? locate(state.value, where.target).frame : undefined)
    if (destination !== owner(source) && !canReceive(selected(id), destination)) return
    if (source && popouts.targets.has(source.id) && 'w' in where) {
      // 释放整个独立窗口时也要生成新的页内窗口标识，避免继续被旧窗口接管。
      edit((s) => {
        const tree = detach(s, id)
        if (tree) s.windows.push({ ...where, tree, id: uid(), origin: source.origin })
      })
      return
    }
    edit((s) => move(s, id, where, toPopup ? rect(id) : undefined))
  }
  function restore(id: string) {
    const f = locate(state.value, id).frame
    if (!f) return
    if (f.parked === 'bottom-bar' && f.wasFloating) {
      edit((s) => {
        const w = locate(s, id).frame
        if (w) {
          delete w.parked
          delete w.wasFloating
        }
      })
    } else {
      const host = owner(f)
      const target = f.origin?.target
      const container = target ? locate(state.value, target) : undefined
      const valid =
        target && container?.node && (host ? container.frame?.id === host : !container.frame)
      const side = f.origin?.side ?? 'right'
      const tree = locate(state.value, id)
      const split = !tree.tab && tree.node && 'axis' in tree.node
      place(id, {
        target: valid ? target : host || undefined,
        side: split && side === 'center' ? 'right' : side,
        ratio: f.origin?.ratio,
      })
    }
  }
  function park(id: string, edge: Frame['parked']) {
    const { frame, node, tab } = locate(state.value, id)
    if (
      edge === 'bottom-bar' &&
      frame &&
      !frame.parked &&
      !popouts.targets.has(frame.id) &&
      node === frame.tree &&
      (!tab || tabs(node).length === 1) &&
      allowed(id, 'move')
    ) {
      edit((s) => {
        const f = locate(s, id).frame
        if (f) {
          f.wasFloating = true
          f.parked = edge
        }
      })
      return
    }
    const host = owner(frame)
    place(id, { ...rect(id, host), host: host || undefined, parked: edge })
  }
  return {
    popouts: { ...popouts, recall },
    canReceive,
    area,
    sizes,
    viewport,
    owner,
    rect,
    float,
    setMode,
    place,
    restore,
    park,
    dock: (id: string, side: Position, target?: string) => place(id, { side, target }),
    merge: (id: string, target: string) => place(id, { side: 'center', target }),
  }
}
