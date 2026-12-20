import { mix, solid } from '../algorithms/color'
import { foreground } from '../algorithms/contrast'
import { buttonBackgrounds } from './button'

import type { ComponentStyles, ThemePreferences } from '../types'

// Naive UI 的 optionColor 系列只接受纯色。渐变交给独立的 CSS 背景图。
function optionBackground(value: string, fallback: string) {
  return solid(value) ? { color: value, image: 'none' } : { color: fallback, image: value }
}

interface ComponentColors {
  primary: string
  info: string
  success: string
  warning: string
  error: string
  accent: string
  surface: string
  elevated: string
  selected: string
  hover: string
}

export function components(p: ThemePreferences, colors: ComponentColors, styles: ComponentStyles) {
  const { accent, surface, elevated, selected, hover } = colors
  const { button, input, select, dataTable, modal, menu } = styles
  const header = p.components?.tableHeader ?? dataTable?.headerBackground ?? hover
  const activeOption = optionBackground(
    select?.selectedBackground ?? `linear-gradient(100deg,${selected},${mix(elevated, accent, 6)})`,
    selected,
  )
  const pendingOption = optionBackground(
    select?.pendingBackground ?? `linear-gradient(100deg,${mix(elevated, accent, 10)},${elevated})`,
    hover,
  )
  const buttons = {
    default: buttonBackgrounds(surface, button?.default, hover),
    primary: buttonBackgrounds(colors.primary, button?.primary),
    info: buttonBackgrounds(colors.info, button?.info),
    success: buttonBackgrounds(colors.success, button?.success),
    warning: buttonBackgrounds(colors.warning, button?.warning),
    error: buttonBackgrounds(colors.error, button?.error),
    tertiary: buttonBackgrounds(hover, button?.tertiary, selected),
  }
  return Object.freeze({
    buttonRadius: p.components?.buttonRadius ?? button?.radius ?? p.radius,
    button: buttons.primary,
    buttons,
    inputRadius: input?.radius ?? p.radius,
    inputFocus: input?.focusBorder ?? accent,
    selectRadius: select?.radius ?? p.radius,
    selectBackground: elevated,
    selectActiveColor: activeOption.color,
    selectPendingColor: pendingOption.color,
    selectGradient: activeOption.image,
    pendingGradient: pendingOption.image,
    header,
    headerText: foreground(header),
    stripe: dataTable?.rowStriped ?? mix(surface, hover, 43),
    rowHover: dataTable?.rowHover ?? hover,
    rowSelected: dataTable?.rowSelected ?? selected,
    modal: modal?.background ?? elevated,
    menuActive: menu?.activeBackground ?? selected,
    menuHorizontalActive: menu?.activeBackground ?? 'transparent',
  })
}
