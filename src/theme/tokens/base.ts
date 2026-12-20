import type { ThemeConfig, ThemePreferences } from '../types'
export function base(p: ThemePreferences, heights: ThemeConfig['heights']) {
  return {
    radius: p.radius,
    fontSize: p.fontSize,
    height: heights[p.density],
    borderWidth: 1,
    duration: 160,
  }
}
