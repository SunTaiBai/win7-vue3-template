/**
 * @file 布局字段路径读写、配置导入和左右菜单组定位。
 * @author SGJ
 */
import { merge, mergeLayoutConfig } from '../config'
import { modes, resolveLayout } from '../modes'
import { modeConfig } from '../project'

import type { LayoutProject } from '../project'
import type { Draft } from './access'
import type { LayoutConfig, LayoutMode } from '@/layouts/types'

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
  const config = mergeLayoutConfig(source)
  for (const key of typeof path === 'string' ? [path] : path) {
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

/** 兼容旧版单模式备份。只恢复允许的布局值，权限、存储键和主题作用域由宿主决定。 */
export function readBackup(json: string, allowed: readonly LayoutMode[], draft: Draft): Draft {
  const value = JSON.parse(json)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('无效配置')
  const mode: LayoutMode = value.mode ?? 'sidebar'
  if (!allowed.includes(mode)) throw Error('此布局未开放')
  const configs = { ...draft.configs }
  if ('common' in value || 'modes' in value || 'preferences' in value) {
    const project: LayoutProject = value
    for (const key of allowed) {
      if (key === mode || project.modes?.[key]) {
        configs[key] = readImport(JSON.stringify(modeConfig(project, key)))
      }
    }
  } else configs[mode] = readImport(json)
  return { mode, configs }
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
