/**
 * @file 将主题令牌转换为图表配色。
 * @author SGJ
 */
import type { ThemeTokens } from '../types'

/** 提取图表常用的主色与状态色序列。 */
export function chartColors({ colors }: ThemeTokens): readonly string[] {
  return [colors.primary, colors.success, colors.warning, colors.error]
}
