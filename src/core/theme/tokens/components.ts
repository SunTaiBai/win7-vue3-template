/**
 * @file 从语义颜色与组件配置生成组件令牌。
 * @author SGJ
 */
import { mix, solid } from '../algorithms/color'
import { foreground } from '../algorithms/contrast'
import { buttonBackgrounds } from './button'

import type { ComponentStyles, ThemePreferences } from '../types'

/**
 * 拆分选项背景为 Naive UI 所需的纯色与 CSS 渐变图。
 * Naive UI 的 `optionColor` 系列只接受纯色，渐变交给独立的 CSS 背景图。
 */
function optionBackground(value: string, fallback: string) {
  return solid(value) ? { color: value, image: 'none' } : { color: fallback, image: value }
}

/** 计算组件级令牌所需的语义化颜色输入。 */
interface ComponentColors {
  /** 主题主色。 */
  primary: string
  /** 信息反馈色。 */
  info: string
  /** 成功反馈色。 */
  success: string
  /** 警告反馈色。 */
  warning: string
  /** 错误反馈色。 */
  error: string
  /** 容器底色上满足可读性的强调色。 */
  accent: string
  /** 卡片与容器底色。 */
  surface: string
  /** 浮层底色。 */
  elevated: string
  /** 通用选中背景色。 */
  selected: string
  /** 通用悬浮背景色。 */
  hover: string
}

/** 结合用户偏好、语义色板与合并后的组件样式，生成只读的组件级主题令牌。 */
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
