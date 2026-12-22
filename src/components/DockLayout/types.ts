import type { IconValue } from '../icons'
import type { Component } from 'vue'

export type Edge = 'left' | 'right' | 'top' | 'bottom'
export type Position = Edge | 'center'
export interface DockOptions {
  id?: string
  enabled?: boolean
  group?: string
  order?: number
  /** 默认每个浏览器窗口一份。global 在工作台内共享一份，multiple 允许重复添加。 */
  instanceMode?: 'window' | 'global' | 'multiple'
  /** 兼容旧配置。显式 true 等价于 multiple，false 等价于 global。 */
  multiple?: boolean
  position?: Position
  defaultMode?: 'dock' | 'float'
  width?: number
  height?: number
  minWidth?: number
  minHeight?: number
  closable?: boolean
  draggable?: boolean
  resizable?: boolean
  floatable?: boolean
  maximizable?: boolean
  keepAlive?: boolean
  props?: Record<string, unknown>
}
export interface DockPanel extends DockOptions {
  id: string
  title: string
  icon?: IconValue
  component: Component | (() => Promise<Component | { default: Component }>)
  beforeClose?: (tab: DockTab) => boolean | Promise<boolean>
}
export interface DockTab {
  id: string
  type: string
  title?: string
  params?: Record<string, unknown>
  pinned?: boolean
  channel?: string
}
export interface Group {
  id: string
  tabs: DockTab[]
  active: string
}
export interface Split {
  id: string
  axis: 'x' | 'y'
  ratio: number
  a: DockNode
  b: DockNode
}
export type DockNode = Group | Split
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}
export interface Anchor {
  target?: string
  side: Position
  ratio?: number
}
export interface Frame extends Rect {
  id: string
  tree: DockNode
  /** 所属独立窗口的布局 ID，窗口关闭后由主工作台接管。 */
  host?: string
  /** 仍在浮层中，允许拖动到工作区选择停靠位置。旧布局中的浮窗默认自由移动。 */
  dockable?: boolean
  top?: boolean
  parked?: Edge | 'bottom-bar'
  wasFloating?: boolean
  origin?: Anchor
}
export type FloatTarget = Rect & Pick<Frame, 'host' | 'parked' | 'dockable'>
/** 只有布局数据参与序列化，浏览器句柄由当前工作台维护。 */
export interface DockScreen {
  id: string
  title?: string
  width?: number
  height?: number
  /** 从页内浮窗弹出时，收回后保持悬浮。 */
  floating?: boolean
}
export interface DockWindowOptions extends Omit<DockScreen, 'id' | 'floating'> {
  id?: string
  root?: DockNode
  windows?: Frame[]
}
export interface DockWindowInfo extends DockScreen {
  open: boolean
  panelIds: string[]
}
export interface DockState {
  version: 1
  root?: DockNode
  windows: Frame[]
  /** 副屏声明独立于内容，移走最后一个面板仍保留空窗口。 */
  screens?: DockScreen[]
  fixed: boolean
  locked: boolean
}
export interface DockStorage {
  load: (key: string) => string | null | Promise<string | null>
  save: (key: string, data: string) => void | Promise<void>
}
export interface DockProps {
  panels?: DockPanel[]
  autoRegisterRoutes?: boolean
  /** 同时打开的独立浏览器窗口数，默认 1，传 0 禁用。 */
  maxWindows?: number
  /** 导出得到的布局对象或 JSON 文本。不会修改传入的对象。 */
  initialLayout?: DockState | string
  centerId?: string
  fixedCenter?: boolean
  storageKey?: string
  userId?: string
  /** 传 false 关闭内置读写，由业务保存 getLayoutJSON() 的结果。 */
  storage?: DockStorage | false
  autoSave?: boolean
  beforeClose?: DockPanel['beforeClose']
}
