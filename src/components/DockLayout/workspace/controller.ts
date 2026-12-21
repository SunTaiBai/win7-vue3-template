import { computed, inject, onBeforeUnmount, provide, ref, shallowReactive, shallowRef } from 'vue'
import { routerKey } from 'vue-router'

import { usePanelActions } from '../panels/actions'
import { catalog } from '../panels/registry'
import { createWindowActions } from '../windows/actions'
import { usePlacement } from '../windows/placement'
import { usePopouts } from '../windows/popout'
import { useWorkspace } from './store'

import type { Surface } from '../canvas/surface'
import type { DockProps, Rect } from '../types'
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
  const message = ref('')
  let timer: number | undefined
  const notify = (text: string) => {
    message.value = text
    window.clearTimeout(timer)
    timer = window.setTimeout(() => (message.value = ''), 2600)
  }
  onBeforeUnmount(() => window.clearTimeout(timer))

  // 恢复布局时先释放已有窗口。用户主动收回和关闭窗口时分别执行对应的布局操作。
  const popouts = usePopouts(
    notify,
    (id) => windows.returnToDock(id),
    (id) => windows.dismissWindow(id),
  )
  const { store, closeTabs } = useWorkspace(props, panels, notify, popouts.recallAll)
  const placement = usePlacement(store, popouts)
  const windows = createWindowActions(store, placement, closeTabs)
  const actions = usePanelActions(props, store, placement)

  const api = {
    ...store,
    ...placement,
    ...actions,
    popout: windows.popout,
    message,
    notify,
    canvases: shallowReactive(new Map<string, DockCanvas>()),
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
  }
  provide(dockKey, api)
  return api
}
