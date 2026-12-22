import { useDockLayout } from './controller'

import type { DockController } from './controller'

/** 组件 ref 和 useDockLayout() 暴露相同的方法。DOM、撤销栈及可写布局只在组件内部使用。 */
const methods = [
  'open',
  'activate',
  'refresh',
  'close',
  'closeGroup',
  'closeOthers',
  'getPanelInfo',
  'setTitle',
  'setPinned',
  'setChannel',
  'setAlwaysOnTop',
  'allowed',
  'setMode',
  'dock',
  'dockToEdge',
  'merge',
  'splitTab',
  'float',
  'floatGroup',
  'maximize',
  'unmaximize',
  'minimize',
  'autoHide',
  'park',
  'restore',
  'moveToMain',
  'openWindow',
  'canOpenWindow',
  'getWindows',
  'recallWindow',
  'closeWindow',
  'popout',
  'popoutGroup',
  'openInWindow',
  'moveToWindow',
  'getLayout',
  'getLayoutJSON',
  'loadLayout',
  'resetLayout',
  'saveLayout',
  'removePlan',
  'getPlans',
  'equalize',
  'setFixed',
  'toggleLock',
  'setLocked',
  'isReady',
  'isLocked',
  'canUndo',
  'canRedo',
  'undo',
  'redo',
] as const

export type DockApi = Pick<DockController, (typeof methods)[number]>

export function publicApi(dock: DockApi): DockApi {
  const result = {} as DockApi
  function assign<K extends keyof DockApi>(key: K) {
    result[key] = dock[key]
  }
  methods.forEach(assign)
  return result
}

export function useDockApi(): DockApi {
  return publicApi(useDockLayout())
}
