import { computed, ref, shallowRef, watch } from 'vue'

import {
  allNodes,
  allTabs,
  copy,
  group,
  insert,
  locate,
  move,
  tabs,
  workspace,
} from '../layout/tree'
import { parseLayout } from '../layout/validate'
import { createPanelAccess } from '../panels/access'
import { usePersistence } from './persistence'

import type { DockPanel, DockProps, DockState } from '../types'
import type { ComputedRef } from 'vue'

export type Workspace = ReturnType<typeof useWorkspace>['store']

/** 统一提交布局改动，维护撤销栈，并在用户或工作台切换时重置会话。 */
export function useWorkspace(
  props: DockProps,
  panels: ComputedRef<Map<string, DockPanel>>,
  notify: (text: string) => void,
  recallAll: () => void,
) {
  const parse = (s: string | DockState) => parseLayout(s, panels.value, props.centerId)
  const state = shallowRef<DockState>(workspace())
  const focused = ref(props.centerId ?? '')
  const max = ref('')
  const peek = ref('')
  const versions = ref(new Map<string, number>())
  const channels = ref(new Map<string, unknown>())
  const past = shallowRef<DockState[]>([]),
    future = shallowRef<DockState[]>([])
  function initial() {
    const base = parseLayout(props.initialLayout ?? workspace(), panels.value, props.centerId, true)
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
    recallAll()
    try {
      state.value = value ?? initial()
    } catch {
      state.value = workspace()
      notify('默认布局无效，请检查组件注册和布局格式')
    }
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
  const { mayClose, closeTabs, ...access } = createPanelAccess(props, panels, state, ready, edit)
  async function replaceLayout(next: DockState, direction?: 'undo' | 'redo') {
    const before = state.value
    if (locked.value) return false
    const ids = new Map(allTabs(next).map((t) => [t.id, t.type]))
    const removed = allTabs(before).filter((t) => ids.get(t.id) !== t.type)
    if (!(await mayClose(removed)) || before !== state.value) return false
    if (!direction) {
      commit(next)
      return true
    }
    const [from, to] = direction === 'undo' ? [past, future] : [future, past]
    from.value = from.value.slice(0, -1)
    to.value = [...to.value, before]
    max.value = peek.value = ''
    commit(next, before, false)
    return true
  }
  async function loadLayout(raw: string | DockState) {
    let next: DockState
    try {
      next = parse(raw)
    } catch {
      notify('方案无效，请检查组件注册和布局格式')
      return false
    }
    return replaceLayout(next)
  }
  async function resetLayout() {
    let next: DockState
    try {
      next = initial()
    } catch {
      notify('默认布局无效，请检查组件注册和布局格式')
      return false
    }
    return replaceLayout(next)
  }
  function undo() {
    const last = past.value.at(-1)
    return last && replaceLayout(last, 'undo')
  }
  function redo() {
    const last = future.value.at(-1)
    return last && replaceLayout(last, 'redo')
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
  function equalize(id?: string) {
    edit((s) => {
      for (const n of allNodes(s))
        if ('axis' in n && (!id || n.id === id) && access.allowed(n.id, 'resize')) n.ratio = 0.5
    })
  }

  function setLocked(value: boolean) {
    edit((s) => (s.locked = value), false)
  }
  const store = {
    state,
    notify,
    parse,
    mayClose,
    panels,
    locked,
    focused,
    max,
    peek,
    versions,
    channels,
    past,
    future,
    ...access,
    ...persistence,
    edit,
    commit,
    undo,
    redo,
    equalize,
    setFixed,
    setLocked,
    toggleLock: () => setLocked(!state.value.locked),
    isLocked: () => locked.value,
    isReady: () => ready.value,
    canUndo: () => !locked.value && past.value.length > 0,
    canRedo: () => !locked.value && future.value.length > 0,
    getPlans: () => copy(persistence.plans.value),
    getLayout: () => copy(state.value),
    loadLayout,
    resetLayout,
  }
  return { store, closeTabs }
}
