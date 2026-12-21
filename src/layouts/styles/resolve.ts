/**
 * @file 合并普通布局外观并生成布局实例私有的 CSS 变量。
 * @author SGJ
 */
import { colorCss } from '../../core/theme/colorReference'
import { defaults as layoutDefaults, merge } from '../config'
import { defaults } from './model'
import { hasImage, isPaint } from './paint'
import { night, presets } from './presets'

import type { ThemeTokens } from '../../core/theme'
import type { LayoutConfig } from '../types'
import type { LayoutStyle, MenuArea, ProjectStyle, StylePreset } from './model'

/** 接受统一值或四个独立的非负值，防止无效的导入值破坏布局。 */
function edges(value: unknown): value is [number, number, number, number] {
  return (
    Array.isArray(value) && value.length === 4 && value.every((n) => Number.isFinite(n) && n >= 0)
  )
}
/** 仅遍历默认模型声明的字段，忽略存储中的未知键和类型不匹配的值。 */
function apply(target: Record<string, unknown>, source: unknown) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return
  for (const [key, base] of Object.entries(target)) {
    const value = (source as Record<string, unknown>)[key]
    if (value === null || value === undefined) continue
    if (key === 'background' || key === 'collapsedBackground') {
      if (
        isPaint(value) &&
        (typeof value === 'string' || 'shadow' in target || !('color' in target))
      )
        target[key] = value
      continue
    }
    if (
      ['padding', 'margin', 'radius'].includes(key) &&
      'collapsedPadding' in target &&
      (edges(value) || (typeof value === 'number' && Number.isFinite(value) && value >= 0))
    ) {
      target[key] = value
    } else if (typeof base === 'object' && base) {
      apply(base as Record<string, unknown>, value)
    } else if (typeof value === typeof base) {
      if (
        (key === 'color' || key === 'borderColor' || key === 'iconColor') &&
        !colorCss(String(value))
      )
        continue
      if (
        typeof value === 'number' &&
        (!Number.isFinite(value) || (value < 0 && key !== 'letterSpacing'))
      )
        continue
      target[key] = value
    }
  }
}

/** 同一层先应用通用样式再应用明暗覆盖，组件内的选择优先于应用默认值。 */
export function resolveStyle(
  config: LayoutConfig,
  {
    dark = false,
    radius = 6,
    fontSize = defaults.menu.fontSize,
  }: Partial<Pick<ThemeTokens, 'dark' | 'radius' | 'fontSize'>> = {},
  project: ProjectStyle = {},
) {
  const mode = config.mode ?? 'sidebar'
  if (mode === 'industrial') return
  const local = project.modes?.[mode]
  const selected = config.appearance?.preset ?? local?.preset ?? project.preset ?? 'default'
  const preset: StylePreset = Object.prototype.hasOwnProperty.call(presets, selected)
    ? selected
    : 'default'
  const style = merge(undefined, defaults) as typeof defaults
  // 经典样式相对主题基础圆角保留层次，直角主题不额外加圆角。
  style.menu.fontSize = fontSize
  style.menu.radius = radius && mode !== 'horizontal' ? radius + 2 : radius
  style.tabs.radius = radius ? radius + 1 : 0
  if (dark) apply(style, night)
  // 快捷样式只提供默认值，不在草稿中展开为多个独立字段。
  const detached: LayoutStyle | undefined = config.sidebar?.detached
    ? { sidebar: { margin: 12, radius: 12, shadow: true, border: false } }
    : undefined
  const layers: (LayoutStyle | undefined)[] = [
    presets[preset],
    detached,
    project,
    local,
    config.appearance,
  ]
  for (const layer of layers) {
    apply(style, layer)
    apply(style, layer?.[dark ? 'dark' : 'light'])
  }
  // 混合导航沿用顶部 6px、侧栏 8px；自定义半径同时作用于两处。
  const customRadius = layers.some(
    (layer) =>
      layer?.menu?.radius !== undefined ||
      layer?.[dark ? 'dark' : 'light']?.menu?.radius !== undefined,
  )
  const topRadius = mode === 'mixed' && !customRadius ? radius : style.menu.radius
  /** 分区总是先继承完整公共菜单，随后只应用该区的差异。 */
  function area(key: MenuArea) {
    const item = key === 'popupMenu' ? undefined : config.menu?.item
    const result = {
      ...(merge(undefined, style.menu) as typeof defaults.menu),
      height:
        item?.height ??
        (mode === 'sidebar' && key !== 'popupMenu'
          ? layoutDefaults.menu?.item?.height
          : undefined) ??
        40,
      iconSize: item?.iconSize ?? 16,
      showIcon: item?.showIcon !== false,
      contentGap: item?.contentGap ?? 8,
    }
    if (key === 'topMenu') result.radius = topRadius
    for (const layer of layers) {
      apply(result, layer?.[key])
      apply(result, layer?.[dark ? 'dark' : 'light']?.[key])
    }
    inheritImages(result, key)
    return result
  }
  /** 图片提供轮廓时，未显式配置的交互态沿用普通图片。预设底色不盖住图片。 */
  function inheritImages(result: typeof style.menu, key: MenuArea | 'menu') {
    if (!hasImage(result.normal.background)) return
    for (const name of ['active', 'hover', 'disabled'] as const) {
      const explicit = [project, local, config.appearance].some((layer) =>
        [layer, layer?.[dark ? 'dark' : 'light']].some(
          (scope) =>
            scope?.[key]?.[name]?.background !== undefined ||
            scope?.menu?.[name]?.background !== undefined,
        ),
      )
      if (!explicit) result[name].background = result.normal.background
    }
  }
  // 先解析各菜单区域，再回填公共编辑值，避免公共图片覆盖已更换底图的分区。
  const areas = {
    topMenu: area('topMenu'),
    sideMenu: area('sideMenu'),
    popupMenu: area('popupMenu'),
  }
  inheritImages(style.menu, 'menu')
  return { preset, ...style, topRadius, ...areas }
}

