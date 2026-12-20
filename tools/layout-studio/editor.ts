import { defaults, mergeLayoutConfig } from '@/layouts/config'

import type { LayoutConfig } from '@/layouts/types'

export function presetConfig(value: LayoutConfig, base: LayoutConfig) {
  return mergeLayoutConfig(defaults, base, value, { brand: { title: base.brand?.title } })
}
export function readValue(source: LayoutConfig, key: string): unknown {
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
export function readImport(json: string): LayoutConfig {
  const source = JSON.parse(json)
  if (!source || typeof source !== 'object' || Array.isArray(source)) throw Error('无效配置')
  if (source.mode && !['horizontal', 'sidebar', 'mixed'].includes(source.mode))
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
  return mergeLayoutConfig(defaults, source)
}
