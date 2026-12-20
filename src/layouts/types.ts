export type Length = number | string
export interface Layer {
  image?: string
  color?: string
  size?: string
  position?: string
  repeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y'
  width?: Length
  height?: Length
  offsetX?: Length
  offsetY?: Length
  opacity?: number
  scale?: number
  rotate?: number
  flipX?: boolean
  flipY?: boolean
}
export type Background = Layer | Layer[]
export interface Region {
  background?: Background
  height?: number
  enabled?: boolean
}
export interface Brand extends Region {
  title?: string
  logo?: string
  position?: 'start' | 'center' | 'end' | 'sidebar' | number | false
  width?: Length
  text?: {
    fontSize?: number
    fontWeight?: number
    letterSpacing?: number
    color?: string
    offsetX?: Length
    offsetY?: Length
  }
}
export interface LayoutMenuItem {
  key: string
  title: string
  icon?: string
  disabled?: boolean
  children?: LayoutMenuItem[]
}
export type ElementSpec =
  | { type: 'menu'; key: string }
  | { type: 'text'; text: string }
  | { type: 'image'; src: string; alt?: string }
  | { type: 'slot'; name: string }
  | { type: 'brand' | 'divider' | 'spacer' }
export type Align = 'inner' | 'outer' | 'even' | 'center'
export interface Group {
  align?: Align
  offsetX?: Length
  offsetY?: Length
  background?: Background
}
export interface Navigation {
  split?: 'auto' | number | { after: string } | { left: string[]; right: string[] }
  extraSide?: 'left' | 'right'
  items?: ElementSpec[]
  align?: Align
  gap?: number
  mirrorBackground?: boolean
  left?: Group
  right?: Group
  background?: Background
}
export interface Appearance {
  background?: Background
  color?: string
  opacity?: number
}
export interface ItemStyle extends Appearance {
  fontFamily?: string
  fontSize?: number
  fontWeight?: number
  letterSpacing?: number
  italic?: boolean
  iconSize?: number
  showIcon?: boolean
  contentGap?: number
  align?: 'start' | 'center' | 'end'
  paddingLeft?: number
  paddingRight?: number
  paddingTop?: number
  paddingBottom?: number
  width?: Length
  height?: number
  shape?: 'rectangle' | 'rounded' | 'parallelogram' | 'trapezoid' | 'custom'
  clipPath?: string
  hover?: Appearance
  active?: Appearance
  disabled?: Appearance
}
export type LayoutMode = 'sidebar' | 'horizontal' | 'mixed' | 'industrial' | 'screen'
export interface LayoutConfig {
  mode?: LayoutMode
  background?: Background
  brand?: Brand
  navigation?: Navigation
  menu?: { item?: ItemStyle; overrides?: Record<string, ItemStyle> }
  header?: Region
  sidebar?: Region & { width?: number; collapsedWidth?: number; collapsed?: boolean }
  breadcrumb?: Region
  tabbar?: Region
  footer?: Region
  content?: Region & { padding?: number; keepAlive?: boolean; maxCache?: number }
}
