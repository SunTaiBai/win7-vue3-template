/**
 * @file 外观风格只声明差异，不覆盖路由、导航结构与用户选择的主题。
 * @author SGJ
 */
import type { LayoutStyle, StylePreset } from './model'

/** 经典风格保留原深色菜单的中性高亮。 */
export const night = {
  menu: {
    hover: { color: 'foreground' },
    active: { background: 'foreground/8', color: 'foreground' },
  },
  tabs: { active: { background: 'foreground/8', color: 'foreground' } },
} satisfies LayoutStyle

/** 预设之间互不叠加，避免切换时残留上一套样式。 */
export const presets: Record<StylePreset, LayoutStyle> = {
  default: {},
  simple: {
    header: { border: false },
    menu: { radius: 0, active: { background: 'transparent', color: 'accent', indicator: 'left' } },
    tabs: {
      style: 'line',
      active: { background: 'transparent', color: 'accent' },
      showClose: 'hover',
    },
  },
  rounded: {
    sidebar: { padding: 12 },
    menu: { radius: 22, gap: 6, active: { background: 'primary/14', color: 'accent' } },
    tabs: {
      style: 'card',
      radius: 18,
      gap: 6,
      active: { background: 'primary', color: 'on-primary' },
    },
  },
  compact: {
    sidebar: { padding: 4 },
    menu: { radius: 3, gap: 0, fontSize: 13 },
    tabs: { style: 'card', radius: 3, gap: 0, showIcon: false, showClose: 'hover' },
    transition: { duration: 140 },
  },
  card: {
    sidebar: { border: false, shadow: true, padding: 10 },
    header: { border: false, shadow: true },
    menu: { radius: 8, gap: 5, active: { background: 'primary', color: 'on-primary' } },
    tabs: {
      style: 'card',
      radius: 6,
      gap: 6,
      border: false,
      background: 'background',
      active: { background: 'surface', color: 'accent' },
    },
    content: { inset: 12, radius: 12, shadow: true, background: 'surface' },
  },
  mist: {
    header: {
      background: {
        color: 'surface',
        gradient: { angle: 110, colors: ['primary/12', 'transparent'] },
      },
      border: false,
    },
    sidebar: {
      background: {
        color: 'surface',
        gradient: { angle: 165, colors: ['primary/12', 'transparent'] },
      },
      border: false,
    },
    topMenu: { active: { background: 'transparent', color: 'accent', indicator: 'bottom' } },
    sideMenu: { active: { background: 'primary/14', color: 'accent' } },
    tabs: { style: 'line', showClose: 'hover' },
  },
  brand: {
    header: { background: 'primary', color: 'on-primary', border: false },
    topMenu: {
      normal: { color: 'on-primary' },
      hover: { background: 'on-primary/12', color: 'on-primary' },
      active: { background: 'on-primary/20', color: 'on-primary', indicator: 'bottom' },
      disabled: { color: 'on-primary' },
    },
    sideMenu: { active: { background: 'primary/12', color: 'accent', indicator: 'left' } },
    tabs: { style: 'card', showClose: 'hover' },
  },
}
