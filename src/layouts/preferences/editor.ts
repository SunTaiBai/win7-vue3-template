/**
 * @file 布局字段路径读写、配置导入和左右菜单组定位。
 * @author SGJ
 */
import { mergeLayoutConfig } from '@/layouts/config'

import { modes, resolveLayout } from '../modes'

import type { LayoutConfig } from '@/layouts/types'

/** 沿点分路径读取配置，缺失时返回 undefined。 */
export function readValue(source: object, key: string): unknown {
  return key.split('.').reduce<unknown>((v, k) => (v as Record<string, unknown>)?.[k], source)
}
// 始终交付新配置，避免在抽屉内直接改写调用方或预设。
export function updateValue(source: LayoutConfig, key: string, value: unknown): LayoutConfig {
  const config = mergeLayoutConfig(source)
  const keys = key.split('.')
  let target = config as Record<string, unknown>
  for (const [index, k] of keys.entries()) {
    if (!k || ['__proto__', 'prototype', 'constructor'].includes(k)) throw Error('无效的配置路径')
    if (index === keys.length - 1) {
      if (value === undefined) delete target[k]
      else target[k] = value
    } else {
      if (!target[k] || typeof target[k] !== 'object') target[k] = {}
      target = target[k] as Record<string, unknown>
    }
  }
  return config
}
/** 解析并校验导入配置，拒绝不支持的布局和分组。 */
export function readImport(json: string): LayoutConfig {
  const source = JSON.parse(json)
  if (!source || typeof source !== 'object' || Array.isArray(source)) throw Error('无效配置')
  if (source.mode && !Object.prototype.hasOwnProperty.call(modes, source.mode))
    throw Error('未知布局')
  const split = source.navigation?.split
  if (
    split !== undefined &&
    split !== 'auto' &&
    typeof split !== 'number' &&
    typeof split?.after !== 'string' &&
    !(Array.isArray(split?.left) && Array.isArray(split?.right))
  )
    throw Error('菜单分组无效')
  const items = source.navigation?.items
  if (
    items !== undefined &&
    (!Array.isArray(items) || items.some((item: unknown) => !item || typeof item !== 'object'))
  )
    throw Error('菜单数据无效')
  return resolveLayout(mergeLayoutConfig(source))
}

/** 将菜单组路径映射到对侧，其他字段保持原路径。 */
export function oppositeGroup(key: string) {
  return key.replace(/^navigation\.(left|right)\./, (_, side: string) =>
    side === 'left' ? 'navigation.right.' : 'navigation.left.',
  )
}

/** 联动两侧定位时水平偏移取反，垂直偏移同向。 */
export function positionGroup(config: LayoutConfig, key: string, value: unknown) {
  const opposite = oppositeGroup(key)
  if (opposite === key) return updateValue(config, key, value)
  let mirrored = value
  if (key.endsWith('.offsetX')) {
    if (typeof value === 'number') mirrored = -value
    else if (typeof value === 'string')
      mirrored = value.startsWith('-') ? value.slice(1) : `-${value}`
  }
  return updateValue(updateValue(config, key, value), opposite, mirrored)
}
