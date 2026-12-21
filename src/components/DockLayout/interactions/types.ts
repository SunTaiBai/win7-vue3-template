import type { Anchor, Rect } from '../types'

/** 跨窗口共享拖动起点。原生 DataTransfer 中只写入 token。 */
export interface DragSource {
  id: string
  token: string
  label: string
  floating?: { id: string; box: Rect; dockable: boolean }
  offsetX: number
  offsetY: number
  source: string
}

/** 工作区坐标中的预览与松手后的目标，供两种拖动方式共用。 */
export interface DropTarget {
  box: Rect
  moving?: Rect
  dockable?: boolean
  anchor?: Anchor
  reorder?: string
  guide?: Rect
}
