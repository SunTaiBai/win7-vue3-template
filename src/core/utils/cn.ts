/**
 * @file 合并条件类名并消解 Tailwind 样式冲突。
 * @author SGJ
 */
import { clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

import type { ClassValue } from 'clsx'
/** 合并项目工具类时使用的冲突处理规则。 */
const merge = extendTailwindMerge({ extend: { classGroups: { 'font-size': ['text-body'] } } })
/** 先展开条件类名，再合并互斥的样式类。 */
export function cn(...values: ClassValue[]) {
  return merge(clsx(values))
}
