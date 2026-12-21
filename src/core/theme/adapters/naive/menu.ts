/**
 * @file 生成 Naive UI 菜单样式。
 * @author SGJ
 */
import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'

/** 生成 Naive UI `NMenu` 组件的主题变量覆盖。 */
export function makeMenu(t: ThemeTokens): NonNullable<GlobalThemeOverrides['Menu']> {
  const c = t.colors
  return {
    itemColorActive: t.components.menuActive,
    itemColorActiveHover: t.components.menuActive,
    itemColorActiveCollapsed: t.components.menuActive,
    itemColorHover: c.hover,
    itemTextColorActiveHorizontal: c.accent,
    itemTextColorHoverHorizontal: c.accent,
    itemTextColorActiveHoverHorizontal: c.accent,
  }
}
