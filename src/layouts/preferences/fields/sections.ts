/**
 * @file 抽屉与字段文档共用的分组、可见性规则及控件回显。
 * @author SGJ
 */
import { hasMenuImage, menuGroups } from '../../navigation/menus'
import { hasImage } from '../../styles/paint'
import { readValue } from '../editor/values'
import { visibleRegions } from '../industrial/layers'
import {
  brand,
  dimensions,
  group,
  menu,
  navigation,
  paddingFields,
  positionField,
  typography,
  visibility,
} from './definitions'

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
  /** 菜单组的可选方向由当前菜单和字段权限共同决定。 */
  const sides = (['left', 'right'] as const).filter((name) => group(name).some(visible))

  /** 抽屉传入当前一侧。文档不传方向，列出两侧可用字段，每个配置路径只列一次。 */
  function sections(drawer?: { side: 'left' | 'right' }) {
    const directions = drawer && sides.includes(drawer.side) ? [drawer.side] : sides
    const titles = brand.flatMap((field): Field[] => {
      if (field.key !== 'brand.position') return [field]
      if (supportsSide)
        return [
          {
            ...field,
            choices: { start: '顶栏左侧', sidebar: '侧栏顶部' },
            help: '通栏顶栏下可将系统标题移到侧栏顶部。',
          },
        ]
      return drawer && typeof config.brand?.position === 'number' ? [field, positionField] : [field]
    })
    const tabs = {
      布局: [
        { title: '显示区域', fields: visibility },
        { title: '尺寸与间距', fields: dimensions },
      ],
      导航: [
        { title: '分组与排列', fields: navigation },
        { title: '菜单尺寸与对齐', fields: menu },
        { title: '内边距', fields: paddingFields },
        { title: '导航字体', fields: industrial ? typography : [] },
        { title: '菜单组定位', fields: directions.flatMap(group) },
      ],
      标题: [{ title: '系统标识', fields: titles }],
    }
    return Object.fromEntries(
      Object.entries(tabs).map(([name, items]) => [
        name,
        items
          .map((g) => ({ ...g, fields: g.fields.filter(visible) }))
          .filter((g) => g.fields.length),
      ]),
    )
  }

  /** 仅用于回显，继承的默认值不写回草稿。 */
  function display(field: Field) {
    const value = readValue(config, field.key)
    if (field.key === 'menu.item.align') return value ?? (mode === 'sidebar' ? 'start' : 'center')
    if (field.key === 'menu.item.paddingLeft' || field.key === 'menu.item.paddingRight') {
      if (mode === 'sidebar') return value ?? (field.key.endsWith('Left') ? 8 : 12)
      return value ?? 10
    }
    if (field.key === 'brand.position' && field.kind === 'select' && typeof value === 'number')
      return 'index'
    if (field.key === 'navigation.split' && typeof value !== 'number') return undefined
    if (field.key.endsWith('.align') && field.key.startsWith('navigation.'))
      return value ?? config.navigation?.align ?? (parts.divided ? 'inner' : 'outer')
    return value
  }
  return { available, visible, sides, sections, display, imageShape }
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
