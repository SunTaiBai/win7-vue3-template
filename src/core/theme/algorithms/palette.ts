/**
 * @file 从主色生成明暗色阶。
 * @author SGJ
 */
import { mix } from './color'

/** 根据 500 主色生成 50–950 共 11 级只读色阶表。 */
export function palette(primary: string) {
  /** 按比例混入白色生成浅色阶。 */
  const tint = (n: number) => mix(primary, '#ffffff', n)
  /** 按比例混入黑色生成深色阶。 */
  const shade = (n: number) => mix(primary, '#000000', n)
  return Object.freeze({
    50: tint(92),
    100: tint(83),
    200: tint(68),
    300: tint(49),
    400: tint(26),
    500: primary,
    600: shade(10),
    700: shade(23),
    800: shade(36),
    900: shade(49),
    950: shade(62),
  })
}
