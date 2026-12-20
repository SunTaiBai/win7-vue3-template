import { channels } from '../algorithms/color'

import type { ThemeTokens } from '../types'
export function toCssVariables(t: ThemeTokens): Readonly<Record<string, string>> {
  return Object.freeze({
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
