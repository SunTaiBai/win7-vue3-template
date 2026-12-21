/**
 * @file 将主题令牌转换为页面 CSS 变量。
 * @author SGJ
 */
import { channels } from '../algorithms/color'
import { buttonTypes } from '../types'

import type { ThemeTokens } from '../types'

/** 将主题令牌转换为用于挂载到 DOM 的只读 CSS 自定义属性映射表。 */
export function toCssVariables(t: ThemeTokens): Readonly<Record<string, string>> {
  const buttons: Record<string, string> = {}
  for (const type of buttonTypes) {
    const states = t.components.buttons[type]
    const suffix =
      type === 'default' || type === 'tertiary' ? '' : type.charAt(0).toUpperCase() + type.slice(1)
    const focus = t.edits[`Button.colorFocus${suffix}`]
    if (focus) buttons[`--button-${type}-focus`] = focus
    for (const [state, bg] of Object.entries(states)) {
      const key = `--button-${type}-${state}`
      // 手工填写的原生实心背景可单独替换对应状态的自动渐变。
      const action = state === 'normal' ? '' : state === 'hover' ? 'Hover' : 'Pressed'
      buttons[key] =
        (type !== 'tertiary' && t.edits[`Button.color${action}${suffix}`]) ||
        `${bg.image} ${bg.color}`
      if (type === 'default' || type === 'tertiary') buttons[`${key}-text`] = bg.text
    }
  }
  return Object.freeze({
    ...buttons,
    ...Object.fromEntries(Object.entries(t.colors).map(([k, v]) => [`--color-${k}`, channels(v)])),
    ...Object.fromEntries(Object.entries(t.scale).map(([k, v]) => [`--primary-${k}`, channels(v)])),
    '--radius': `${t.radius}px`,
    '--font-size': `${t.fontSize}px`,
    '--height': `${t.height}px`,
    '--border-width': `${t.borderWidth}px`,
    '--duration': `${t.duration}ms`,
    '--button-primary-color': t.components.button.normal.color,
    '--button-gradient': t.components.button.normal.image,
    '--button-hover-gradient': t.components.button.hover.image,
    '--button-pressed-gradient': t.components.button.pressed.image,
    '--select-gradient': t.edits['Select.peers.InternalSelectMenu.optionColorActive']
      ? 'none'
      : t.components.selectGradient,
    '--pending-gradient': t.edits['Select.peers.InternalSelectMenu.optionColorPending']
      ? 'none'
      : t.components.pendingGradient,
    '--menu-active': t.components.menuHorizontalActive,
    'color-scheme': t.dark ? 'dark' : 'light',
    'background-color': t.colors.background,
  })
}
