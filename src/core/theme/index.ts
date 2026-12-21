/**
 * @file 根据外观偏好和系统明暗状态解析主题。
 * @author SGJ
 */
import themeConfig from '../../config/theme'
import { presets } from '../../config/themes'
import common from '../../config/themes/common'
import { solid } from './algorithms/color'
import { isDark, normalize } from './preferences'
import { tokensFor } from './tokens/semantic'

import type { ResolvedTheme, ThemePreferences, ThemeStyles } from './types'
export { presets }
export { defineCommonTheme, defineTheme, defineThemeConfig } from './define'
export type {
  ComponentStyles,
  ResolvedTheme,
  ThemeConfig,
  ThemePreferences,
  ThemePreset,
  ThemeStyles,
  ThemeTokens,
} from './types'

// 允许测试和独立预览注入自己的注册表，不要求修改应用中的预设键类型。
type Registry = Record<
  string,
  ThemeStyles & {
    /** 皮肤的六位十六进制主色。 */
    primary: string
  }
>

/** 根据用户偏好与系统深色状态解析最终只读主题。 */
export function resolveTheme(input: ThemePreferences, systemDark: boolean): ResolvedTheme
/** 根据指定皮肤注册表解析最终只读主题（用于测试或独立预览）。 */
export function resolveTheme<R extends Registry>(
  input: Omit<ThemePreferences, 'preset'> & {
    /** 传入注册表中的皮肤键。 */
    preset: keyof R & string
  },
  systemDark: boolean,
  registry: R,
): ResolvedTheme
/** 校验皮肤主色并结合系统模式计算最终主题。 */
export function resolveTheme(
  input: Omit<ThemePreferences, 'preset'> & {
    /** 允许使用自定义注册表中的皮肤键。 */
    preset: string
  },
  systemDark: boolean,
  registry: Registry = presets,
): ResolvedTheme {
  const p = normalize(input, registry)
  const dark = isDark(p.mode, systemDark)
  const preset = registry[p.preset] ?? presets[themeConfig.preset]
  if (!solid(preset.primary)) {
    throw new TypeError(`[主题配置] presets.${p.preset}.primary 应为 #RRGGBB`)
  }
  return Object.freeze({
    dark,
    tokens: tokensFor(
      p,
      dark,
      p.primaryColor ?? preset.primary,
      preset,
      common,
      themeConfig.heights,
    ),
  })
}
