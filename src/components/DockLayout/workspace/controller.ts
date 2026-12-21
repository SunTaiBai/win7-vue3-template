import {
  computed,
  inject,
  onBeforeUnmount,
  provide,
  ref,
  shallowReactive,
  shallowRef,
  watch,
} from 'vue'
import { routerKey } from 'vue-router'

import { centeredRect } from '../layout/geometry'
import {
  allNodes,
  allTabs,
  anchor,
  copy,
  detach,
  group,
  insert,
  locate,
  move,
  oriented,
  tabs,
  uid,
  windowOf,
  windowRoot,
  workspace,
} from '../layout/tree'
import { parseLayout } from '../layout/validate'
import { catalog } from '../panels/registry'
import { usePopouts } from '../windows/popout'
import { usePersistence } from './persistence'

import type { Surface } from '../canvas/surface'
import type {
  Anchor,
  DockProps,
  DockState,
  DockTab,
  FloatTarget,
  Frame,
  Position,
  Rect,
} from '../types'
import type { InjectionKey } from 'vue'

interface DockCanvas {
  plane: HTMLElement
  surface: Surface
}
export type DockController = ReturnType<typeof createDock>
const dockKey: InjectionKey<DockController> = Symbol('dock')
export function useDockLayout() {
  const dock = inject(dockKey)
  if (!dock) throw new Error('请在 DockLayout 内调用 useDockLayout')
  return dock
}
export function createDock(props: DockProps) {
  const router = inject(routerKey, null)
  const panels = computed(() =>
    catalog(props.panels ?? [], props.autoRegisterRoutes ? (router?.getRoutes() ?? []) : []),
  )
  const parse = (s: string) => parseLayout(s, panels.value, props.centerId)
  const state = shallowRef<DockState>(workspace())
  const focused = ref(props.centerId ?? '')
  const area = ref({ w: 0, h: 0 })
  const sizes = new Map<string, { w: number; h: number }>()
  const viewport = (host: string) => sizes.get(host) ?? area.value
  const max = ref(''),
    peek = ref(''),
    message = ref('')
  const versions = ref(new Map<string, number>())
  const channels = ref(new Map<string, unknown>())
  let timer: number | undefined
  const notify = (text: string) => {
    message.value = text
    window.clearTimeout(timer)
    timer = window.setTimeout(() => (message.value = ''), 2600)
  }
  onBeforeUnmount(() => window.clearTimeout(timer))
  const popouts = usePopouts(notify, returnToDock, dismissWindow)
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
  const owner = (frame?: Frame) => windowOf(frame, popouts.targets)
  function openInWindow(type: string, host: string, mode: 'dock' | 'float' = 'dock') {
    return open(type, undefined, undefined, { host, mode })
  }
  const past = shallowRef<DockState[]>([]),
    future = shallowRef<DockState[]>([])
  function initial() {
    const base = copy(props.initialLayout ?? workspace())
    if (props.fixedCenter !== undefined) base.fixed = props.fixedCenter
    if (base.fixed && props.centerId && !tabs(base.root).some((t) => t.id === props.centerId)) {
      if (locate(base, props.centerId).frame) move(base, props.centerId, { side: 'center' })
      else if (panels.value.has(props.centerId))
        insert(base, group({ id: props.centerId, type: props.centerId }), { side: 'center' })
      else base.fixed = false
    }
    if (!props.centerId) base.fixed = false
    return base
  }
  function reset(value?: DockState) {
    popouts.recallAll()
    state.value = value ?? initial()
    focused.value = props.centerId ?? ''
    past.value = []
    future.value = []
    max.value = peek.value = ''
    channels.value.clear()
    versions.value.clear()
  }
  const persistence = usePersistence(props, state, parse, reset, notify)
  const { ready, saveLayout } = persistence
  function persist() {
    if (props.autoSave && ready.value) void saveLayout()
  }
  function commit(next: DockState, before = state.value, record = true) {
    if (record) {
      past.value = [...past.value.slice(-39), before]
      future.value = []
      max.value = peek.value = ''
    }
    state.value = next
    persist()
  }
  function edit(fn: (s: DockState) => void, record = true) {
    if (!ready.value || (record && state.value.locked)) return
    const next = copy(state.value)
    fn(next)
    if (JSON.stringify(next) !== JSON.stringify(state.value)) commit(next, state.value, record)
  }
  const locked = computed(() => state.value.locked || !ready.value)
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
  async function replaceLayout(next: DockState, direction?: 'undo' | 'redo') {
    const before = state.value
    if (locked.value) return
    const ids = new Map(allTabs(next).map((t) => [t.id, t.type]))
    const removed = allTabs(before).filter((t) => ids.get(t.id) !== t.type)
    if (!(await mayClose(removed)) || before !== state.value) return
    if (!direction) {
      commit(next)
      return
    }
    const [from, to] = direction === 'undo' ? [past, future] : [future, past]
    from.value = from.value.slice(0, -1)
    to.value = [...to.value, before]
    max.value = peek.value = ''
    commit(next, before, false)
  }
  async function loadLayout(raw: string) {
    try {
      await replaceLayout(parse(raw))
    } catch {
      notify('方案无效，请检查组件注册和布局格式')
    }
  }
  function undo() {
    const last = past.value.at(-1)
    return last && replaceLayout(last, 'undo')
  }
  function redo() {
    const last = future.value.at(-1)
    return last && replaceLayout(last, 'redo')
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
  function rect(id: string, host = ''): Rect {
    const t = selected(id)[0]
    const panel = panels.value.get(t?.type ?? id)
    return centeredRect(panel, viewport(host))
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
    const existing = allTabs(state.value).find((t) => t.type === type)
    if (existing && !panel.multiple) {
      if (destination && host !== owner(locate(state.value, existing.id).frame)) {
        if (showWindow) {
          place(existing.id, { ...rect(existing.id, host), host: host || undefined, dockable })
          activate(existing.id)
        } else place(existing.id, { side: 'center', target: host || undefined })
      } else activate(existing.id)
      return existing.id
    }
    if (locked.value) return
    const id = panel.multiple ? uid() : type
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
  async function close(id: string, others = false) {
    const target = others
      ? tabs(locate(state.value, id).node).filter((t) => t.id !== id && allowed(t.id, 'close'))
      : selected(id)
    await closeTabs(target)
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
  function maximize(id: string) {
    const { frame, node } = locate(state.value, id)
    const key = frame?.id === id ? id : node?.id
    if (key && allowed(id, 'maximize')) max.value = max.value === key ? '' : key
  }
  function setFixed(fixed: boolean) {
    const center = props.centerId
    if (!center) return
    if (fixed && !locate(state.value, center).node) {
      const t =
        allTabs(initial()).find((t) => t.id === center) ??
        (panels.value.has(center) ? { id: center, type: center } : undefined)
      if (!t) return
      edit((s) => {
        insert(s, group(t), { side: 'center' })
        s.fixed = true
      })
      return
    }
    edit((s) => {
      if (fixed && locate(s, center).frame) move(s, center, { side: 'center' })
      s.fixed = fixed
    })
  }
  watch(
    () => props.fixedCenter,
    (value) => {
      if (value !== undefined) setFixed(value)
    },
  )
  function refresh(id: string) {
    versions.value.set(id, (versions.value.get(id) ?? 0) + 1)
  }
  function equalize(id?: string) {
    edit((s) => {
      for (const n of allNodes(s))
        if ('axis' in n && (!id || n.id === id) && allowed(n.id, 'resize')) n.ratio = 0.5
    })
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
  onBeforeUnmount(() => window.clearTimeout(timeout))
  function focus(id: string) {
    const f = locate(state.value, id).frame
    if (f && !popouts.targets.has(f.id) && state.value.windows.at(-1)?.id !== f.id) activate(f.id)
    if (!f?.parked) show('')
  }

  const api = {
    canvases: shallowReactive(new Map<string, DockCanvas>()),
    show,
    hideSoon,
    focus,
    dragging: shallowRef(new Set<string>()),
    transfer: shallowRef<{
      id: string
      token: string
      label: string
      floating?: { id: string; box: Rect; dockable: boolean }
      offsetX: number
      offsetY: number
      source: string
    } | null>(null),
    popouts,
    popout,
    openInWindow,
    setMode,
    owner,
    sizes,
    viewport,
    focused,
    state,
    panels,
    area,
    locked,
    past,
    future,
    peek,
    max,
    versions,
    channels,
    message,
    notify,
    ...persistence,
    title,
    allowed,
    selected,
    activate,
    open,
    close,
    place,
    park,
    restore,
    rect,
    refresh,
    maximize,
    setFixed,
    float,
    dock: (id: string, side: Position, target?: string) => place(id, { side, target }),
    merge: (id: string, target: string) => place(id, { side: 'center', target }),
    edit,
    commit,
    undo,
    redo,
    equalize,
    toggleLock: () => edit((s) => (s.locked = !s.locked), false),
    getLayout: () => copy(state.value),
    loadLayout,
    resetLayout: () => replaceLayout(initial()),
  }
  provide(dockKey, api)
  return api
}
