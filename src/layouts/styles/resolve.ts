/**
 * @file 合并普通布局外观并生成布局实例私有的 CSS 变量。
 * @author SGJ
 */
import projectStyle from '../../config/layoutStyle'
import { colorCss } from '../../core/theme/colorReference'
import { merge } from '../config'
import { defaults } from './model'
import { night, presets } from './presets'

import type { ThemeTokens } from '../../core/theme'
import type { LayoutConfig } from '../types'
import type { LayoutStyle, ProjectStyle, StylePreset } from './model'

/** 仅遍历默认模型声明的字段，忽略存储中的未知键和类型不匹配的值。 */
function apply(target: Record<string, unknown>, source: unknown) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return
  for (const [key, base] of Object.entries(target)) {
    const value = (source as Record<string, unknown>)[key]
    if (value === null || value === undefined) continue
    if (typeof base === 'object' && base) {
      apply(base as Record<string, unknown>, value)
    } else if (typeof value === typeof base) {
      if ((key === 'color' || key === 'background') && !colorCss(String(value))) continue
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
  project: ProjectStyle = projectStyle,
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
  const layers: (LayoutStyle | undefined)[] = [presets[preset], project, local, config.appearance]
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
  return {
    preset,
    ...style,
    topRadius: mode === 'mixed' && !customRadius ? radius : style.menu.radius,
  }
}

/** 外部 --jsj-* 变量优先于配置，内部 --_jsj-* 仅供当前布局消费。 */
export function styleVariables(style: ReturnType<typeof resolveStyle>) {
  if (!style) return
  const vars: Record<string, string> = {}
  function visit(source: object, prefix = '') {
    for (const [key, value] of Object.entries(source)) {
      const name = prefix + key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
      if (typeof value === 'object') {
        visit(value, `${name}-`)
        continue
      }
      let css: string
      if (key === 'background' || key === 'color') css = colorCss(value) ?? 'inherit'
      else if (key === 'border') css = value ? '1px solid var(--line)' : 'none'
      else if (key === 'shadow') css = value ? '0 3px 14px rgb(0 0 0 / 10%)' : 'none'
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
