/**
 * @file 布局字段路径读写和左右菜单组定位。
 * @author SGJ
 */
import { merge, mergeLayoutConfig } from '../config'

import type { LayoutConfig } from '@/layouts/types'

/** 沿点分路径读取配置，缺失时返回 undefined。 */
export function readValue(source: object, key: string): unknown {
  return key.split('.').reduce<unknown>((v, k) => (v as Record<string, unknown>)?.[k], source)
}
/** 联动编辑共用一次配置复制和一次撤销记录。图层分别复制，解绑后可独立编辑。 */
export function updateValue(
  source: LayoutConfig,
  path: string | readonly string[],
  value: unknown,
): LayoutConfig {
  const paths = typeof path === 'string' ? [path] : path
  return updateValues(
    source,
    paths.map((key) => [key, value]),
  )
}
/** 多目标一次复制。镜像偏移或独立图层可以给不同路径写入不同值。 */
export function updateValues(source: LayoutConfig, changes: [string, unknown][]): LayoutConfig {
  const config = mergeLayoutConfig(source)
  for (const [key, value] of changes) {
    const keys = key.split('.')
    let target = config as Record<string, unknown>
    for (const [index, k] of keys.entries()) {
      if (!k || ['__proto__', 'prototype', 'constructor'].includes(k)) throw Error('无效的配置路径')
      if (index === keys.length - 1) {
        if (value === undefined) delete target[k]
        else target[k] = merge(undefined, value)
      } else {
        if (!target[k] || typeof target[k] !== 'object') target[k] = {}
        target = target[k] as Record<string, unknown>
      }
    }
  }
  return config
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
  return updateValues(config, [
    [key, value],
    [opposite, mirrored],
  ])
}
