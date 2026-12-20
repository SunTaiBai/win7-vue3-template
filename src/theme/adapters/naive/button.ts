import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'
export function makeButton(t: ThemeTokens): NonNullable<GlobalThemeOverrides['Button']> {
  const c = t.colors
  const { normal, hover, pressed } = t.components.button
  const radius = `${t.components.buttonRadius}px`
  return {
    borderRadiusTiny: radius,
    borderRadiusSmall: radius,
    borderRadiusMedium: radius,
    borderRadiusLarge: radius,
    colorPrimary: c.primary,
    colorHoverPrimary: hover.color,
    colorPressedPrimary: pressed.color,
    // 只有实心主按钮使用该变量。button.css 用它区分没有独立类名的 text、tertiary 等变体。
    colorFocusPrimary: 'var(--button-primary-color)',
    colorDisabledPrimary: c['primary-disabled'],
    textColorPrimary: normal.text,
    textColorFocusPrimary: normal.text,
    textColorHoverPrimary: hover.text,
    textColorPressedPrimary: pressed.text,
    textColorDisabledPrimary: c.disabled,
  }
}
