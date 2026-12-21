/**
 * @file 将语义色与透明度映射为动态主题变量，支持固定色及业务 CSS 变量。
 * @author SGJ
 */
import type { ThemeTokens } from '@/core/theme'

/** 仅引用主题系统实际提供的 RGB 通道。 */
export const colors = {
  primary: '主色',
  accent: '强调文字',
  'on-primary': '主色上的文字',
  foreground: '正文',
  secondary: '次要文字',
  disabled: '禁用文字',
  background: '页面底色',
  surface: '容器底色',
  elevated: '浮层底色',
  default: '边框',
  divider: '分隔线',
  hover: '悬停色',
  selected: '选中色',
  success: '成功',
  warning: '警告',
  error: '错误',
  info: '信息',
} satisfies Partial<Record<keyof ThemeTokens['colors'], string>>

/** 主题色可附加 0 到 100 的不透明度，例如 primary/12。 */
export function themeColor(value: string) {
  const match = /^([a-z-]+)(?:\/(\d{1,3}))?$/.exec(value)
  const key = match?.[1]
  const alpha = Number(match?.[2] ?? 100)
  if (!key || !Object.prototype.hasOwnProperty.call(colors, key) || alpha > 100) return
  return { key: key as keyof typeof colors, alpha }
}

/** 仅允许颜色和单个 CSS 变量引用，不接受图片地址或样式声明。 */
export function colorCss(value: string) {
  const token = themeColor(value)
  if (token) return `rgb(var(--color-${token.key}) / ${token.alpha}%)`
  if (
    /^(?:transparent|currentColor|inherit|#[\da-f]{3,4}|#[\da-f]{6}(?:[\da-f]{2})?|var\(--[\w-]+\)|(?:rgb|hsl)a?\([\d.,% /-]+\))$/i.test(
      value,
    )
  )
    return value
  return undefined
}
