import { channels } from '../algorithms/color'
import { buttonTypes } from '../types'

import type { ThemeTokens } from '../types'

/** 将主题令牌转换为用于挂载到 DOM 的只读 CSS 自定义属性映射表。 */
export function toCssVariables(t: ThemeTokens): Readonly<Record<string, string>> {
  const buttons: Record<string, string> = {}
  for (const type of buttonTypes) {
    const states = t.components.buttons[type]
    for (const [state, bg] of Object.entries(states)) {
      const key = `--button-${type}-${state}`
      buttons[key] = `${bg.image} ${bg.color}`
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
    '--select-gradient': t.components.selectGradient,
    '--pending-gradient': t.components.pendingGradient,
    '--menu-active': t.components.menuHorizontalActive,
    'color-scheme': t.dark ? 'dark' : 'light',
    'background-color': t.colors.background,
  })
}
