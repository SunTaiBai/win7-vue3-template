/**
 * @file 抽屉与字段文档共用的可见性规则，保留条件项对菜单树和实时外观的依赖。
 * @author SGJ
 */
import { hasMenuImage, menuGroups } from '../navigation'
import { hasImage } from '../styles/paint'
import { visibleRegions } from './background'
import { readValue } from './editor'

import type { MenuArea } from '../styles/model'
import type { resolveStyle } from '../styles/resolve'
import type { LayoutConfig, LayoutMenuItem } from '../types'
import type { Field } from './fields'

type Style = ReturnType<typeof resolveStyle>

/** 每次布局变化只解析一次分组、图层与区域开关。 */
export function controls(
  config: LayoutConfig,
  menus: LayoutMenuItem[],
  style: Style,
  can: (key: string) => boolean,
  maximized = false,
) {
  const mode = config.mode ?? 'sidebar'
  const industrial = mode === 'industrial'
  const parts = menuGroups(menus, config.navigation ?? {}, config.brand)
  const available = visibleRegions(config, menus, maximized)
  const areas =
    mode === 'mixed'
      ? [style?.topMenu, style?.sideMenu]
      : [mode === 'sidebar' ? style?.sideMenu : style?.topMenu]
  const imageShape = industrial
    ? hasMenuImage(config.menu?.item)
    : areas.every((area) => hasImage(area?.normal.background))
  /** 筛选当前允许操作的结构、标题和导航字段。 */
  function visible(field: Field) {
    const key = field.key
    if (!can(key)) return false
    if (mode === 'screen') return key.startsWith('content.')
    if (key === 'header.placement')
      return (
        ['sidebar', 'mixed'].includes(mode) &&
        config.header?.enabled !== false &&
        config.sidebar?.enabled !== false
      )
    if (key === 'sidebar.detached' && config.sidebar?.enabled === false) return false
    if (
      key === 'brand.position' &&
      config.header?.placement === 'full' &&
      ['mixed', 'sidebar'].includes(mode)
    )
      return config.header.enabled !== false && config.sidebar?.enabled !== false
    if (key.startsWith('sidebar.')) return ['sidebar', 'mixed'].includes(mode)
    if (key === 'breadcrumb.enabled') return mode === 'sidebar'
    if (key === 'content.maxCache') return !!config.content?.keepAlive
    if (key.startsWith('menu.') && industrial && !available.includes('菜单项')) return false
    if (imageShape && ['menu.item.shape', 'menu.item.clipPath'].includes(key)) return false
    if (key === 'navigation.gap') return industrial && config.header?.enabled !== false
    if (key === 'menu.item.color' && industrial && can('background')) return false
    if (key === 'menu.item.clipPath') return config.menu?.item?.shape === 'custom'
    if (key.startsWith('navigation.') && config.header?.enabled === false) return false
    if (key.startsWith('navigation.left.') || key.startsWith('navigation.right.')) {
      const name = key.startsWith('navigation.left.') ? 'left' : 'right'
      return (
        (industrial || mode === 'horizontal') && !config.navigation?.items && parts[name].length > 0
      )
    }
    if (key === 'menu.item.width') return ['horizontal', 'mixed', 'industrial'].includes(mode)
    if (key === 'brand.position' || key.startsWith('navigation.'))
      return industrial || mode === 'horizontal'
    return true
  }
  return { available, visible, parts, imageShape }
}

/** 外观字段可能依赖边框、阴影或图层，隐藏无效的二级选项。 */
export function visibleStyle(f: Field, style: Style, area?: MenuArea | 'menu') {
  if (area && f.key.endsWith('.radius') && hasImage(style?.[area].normal.background)) return false
  if (area && f.key.endsWith('.borderColor'))
    return readValue(style ?? {}, f.key.slice(11, -'Color'.length)) === true
  if (f.key === 'appearance.sidebar.collapsedBackground')
    return style?.sidebar.collapsedMode === 'custom'
  if (f.key === 'appearance.tabs.radius') return style?.tabs.style !== 'line'
  if (f.key.startsWith('appearance.sidebar.border') && f.key !== 'appearance.sidebar.border')
    return style?.sidebar.border
  if (f.key === 'appearance.sidebar.shadowSize') return style?.sidebar.shadow
  return true
}
