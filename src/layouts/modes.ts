import { defaults, mergeLayoutConfig } from './config'

import type { LayoutConfig, LayoutMode } from './types'
export const industrial = {
  mode: 'industrial',
  content: { padding: 16 },
  header: { height: 84, background: [{ image: 'industrial/nav-steel.png' }] },
  brand: {
    title: '智能综合管理系统',
    position: 'center',
    width: 424,
    height: 66,
    text: { fontSize: 24, letterSpacing: 3, color: '#f4fbff' },
    background: [{ image: 'industrial/title.png' }],
  },
  navigation: { gap: -12, split: 'auto', align: 'inner', mirrorBackground: true },
  menu: {
    item: {
      width: 156,
      paddingLeft: 10,
      paddingRight: 10,
      contentGap: 6,
      height: 44,
      shape: 'parallelogram',
      color: '#c4e4ff',
      background: [{ image: 'industrial/menu.png' }],
      hover: { color: '#fff' },
      active: {
        color: '#ffffff',
        background: [{ image: 'industrial/active.png', height: '108%', offsetY: 1 }],
      },
    },
  },
  tabbar: { enabled: false },
  breadcrumb: { enabled: false },
} satisfies LayoutConfig
export const horizontal = {
  mode: 'horizontal',
  brand: { position: 'start' },
  menu: { item: { height: 40 } },
} satisfies LayoutConfig
export const mixed = {
  mode: 'mixed',
  brand: { position: 'sidebar' },
  menu: { item: { height: 40 } },
} satisfies LayoutConfig
export const screen = {
  mode: 'screen',
  header: { enabled: false },
  tabbar: { enabled: false },
  content: { padding: 0 },
} satisfies LayoutConfig
export const modes: Record<LayoutMode, LayoutConfig> = {
  sidebar: { mode: 'sidebar' },
  horizontal,
  mixed,
  industrial,
  screen,
}

export function resolveLayout(config: LayoutConfig = {}) {
  const mode = config.mode ?? 'sidebar'
  const result = mergeLayoutConfig(defaults, modes[mode], config)
  if (mode === 'mixed' && result.brand && result.brand.position !== false)
    result.brand.position = 'sidebar'
  if (mode === 'screen') {
    result.header = { enabled: false }
    result.tabbar = { enabled: false }
    result.footer = { enabled: false }
  }
  return result
}
