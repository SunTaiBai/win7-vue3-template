/**
 * @file 按背景对比度选择可读的文字与强调色。
 * @author SGJ
 */
import { readability } from '@ctrl/tinycolor'

import { mix } from './color'

/** 根据背景色对比度（WCAG AA 4.5:1）自动选择高可读性的黑白前景色。 */
export function foreground(bg: string): string {
  return readability(bg, '#ffffff') >= 4.5 ? '#ffffff' : '#000000'
}

/** 基于主色与容器底色计算满足 4.5:1 对比度的强调文字色。 */
export function accent(primary: string, surface: string): string {
  const ink = foreground(surface)
  for (let n = 0; n < 100; n += 5) {
    const candidate = mix(primary, ink, n)
    if (readability(candidate, surface) >= 4.5) {
      return candidate
    }
  }
  return ink
}
