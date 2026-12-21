/**
 * @file 图库开发页共享的源码引用快照。
 * @author SGJ
 */
import { ref, shallowRef } from 'vue'

import type { IconReport, IconUsage } from '#/icon-analysis'

export const lastReport = shallowRef<IconReport>()
export const usage = shallowRef<IconUsage>()
export const usageFailed = ref(false)

export async function refreshUsage() {
  usageFailed.value = false
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}icon-library/usage.json`)
    if (!response.ok) {
      throw new Error()
    }
    usage.value = (await response.json()) as IconUsage
  } catch {
    usage.value = undefined
    usageFailed.value = true
  }
}