/** 外部 --jsj-* 变量优先于配置，内部 --_jsj-* 仅供当前布局消费。 */
export function cssVariables(style: object) {
  const vars: Record<string, string> = {}
  function visit(source: object, prefix = '') {
    for (const [key, value] of Object.entries(source)) {
      if (key.endsWith('Menu')) continue
      const name = prefix + key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
      if ((key === 'background' || key === 'collapsedBackground') && typeof value !== 'string') {
        vars[`--_jsj-${name}`] = `var(--jsj-${name}, transparent)`
        continue
      }
      if (edges(value)) {
        vars[`--_jsj-${name}`] = `var(--jsj-${name}, ${value.map((n) => `${n}px`).join(' ')})`
        continue
      }
      if (typeof value === 'object') {
        visit(value, `${name}-`)
        continue
      }
      let css: string
      if (
        key === 'background' ||
        key === 'collapsedBackground' ||
        key === 'color' ||
        key === 'borderColor' ||
        key === 'iconColor'
      )
        css = colorCss(value) ?? 'inherit'
      else if (key === 'border') css = value ? '1px solid var(--line)' : 'none'
      else if (key === 'shadow') css = value ? '0 3px 14px rgb(0 0 0 / 10%)' : '0 0 transparent'
      else if (key === 'italic') css = value ? 'italic' : 'normal'
      else if (key === 'fontFamily') css = value || 'inherit'
      else if (typeof value === 'number')
        css =
          String(value) +
          (key === 'duration' ? 'ms' : ['opacity', 'fontWeight'].includes(key) ? '' : 'px')
      else continue
      vars[`--_jsj-${name}`] = `var(--jsj-${name}, ${css})`
    }
  }
  visit(style)
  return vars
}
/** 分区菜单变量只写入对应菜单容器。 */
export function styleVariables(style: ReturnType<typeof resolveStyle>) {
  if (!style) return
  const vars = cssVariables(style)
  const side = style.sidebar
  const [top, , bottom, left] = edges(side.margin) ? side.margin : Array(4).fill(side.margin)
  vars['--_jsj-work-margin'] = side.linkWorkspace
    ? [top, left, bottom, 0].map((n) => `${n}px`).join(' ')
    : '0'
  vars['--_jsj-list-padding'] = edges(side.padding)
    ? 'var(--_jsj-sidebar-padding)'
    : '7px var(--_jsj-sidebar-padding)'
  if (side.shadow && side.shadowSize !== 'medium') {
    const shadow =
      side.shadowSize === 'large' ? '0 6px 24px rgb(0 0 0 / 16%)' : '0 2px 6px rgb(0 0 0 / 8%)'
    vars['--_jsj-sidebar-shadow'] = `var(--jsj-sidebar-shadow, ${shadow})`
  }
  return vars
}
