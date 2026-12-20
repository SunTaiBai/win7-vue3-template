import { readability } from '@ctrl/tinycolor'

import { mix } from './color'
export function foreground(bg: string): string {
  return readability(bg, '#ffffff') >= 4.5 ? '#ffffff' : '#000000'
}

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
