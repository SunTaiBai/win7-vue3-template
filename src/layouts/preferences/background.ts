import { menuGroups } from '../navigation'
import { readValue, updateValue } from './editor'
import { regions } from './fields'

import type { Layer, LayoutConfig, LayoutMenuItem } from '../types'
export const states = ['', 'hover', 'active', 'disabled']
export const statusNames = ['普通', '悬浮', '选中', '禁用']
export const statePaths = states.map((s) => (s ? `menu.item.${s}` : 'menu.item'))
export const sidePaths = ['navigation.left', 'navigation.right']

export function layersAt(config: LayoutConfig, path: string): Layer[] {
  // 未定制的状态从普通状态继承，首次修改时复制，避免覆盖普通状态。
  const raw = (readValue(config, path ? `${path}.background` : 'background') ??
    (statePaths.slice(1).includes(path) ? config.menu?.item?.background : undefined)) as
    | Layer
    | Layer[]
    | undefined
  return Array.isArray(raw) ? raw : raw ? [raw] : []
}
export function updateLayer(
  config: LayoutConfig,
  paths: string[],
  index: number,
  key: string,
  value: unknown,
) {
  let result = config
  for (const path of paths) {
    const layers = layersAt(config, path).slice()
    while (layers.length <= index) layers.push({})
    layers[index] = { ...layers[index], [key]: value }
    result = updateValue(result, path ? `${path}.background` : 'background', layers)
  }
  return result
}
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
