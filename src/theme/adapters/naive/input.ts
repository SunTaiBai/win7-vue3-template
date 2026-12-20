import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'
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
