import type {
  Anchor,
  DockNode,
  DockScreen,
  DockState,
  DockTab,
  DockWindowOptions,
  FloatTarget,
  Frame,
  Group,
  Position,
  Rect,
} from '../types'

let seq = 0
export const uid = () => `dock-${Date.now().toString(36)}-${++seq}`
export const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T
/** 单实例可直接使用注册 ID。多实例或需要参数的标签仍可传入完整配置。 */
export function group(...items: (string | DockTab)[]): Group {
  const tabs = items.map((item) => (typeof item === 'string' ? { id: item, type: item } : item))
  return { id: uid(), tabs, active: tabs[0]?.id ?? '' }
}
export function split(a: DockNode, b: DockNode, axis: 'x' | 'y', ratio = 0.5): DockNode {
  return { id: uid(), axis, ratio, a, b }
}
export function nodes(node?: DockNode): DockNode[] {
  if (!node) return []
  return 'tabs' in node ? [node] : [node, ...nodes(node.a), ...nodes(node.b)]
}
export const groups = (node?: DockNode) => nodes(node).filter((n): n is Group => 'tabs' in n)
export const tabs = (node?: DockNode) => groups(node).flatMap((g) => g.tabs)
export const allNodes = (state: DockState) => [
  ...nodes(state.root),
  ...state.windows.flatMap((f) => nodes(f.tree)),
]
export const allTabs = (state: DockState) =>
  allNodes(state).flatMap((n) => ('tabs' in n ? n.tabs : []))
