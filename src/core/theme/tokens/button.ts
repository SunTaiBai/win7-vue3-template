/**
 * @file 按按钮类型推导各交互状态的颜色。
 * @author SGJ
 */
import { readability } from '@ctrl/tinycolor'

import { mix, solid } from '../algorithms/color'
import { foreground } from '../algorithms/contrast'

import type { ButtonBackground } from '../types'

/**
 * 解析纯色或线性渐变背景，提取首色、背景图以及最差对比度下可读的文字色。
 * 配置校验已限定为六位 HEX 色标，以对比度最差的色标为准在黑白文字中择优。
 */
function background(value: string) {
  const stops = value.match(/#[\da-f]{6}/gi) ?? [value]
  /** 采用所有色标中最低的文字对比度。 */
  const contrast = (text: string) => Math.min(...stops.map((stop) => readability(stop, text)))
  const white = contrast('#ffffff')
  return {
    color: stops[0] ?? value,
    image: solid(value) ? 'none' : value,
    text: white >= 4.5 || white >= contrast('#000000') ? '#ffffff' : '#000000',
  }
}

/** 生成按钮在常态、悬停与按下状态下的背景与文字颜色令牌。 */
export function buttonBackgrounds(primary: string, button?: ButtonBackground, end?: string) {
  // 向远离文字颜色的方向生成渐变，避免浅色主色配黑字时背景变得过暗。
  const edge = foreground(primary) === '#ffffff' ? '#000000' : '#ffffff'
  const normal =
    button?.background ?? `linear-gradient(110deg, ${primary}, ${end ?? mix(primary, edge, 24)})`
  const base = background(normal)
  // 纯黑、纯白继续加深或减淡没有变化，改向文字色靠近。
  const shade =
    readability(base.color, base.text) > 15
      ? base.text
      : base.text === '#ffffff'
        ? '#000000'
        : '#ffffff'
  /** 同步调整各色标以保留原渐变结构。 */
  const shift = (amount: number) =>
    normal.replace(/#[\da-f]{6}/gi, (stop) => mix(stop, shade, amount))
  return {
    normal: base,
    hover: background(button?.hoverBackground ?? shift(12)),
    pressed: background(button?.pressedBackground ?? shift(24)),
  }
}
