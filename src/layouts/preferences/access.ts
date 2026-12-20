import { mergeLayoutConfig } from '../config'
import { modes, resolveLayout } from '../modes'

import type { LayoutConfig, LayoutMode } from '../types'

type Area = Exclude<keyof LayoutConfig, 'background' | 'mode'>
export type PreferenceKey = keyof LayoutConfig | 'theme' | `${Area}.${string}`
/** 白名单可以按功能开放，也可以只开放某一个配置路径。 */
export interface PreferenceOptions {
  allow: 'all' | readonly PreferenceKey[]
  modes?: readonly LayoutMode[]
  storageKey?: string
}
export type Preferences = boolean | PreferenceOptions
export type Draft = { mode: LayoutMode; configs: Partial<Record<LayoutMode, LayoutConfig>> }

export function access(options?: Preferences) {
  const full = options === true || (typeof options === 'object' && options.allow === 'all')
  const enabled = typeof options === 'object' && options.allow !== 'all' ? options.allow : []
  const available = Object.keys(modes) as LayoutMode[]
  const list =
    typeof options === 'object' && options.modes
      ? available.filter((m) => options.modes?.includes(m))
      : available
  function can(path: string) {
    if (path === 'advanced') return full
    if (full) return true
    if (path.split('.').includes('background')) return enabled.includes('background')
    return enabled.some((name) => path === name || path.startsWith(`${name}.`))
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
function allowedValues(data: LayoutConfig, can: (key: string) => boolean) {
  function filter(source: object, prefix = '') {
    const result: Record<string, unknown> = {}
    for (const [name, v] of Object.entries(source)) {
      const path = prefix ? `${prefix}.${name}` : name
      if (['constructor', 'prototype', '__proto__', 'mode'].includes(name)) continue
      if (v && typeof v === 'object' && !Array.isArray(v) && name !== 'background') {
        const nested = filter(v, path)
        if (Object.keys(nested).length) result[name] = nested
      } else if (can(path)) result[name] = v
    }
    return result
  }
  return filter(data) as LayoutConfig
}
export function displayConfig(base: LayoutConfig, draft: Draft, options?: Preferences) {
  const { can, list, full } = access(options)
  const selected = base.mode ?? 'sidebar'
  const initial =
    can('mode') && list.length && !list.includes(selected) ? (list[0] ?? selected) : selected
  const mode = can('mode') && list.includes(draft.mode) ? draft.mode : initial
  const original =
    mode === selected
      ? base
      : {
          brand: { title: base.brand?.title, logo: base.brand?.logo, enabled: base.brand?.enabled },
          content: { keepAlive: base.content?.keepAlive, maxCache: base.content?.maxCache },
        }
  const saved = draft.configs[mode]
  const override = saved && (full ? saved : allowedValues(saved, can))
  return resolveLayout(mergeLayoutConfig(original, override ?? {}, { mode }))
}
