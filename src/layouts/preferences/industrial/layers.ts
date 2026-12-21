/**
 * @file 背景图层读写、状态联动与可见区域筛选。
 * @author SGJ
 */
import { menuGroups } from '../../navigation/menus'
import { readValue, updateValues } from '../editor/values'
import { regions } from '../fields/definitions'

import type { Layer, LayoutConfig, LayoutMenuItem } from '../../types'
/** 菜单状态后缀，空字符串对应普通状态。 */
export const states = ['', 'hover', 'active', 'disabled']
/** 与状态后缀一一对应的显示名称。 */
export const statusNames = ['普通', '悬浮', '选中', '禁用']
/** 菜单各状态在配置中的完整路径。 */
export const statePaths = states.map((s) => (s ? `menu.item.${s}` : 'menu.item'))
/** 可相互联动的左右菜单组路径。 */
export const sidePaths = ['navigation.left', 'navigation.right']

/** 统一返回图层数组，未覆盖的交互状态继承普通背景。 */
export function layersAt(config: LayoutConfig, path: string): Layer[] {
  // 未定制的状态从普通状态继承，首次修改时复制，避免覆盖普通状态。
  const raw = (readValue(config, path ? `${path}.background` : 'background') ??
    (statePaths.slice(1).includes(path) ? config.menu?.item?.background : undefined)) as
    | Layer
    | Layer[]
    | undefined
  return Array.isArray(raw) ? raw : raw ? [raw] : []
}
/** 复制目标图层并更新指定字段，缺失的层按需补齐。 */
export function updateLayer(
  config: LayoutConfig,
  paths: string[],
  index: number,
  key: string,
  value: unknown,
) {
  return updateValues(
    config,
    paths.map((path) => {
      const layers = layersAt(config, path).slice()
      while (layers.length <= index) layers.push({})
      layers[index] = { ...layers[index], [key]: value }
      return [path ? `${path}.background` : 'background', layers]
    }),
  )
}
/** 结合模式、菜单分组与最大化状态筛选实际可见区域。 */
export function visibleRegions(config: LayoutConfig, menus: LayoutMenuItem[], maximized = false) {
  if (config.mode !== 'industrial') return []
  const nav = config.navigation ?? {},
    brand = config.brand
  const header = !maximized && config.header?.enabled !== false
  const groups = menuGroups(menus, nav, brand)
  const visible: Record<string, boolean> = {
    '': true,
    content: true,
    header,
    tabbar: config.tabbar?.enabled !== false,
    footer: !maximized && !!config.footer?.enabled,
    brand:
      header &&
      !!brand &&
      groups.position !== false &&
      (!nav.items || nav.items.some((item) => item.type === 'brand')),
    'navigation.left': header && !nav.items && !!groups.left.length,
    'navigation.right': header && !nav.items && !!groups.right.length,
    'menu.item':
      header &&
      (nav.items
        ? nav.items.some((item) => item.type === 'menu' && menus.some((m) => m.key === item.key))
        : menus.length > 0),
  }
  return Object.keys(regions).filter((label) => visible[regions[label] ?? ''])
}
