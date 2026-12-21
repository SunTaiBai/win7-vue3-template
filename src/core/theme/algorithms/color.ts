/**
 * @file 基础颜色校验、混合和透明度运算。
 * @author SGJ
 */
import { TinyColor } from '@ctrl/tinycolor'

/** 判断值是否为合法的六位 HEX 纯色字符串（`#RRGGBB`）。 */
export function solid(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}

/** 按百分比（0–100）将颜色 `a` 向颜色 `b` 混合，返回六位 HEX 字符串。 */
export function mix(a: string, b: string, amount: number) {
  if (!solid(a) || !solid(b) || !(amount >= 0 && amount <= 100)) {
    throw new RangeError('Invalid mix')
  }
  return new TinyColor(a).mix(b, amount).toHexString()
}

/** 提取六位 HEX 颜色的 RGB 通道数值，格式化为空格分隔的字符串（用于 CSS `rgb()` 语法）。 */
export function channels(color: string) {
  if (!solid(color)) {
    throw new TypeError('Expected #RRGGBB')
  }
  const { r, g, b } = new TinyColor(color).toRgb()
  return `${r} ${g} ${b}`
}

/** 为六位 HEX 颜色附加透明度（0–1），返回 `rgba(...)` 字符串。 */
export function alpha(color: string, opacity: number) {
  if (!solid(color) || !(opacity >= 0 && opacity <= 1)) {
    throw new RangeError('Invalid alpha')
  }
  return new TinyColor(color).setAlpha(opacity).toRgbString()
}
