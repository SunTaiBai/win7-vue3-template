/**
 * @file 普通背景按字段覆盖，预设只保存颜色引用。图层数组从底到顶排列。
 * @author SGJ
 */
import { colorCss } from '../../core/theme/colorReference'

import type { Gradient, Layer, Paint } from '../types'

/** 仅接收完整渐变，节点按顺序均匀排布。 */
export function gradientCss(gradient?: Gradient) {
  if (!Array.isArray(gradient?.colors) || gradient.colors.length < 2) return
  const colors = gradient.colors.map((c) => (typeof c === 'string' ? colorCss(c) : undefined))
  if (colors.some((v) => !v)) return
  const angle = Number.isFinite(gradient.angle) ? gradient.angle : 90
  return `linear-gradient(${angle}deg, ${colors.join(', ')})`
}
/** 图片仅使用本地路径、常规网络地址与图片数据，禁止把任意 CSS 当作图片。 */
export function isImage(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    !!value.trim() &&
    !/\p{Cc}/u.test(value) &&
    (!/^[a-z][\w+.-]*:/i.test(value.trim()) ||
      /^(https?:|blob:|data:image\/(png|gif|jpe?g|webp|avif|svg\+xml);base64,)/i.test(value))
  )
}
/** 解析用户导入值时忽略无效图层，不让空值阻断主题回退。 */
export function isPaint(value: unknown): value is Paint {
  if (typeof value === 'string') return !!colorCss(value)
  const layers = Array.isArray(value) ? value : [value]
  return layers.every(
    (layer) =>
      layer &&
      typeof layer === 'object' &&
      !Array.isArray(layer) &&
      (layer.image === undefined || layer.image === '' || isImage(layer.image)) &&
      (layer.color === undefined || (typeof layer.color === 'string' && colorCss(layer.color))) &&
      (layer.gradient === undefined || gradientCss(layer.gradient)),
  )
}
/** 每层独立绘制。遮罩永远位于背景图片上方。 */
export function layerImage(layer: Layer, url?: string) {
  const base = url ? `url(${JSON.stringify(url)})` : gradientCss(layer.gradient)
  if (!base) return
  const mask = typeof layer.mask === 'string' ? colorCss(layer.mask) : undefined
  const tint = mask
    ? `color-mix(in srgb, ${mask} ${Math.round((layer.maskOpacity ?? 0.4) * 100)}%, transparent)`
    : undefined
  if (!tint) return base
  return `linear-gradient(${tint}, ${layer.fadeMask ? 'transparent' : tint}), ${base}`
}
/** 统一单层、颜色简写和按顺序排列的多层。 */
export function paintLayers(paint?: Paint): Layer[] {
  return typeof paint === 'string'
    ? [{ color: paint }]
    : Array.isArray(paint)
      ? paint
      : paint
        ? [paint]
        : []
}
/** 菜单状态使用图片时，由素材本身决定轮廓。 */
export function hasImage(paint?: Paint) {
  return paintLayers(paint).some((layer) => !!layer.image)
}
