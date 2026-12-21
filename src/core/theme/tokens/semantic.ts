/**
 * @file 由主题偏好和色板推导语义颜色及组件令牌。
 * @author SGJ
 */
import { alpha, mix } from '../algorithms/color'
import { accent, foreground } from '../algorithms/contrast'
import { palette } from '../algorithms/palette'
import { effectiveEdits, projectEdits } from '../edits'
import { base } from './base'
import { components } from './components'
import { componentStyles, schemeFor } from './scheme'

import type { ThemeConfig, ThemePreferences, ThemeStyles } from '../types'

/** 根据偏好、明暗模式、主色与样式层计算完整的只读主题令牌集合（含基础、语义色、色阶与组件令牌）。 */
export function tokensFor(
  p: ThemePreferences,
  dark: boolean,
  primary: string,
  preset: ThemeStyles,
  common: ThemeStyles,
  heights: ThemeConfig['heights'],
) {
  const edits = effectiveEdits(dark ? 'dark' : 'light', p.edits)
  const project = projectEdits(edits)
  const scheme = schemeFor(dark, common, preset, project)
  const styles = componentStyles(dark, common, preset, project)
  const scale = palette(primary)
  const target = foreground(primary)
  const hover = mix(primary, target, dark ? 21 : 14),
    pressed = mix(primary, target, dark ? 36 : 27)
  const readable = accent(primary, scheme.surface)
  const selected = scheme.selected ?? mix(scheme.surface, readable, dark ? 24 : 13)
  /** 合并基础明暗色板与主色衍生状态的只读语义化颜色表。 */
  const colors = Object.freeze({
    ...scheme,
    accent: readable,
    'on-hover': foreground(hover),
    'on-pressed': foreground(pressed),
    primary,
    'primary-hover': hover,
    'primary-pressed': pressed,
    'on-primary': target,
    selected,
    'primary-disabled': mix(scheme.surface, readable, 35),
  })
  return Object.freeze({
    ...base(p, heights),
    edits: Object.freeze({ ...edits }),
    /** 是否处于深色模式。 */
    dark,
    /** 语义化颜色集合。 */
    colors,
    /** 主色 50–950 色阶表。 */
    scale,
    /** 聚焦环半透明颜色。 */
    focusRing: alpha(primary, 0.22),
    /** 主色悬浮状态下的前景色。 */
    onHover: colors['on-hover'],
    /** 主色按下状态下的前景色。 */
    onPressed: colors['on-pressed'],
    /** 组件级主题令牌集合。 */
    components: components(p, colors, styles),
  })
}
