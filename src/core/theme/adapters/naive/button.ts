/**
 * @file 生成 Naive UI 按钮状态样式。
 * @author SGJ
 */
import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'

/** 生成 Naive UI `NButton` 组件的主题变量覆盖。 */
export function makeButton(t: ThemeTokens): NonNullable<GlobalThemeOverrides['Button']> {
  const c = t.colors
  const { primary, info, success, warning, error } = t.components.buttons
  const radius = `${t.components.buttonRadius}px`
  /** 按按钮类型生成常态、聚焦、悬停与按下状态的文字颜色映射（保留组件对显式 `text-color` 的处理）。 */
  function textColors(type: string, { normal, hover, pressed }: typeof primary) {
    return {
      [`textColor${type}`]: normal.text,
      [`textColorFocus${type}`]: normal.text,
      [`textColorHover${type}`]: hover.text,
      [`textColorPressed${type}`]: pressed.text,
    }
  }
  // 只有实心按钮读取 colorFocus，button.css 通过该变量识别。
  const solidFocus = 'var(--button-solid-color)'
  return {
    borderRadiusTiny: radius,
    borderRadiusSmall: radius,
    borderRadiusMedium: radius,
    borderRadiusLarge: radius,
    colorPrimary: c.primary,
    colorHoverPrimary: primary.hover.color,
    colorPressedPrimary: primary.pressed.color,
    colorFocus: solidFocus,
    colorFocusPrimary: solidFocus,
    colorFocusInfo: solidFocus,
    colorFocusSuccess: solidFocus,
    colorFocusWarning: solidFocus,
    colorFocusError: solidFocus,
    colorDisabledPrimary: c['primary-disabled'],
    ...textColors('Primary', primary),
    ...textColors('Info', info),
    ...textColors('Success', success),
    ...textColors('Warning', warning),
    ...textColors('Error', error),
    // default 与 type="tertiary" 共用交互字段，由 CSS 按实际类型解析，弱化按钮保留原色。
    textColor: `var(--solid-normal-text, ${c.secondary})`,
    textColorTertiary: `var(--solid-normal-text, ${c.disabled})`,
    textColorFocus: 'var(--solid-normal-text)',
    textColorHover: 'var(--solid-hover-text)',
    textColorPressed: 'var(--solid-pressed-text)',
    textColorDisabledPrimary: c.disabled,
  }
}
