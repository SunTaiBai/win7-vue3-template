/**
 * @file 生成 Naive UI 输入框样式。
 * @author SGJ
 */
import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'

/** 生成 Naive UI `NInput` 组件的主题变量覆盖。 */
export function makeInput(t: ThemeTokens): NonNullable<GlobalThemeOverrides['Input']> {
  const c = t.colors
  return {
    borderRadius: `${t.components.inputRadius}px`,
    color: c.surface,
    colorFocus: c.surface,
    borderFocus: `1px solid ${t.components.inputFocus}`,
    boxShadowFocus: `0 0 0 3px ${t.focusRing}`,
  }
}
