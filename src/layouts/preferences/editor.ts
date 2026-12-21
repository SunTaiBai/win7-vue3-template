/**
 * @file 布局字段路径读写、配置导入和左右菜单组定位。
 * @author SGJ
 */
import projectStyle from '@/config/layoutStyle'
import { merge, mergeLayoutConfig } from '@/layouts/config'

import { modes, resolveLayout } from '../modes'

import type { ProjectStyle } from '../styles/model'
import type { LayoutConfig } from '@/layouts/types'

/** 实例通用值比项目模式的明暗值优先。合并成同一层时去掉被覆盖的旧明暗字段。 */
function inheritedFields(source: object, overrides: object) {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(source)) {
    const next = (overrides as Record<string, unknown>)[key]
    if (next === undefined) result[key] = value
    else if (
      key !== 'background' &&
      key !== 'collapsedBackground' &&
      !Array.isArray(value) &&
      !Array.isArray(next) &&
      value &&
      typeof value === 'object' &&
      next &&
      typeof next === 'object'
    ) {
      const children = inheritedFields(value, next)
      if (Object.keys(children).length) result[key] = children
    }
  }
  return result
}

/** 导出项目默认配置和当前模式的显式差异，保留其他模式与语义色引用。 */
export function styleFile(config: LayoutConfig, project: ProjectStyle = projectStyle) {
  const mode = config.mode ?? 'sidebar'
  if (mode === 'industrial') throw Error('工业模式请使用布局配置导出')
  const local = { ...project.modes?.[mode] }
  const edited = config.appearance ?? {}
  for (const scheme of ['light', 'dark'] as const) {
    if (local[scheme]) local[scheme] = inheritedFields(local[scheme], edited)
  }
  const output = {
    ...project,
    modes: { ...project.modes, [mode]: merge(inheritedFields(local, edited), edited) },
  }
  return `/**\n * @file 普通布局外观配置。\n * @author SGJ\n */\nimport { defineLayoutStyle } from '../layouts/styles/model'\n\nexport default defineLayoutStyle(${JSON.stringify(output, null, 2)})\n`
}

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
