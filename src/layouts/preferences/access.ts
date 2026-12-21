/**
 * @file 布局偏好白名单、草稿隔离和最终配置计算。
 * @author SGJ
 */
import { mergeLayoutConfig } from '../config'
import { modes, resolveLayout } from '../config/modes'
import { type LayoutProject, modeConfig } from '../project'
import { legacyPath } from '../styles/legacy'

import type { LayoutConfig, LayoutMode } from '../types'

/** 支持按子路径授权的布局区域。 */
type Area = Exclude<keyof LayoutConfig, 'background' | 'mode'>
/** 可开放的配置项、嵌套路径或主题设置入口。 */
export type PreferenceKey = keyof LayoutConfig | 'theme' | `${Area}.${string}`
/** 白名单可以按功能开放，也可以只开放某一个配置路径。 */
export interface PreferenceOptions {
  /** 全部开放或仅允许指定字段，空数组关闭入口。 */
  allow: 'all' | readonly PreferenceKey[]
  /** 可切换的模式范围，省略时允许全部模式。 */
  modes?: readonly LayoutMode[]
  /** 会话存储键，省略时不保存到浏览器。 */
  storageKey?: string
}
/** 布尔值快速启停设置，对象用于细分授权。 */
export type Preferences = boolean | PreferenceOptions
/** 独立记录当前模式和各模式编辑快照。 */
export type Draft = {
  /** 当前选中的布局模式。 */
  mode: LayoutMode
  /** 按模式键保存的配置，未修改的模式可缺省。 */
  configs: Partial<Record<LayoutMode, LayoutConfig>>
}

/** 解析设置权限与可选模式，生成统一的路径检查函数。 */
export function access(options?: Preferences) {
  const full = options === true || (typeof options === 'object' && options.allow === 'all')
  const enabled = typeof options === 'object' && options.allow !== 'all' ? options.allow : []
  const available = Object.keys(modes) as LayoutMode[]
  const list =
    typeof options === 'object' && options.modes
      ? available.filter((m) => options.modes?.includes(m))
      : available
  /** 检查字段授权，背景和高级操作单独判断。 */
  function can(path: string) {
    if (path === 'advanced') return full
    if (full) return true
    if (!path.startsWith('appearance.') && path.split('.').includes('background'))
      return enabled.includes('background')
    const legacy = legacyPath(path)
    return enabled.some(
      (name) =>
        path === name ||
        path.startsWith(`${name}.`) ||
        legacy === name ||
        legacy?.startsWith(`${name}.`),
    )
  }
  return {
    can,
    full,
    list,
    enabled: full || enabled.length > 0,
    storageKey:
      typeof options === 'object' && options.allow.length ? options.storageKey : undefined,
  }
}

// 已保存的值必须再次按本次开放的字段过滤，不能覆盖应用锁定的配置。
function allowedValues(data: LayoutConfig, can: (key: string) => boolean, mode: LayoutMode) {
  /** 按完整路径递归保留允许恢复的字段。 */
  function filter(source: object, prefix = '') {
    const result: Record<string, unknown> = {}
    for (const [name, v] of Object.entries(source)) {
      const path = prefix ? `${prefix}.${name}` : name
      if (['constructor', 'prototype', '__proto__', 'mode'].includes(name)) continue
      // 图片、渐变和图层数组整体授权。仅授予 .color 时只能恢复颜色简写。
      if (name === 'background' || name === 'collapsedBackground') {
        if (path.startsWith('appearance.')) {
          if (can(path) || (typeof v === 'string' && can(`${path}.color`))) result[name] = v
        } else if (mode === 'industrial' && can(path)) result[name] = v
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        const nested = filter(v, path)
        if (Object.keys(nested).length) result[name] = nested
      } else if (can(path)) result[name] = v
    }
    return result
  }
  return filter(data) as LayoutConfig
}
/** 根据本次权限选择合法模式，合并基础配置和允许恢复的草稿。 */
export function displayConfig(
  base: LayoutConfig,
  draft: Draft,
  options?: Preferences,
  project?: LayoutProject,
) {
  const { can, list, full } = access(options)
  const selected = base.mode ?? 'sidebar'
  const initial =
    can('mode') && list.length && !list.includes(selected) ? (list[0] ?? selected) : selected
  const mode = can('mode') && list.includes(draft.mode) ? draft.mode : initial
  const original = project
    ? modeConfig(project, mode)
    : mode === selected
      ? base
      : {
          brand: { title: base.brand?.title, logo: base.brand?.logo, enabled: base.brand?.enabled },
          content: { keepAlive: base.content?.keepAlive, maxCache: base.content?.maxCache },
        }
  const saved = draft.configs[mode]
  const override = saved && (full ? saved : allowedValues(saved, can, mode))
  return resolveLayout(mergeLayoutConfig(original, override ?? {}, { mode }))
}
