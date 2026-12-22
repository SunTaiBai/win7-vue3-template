import { computed, ref, shallowRef, watch } from 'vue'

import { allNodes, allTabs, copy, group, insert, locate, move, workspace } from '../layout/tree'
import { parseLayout } from '../layout/validate'
import { createPanelAccess } from '../panels/access'
import { instanceConflict } from '../panels/instances'
import { usePersistence } from './persistence'

import type { DockPanel, DockProps, DockState, DockTab } from '../types'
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
  const defaults = () =>
    parseLayout(props.initialLayout ?? workspace(), panels.value, props.centerId, true)
  // 固定的是配置指定的实例，主屏已有同类副本时不能替换它，也不能把两份合到主屏。
  function fixCenter(s: DockState, center: string, fallback?: DockTab) {
    const { tab, frame, node } = locate(s, center)
    const source = tab ?? fallback ?? { id: center, type: center }
    const panel = panels.value.get(source.type)
    if (!panel || (node && !tab) || s.screens?.some((w) => w.id === center)) {
      notify('无法固定中心，请检查中心实例 ID 和组件注册')
      return
    }
    const conflict = instanceConflict(s, panels.value, [source], '')
    if (conflict) {
      notify(`已有「${panel.title}」实例，请先关闭冲突的实例再固定中心`)
      return
    }
    if (frame) move(s, center, { side: 'center' })
    else if (!tab) insert(s, group(source), { side: 'center' })
    s.fixed = true
  }
  function initial() {
    const base = defaults()
    const fixed = props.fixedCenter ?? base.fixed
    base.fixed = false
    if (fixed && props.centerId) fixCenter(base, props.centerId)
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
    if (!center || fixed === state.value.fixed) return
    edit((s) => {
      if (!fixed) {
        s.fixed = false
        return
      }
      let fallback: DockTab | undefined
      if (!locate(s, center).node) {
        try {
          fallback = locate(defaults(), center).tab
        } catch {
          notify('默认布局无效，请检查组件注册和布局格式')
          return
        }
      }
      fixCenter(s, center, fallback)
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
