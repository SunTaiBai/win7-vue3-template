import type { ThemeTokens } from '../types'
export function chartColors({ colors }: ThemeTokens): readonly string[] {
  return [colors.primary, colors.success, colors.warning, colors.error]
}
