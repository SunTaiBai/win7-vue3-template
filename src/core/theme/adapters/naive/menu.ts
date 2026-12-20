import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'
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
