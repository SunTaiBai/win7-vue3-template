/**
 * @file 在写入草稿前检查布局备份，恢复会话时按模式隔离损坏的数据。
 * @author SGJ
 */
import { record } from '../../config'
import { modes, resolveLayout } from '../../config/modes'
import { modeConfig } from '../../project'
import { gradientCss, isImage } from '../../styles/paint'

import type { LayoutProject } from '../../project'
import type { ElementSpec, Layer, LayoutConfig, LayoutMode } from '../../types'
import type { Draft } from '../access'

/** 解析一次即可供单模式、项目和会话使用。 */
function parse(json: string) {
  const value: unknown = JSON.parse(json, (key, item) => {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) throw Error('无效属性')
    if (typeof item === 'number' && !Number.isFinite(item)) throw Error('数值越界')
    return item
  })
  if (!record(value)) throw Error('需要布局对象')
  return value
}

/** 只接受已注册的模式，排除对象原型上的同名属性。 */
function knownMode(value: unknown): value is LayoutMode {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(modes, value)
}

/** 自定义序列的内容和插槽引用必须完整。 */
function element(item: ElementSpec) {
  if (!record(item)) return false
  switch (item.type) {
    case 'menu':
      return typeof item.key === 'string'
    case 'text':
      return typeof item.text === 'string'
    case 'slot':
      return typeof item.name === 'string'
    case 'image':
      return isImage(item.src)
    default:
      return ['brand', 'divider', 'spacer'].includes(item.type)
  }
}

/** 外观和工业背景都可以嵌套在区域、菜单状态或单项覆盖里。 */
function checkLayers(source: object) {
  for (const [key, value] of Object.entries(source)) {
    if (key === 'background' || key === 'collapsedBackground') {
      if (typeof value === 'string') continue
      for (const layer of Array.isArray(value) ? value : [value]) {
        if (
          !record(layer) ||
          (layer.image !== undefined && layer.image !== '' && !isImage(layer.image)) ||
          (layer.gradient !== undefined && !gradientCss((layer as Layer).gradient))
        )
          throw Error('无效背景图层')
      }
    } else if (record(value)) checkLayers(value)
  }
}

/** 验证旧版单布局及合并后的项目分支，避免无关 JSON 覆盖现有配置。 */
function check(source: unknown): asserts source is LayoutConfig {
  if (!record(source)) throw Error('无效布局')
  const regions = [
    'appearance',
    'brand',
    'navigation',
    'menu',
    'header',
    'sidebar',
    'breadcrumb',
    'tabbar',
    'footer',
    'content',
  ]
  for (const [key, value] of Object.entries(source)) {
    if (key === 'mode' && knownMode(value)) continue
    if (key === 'background' || (regions.includes(key) && record(value))) continue
    throw Error(`无效布局字段 ${key}`)
  }
  const { navigation, brand } = source as LayoutConfig
  const split = navigation?.split
  const keys = (value: unknown) => Array.isArray(value) && value.every((k) => typeof k === 'string')
  if (
    split !== undefined &&
    split !== 'auto' &&
    typeof split !== 'number' &&
    !(
      record(split) &&
      ('left' in split ? keys(split.left) && keys(split.right) : typeof split.after === 'string')
    )
  )
    throw Error('菜单分组无效')
  if (
    navigation?.items !== undefined &&
    (!Array.isArray(navigation.items) || !navigation.items.every(element))
  )
    throw Error('菜单数据无效')
  if (brand?.title !== undefined && typeof brand.title !== 'string') throw Error('无效标题')
  checkLayers(source)
}

/** 直接导入单模式布局。 */
export function readImport(json: string): LayoutConfig {
  const value = parse(json)
  check(value)
  return resolveLayout(value)
}

/** 仅在全部可导入的分支通过检查后返回新草稿，授权与主题仍由宿主提供。 */
export function readBackup(json: string, allowed: readonly LayoutMode[], draft: Draft): Draft {
  const value = parse(json)
  const mode = 'mode' in value ? value.mode : 'sidebar'
  if (!knownMode(mode) || !allowed.includes(mode)) throw Error('此布局未开放')
  const configs = { ...draft.configs }
  if ('common' in value || 'modes' in value || 'preferences' in value) {
    if (
      Object.keys(value).some((k) => !['mode', 'common', 'modes', 'preferences'].includes(k)) ||
      ('common' in value && !record(value.common)) ||
      ('modes' in value &&
        (!record(value.modes) ||
          Object.entries(value.modes).some(([k, v]) => !knownMode(k) || !record(v))))
    )
      throw Error('项目结构无效')
    const project: LayoutProject = value
    for (const key of allowed) {
      if (key !== mode && !project.modes?.[key]) continue
      const config = modeConfig(project, key)
      check(config)
      configs[key] = resolveLayout(config)
    }
  } else {
    check(value)
    configs[mode] = resolveLayout(value)
  }
  return { mode, configs }
}

/** 会话只保留可恢复的分支，不主动覆盖用户原始存储。 */
export function readSession(json: string): Draft {
  const { mode, configs } = parse(json)
  if (!knownMode(mode) || !record(configs)) throw Error('无法识别布局草稿')
  const result: Draft = { mode, configs: {} }
  for (const [key, config] of Object.entries(configs)) {
    if (!knownMode(key)) continue
    try {
      check(config)
      result.configs[key] = config
    } catch {
      // 单个模式损坏后使用该模式的项目默认值，其他模式仍然可用。
    }
  }
  return result
}
