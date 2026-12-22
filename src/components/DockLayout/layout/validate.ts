import { instanceMode } from '../panels/instances'
import { detach, tabs } from './tree'

import type { DockNode, DockPanel, DockState, DockTab, Group } from '../types'

const fail = (): never => {
  throw new Error('布局数据无效或组件未注册')
}
const sides = ['left', 'right', 'top', 'bottom']
// 外部文件和缓存使用同一入口，禁止重名节点、递归过深和未注册组件。
export function parseLayout(
  input: string | DockState,
  catalog: Map<string, DockPanel>,
  centerId?: string,
  initial = false,
) {
  const raw = typeof input === 'string' ? input : JSON.stringify(input)
  if (raw.length > 2_000_000) fail()
  const state = JSON.parse(raw) as DockState
  const keys = new Set<string>(),
    singles = new Set<string>()
  const screens = new Set<string>()
  const local = new Map<string, Set<string>>()
  const legacyCenters: { tab: DockTab; group: Group }[] = []
  function key(id: string) {
    if (!id || typeof id !== 'string' || keys.has(id) || keys.size >= 1000) fail()
    keys.add(id)
  }
  function check(n: DockNode, host: string, depth = 0) {
    if (depth > 64) fail()
    key(n.id)
    if ('tabs' in n) {
      if ('axis' in n || !Array.isArray(n.tabs) || !n.tabs.some((t) => t.id === n.active)) fail()
      for (const t of n.tabs) {
        key(t.id)
        const p = catalog.get(t.type)
        if (!p) return fail()
        const mode = instanceMode(p)
        // 兼容旧版没有副屏清单、刷新后已作为浮窗接管的实例。
        const oldCopy =
          !state.screens && mode === 'window' && /^window-dock-[a-z0-9]+-\d+$/.test(t.id)
        if (mode !== 'multiple' && !oldCopy) {
          // 中心组件从多开改为单例时，旧版加号生成的副本不应导致整个方案失效。
          if (!state.screens && t.type === centerId && /^dock-[a-z0-9]+-\d+$/.test(t.id))
            legacyCenters.push({ tab: t, group: n })
          else {
            const used = mode === 'global' ? singles : (local.get(host) ?? new Set<string>())
            if (used.has(t.type)) return fail()
            used.add(t.type)
            if (mode === 'window') local.set(host, used)
          }
        }
        if (t.title !== undefined && typeof t.title !== 'string') fail()
        if (t.channel !== undefined && typeof t.channel !== 'string') fail()
        if (
          t.params !== undefined &&
          (!t.params || typeof t.params !== 'object' || Array.isArray(t.params))
        )
          fail()
        if (t.pinned !== undefined && typeof t.pinned !== 'boolean') fail()
        // 导入文件中的参数仅作为业务数据，不能覆盖渲染指令或 DOM 事件。
        if (
          t.params &&
          Object.keys(t.params).some((k) =>
            /^(?:on|innerHTML$|outerHTML$|is$|key$|ref$|__proto__$|constructor$)/i.test(k),
          )
        )
          fail()
      }
    } else {
      if (!['x', 'y'].includes(n.axis) || !Number.isFinite(n.ratio) || n.ratio <= 0 || n.ratio >= 1)
        fail()
      check(n.a, host, depth + 1)
      check(n.b, host, depth + 1)
    }
  }
  if (
    state.version !== 1 ||
    !Array.isArray(state.windows) ||
    typeof state.fixed !== 'boolean' ||
    typeof state.locked !== 'boolean'
  )
    fail()
  if (state.screens !== undefined) {
    if (!Array.isArray(state.screens)) fail()
    for (const screen of state.screens) {
      key(screen.id)
      screens.add(screen.id)
      if (screen.title !== undefined && typeof screen.title !== 'string') fail()
      if (screen.floating !== undefined && typeof screen.floating !== 'boolean') fail()
      for (const size of [screen.width, screen.height])
        if (size !== undefined && (!Number.isFinite(size) || size <= 0)) fail()
    }
  }
  if (state.root) check(state.root, '')
  const roots = new Set<string>()
  for (const f of state.windows) {
    if (screens.has(f.id)) {
      if (roots.has(f.id) || f.host !== undefined || f.parked) fail()
      roots.add(f.id)
    } else key(f.id)
    if (state.screens && f.host !== undefined && !screens.has(f.host)) fail()
    if (f.host !== undefined && (typeof f.host !== 'string' || f.host === f.id)) fail()
    if (f.dockable !== undefined && typeof f.dockable !== 'boolean') fail()
    if (![f.x, f.y, f.w, f.h].every(Number.isFinite) || f.w <= 0 || f.h <= 0) fail()
    if (f.parked && ![...sides, 'bottom-bar'].includes(f.parked)) fail()
    if (f.top !== undefined && typeof f.top !== 'boolean') fail()
    if (f.wasFloating !== undefined && typeof f.wasFloating !== 'boolean') fail()
    if (
      f.origin &&
      (![...sides, 'center'].includes(f.origin.side) ||
        (f.origin.ratio !== undefined &&
          (!Number.isFinite(f.origin.ratio) || f.origin.ratio <= 0 || f.origin.ratio >= 1)))
    )
      fail()
    const host = screens.has(f.id) ? f.id : f.host && screens.has(f.host) ? f.host : ''
    check(f.tree, host)
    if ((!f.parked || host) && tabs(f.tree).some((t) => catalog.get(t.type)?.floatable === false))
      fail()
  }
  if (centerId && legacyCenters.length) {
    // 优先保留原中心。如果用户已关闭原件，沿用第一份副本的位置、参数和选中状态。
    if (!singles.has(centerId) && !local.get('')?.has(centerId)) {
      const first = legacyCenters.shift()
      if (!first || keys.has(centerId)) return fail()
      if (first.group.active === first.tab.id) first.group.active = centerId
      first.tab.id = centerId
    }
    for (const { tab } of legacyCenters) detach(state, tab.id)
  }
  if (!initial && state.fixed && !tabs(state.root).some((t) => t.id === centerId)) fail()
  return state
}
