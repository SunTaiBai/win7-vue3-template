import { clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

import type { ClassValue } from 'clsx'
const merge = extendTailwindMerge({ extend: { classGroups: { 'font-size': ['text-body'] } } })
export function cn(...values: ClassValue[]) {
  return merge(clsx(values))
}
