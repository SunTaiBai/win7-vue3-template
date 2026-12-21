import { inject } from 'vue'

import type { DockTab } from '../types'
import type { ComputedRef, InjectionKey } from 'vue'

export interface DockPanelContext {
  tab: ComputedRef<DockTab>
  visible: ComputedRef<boolean>
  size: ComputedRef<{ width: number; height: number }>
  selection: ComputedRef<unknown>
  publish: (data: unknown) => void
  setTitle: (title: string) => void
}
export const panelKey: InjectionKey<DockPanelContext> = Symbol('dock-panel')
export function useDockPanel() {
  const panel = inject(panelKey)
  if (!panel) throw new Error('请在已注册的面板中使用 useDockPanel')
  return panel
}
