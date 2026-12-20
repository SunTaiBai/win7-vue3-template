import { readValue, updateValue } from './editor'

import type { Layer, LayoutConfig } from '../types'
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
