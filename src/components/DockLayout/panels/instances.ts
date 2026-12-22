import type { DockOptions } from '../types'

/** 路由、手动注册、抽屉和布局恢复共用同一条实例规则。 */
export function instanceMode(panel: DockOptions) {
  if (panel.instanceMode) return panel.instanceMode
  if (panel.multiple === undefined) return 'window'
  return panel.multiple ? 'multiple' : 'global'
}
