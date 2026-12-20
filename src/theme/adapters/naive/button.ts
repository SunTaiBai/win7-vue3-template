import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'
export function makeButton(t: ThemeTokens): NonNullable<GlobalThemeOverrides['Button']> {
  const c = t.colors
  const radius = `${t.components.buttonRadius}px`
  return {
    borderRadiusTiny: radius,
    borderRadiusSmall: radius,
    borderRadiusMedium: radius,
    borderRadiusLarge: radius,
    colorPrimary: c.primary,
    colorHoverPrimary: c['primary-hover'],
    colorPressedPrimary: c['primary-pressed'],
    colorFocusPrimary: c.primary,
    colorDisabledPrimary: c['primary-disabled'],
    textColorPrimary: c['on-primary'],
    textColorFocusPrimary: c['on-primary'],
    textColorHoverPrimary: t.onHover,
    textColorPressedPrimary: t.onPressed,
    textColorDisabledPrimary: c.disabled,
  }
}
