import { copy, locate } from '../layout/tree'

import type { DockMenuContext, Edge } from '../types'
import type { createWindowActions } from '../windows/actions'
import type { Placement } from '../windows/placement'
import type { Workspace } from '../workspace/store'

/** 业务按钮、快捷操作和菜单使用同一组命令。参数始终是实例或组合 ID。 */
export function createPanelCommands(
  store: Workspace,
  placement: Placement,
  windows: ReturnType<typeof createWindowActions>,
) {
  const { state, max, locked, edit, close } = store
  const { owner, park, float, dock } = placement

  function getPanelInfo(id: string): DockMenuContext | undefined {
    const { node, tab, frame } = locate(state.value, id)
    if (!node) return
    const windowId = owner(frame)
    const floating = !!frame && frame.id !== windowId
    return {
      id,
      tab: tab && copy(tab),
      groupId: 'tabs' in node ? node.id : undefined,
      grouped: 'tabs' in node && node.tabs.length > 1,
      frameId: floating ? frame.id : undefined,
      windowId,
      floating,
      top: floating && !!frame?.top,
      maximized: max.value === node.id || (!!frame && max.value === frame.id),
      locked: locked.value,
    }
  }
  function setPinned(id: string, value: boolean) {
    edit((s) => {
      const tab = locate(s, id).tab
      if (tab && !!tab.pinned !== value) tab.pinned = value
    })
  }
  function setAlwaysOnTop(id: string, value: boolean) {
    edit((s) => {
      const frame = locate(s, id).frame
      if (frame && owner(frame) !== frame.id && !!frame.top !== value) frame.top = value
    })
  }
  function setChannel(id: string, channel: string) {
    const name = channel.trim()
    if (!name) return
    edit((s) => {
      const tab = locate(s, id).tab
      if (tab && (tab.channel ?? 'A') !== name) tab.channel = name
    })
  }
  function setTitle(id: string, title: string) {
    edit((s) => {
      const tab = locate(s, id).tab
      if (tab) tab.title = title
    }, false)
  }
  function groupId(id: string) {
    const node = locate(state.value, id).node
    return node && 'tabs' in node ? node.id : undefined
  }
  function floatGroup(id: string) {
    const group = groupId(id)
    if (group) float(group)
  }
  function popoutGroup(id: string) {
    const group = groupId(id)
    return group ? windows.popout(group) : undefined
  }
  function closeGroup(id: string) {
    return close(groupId(id) ?? id)
  }
  function closeOthers(id: string) {
    return close(id, true)
  }
  function splitTab(id: string, side: Edge) {
    const { tab, node } = locate(state.value, id)
    if (tab && node && 'tabs' in node && node.tabs.length > 1) dock(id, side, node.id)
  }
  function dockToEdge(id: string, side: Edge) {
    dock(id, side, owner(locate(state.value, id).frame) || undefined)
  }
  function moveToMain(id: string, side: Edge = 'right') {
    if (owner(locate(state.value, id).frame)) dock(id, side)
  }
  function minimize(id: string) {
    park(id, 'bottom-bar')
  }
  function autoHide(id: string, edge: Edge) {
    park(id, edge)
  }
  return {
    getPanelInfo,
    setPinned,
    setAlwaysOnTop,
    setChannel,
    setTitle,
    floatGroup,
    popoutGroup,
    closeGroup,
    closeOthers,
    splitTab,
    dockToEdge,
    moveToMain,
    minimize,
    autoHide,
    unmaximize: () => {
      max.value = ''
    },
  }
}
