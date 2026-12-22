import { locate } from '../layout/tree'
import { publicApi } from '../workspace/api'

import type { DockMenuKey, Edge } from '../types'
import type { DockApi } from '../workspace/api'
import type { DockController } from '../workspace/controller'

interface Button {
  label: string
  disabled: boolean
  checked?: boolean
  run: () => unknown
}
export interface MenuRow {
  key: string
  label?: string
  buttons: Button[]
}
const edges: Record<Edge, string> = { left: '左', right: '右', top: '上', bottom: '下' }

type MenuController = DockApi & Pick<DockController, 'state' | 'menuFor' | 'linkChannels'>

/** 只配置了条件命令时，标题栏也跟随筛选结果隐藏空菜单入口。 */
export function hasMenu(dock: MenuController, id: string, type?: string) {
  const config = dock.menuFor(type)
  return config === true || (!!config && config.length > 0 && menuRows(dock, id).length > 0)
}

/** 命令只负责显示与调用。同样的业务权限在公开方法内部也会检查。 */
export function menuRows(dock: MenuController, id: string): MenuRow[] {
  const context = dock.getPanelInfo(id)
  if (!context) return []
  const { tab, groupId, grouped, windowId, floating, top, locked, maximized } = context
  const config = dock.menuFor(tab?.type)
  if (!config) return []
  const { frame, node } = locate(dock.state.value, id)
  const remote = !!frame && frame.id === windowId
  const whole = remote && node === frame?.tree
  const canMove = dock.allowed(id, 'move')
  const canFloat = dock.allowed(id, 'float')
  const canFloatGroup = !!groupId && dock.allowed(groupId, 'float')
  const canPopout = dock.canOpenWindow()
  const choices = (label: string, run: (side: Edge) => void) => ({
    label,
    buttons: (Object.keys(edges) as Edge[]).map((side) => ({
      label: edges[side],
      disabled: !canMove,
      run: () => run(side),
    })),
  })
  const button = (label: string, run: () => unknown, disabled = false) => ({
    buttons: [{ label, run, disabled }],
  })
  const items: Record<DockMenuKey, Omit<MenuRow, 'key'> | false | undefined> = {
    refresh: tab && button('刷新组件', () => dock.refresh(id)),
    moveToMain: tab && !!windowId && button('移回主工作台', () => dock.moveToMain(id), !canMove),
    popoutGroup:
      tab &&
      grouped &&
      !whole &&
      button('整组在独立窗口打开', () => dock.popoutGroup(id), !canFloatGroup || !canPopout),
    popout:
      ((!tab && floating) || (!!tab && (!whole || grouped))) &&
      button(
        tab ? '在独立窗口打开' : '组合在独立窗口打开',
        () => dock.popout(id),
        !canFloat || !canPopout,
      ),
    pin:
      tab &&
      button(tab.pinned ? '解除固定' : '固定组件', () => dock.setPinned(id, !tab.pinned), locked),
    channel: tab && {
      label: '联动组',
      buttons: dock.linkChannels.value.map((name) => ({
        label: name,
        checked: (tab.channel ?? 'A') === name,
        disabled: locked,
        run: () => dock.setChannel(id, name),
      })),
    },
    alwaysOnTop:
      floating &&
      button(top ? '取消置顶' : '窗口置顶', () => dock.setAlwaysOnTop(id, !top), locked),
    restore: floating && button('重新停靠', () => dock.restore(id), !canMove),
    float:
      tab &&
      (!frame || grouped || frame.tree !== node || remote) &&
      button(remote ? '窗口内悬浮' : '独立悬浮', () => dock.float(id), !canFloat),
    floatGroup: grouped && button('整组悬浮', () => dock.floatGroup(id), !canFloatGroup),
    maximize: button(
      maximized ? '还原' : '最大化',
      () => (maximized ? dock.unmaximize() : dock.maximize(id)),
      !maximized && !dock.allowed(id, 'maximize'),
    ),
    minimize: button('最小化', () => dock.minimize(id), !canMove),
    dock: choices(windowId ? '窗口内停靠' : '整体停靠', (side) => dock.dockToEdge(id, side)),
    split: tab && grouped && choices('拆分标签', (side) => dock.splitTab(id, side)),
    autoHide: choices('自动隐藏', (side) => dock.autoHide(id, side)),
    closeOthers:
      tab &&
      grouped &&
      button(
        '关闭组内其他标签',
        () => dock.closeOthers(id),
        !node ||
          !('tabs' in node) ||
          !node.tabs.some((t) => t.id !== id && dock.allowed(t.id, 'close')),
      ),
    closeGroup:
      tab &&
      grouped &&
      button('关闭整组', () => dock.closeGroup(id), !groupId || !dock.allowed(groupId, 'close')),
    close: button('关闭', () => dock.close(id), !dock.allowed(id, 'close')),
  }
  const entries = config === true ? (Object.keys(items) as DockMenuKey[]) : new Set(config)
  const rows: MenuRow[] = []
  for (const item of entries) {
    if (typeof item === 'string') {
      const row = items[item]
      if (row && row.buttons.length) rows.push({ key: item, ...row })
    } else if (!item.visible || item.visible(context)) {
      const disabled = typeof item.disabled === 'function' ? item.disabled(context) : item.disabled
      rows.push({
        key: `custom-${rows.length}`,
        ...button(item.label, () => item.onSelect(context, publicApi(dock)), disabled),
      })
    }
  }
  return rows
}
