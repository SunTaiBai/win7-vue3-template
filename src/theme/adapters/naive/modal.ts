import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'
export function makeModal(t: ThemeTokens): NonNullable<GlobalThemeOverrides['Modal']> {
  const color = t.components.modal
  return {
    color,
    textColor: t.colors.foreground,
    // preset="card" 和 preset="dialog" 各自渲染对应组件，需同步其公开主题变量。
    peers: { Card: { colorModal: color }, Dialog: { color } },
  }
}
