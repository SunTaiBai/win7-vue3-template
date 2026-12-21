/**
 * @file 生成 Naive UI 公共主题变量。
 * @author SGJ
 */
import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'

/** 生成 Naive UI 的通用（common）主题变量覆盖。 */
export function makeCommon(t: ThemeTokens): NonNullable<GlobalThemeOverrides['common']> {
  const c = t.colors
  return {
    primaryColor: c.primary,
    primaryColorHover: c['primary-hover'],
    primaryColorPressed: c['primary-pressed'],
    primaryColorSuppl: c.primary,
    successColor: c.success,
    warningColor: c.warning,
    errorColor: c.error,
    infoColor: c.info,
    bodyColor: c.background,
    cardColor: c.surface,
    modalColor: t.components.modal,
    popoverColor: c.elevated,
    tableColor: c.surface,
    textColorBase: c.foreground,
    textColor1: c.foreground,
    textColor2: c.foreground,
    textColor3: c.secondary,
    textColorDisabled: c.disabled,
    borderColor: c.default,
    dividerColor: c.divider,
    hoverColor: c.hover,
    borderRadius: `${t.radius}px`,
    fontSize: `${t.fontSize}px`,
    fontSizeMedium: `${t.fontSize}px`,
    heightMedium: `${t.height}px`,
  }
}
