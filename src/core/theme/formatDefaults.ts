/**
 * @file 将当前主题偏好格式化为项目默认配置片段。
 * @author SGJ
 */
import type { ThemePreferences } from './types'

/**
 * 将当前主题偏好格式化为可直接粘贴到 `src/config/theme.ts` 的默认配置片段。
 * 仅导出面板选项，不导出缓存版本号或计算后的衍生颜色。
 */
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