export function windowOf(frame: Frame | undefined, windows: Pick<Map<string, unknown>, 'has'>) {
  if (frame && windows.has(frame.id)) return frame.id
  return frame?.host && windows.has(frame.host) ? frame.host : ''
}
// 只看当前工作区的停靠树，悬浮、最小化和其他窗口的内容不占用停靠位置。
export function windowRoot(state: DockState, host: string) {
  return host ? state.windows.find((f) => f.id === host)?.tree : state.root
}
export function windowFrames(
  state: DockState,
  windows: Pick<Map<string, unknown>, 'has'>,
  id: string,
) {
  return state.windows.filter((f) => f.id !== id && windowOf(f, windows) === id)
}
export function locate(state: DockState, id: string) {
  const frame = state.windows.find(
    (f) =>
      f.id === id ||
      nodes(f.tree).some((n) => n.id === id) ||
      tabs(f.tree).some((t) => t.id === id),
  )
  const tree = frame?.tree ?? state.root
  const tab = tabs(tree).find((t) => t.id === id)
  const node =
    frame?.id === id
      ? tree
      : nodes(tree).find((n) => n.id === id || ('tabs' in n && n.tabs.some((t) => t.id === id)))
  const parent = nodes(tree).find((n) => 'axis' in n && (n.a === node || n.b === node))
  return { frame, tree, node, tab, parent: parent && 'axis' in parent ? parent : undefined }
}
export function anchor(state: DockState, id: string): Anchor {
  const { node, parent, tab, frame } = locate(state, id)
  if (frame?.origin) return frame.origin
  if (node && 'tabs' in node && tab && node.tabs.length > 1)
    return { target: node.id, side: 'center' }
  if (!parent) return { side: 'right' }
  const first = parent.a === node
  return {
    target: (first ? parent.b : parent.a).id,
    side: parent.axis === 'x' ? (first ? 'left' : 'right') : first ? 'top' : 'bottom',
    ratio: parent.ratio,
  }
}
function replace(state: DockState, old: DockNode, next?: DockNode) {
  const { parent, frame } = locate(state, old.id)
  if (parent) {
    if (next) parent[parent.a === old ? 'a' : 'b'] = next
    else replace(state, parent, parent.a === old ? parent.b : parent.a)
  } else if (frame) {
    if (next) frame.tree = next
    else state.windows.splice(state.windows.indexOf(frame), 1)
  } else state.root = next
}
// 移出标签、分组或整棵悬浮树，空分支立即折叠。
export function detach(state: DockState, id: string) {
  const { tab, node } = locate(state, id)
  if (!node) return
  if (tab && 'tabs' in node && node.tabs.length > 1) {
    const index = node.tabs.indexOf(tab)
    node.tabs.splice(index, 1)
    if (node.active === tab.id) node.active = (node.tabs[index] ?? node.tabs[index - 1])?.id ?? ''
    return group(tab)
  }
  replace(state, node)
  return node
}
export function insert(state: DockState, tree: DockNode, where: Anchor, emptyWindow?: Rect) {
  // 独立窗口可以只剩悬浮面板，重新停靠时在原窗口重建根分区。
  if (emptyWindow && where.target && !locate(state, where.target).node) {
    state.windows.push({ ...emptyWindow, id: where.target, tree, origin: { side: 'right' } })
    return
  }
  const target = where.target ? (locate(state, where.target).node ?? state.root) : state.root
  if (!target) {
    state.root = tree
    return
  }
  const { side } = where
  if (side === 'center') {
    const g = groups(target)[0]
    if (!g) return
    const incoming = tabs(tree)
    g.tabs.push(...incoming)
    g.active = groups(tree)[0]?.active ?? g.active
    return
  }
  const first = side === 'top' || side === 'left'
  replace(
    state,
    target,
    split(
      first ? tree : target,
      first ? target : tree,
      side === 'left' || side === 'right' ? 'x' : 'y',
      where.ratio,
    ),
  )
}
export function move(
  state: DockState,
  id: string,
  where: Anchor | FloatTarget,
  emptyWindow?: Rect,
) {
  const { frame, node, tab, parent } = locate(state, id)
  if (!node) return
  const origin = anchor(state, id)
  if ('w' in where && frame && frame.tree === node && (!tab || tabs(node).length === 1)) {
    Object.assign(frame, where)
    if (!where.parked) delete frame.parked
    if (!where.host) delete frame.host
    delete frame.wasFloating
    return
  }
  if ('side' in where && where.target) {
    if (where.target === id) return
    const target = locate(state, where.target).node
    if (target === node && where.side === 'center') return
    if (!tab || tabs(node).length === 1) {
      if (target && nodes(node).includes(target)) return
      // 移出整个子树会折叠父分区。提前记住替代它的兄弟分区，避免落点回退到主屏。
      if (parent && where.target === parent.id) {
        const sibling = parent.a === node ? parent.b : parent.a
        where = { ...where, target: sibling.id }
      }
    }
  }
  const tree = detach(state, id)
  if (!tree) return
  if ('w' in where) state.windows.push({ id: uid(), tree, origin, ...where })
  else insert(state, tree, where, emptyWindow)
}
/** 副屏根沿用同 ID 的分区树，浮窗使用 host 归属副屏。空副屏只有 screens 记录。 */
export function appendScreen(state: DockState, options: DockWindowOptions) {
  const { id = uid(), title, width, height, root, windows } = options
  const screen: DockScreen = { id, title, width, height }
  state.screens ??= []
  state.screens.push(screen)
  // group('tree') 可以在主副屏各写一次，显式指定的实例 ID 仍由调用者保证唯一。
  const occupied = new Set(allTabs(state).map((t) => t.id))
  function local(node: DockNode) {
    const tree = copy(node)
    for (const group of groups(tree)) {
      for (const tab of group.tabs) {
        if (tab.id !== tab.type || !occupied.has(tab.id)) continue
        const next = `window-${uid()}`
        if (group.active === tab.id) group.active = next
        tab.id = next
      }
    }
    return tree
  }
  if (root) {
    state.windows.push({
      id,
      tree: local(root),
      x: 20,
      y: 20,
      w: width ?? 900,
      h: height ?? 600,
      origin: { side: 'right' },
    })
  }
  for (const frame of windows ?? [])
    state.windows.push({ ...copy(frame), tree: local(frame.tree), host: id })
  return screen
}

export function workspace(root?: DockNode, screens: readonly DockWindowOptions[] = []): DockState {
  const state: DockState = { version: 1, root, windows: [], locked: false, fixed: false }
  for (const screen of screens) appendScreen(state, screen)
  return state
}
export function oriented(side: Position, size: number, total: number) {
  const ratio = Math.max(0.1, Math.min(0.9, size / Math.max(total, 1)))
  return side === 'left' || side === 'top' ? ratio : 1 - ratio
}
