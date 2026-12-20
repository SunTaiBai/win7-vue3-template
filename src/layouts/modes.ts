import { defaults, mergeLayoutConfig } from './config'

import type { LayoutConfig, LayoutMode } from './types'
export const industrial = {
  mode: 'industrial',
  content: { padding: 16 },
  header: { height: 84, background: { color: '#0a2042' } },
  brand: {
    title: '智能综合管理系统',
    position: 'center',
    width: 360,
    height: 68,
    text: { fontSize: 24, letterSpacing: 3, color: '#f4fbff' },
    background: [
      { color: '#123969', height: '100%' },
      { color: '#4bcfff', height: 3, width: '82%', offsetY: 33 },
    ],
  },
  navigation: { gap: 10, split: 'auto', align: 'inner', mirrorBackground: true },
  menu: {
    item: {
      width: 136,
      paddingLeft: 10,
      paddingRight: 10,
      contentGap: 6,
      height: 42,
      shape: 'parallelogram',
      color: '#c4e4ff',
      background: { color: '#153864' },
      hover: { background: { color: '#21568b' } },
      active: { color: '#ffffff', background: { color: '#0878cc' } },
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
