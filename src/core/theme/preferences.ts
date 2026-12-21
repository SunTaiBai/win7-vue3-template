/**
 * @file 筛选有效偏好并补齐项目默认值。
 * @author SGJ
 */
import { defaults } from '../../config/theme'
import { presets } from '../../config/themes'
import { solid } from './algorithms/color'
import { limits } from './define'
import { readEdits } from './edits'

import type { ThemePreferences } from './types'

/** 只记用户设置过的字段。缺省表示将来仍跟随项目配置。 */
export type PreferenceOverrides = Partial<Omit<ThemePreferences, 'version'>>

/** 根据外观模式与系统深色状态判断是否应启用深色主题。 */
export function isDark(mode: ThemePreferences['mode'], systemDark: boolean): boolean {
  return mode === 'system' ? systemDark : mode === 'dark'
}

/** 判断未知值是否为非数组的普通键值对象。 */
export function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** 判断未知值是否为指定闭区间内的整数。 */
function inRange(
  value: unknown,
  range: {
    /** 有效区间下限，含边界。 */
    min: number
    /** 有效区间上限，含边界。 */
    max: number
  },
): value is number {
  return (
    typeof value === 'number' && Number.isInteger(value) && value >= range.min && value <= range.max
  )
}

/** 从存储或操作参数中提取有效偏好。这里不能补默认值，否则会把未改过的选项写回缓存。 */
export function pickPreferences(
  raw: unknown,
  registry: Record<string, unknown> = presets,
): PreferenceOverrides {
  if (!record(raw)) {
    return {}
  }
  const { mode, preset, primaryColor, radius, fontSize, density, components } = raw
  const result: PreferenceOverrides = {}
  const edits = readEdits(raw.edits)
  if (edits) result.edits = edits
  if (mode === 'system' || mode === 'dark' || mode === 'light') {
    result.mode = mode
  }
  if (typeof preset === 'string' && Object.prototype.hasOwnProperty.call(registry, preset)) {
    result.preset = preset as ThemePreferences['preset']
  }
  if (primaryColor === null || solid(primaryColor)) {
    result.primaryColor = primaryColor?.toUpperCase() ?? null
  }
  if (inRange(radius, limits.radius)) {
    result.radius = radius
  }
  if (inRange(fontSize, limits.fontSize)) {
    result.fontSize = fontSize
  }
  if (density === 'medium' || density === 'compact' || density === 'loose') {
    result.density = density
  }
  if (record(components)) {
    const { tableHeader, buttonRadius } = components
    const overrides: NonNullable<ThemePreferences['components']> = {}
    if (solid(tableHeader)) {
      overrides.tableHeader = tableHeader
    }
    if (inRange(buttonRadius, limits.radius)) {
      overrides.buttonRadius = buttonRadius
    }
    if (Object.keys(overrides).length) {
      result.components = overrides
    }
  }
  return result
}

/** 仅在读取时补全默认值，显式选择“跟随系统”和“标准”也始终生效。 */
export function normalize(
  raw: unknown,
  registry: Record<string, unknown> = presets,
  fallback: Readonly<ThemePreferences> = defaults,
): ThemePreferences {
  const changes = pickPreferences(raw, registry)
  const result = { ...fallback, ...changes }
  // 用户主动选择皮肤时使用其原色，兼容旧缓存中只保存 preset 的记录。
  if (changes.preset !== undefined && changes.primaryColor === undefined) {
    result.primaryColor = null
  }
  if (fallback.components) {
    result.components = { ...fallback.components, ...changes.components }
  }
  return result
}
