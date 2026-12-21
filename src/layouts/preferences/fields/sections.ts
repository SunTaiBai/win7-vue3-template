/**
 * @file 抽屉与字段文档共用的可见性规则，保留条件项对菜单树和实时外观的依赖。
 * @author SGJ
 */
import { hasMenuImage, menuGroups } from '../../navigation/menus'
import { hasImage } from '../../styles/paint'
import { readValue } from '../editor/values'
import { visibleRegions } from '../industrial/layers'

import type { MenuArea } from '../../styles/model'
import type { resolveStyle } from '../../styles/resolve'
import type { LayoutConfig, LayoutMenuItem } from '../../types'
import type { Field } from './definitions'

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
  const supportsSide = mode === 'sidebar' || mode === 'mixed'
  const side = supportsSide && config.sidebar?.enabled !== false
  const header = config.header?.enabled !== false
  const top = header && mode !== 'sidebar'
  const hasMenu = industrial ? available.includes('菜单项') : side || top
  const imageShape = industrial
    ? hasMenuImage(config.menu?.item)
    : hasMenu &&
      (!top || hasImage(style?.topMenu.normal.background)) &&
      (!side || hasImage(style?.sideMenu.normal.background))
  /** 筛选当前允许操作的结构、标题和导航字段。 */
  function visible(field: Field) {
    const key = field.key
    if (!can(key)) return false
    if (mode === 'screen') return key.startsWith('content.')
    if (key === 'header.placement') return header && side
    if (key === 'header.height') return header
    if (key === 'tabbar.height') return config.tabbar?.enabled !== false
    if (key === 'sidebar.enabled') return supportsSide
    if (key.startsWith('sidebar.')) return side
    if (key === 'breadcrumb.enabled') return mode === 'sidebar' && header
    if (key === 'content.maxCache') return !!config.content?.keepAlive
    if (key.startsWith('brand.')) {
      if (!side && !header) return false
      if (key === 'brand.enabled') return true
      if (config.brand?.enabled === false) return false
      if (key === 'brand.position')
        return supportsSide
          ? side && header && config.header?.placement === 'full'
          : !config.navigation?.items
      return config.brand?.position !== false
    }
    if (key.startsWith('menu.') && !hasMenu) return false
    if (imageShape && ['menu.item.shape', 'menu.item.clipPath'].includes(key)) return false
    if (key === 'navigation.gap') return industrial && header
    if (key === 'menu.item.color' && industrial && can('background')) return false
    if (key === 'menu.item.clipPath') return config.menu?.item?.shape === 'custom'
    if (key.startsWith('navigation.') && (!header || config.navigation?.items)) return false
    if (key.startsWith('navigation.left.') || key.startsWith('navigation.right.')) {
      const name = key.startsWith('navigation.left.') ? 'left' : 'right'
      return (industrial || mode === 'horizontal') && parts[name].length > 0
    }
    if (key === 'menu.item.width') return top
    if (key.startsWith('navigation.')) return industrial || mode === 'horizontal'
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
