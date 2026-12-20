import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'
export function makeDataTable(t: ThemeTokens): NonNullable<GlobalThemeOverrides['DataTable']> {
  const c = t.colors
  return {
    thTextColor: t.components.headerText,
    tdTextColor: c.foreground,
    tdPaddingMedium: `${(t.height - 20) / 2}px 12px`,
    thPaddingMedium: `${(t.height - 20) / 2}px 12px`,
    thColor: t.components.header,
    tdColor: c.surface,
    tdColorStriped: t.components.stripe,
    tdColorHover: t.components.rowHover,
    borderColor: c.default,
    thColorModal: t.components.header,
    tdColorModal: t.components.modal,
    tdColorStripedModal: t.components.stripe,
    tdColorHoverModal: t.components.rowHover,
    borderColorModal: c.default,
    thColorPopover: t.components.header,
    tdColorPopover: c.elevated,
    tdColorStripedPopover: t.components.stripe,
    tdColorHoverPopover: t.components.rowHover,
    borderColorPopover: c.default,
  }
}
