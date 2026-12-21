/**
 * @file 根据字号、圆角与密度生成基础尺寸。
 * @author SGJ
 */
import type { ThemeConfig, ThemePreferences } from '../types'

/** 根据用户偏好与密度高度映射生成基础尺寸与动效通用令牌。 */
export function base(p: ThemePreferences, heights: ThemeConfig['heights']) {
  return {
    /** 全局控件圆角（px）。 */
    radius: p.radius,
    /** 全局基础字号（px）。 */
    fontSize: p.fontSize,
    /** 当前密度档位对应的标准控件高度（px）。 */
    height: heights[p.density],
    /** 默认边框宽度（px）。 */
    borderWidth: 1,
    /** 标准过渡动画时长（ms）。 */
    duration: 160,
  }
}
