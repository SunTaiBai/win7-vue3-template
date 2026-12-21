/**
 * @file 布局基础默认值与不可变配置合并。
 * @author SGJ
 */
import type { LayoutConfig, Length } from './types'
/** 数字补充 px 单位，保留百分比和其他 CSS 长度。 */
export const lengthCss = (value?: Length) => (typeof value === 'number' ? `${value}px` : value)
/** 识别可按字段合并的非数组对象。 */
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
/** 递归合并对象，数组整组替换并跳过不安全键。 */
function merge(base: unknown, next: unknown): unknown {
  if (Array.isArray(next)) return next.map((v: unknown) => merge(undefined, v))
  if (!record(next)) return next === undefined ? base : next
  const result: Record<string, unknown> = record(base) ? { ...base } : {}
  for (const [k, v] of Object.entries(next)) {
    if (['__proto__', 'constructor', 'prototype'].includes(k)) continue
    result[k] = merge(result[k], v)
  }
  return result
}
/** 按传入顺序叠加布局配置，不修改调用方数据。 */
export function mergeLayoutConfig(...parts: LayoutConfig[]): LayoutConfig {
  return parts.reduce<LayoutConfig>((result, part) => merge(result, part) as LayoutConfig, {})
}
/** 所有模式共享的布局基线。 */
export const defaults: LayoutConfig = {
  mode: 'sidebar',
  header: { height: 50 },
  sidebar: { width: 224, collapsedWidth: 60 },
  brand: { title: 'JSJ' },
  navigation: { gap: 2 },
  menu: { item: { height: 42, shape: 'rounded' } },
  tabbar: { height: 38 },
  content: { padding: 20 },
}
