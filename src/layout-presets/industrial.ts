import type { LayoutConfig } from '../layouts/types'
export const industrial = {
  mode: 'horizontal',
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
