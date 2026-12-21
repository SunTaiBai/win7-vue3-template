/**
 * @file 各布局模式的默认值及模式约束。
 * @author SGJ
 */
import { normalizeAppearance } from '../styles/legacy'
import { defaults, mergeLayoutConfig } from './index'

import type { LayoutConfig, LayoutMode } from '../types'
/** 居中标题和镜像菜单使用本地透明切片，负间距贴合斜边。 */
export const industrial = {
  mode: 'industrial',
  content: { padding: 16 },
  /** 整栏底图与标题、菜单切片分层，替换底图时保留上层配置。 */
  header: { height: 84, background: [{ image: 'industrial/nav-steel.png' }] },
  brand: {
    title: '智能综合管理系统',
    position: 'center',
    width: 424,
    height: 66,
    text: { fontSize: 24, letterSpacing: 3, color: '#f4fbff' },
    background: [{ image: 'industrial/title.png' }],
  },
  /** 自动平分不同菜单，右组只镜像底图，负间距让相邻斜边贴合。 */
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
        /** 略微放大选中切片的发光边缘，菜单占位尺寸保持不变。 */
        background: [{ image: 'industrial/active.png', height: '108%', offsetY: 1 }],
      },
    },
  },
  tabbar: { enabled: false },
  breadcrumb: { enabled: false },
} satisfies LayoutConfig
/** 标题与菜单同行的顶部导航。 */
export const horizontal = {
  mode: 'horizontal',
  brand: { position: 'start' },
  menu: { item: { height: 40 } },
} satisfies LayoutConfig
/** 顶栏显示一级入口，侧栏显示标题和当前分支。 */
export const mixed = {
  mode: 'mixed',
  brand: { position: 'sidebar' },
  menu: { item: { height: 40 } },
} satisfies LayoutConfig
/** 隐藏导航并取消内容区内边距。 */
export const screen = {
  mode: 'screen',
  header: { enabled: false },
  tabbar: { enabled: false },
  content: { padding: 0 },
} satisfies LayoutConfig
/** 按稳定的模式键索引布局预设。 */
export const modes: Record<LayoutMode, LayoutConfig> = {
  sidebar: { mode: 'sidebar' },
  horizontal,
  mixed,
  industrial,
  screen,
}

/** 依次合并公共值、模式预设和用户设置，再应用模式约束。 */
export function resolveLayout(config: LayoutConfig = {}) {
  const mode = config.mode ?? 'sidebar'
  const result = mergeLayoutConfig(defaults, modes[mode], config)
  if (mode !== 'industrial') normalizeAppearance(result)
  if ((mode === 'mixed' || mode === 'sidebar') && result.brand && result.brand.position !== false) {
    if (result.header?.placement === 'full')
      result.brand.position = config.brand?.position ?? 'start'
    else if (mode === 'mixed') result.brand.position = 'sidebar'
  }
  if (mode === 'screen') {
    result.header = { enabled: false }
    result.tabbar = { enabled: false }
    result.footer = { enabled: false }
  }
  return result
}
