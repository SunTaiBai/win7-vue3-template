import type { LayoutConfig, Length } from './types'
export const lengthCss = (value?: Length) => (typeof value === 'number' ? `${value}px` : value)
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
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
export function mergeLayoutConfig(...parts: LayoutConfig[]): LayoutConfig {
  return parts.reduce<LayoutConfig>((result, part) => merge(result, part) as LayoutConfig, {})
}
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
