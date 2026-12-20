import { alpha, mix } from '../algorithms/color'
import { accent, foreground } from '../algorithms/contrast'
import { palette } from '../algorithms/palette'
import { base } from './base'
import { components } from './components'
import { componentStyles, schemeFor } from './scheme'

import type { ThemeConfig, ThemePreferences, ThemeStyles } from '../types'
export function tokensFor(
  p: ThemePreferences,
  dark: boolean,
  primary: string,
  preset: ThemeStyles,
  common: ThemeStyles,
  heights: ThemeConfig['heights'],
) {
  const scheme = schemeFor(dark, common, preset)
  const styles = componentStyles(dark, common, preset)
  const scale = palette(primary)
  const target = foreground(primary)
  const hover = mix(primary, target, dark ? 21 : 14),
    pressed = mix(primary, target, dark ? 36 : 27)
  const readable = accent(primary, scheme.surface)
  const selected = scheme.selected ?? mix(scheme.surface, readable, dark ? 24 : 13)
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
    dark,
    colors,
    scale,
    focusRing: alpha(primary, 0.22),
    onHover: colors['on-hover'],
    onPressed: colors['on-pressed'],
    components: components(p, colors, styles),
  })
}
