import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'
export function makeSelect(t: ThemeTokens): NonNullable<GlobalThemeOverrides['Select']> {
  const c = t.colors
  const borderRadius = `${t.components.selectRadius}px`
  return {
    peers: {
      InternalSelection: {
        borderRadius,
        color: c.surface,
        colorActive: c.surface,
        borderFocus: `1px solid ${c.primary}`,
      },
      InternalSelectMenu: {
        borderRadius,
        color: t.components.selectBackground,
        optionTextColor: c.foreground,
        optionTextColorActive: c.foreground,
        optionTextColorPressed: c.foreground,
        optionTextColorDisabled: c.disabled,
        optionColorPending: t.components.selectPendingColor,
        optionColorActive: t.components.selectActiveColor,
        optionColorActivePending: t.components.selectActiveColor,
        optionHeightMedium: `${t.height}px`,
      },
    },
  }
}
