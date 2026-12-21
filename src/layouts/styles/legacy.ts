/**
 * @file 将已有普通菜单配置迁移到单一外观路径。工业布局继续使用原字段。
 * @author SGJ
 */
import { merge } from '../config'

import type { LayoutConfig } from '../types'
import type { LayoutStyle } from './model'

/** 原字体路径仍用于兼容历史偏好和旧白名单。 */
const fonts = ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'italic'] as const

/** 只修改已复制的普通配置。旧区域图层进入统一外观路径，避免底图覆盖新设置。 */
export function normalizeAppearance(config: LayoutConfig) {
  const areas = {
    layout: config,
    sidebar: config.sidebar,
    header: config.header,
    brand: config.brand,
    tabs: config.tabbar,
    content: config.content,
    footer: config.footer,
  }
  const migrated: LayoutStyle = {}
  for (const name of Object.keys(areas) as (keyof typeof areas)[]) {
    const region = areas[name]
    if (!region?.background) continue
    // 同一区域只保留一套完整填充，避免旧图片遮挡新渐变。
    if (config.appearance?.[name]?.background === undefined)
      Object.assign(migrated, { [name]: { background: region.background } })
    delete region.background
  }
  const item = config.menu?.item ?? {}
  const legacy: NonNullable<LayoutStyle['menu']> = {}
  for (const key of fonts) {
    if (item[key] !== undefined) {
      Object.assign(legacy, { [key]: item[key] })
      delete item[key]
    }
  }
  for (const state of ['normal', 'hover', 'active', 'disabled'] as const) {
    const source = state === 'normal' ? item : item[state]
    if (!source) continue
    for (const key of ['color', 'iconColor', 'opacity', 'background'] as const) {
      if (source[key] === undefined) continue
      if (key !== 'background' || config.appearance?.menu?.[state]?.background === undefined)
        legacy[state] = { ...legacy[state], [key]: source[key] }
      delete source[key]
    }
  }
  if (config.navigation?.gap !== undefined) {
    legacy.gap = config.navigation.gap
    delete config.navigation.gap
  }
  if (Object.keys(legacy).length) migrated.menu = legacy
  if (Object.keys(migrated).length)
    config.appearance = merge(migrated, config.appearance) as LayoutStyle
}

/** 仅对原来存在的字段透传旧授权，防止旧菜单权限意外开放新增能力。 */
export function legacyPath(path: string) {
  if (!path.startsWith('appearance.menu.')) return
  const field = path.slice('appearance.menu.'.length)
  if (field === 'gap') return 'navigation.gap'
  if (
    fonts.some((key) => key === field) ||
    /^(normal|hover|active|disabled)\.(color|opacity)$/.test(field)
  )
    return `menu.item.${field.replace(/^normal\./, '')}`
  return undefined
}
