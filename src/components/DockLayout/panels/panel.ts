import { computed, inject } from 'vue'

import type { DockTab } from '../types'
import type { ComputedRef, InjectionKey, Ref } from 'vue'

export interface DockPanelContext<T = unknown> {
  tab: ComputedRef<DockTab>
  visible: ComputedRef<boolean>
  size: ComputedRef<{ width: number; height: number }>
  /** 当前联动组，未配置时为 A。 */
  channel: ComputedRef<string>
  selection: ComputedRef<T | undefined>
  publish: (data: T) => void
  setTitle: (title: string) => void
}
export const panelKey: InjectionKey<DockPanelContext> = Symbol('dock-panel')
/** 只在工作台会话内共享选择。切换组时读取目标组的值，不回写旧组。 */
export function createPanelLink(tab: ComputedRef<DockTab>, channels: Ref<Map<string, unknown>>) {
  const channel = computed(() => tab.value.channel ?? 'A')
  const selection = computed(() => channels.value.get(channel.value))
  function publish(data: unknown) {
    channels.value.set(channel.value, data)
  }
  return { channel, selection, publish }
}

/** T 是同组组件约定的消息类型。不传时继续按 unknown 处理。 */
export function useDockPanel<T = unknown>(): DockPanelContext<T> {
  const panel = inject(panelKey)
  if (!panel) throw new Error('请在已注册的面板中使用 useDockPanel')
  return panel as DockPanelContext<T>
}
