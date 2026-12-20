import { TinyColor } from '@ctrl/tinycolor'
export function solid(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}
export function mix(a: string, b: string, amount: number) {
  if (!solid(a) || !solid(b) || !(amount >= 0 && amount <= 100)) {
    throw new RangeError('Invalid mix')
  }
  return new TinyColor(a).mix(b, amount).toHexString()
}
export function channels(color: string) {
  if (!solid(color)) {
    throw new TypeError('Expected #RRGGBB')
  }
  const { r, g, b } = new TinyColor(color).toRgb()
  return `${r} ${g} ${b}`
}
export function alpha(color: string, opacity: number) {
  if (!solid(color) || !(opacity >= 0 && opacity <= 1)) {
    throw new RangeError('Invalid alpha')
  }
  return new TinyColor(color).setAlpha(opacity).toRgbString()
}
