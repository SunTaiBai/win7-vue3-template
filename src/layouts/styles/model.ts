/**
 * @file 普通布局的外观字段、默认值和局部覆盖类型。
 * @author SGJ
 */
import type { ItemStyle, LayoutMode, Paint } from '../types'

/** 仅普通布局使用外观预设。 */
export type StandardMode = Exclude<LayoutMode, 'industrial'>
/** 外观风格与导航结构相互独立。 */
export type StylePreset = 'default' | 'simple' | 'rounded' | 'compact' | 'card' | 'mist' | 'brand'

/** 边距按上右下左排列，圆角从左上顺时针排列。 */
export type Edges = number | [number, number, number, number]

/** 区域共享的填充、文字与分隔效果。 */
const surface = { background: 'surface' as Paint, color: 'foreground', border: true, shadow: false }

/** 菜单四种状态共用装饰，图标默认随文字变色。 */
const decoration = {
  iconColor: 'currentColor',
  border: false,
  borderColor: 'primary',
  shadow: false,
}
/** 数字尺寸使用像素，时间使用毫秒。颜色引用主题变量，空字体继承页面。 */
export const defaults = {
  layout: { background: 'background' as Paint },
  brand: { background: 'transparent' as Paint },
  sidebar: {
    ...surface,
    padding: 8 as Edges,
    margin: 0 as Edges,
    radius: 0 as Edges,
    linkWorkspace: true,
    collapsedPadding: 6,
    collapsedMode: 'inherit' as 'inherit' | 'plain' | 'custom',
    collapsedBackground: 'surface' as Paint,
    borderColor: 'foreground/10',
    borderWidth: 1,
    borderSide: 'right' as 'right' | 'all',
    shadowSize: 'medium' as 'small' | 'medium' | 'large',
  },
  header: { ...surface },
  footer: { ...surface, border: false },
  content: { background: 'transparent' as Paint, radius: 0, shadow: false, inset: 0 },
  popup: { ...surface, background: 'elevated' as Paint, radius: 8, shadow: true },
  menu: {
    radius: 8,
    gap: 2,
    fontFamily: '',
    fontSize: 14,
    fontWeight: 400,
    letterSpacing: 0,
    italic: false,
    normal: {
      ...decoration,
      color: 'foreground/80',
      background: 'transparent' as Paint,
      opacity: 1,
    },
    hover: { ...decoration, color: 'accent', background: 'foreground/6' as Paint, opacity: 1 },
    active: {
      ...decoration,
      color: 'accent',
      background: 'primary/15' as Paint,
      opacity: 1,
      indicator: 'none' as 'left' | 'bottom' | 'none',
    },
    disabled: {
      ...decoration,
      color: 'foreground/80',
      background: 'transparent' as Paint,
      opacity: 0.5,
    },
  },
  tabs: {
    ...surface,
    style: 'chrome' as 'chrome' | 'card' | 'line',
    radius: 7,
    gap: 2,
    showIcon: true,
    showClose: 'always' as 'always' | 'hover' | 'never',
    hover: { background: 'foreground/6', color: 'foreground' },
    active: { background: 'primary/15', color: 'accent' },
  },
  transition: {
    duration: 240,
    page: 'fade-slide' as 'fade-slide' | 'fade' | 'none',
    menu: 'expand' as 'expand' | 'none',
  },
}

/** 深层字段可独立覆盖，省略的字段沿用上层值。 */
type Patch<T> = {
  [K in keyof T]?: T[K] extends unknown[] ? T[K] : T[K] extends object ? Patch<T[K]> : T[K]
}
/** 局部菜单只需声明与公共样式不同的部分。 */
export type MenuArea = 'topMenu' | 'sideMenu' | 'popupMenu'
export type StyleFields = Patch<typeof defaults> &
  Partial<Record<MenuArea, Patch<typeof defaults.menu> & MenuSize>>
/** 分区仅按需覆盖通用导航尺寸。 */
export type MenuSize = Pick<ItemStyle, 'height' | 'iconSize' | 'showIcon' | 'contentGap'>
export type LayoutStyle = StyleFields & {
  /** 先套用风格，再覆盖各区域。 */
  preset?: StylePreset
  /** 仅当前明暗模式使用的差异。 */
  light?: StyleFields
  dark?: StyleFields
}
export type ProjectStyle = LayoutStyle & {
  /** 按布局结构设置独立外观，工业模式不参与合并。 */
  modes?: Partial<Record<StandardMode, LayoutStyle>>
}

/** 为项目配置提供字段补全和类型检查，不改变传入值。 */
export function defineLayoutStyle(style: ProjectStyle): ProjectStyle {
  return style
}
