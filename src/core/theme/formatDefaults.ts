import type { ThemePreferences } from './types'

// 与 src/config/theme.ts 的粘贴区保持一致。只导出面板选项，不导出缓存或计算后的颜色。
export function formatThemeDefaults(preferences: Readonly<ThemePreferences>) {
  const { preset, mode, primaryColor, radius, fontSize, density } = preferences
  return Object.entries({ preset, mode, primaryColor, radius, fontSize, density })
    .map(([key, value]) => {
      const literal = JSON.stringify(value)
      // 常规键名使用项目的单引号风格，特殊字符保留 JSON 转义。
      const code = /^"[\w#-]+"$/.test(literal) ? literal.replaceAll('"', "'") : literal
      return `  ${key}: ${code},`
    })
    .join('\n')
}
