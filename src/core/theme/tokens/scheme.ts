/**
 * @file 合并公共、皮肤和用户层的颜色与组件样式。
 * @author SGJ
 */
import { buttonTypes } from '../types'
import night from './dark'
import light from './light'

import type { ComponentStyles, ModeStyles, ThemeStyles } from '../types'

/** 首屏与运行时共用。只合并颜色，不加载色阶和组件库。 */
export function schemeFor(
  dark: boolean,
  common: ThemeStyles,
  preset: ThemeStyles,
  edits?: ModeStyles,
) {
  const key = dark ? 'dark' : 'light'
  const base = dark ? night : light
  const style = { ...common[key], ...preset[key], ...edits }
  return {
    background: style.background ?? base.background,
    surface: style.surface ?? base.surface,
    elevated: style.elevated ?? base.elevated,
    foreground: style.text ?? base.foreground,
    secondary: style.secondary ?? base.secondary,
    disabled: style.disabled ?? base.disabled,
    default: style.border ?? base.default,
    divider: style.divider ?? base.divider,
    hover: style.hover ?? base.hover,
    selected: style.selected,
    success: style.success ?? base.success,
    warning: style.warning ?? base.warning,
    error: style.error ?? base.error,
    info: style.info ?? base.info,
  }
}

/** 按字段叠加，某层只改表头时，其余层的行颜色仍然保留。 */
export function componentStyles(
  dark: boolean,
  common: ThemeStyles,
  preset: ThemeStyles,
  edits?: ModeStyles,
): ComponentStyles {
  const mode = dark ? 'dark' : 'light'
  const layers = [
    common.components,
    common[mode]?.components,
    preset.components,
    preset[mode]?.components,
    edits?.components,
  ]
  const result: ComponentStyles = {}
  for (const layer of layers) {
    if (!layer) {
      continue
    }
    for (const name of Object.keys(layer) as (keyof ComponentStyles)[]) {
      if (name === 'button' && layer.button) {
        // 每层先将旧版平铺字段归到 primary，再按类型、状态合并，保留其他层未覆盖的状态。
        const { radius, background, hoverBackground, pressedBackground, ...byType } = layer.button
        const button: NonNullable<ComponentStyles['button']> = (result.button ??= {})
        if (radius !== undefined) button.radius = radius
        const primary = (button.primary ??= {})
        if (background !== undefined) primary.background = background
        if (hoverBackground !== undefined) primary.hoverBackground = hoverBackground
        if (pressedBackground !== undefined) primary.pressedBackground = pressedBackground
        for (const type of buttonTypes) {
          if (byType[type]) {
            button[type] = { ...button[type], ...byType[type] }
          }
        }
        continue
      }
      result[name] = { ...result[name], ...layer[name] }
    }
  }
  return result
}
