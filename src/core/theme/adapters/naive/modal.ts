/**
 * @file 生成 Naive UI 弹窗样式。
 * @author SGJ
 */
import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'

/** 生成 Naive UI `NModal` 组件及其 `Card` / `Dialog` 预设的主题变量覆盖。 */
export function makeModal(t: ThemeTokens): NonNullable<GlobalThemeOverrides['Modal']> {
  const color = t.components.modal
  return {
    color,
    textColor: t.colors.foreground,
    // preset="card" 和 preset="dialog" 各自渲染对应组件，需同步其公开主题变量。
    peers: { Card: { colorModal: color }, Dialog: { color } },
  }
}
